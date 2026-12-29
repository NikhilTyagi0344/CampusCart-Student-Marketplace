import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import Offer from '../models/Offer.js';
import Review from '../models/Review.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notificationHelper.js';
import { logActivity } from '../utils/activityLogger.js';

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const code = crypto.randomInt(10000, 99999);
  return `CC-${year}-${code}`;
}

/**
 * Restores stock and availability on a list of products when checkout rolls back
 * or an active pickup order is cancelled.
 */
async function releaseReservedProducts(productIds) {
  if (!productIds.length) return;
  await Product.updateMany(
    { _id: { $in: productIds }, status: 'reserved' },
    { $set: { status: 'available', stock: 1 } }
  );
}

/**
 * POST /api/orders
 * Places one or more campus pickup orders (direct Buy Now or full Shopping Cart).
 * Critical security & concurrency guarantees:
 *  - Prevents buyers from purchasing their own listings
 *  - Validates negotiated offer prices strictly against MongoDB Offer records
 *  - Atomically decrements stock & sets status='reserved' to prevent double-booking
 */
export const createOrder = asyncHandler(async (req, res) => {
  const {
    productId,
    fromCart = false,
    pickupLocation,
    pickupSlot = 'Flexible Campus Hours (10 AM - 6 PM)',
    buyerNote = '',
    paymentMethod = 'Campus Pickup - UPI on Meet',
  } = req.body;

  if (!pickupLocation || !pickupLocation.trim()) {
    throw new ApiError(400, 'Campus pickup location is required.');
  }

  let requestedProductIds = [];
  if (fromCart) {
    const cart = await Cart.findOne({ user: req.user._id }).lean();
    if (!cart || !cart.items.length) {
      throw new ApiError(400, 'Your shopping cart is empty.');
    }
    requestedProductIds = cart.items
      .filter((item) => !item.savedForLater)
      .map((item) => item.product.toString());

    if (!requestedProductIds.length) {
      throw new ApiError(400, 'No active items in your cart to check out.');
    }
  } else if (productId) {
    requestedProductIds = [productId.toString()];
  } else {
    throw new ApiError(400, 'Specify a product or checkout from cart.');
  }

  // Deduplicate product IDs in case of duplicate requests
  requestedProductIds = [...new Set(requestedProductIds)];

  const reservedProducts = [];
  try {
    for (const pid of requestedProductIds) {
      // Check seller ownership explicitly first so we return a clear self-purchase error
      const candidate = await Product.findById(pid).select('title seller status approvalStatus stock');
      if (!candidate || candidate.approvalStatus !== 'approved') {
        throw new ApiError(404, 'One of the selected products is no longer listed.');
      }
      if (candidate.seller.toString() === req.user._id.toString()) {
        throw new ApiError(400, `You cannot purchase your own listing "${candidate.title}".`);
      }

      // Atomic conditional update prevents race conditions when two buyers click Buy simultaneously
      const reserved = await Product.findOneAndUpdate(
        {
          _id: pid,
          status: 'available',
          approvalStatus: 'approved',
          stock: { $gte: 1 },
          seller: { $ne: req.user._id },
        },
        {
          $inc: { stock: -1 },
          $set: { status: 'reserved' },
        },
        { new: true }
      );

      if (!reserved) {
        throw new ApiError(
          409,
          `"${candidate.title}" is no longer available — it may have just been reserved by another student.`
        );
      }

      reservedProducts.push(reserved);
    }
  } catch (err) {
    // Compensating rollback for any products already locked earlier in the loop
    await releaseReservedProducts(reservedProducts.map((p) => p._id));
    throw err;
  }

  // Verify accepted negotiated offers server-side for each reserved product
  const acceptedOffers = await Offer.find({
    buyer: req.user._id,
    product: { $in: reservedProducts.map((p) => p._id) },
    status: 'Accepted',
  }).lean();
  const offerMap = new Map(acceptedOffers.map((o) => [o.product.toString(), o]));

  // Group items by seller so peer-to-peer pickup orders track per-seller handoffs cleanly
  const itemsBySeller = new Map();
  for (const prod of reservedProducts) {
    const sellerId = prod.seller.toString();
    const offer = offerMap.get(prod._id.toString());
    // Never trust client-submitted pricing: use accepted Offer amount or listed MongoDB sellingPrice
    const verifiedUnitPrice =
      offer && offer.acceptedPrice > 0 ? offer.acceptedPrice : prod.sellingPrice;

    const lineItem = {
      product: prod._id,
      titleSnapshot: prod.title,
      imageSnapshot: prod.images?.[0]?.url || '',
      originalPrice: prod.originalPrice,
      unitPrice: verifiedUnitPrice,
      offerId: offer?._id || null,
    };

    if (!itemsBySeller.has(sellerId)) {
      itemsBySeller.set(sellerId, []);
    }
    itemsBySeller.get(sellerId).push(lineItem);
  }

  const createdOrders = [];
  const io = req.app.get('io');

  try {
    for (const [sellerId, sellerItems] of itemsBySeller.entries()) {
      const totalOriginalAmount = sellerItems.reduce((sum, i) => sum + i.originalPrice, 0);
      const totalAmount = sellerItems.reduce((sum, i) => sum + i.unitPrice, 0);
      const discountSavings = Math.max(0, totalOriginalAmount - totalAmount);

      const order = await Order.create({
        orderNumber: generateOrderNumber(),
        buyer: req.user._id,
        seller: sellerId,
        items: sellerItems,
        totalOriginalAmount,
        totalAmount,
        discountSavings,
        pickupLocation: pickupLocation.trim(),
        pickupSlot,
        buyerNote,
        paymentMethod,
        status: 'Pending',
        statusHistory: [
          {
            status: 'Pending',
            note: 'Order placed for campus pickup.',
            updatedBy: req.user._id,
          },
        ],
      });

      await order.populate([
        { path: 'buyer', select: 'fullName email rollNumber branch avatar' },
        { path: 'seller', select: 'fullName email rollNumber branch avatar' },
      ]);

      createdOrders.push(order);

      await createNotification(
        {
          recipient: sellerId,
          actor: req.user._id,
          type: 'new_order',
          title: 'New Campus Pickup Order!',
          message: `${req.user.fullName} ordered ${sellerItems.map((i) => i.titleSnapshot).join(', ')} (₹${totalAmount}).`,
          link: `/orders/${order._id}`,
          metadata: { orderId: order._id, orderNumber: order.orderNumber },
        },
        io
      );

      await logActivity({
        actor: req.user._id,
        actorRole: req.user.role,
        action: 'ORDER_PLACED',
        entityType: 'Order',
        entityId: order._id,
        description: `Order ${order.orderNumber} placed by ${req.user.fullName} for ₹${totalAmount}.`,
        ipAddress: req.ip,
      });
    }

    // Remove checked-out products from buyer's cart
    await Cart.updateOne(
      { user: req.user._id },
      { $pull: { items: { product: { $in: reservedProducts.map((p) => p._id) } } } }
    );
  } catch (err) {
    await releaseReservedProducts(reservedProducts.map((p) => p._id));
    throw err;
  }

  res.status(201).json({
    success: true,
    message:
      createdOrders.length > 1
        ? `${createdOrders.length} campus pickup orders placed!`
        : 'Campus pickup order placed successfully!',
    order: createdOrders[0],
    orders: createdOrders,
  });
});

/**
 * GET /api/orders/purchases
 */
export const getMyPurchases = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { buyer: req.user._id };
  if (status && status !== 'all') {
    filter.status = status;
  }

  const orders = await Order.find(filter)
    .populate('seller', 'fullName avatar branch academicYear ratingAverage')
    .populate('items.product', 'title images status sellingPrice')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    orders,
  });
});

/**
 * GET /api/orders/sales
 */
export const getMySales = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { seller: req.user._id };
  if (status && status !== 'all') {
    filter.status = status;
  }

  const orders = await Order.find(filter)
    .populate('buyer', 'fullName avatar branch academicYear rollNumber')
    .populate('items.product', 'title images status sellingPrice')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    orders,
  });
});

/**
 * GET /api/orders/:id
 */
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('buyer', 'fullName email rollNumber branch academicYear avatar phone hostelOrBlock')
    .populate(
      'seller',
      'fullName email rollNumber branch academicYear avatar phone hostelOrBlock ratingAverage ratingCount'
    )
    .populate('items.product', 'title images condition brand pickupLocation status');

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const userId = req.user._id.toString();
  const isBuyer = order.buyer._id.toString() === userId;
  const isSeller = order.seller._id.toString() === userId;
  const isAdmin = req.user.role === 'admin';

  if (!isBuyer && !isSeller && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to view this order.');
  }

  const existingReview = await Review.findOne({
    order: order._id,
    reviewer: req.user._id,
  }).lean();

  res.json({
    success: true,
    order,
    canReview: isBuyer && order.status === 'Completed' && !existingReview,
    existingReview,
  });
});

/**
 * PATCH /api/orders/:id/status
 * Transitions order status with strict buyer/seller authorization and atomic stock release/sale.
 */
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note = '', cancellationReason = '' } = req.body;
  const validStatuses = ['Accepted', 'Ready for Pickup', 'Completed', 'Cancelled'];
  if (!validStatuses.includes(status)) {
    throw new ApiError(400, 'Invalid target order status.');
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const userId = req.user._id.toString();
  const isBuyer = order.buyer.toString() === userId;
  const isSeller = order.seller.toString() === userId;
  const isAdmin = req.user.role === 'admin';

  if (!isBuyer && !isSeller && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to update this order.');
  }

  if (order.status === 'Completed' || order.status === 'Cancelled') {
    throw new ApiError(400, `Cannot modify an order that is already ${order.status}.`);
  }

  // Enforce role-specific lifecycle permissions
  if (status !== 'Cancelled' && !isSeller && !isAdmin) {
    throw new ApiError(403, 'Only the seller can accept, prepare, or complete an order.');
  }

  const allowedTransitions = {
    Pending: ['Accepted', 'Cancelled'],
    Accepted: ['Ready for Pickup', 'Completed', 'Cancelled'],
    'Ready for Pickup': ['Completed', 'Cancelled'],
  };

  if (!allowedTransitions[order.status]?.includes(status)) {
    throw new ApiError(400, `Cannot transition order from ${order.status} to ${status}.`);
  }

  const productIds = order.items.map((item) => item.product);
  const io = req.app.get('io');

  if (status === 'Cancelled') {
    await releaseReservedProducts(productIds);
    order.cancellationReason = cancellationReason || note || 'Cancelled by user';
    order.cancelledBy = req.user._id;
  } else if (status === 'Completed') {
    await Product.updateMany(
      { _id: { $in: productIds } },
      { $set: { status: 'sold', stock: 0 } }
    );
    order.completedAt = new Date();
  }

  order.status = status;
  order.statusHistory.push({
    status,
    note: note || cancellationReason || `Order marked as ${status}.`,
    updatedBy: req.user._id,
  });

  await order.save();

  // Notify the counterpart about the status transition
  const notificationMap = {
    Accepted: {
      type: 'order_accepted',
      title: 'Order Accepted by Seller',
      message: `Your order ${order.orderNumber} has been accepted!`,
      recipient: order.buyer,
    },
    'Ready for Pickup': {
      type: 'order_ready',
      title: 'Order Ready for Campus Pickup',
      message: `Order ${order.orderNumber} is ready at ${order.pickupLocation}.`,
      recipient: order.buyer,
    },
    Completed: {
      type: 'order_completed',
      title: 'Order Completed',
      message: `Order ${order.orderNumber} is complete. Leave a review for the seller!`,
      recipient: order.buyer,
    },
    Cancelled: {
      type: 'order_cancelled',
      title: 'Order Cancelled',
      message: `Order ${order.orderNumber} was cancelled.`,
      recipient: isBuyer ? order.seller : order.buyer,
    },
  };

  const notifConfig = notificationMap[status];
  if (notifConfig) {
    await createNotification(
      {
        recipient: notifConfig.recipient,
        actor: req.user._id,
        type: notifConfig.type,
        title: notifConfig.title,
        message: notifConfig.message,
        link: `/orders/${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      },
      io
    );
  }

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: `ORDER_${status.toUpperCase().replace(/\s+/g, '_')}`,
    entityType: 'Order',
    entityId: order._id,
    description: `Order ${order.orderNumber} updated to ${status}.`,
    ipAddress: req.ip,
  });

  await order.populate([
    { path: 'buyer', select: 'fullName email rollNumber branch avatar' },
    { path: 'seller', select: 'fullName email rollNumber branch avatar' },
    { path: 'items.product', select: 'title images status sellingPrice' },
  ]);

  res.json({
    success: true,
    message: `Order status updated to ${status}.`,
    order,
  });
});
