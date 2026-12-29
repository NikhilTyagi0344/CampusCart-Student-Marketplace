import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Offer from '../models/Offer.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Helper to fetch and enrich the student's cart with current product status,
 * verified accepted offer pricing, and computed order savings summary.
 */
async function buildCartResponse(userId) {
  let cart = await Cart.findOne({ user: userId })
    .populate({
      path: 'items.product',
      populate: [
        { path: 'seller', select: 'fullName avatar branch academicYear ratingAverage ratingCount' },
        { path: 'category', select: 'name slug icon' },
      ],
    })
    .populate('items.offerId');

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  // Drop dangling items whose products were deleted
  const validItems = cart.items.filter((item) => item.product !== null);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }

  // Look up any accepted offers for this buyer to auto-apply negotiated prices
  const acceptedOffers = await Offer.find({
    buyer: userId,
    status: 'Accepted',
  }).lean();
  const offerByProduct = new Map(acceptedOffers.map((o) => [o.product.toString(), o]));

  let subtotalOriginal = 0;
  let subtotalSelling = 0;
  let activeCount = 0;
  let savedCount = 0;

  const enrichedItems = validItems.map((item) => {
    const product = item.product;
    const acceptedOffer = offerByProduct.get(product._id.toString());
    const effectivePrice = acceptedOffer?.acceptedPrice ?? product.sellingPrice;
    const isAvailable =
      product.status === 'available' &&
      product.approvalStatus === 'approved' &&
      product.stock >= 1;

    if (item.savedForLater) {
      savedCount += 1;
    } else {
      activeCount += 1;
      if (isAvailable) {
        subtotalOriginal += product.originalPrice || effectivePrice;
        subtotalSelling += effectivePrice;
      }
    }

    return {
      _id: item._id,
      product,
      savedForLater: item.savedForLater,
      agreedPrice: acceptedOffer ? acceptedOffer.acceptedPrice : null,
      offerId: acceptedOffer ? acceptedOffer._id : item.offerId?._id || null,
      effectivePrice,
      isAvailable,
      addedAt: item.addedAt,
    };
  });

  return {
    items: enrichedItems,
    summary: {
      activeCount,
      savedCount,
      subtotalOriginal,
      subtotalSelling,
      totalSavings: Math.max(0, subtotalOriginal - subtotalSelling),
    },
  };
}

/**
 * GET /api/cart
 */
export const getCart = asyncHandler(async (req, res) => {
  const payload = await buildCartResponse(req.user._id);
  res.json({
    success: true,
    ...payload,
  });
});

/**
 * POST /api/cart/items
 */
export const addToCart = asyncHandler(async (req, res) => {
  const { productId, savedForLater = false } = req.body;

  const product = await Product.findById(productId);
  if (!product || product.approvalStatus !== 'approved') {
    throw new ApiError(404, 'Product listing not found.');
  }

  if (product.seller.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot add your own product listing to your cart.');
  }

  if (product.status !== 'available' || product.stock < 1) {
    throw new ApiError(400, 'This product is no longer available for purchase.');
  }

  const acceptedOffer = await Offer.findOne({
    product: product._id,
    buyer: req.user._id,
    status: 'Accepted',
  }).lean();

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  const existingIndex = cart.items.findIndex(
    (item) => item.product.toString() === product._id.toString()
  );

  if (existingIndex >= 0) {
    cart.items[existingIndex].savedForLater = Boolean(savedForLater);
    cart.items[existingIndex].agreedPrice = acceptedOffer?.acceptedPrice ?? null;
    cart.items[existingIndex].offerId = acceptedOffer?._id ?? null;
  } else {
    cart.items.push({
      product: product._id,
      savedForLater: Boolean(savedForLater),
      agreedPrice: acceptedOffer?.acceptedPrice ?? null,
      offerId: acceptedOffer?._id ?? null,
    });
  }

  await cart.save();
  const payload = await buildCartResponse(req.user._id);

  res.status(201).json({
    success: true,
    message: savedForLater ? 'Saved for later.' : 'Added to shopping cart.',
    ...payload,
  });
});

/**
 * PATCH /api/cart/items/:productId
 * Moves an item between active cart and "Save for Later".
 */
export const toggleSaveForLater = asyncHandler(async (req, res) => {
  const { savedForLater } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    throw new ApiError(404, 'Shopping cart not found.');
  }

  const item = cart.items.find((i) => i.product.toString() === req.params.productId);
  if (!item) {
    throw new ApiError(404, 'Item not found in cart.');
  }

  item.savedForLater = Boolean(savedForLater);
  await cart.save();

  const payload = await buildCartResponse(req.user._id);
  res.json({
    success: true,
    message: item.savedForLater ? 'Moved to Save for Later.' : 'Moved back to cart.',
    ...payload,
  });
});

/**
 * DELETE /api/cart/items/:productId
 */
export const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    throw new ApiError(404, 'Shopping cart not found.');
  }

  cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
  await cart.save();

  const payload = await buildCartResponse(req.user._id);
  res.json({
    success: true,
    message: 'Item removed from cart.',
    ...payload,
  });
});

/**
 * DELETE /api/cart
 * Clears active items while keeping items saved for later if requested.
 */
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = cart.items.filter((i) => i.savedForLater);
    await cart.save();
  }

  const payload = await buildCartResponse(req.user._id);
  res.json({
    success: true,
    message: 'Cart cleared.',
    ...payload,
  });
});
