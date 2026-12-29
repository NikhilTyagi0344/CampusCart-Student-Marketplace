import Offer from '../models/Offer.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notificationHelper.js';
import { logActivity } from '../utils/activityLogger.js';

/**
 * POST /api/offers
 * Allows a student buyer to propose a custom price on a negotiable listing.
 */
export const createOffer = asyncHandler(async (req, res) => {
  const { productId, proposedPrice, message = '' } = req.body;
  const numericOffer = Number(proposedPrice);

  const product = await Product.findById(productId);
  if (!product || product.approvalStatus !== 'approved') {
    throw new ApiError(404, 'Product listing not found.');
  }

  if (product.status !== 'available' || product.stock < 1) {
    throw new ApiError(400, 'Cannot submit an offer on an unavailable product.');
  }

  if (product.seller.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot submit an offer on your own listing.');
  }

  if (!product.isNegotiable) {
    throw new ApiError(400, 'This seller has marked the listing price as fixed.');
  }

  if (!Number.isFinite(numericOffer) || numericOffer <= 0) {
    throw new ApiError(400, 'Proposed price must be greater than ₹0.');
  }

  if (numericOffer >= product.sellingPrice) {
    throw new ApiError(
      400,
      'Your offer should be lower than the listed selling price. Use Buy Now for full price.'
    );
  }

  // Mark any earlier open offer from the same buyer on this product as superseded/withdrawn
  await Offer.updateMany(
    {
      product: product._id,
      buyer: req.user._id,
      status: { $in: ['Pending', 'Countered'] },
    },
    { $set: { status: 'Withdrawn' } }
  );

  const offer = await Offer.create({
    product: product._id,
    buyer: req.user._id,
    seller: product.seller,
    proposedPrice: numericOffer,
    message: message.trim(),
    status: 'Pending',
    history: [
      {
        actor: req.user._id,
        actorRole: 'buyer',
        action: 'Proposed',
        amount: numericOffer,
        message: message.trim(),
      },
    ],
  });

  await offer.populate([
    { path: 'product', select: 'title images sellingPrice originalPrice status pickupLocation' },
    { path: 'buyer', select: 'fullName avatar branch academicYear' },
    { path: 'seller', select: 'fullName avatar branch academicYear' },
  ]);

  const io = req.app.get('io');
  await createNotification(
    {
      recipient: product.seller,
      actor: req.user._id,
      type: 'new_offer',
      title: 'New Price Offer Received',
      message: `${req.user.fullName} offered ₹${numericOffer} for "${product.title}" (listed at ₹${product.sellingPrice}).`,
      link: '/offers',
      metadata: { offerId: offer._id, productId: product._id },
    },
    io
  );

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'OFFER_SUBMITTED',
    entityType: 'Offer',
    entityId: offer._id,
    description: `${req.user.fullName} proposed ₹${numericOffer} for "${product.title}".`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Price offer sent to the seller!',
    offer,
  });
});

/**
 * GET /api/offers
 * Returns both offers sent by the user (as buyer) and received by the user (as seller).
 */
export const getMyOffers = asyncHandler(async (req, res) => {
  // Automatically expire overdue open offers lazily
  await Offer.updateMany(
    {
      status: { $in: ['Pending', 'Countered'] },
      expiresAt: { $lt: new Date() },
    },
    { $set: { status: 'Expired' } }
  );

  const [sentOffers, receivedOffers] = await Promise.all([
    Offer.find({ buyer: req.user._id })
      .populate('product', 'title images sellingPrice originalPrice status pickupLocation')
      .populate('seller', 'fullName avatar branch ratingAverage')
      .sort({ updatedAt: -1 })
      .lean(),
    Offer.find({ seller: req.user._id })
      .populate('product', 'title images sellingPrice originalPrice status pickupLocation')
      .populate('buyer', 'fullName avatar branch academicYear')
      .sort({ updatedAt: -1 })
      .lean(),
  ]);

  res.json({
    success: true,
    sentOffers,
    receivedOffers,
  });
});

/**
 * PATCH /api/offers/:id/respond
 * Handles seller responses (accept, reject, counter) and buyer actions
 * (withdraw, accept_counter, reject_counter).
 */
export const respondToOffer = asyncHandler(async (req, res) => {
  const { action, counterPrice, message = '' } = req.body;
  const offer = await Offer.findById(req.params.id).populate('product');

  if (!offer) {
    throw new ApiError(404, 'Offer not found.');
  }

  if (['Rejected', 'Withdrawn', 'Expired'].includes(offer.status)) {
    throw new ApiError(400, `This offer is already ${offer.status.toLowerCase()}.`);
  }

  if (offer.status === 'Accepted' && action !== 'withdraw') {
    throw new ApiError(400, 'This offer has already been accepted.');
  }

  const userId = req.user._id.toString();
  const isBuyer = offer.buyer.toString() === userId;
  const isSeller = offer.seller.toString() === userId;

  if (!isBuyer && !isSeller) {
    throw new ApiError(403, 'You are not a participant in this negotiation.');
  }

  const io = req.app.get('io');

  if (isSeller) {
    if (action === 'accept') {
      const agreed = offer.status === 'Countered' && offer.counterPrice
        ? offer.counterPrice
        : offer.proposedPrice;
      offer.status = 'Accepted';
      offer.acceptedPrice = agreed;
      offer.sellerMessage = message.trim();
      offer.history.push({
        actor: req.user._id,
        actorRole: 'seller',
        action: 'Accepted',
        amount: agreed,
        message: message.trim(),
      });

      await createNotification(
        {
          recipient: offer.buyer,
          actor: req.user._id,
          type: 'offer_accepted',
          title: 'Offer Accepted!',
          message: `Your offer of ₹${agreed} for "${offer.product?.title}" was accepted! Proceed to checkout.`,
          link: `/products/${offer.product?._id}`,
          metadata: { offerId: offer._id, productId: offer.product?._id },
        },
        io
      );
    } else if (action === 'reject') {
      offer.status = 'Rejected';
      offer.sellerMessage = message.trim();
      offer.history.push({
        actor: req.user._id,
        actorRole: 'seller',
        action: 'Rejected',
        amount: offer.proposedPrice,
        message: message.trim(),
      });

      await createNotification(
        {
          recipient: offer.buyer,
          actor: req.user._id,
          type: 'offer_rejected',
          title: 'Offer Declined',
          message: `Your offer for "${offer.product?.title}" was declined.`,
          link: '/offers',
          metadata: { offerId: offer._id },
        },
        io
      );
    } else if (action === 'counter') {
      const numericCounter = Number(counterPrice);
      if (
        !Number.isFinite(numericCounter) ||
        numericCounter <= 0 ||
        (offer.product && numericCounter > offer.product.sellingPrice)
      ) {
        throw new ApiError(
          400,
          'Counteroffer must be greater than ₹0 and cannot exceed the listed selling price.'
        );
      }

      offer.status = 'Countered';
      offer.counterPrice = numericCounter;
      offer.sellerMessage = message.trim();
      offer.history.push({
        actor: req.user._id,
        actorRole: 'seller',
        action: 'Countered',
        amount: numericCounter,
        message: message.trim(),
      });

      await createNotification(
        {
          recipient: offer.buyer,
          actor: req.user._id,
          type: 'offer_countered',
          title: 'Counteroffer Received',
          message: `Seller countered with ₹${numericCounter} for "${offer.product?.title}".`,
          link: '/offers',
          metadata: { offerId: offer._id, productId: offer.product?._id },
        },
        io
      );
    } else {
      throw new ApiError(400, 'Invalid seller action for offer.');
    }
  } else if (isBuyer) {
    if (action === 'withdraw') {
      offer.status = 'Withdrawn';
      offer.history.push({
        actor: req.user._id,
        actorRole: 'buyer',
        action: 'Withdrawn',
        amount: offer.proposedPrice,
        message: message.trim(),
      });
    } else if (action === 'accept_counter') {
      if (offer.status !== 'Countered' || !offer.counterPrice) {
        throw new ApiError(400, 'No counteroffer is currently awaiting your acceptance.');
      }
      offer.status = 'Accepted';
      offer.acceptedPrice = offer.counterPrice;
      offer.history.push({
        actor: req.user._id,
        actorRole: 'buyer',
        action: 'Accepted Counteroffer',
        amount: offer.counterPrice,
        message: message.trim(),
      });

      await createNotification(
        {
          recipient: offer.seller,
          actor: req.user._id,
          type: 'offer_accepted',
          title: 'Counteroffer Accepted!',
          message: `${req.user.fullName} accepted your ₹${offer.counterPrice} counteroffer for "${offer.product?.title}".`,
          link: '/offers',
          metadata: { offerId: offer._id },
        },
        io
      );
    } else if (action === 'reject_counter') {
      offer.status = 'Rejected';
      offer.history.push({
        actor: req.user._id,
        actorRole: 'buyer',
        action: 'Declined Counteroffer',
        amount: offer.counterPrice,
        message: message.trim(),
      });
    } else {
      throw new ApiError(400, 'Invalid buyer action for offer.');
    }
  }

  await offer.save();

  await offer.populate([
    { path: 'product', select: 'title images sellingPrice originalPrice status pickupLocation' },
    { path: 'buyer', select: 'fullName avatar branch academicYear' },
    { path: 'seller', select: 'fullName avatar branch academicYear' },
  ]);

  res.json({
    success: true,
    message: `Offer ${offer.status.toLowerCase()}.`,
    offer,
  });
});
