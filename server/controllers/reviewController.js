import Review from '../models/Review.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Report from '../models/Report.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notificationHelper.js';

/**
 * Recalculates a seller's aggregate average star rating and review count
 * from all visible reviews in MongoDB.
 */
export async function recalculateSellerRating(sellerId) {
  const stats = await Review.aggregate([
    { $match: { seller: sellerId, isHidden: false } },
    {
      $group: {
        _id: '$seller',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const ratingAverage = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const ratingCount = stats[0]?.count || 0;

  await User.findByIdAndUpdate(sellerId, {
    ratingAverage,
    ratingCount,
  });

  return { ratingAverage, ratingCount };
}

/**
 * POST /api/reviews
 * Submits a verified-transaction review. Enforces that:
 *  - Order exists and belongs to the reviewer as buyer
 *  - Order status is 'Completed'
 *  - Reviewer is not reviewing themselves
 *  - No duplicate review exists for this order or product
 */
export const createReview = asyncHandler(async (req, res) => {
  const { orderId, productId, rating, title = '', comment } = req.body;

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Referenced order not found.');
  }

  if (order.buyer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the verified buyer can review this order.');
  }

  if (order.seller.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot review yourself.');
  }

  if (order.status !== 'Completed') {
    throw new ApiError(400, 'Reviews can only be submitted after the order is Completed.');
  }

  const targetProductId = productId || order.items[0]?.product;
  const itemInOrder = order.items.some(
    (item) => item.product.toString() === targetProductId?.toString()
  );
  if (!itemInOrder) {
    throw new ApiError(400, 'Selected product was not part of this completed order.');
  }

  const existing = await Review.findOne({
    $or: [
      { order: order._id, reviewer: req.user._id },
      { product: targetProductId, reviewer: req.user._id },
    ],
  });
  if (existing) {
    throw new ApiError(409, 'You have already submitted a review for this transaction.');
  }

  const review = await Review.create({
    product: targetProductId,
    order: order._id,
    reviewer: req.user._id,
    seller: order.seller,
    rating: Number(rating),
    title: title.trim(),
    comment: comment.trim(),
  });

  await recalculateSellerRating(order.seller);

  await review.populate([
    { path: 'reviewer', select: 'fullName avatar branch academicYear' },
    { path: 'seller', select: 'fullName avatar ratingAverage ratingCount' },
    { path: 'product', select: 'title images sellingPrice' },
  ]);

  const io = req.app.get('io');
  await createNotification(
    {
      recipient: order.seller,
      actor: req.user._id,
      type: 'new_review',
      title: `New ${rating}-Star Seller Review`,
      message: `${req.user.fullName} reviewed "${review.product?.title}": "${comment.trim().slice(0, 80)}"`,
      link: '/reviews',
      metadata: { reviewId: review._id },
    },
    io
  );

  res.status(201).json({
    success: true,
    message: 'Thank you! Your verified review has been published.',
    review,
  });
});

/**
 * GET /api/reviews/my
 * Returns reviews received by the user, reviews written by the user,
 * and completed orders awaiting a review.
 */
export const getMyReviews = asyncHandler(async (req, res) => {
  const [receivedReviews, writtenReviews, completedPurchases] = await Promise.all([
    Review.find({ seller: req.user._id, isHidden: false })
      .populate('reviewer', 'fullName avatar branch academicYear')
      .populate('product', 'title images sellingPrice')
      .sort({ createdAt: -1 })
      .lean(),
    Review.find({ reviewer: req.user._id })
      .populate('seller', 'fullName avatar branch ratingAverage')
      .populate('product', 'title images sellingPrice')
      .sort({ createdAt: -1 })
      .lean(),
    Order.find({ buyer: req.user._id, status: 'Completed' })
      .populate('seller', 'fullName avatar')
      .sort({ completedAt: -1 })
      .lean(),
  ]);

  const reviewedOrderIds = new Set(writtenReviews.map((r) => r.order.toString()));
  const eligibleToReview = completedPurchases.filter(
    (order) => !reviewedOrderIds.has(order._id.toString())
  );

  res.json({
    success: true,
    receivedReviews,
    writtenReviews,
    eligibleToReview,
  });
});

/**
 * GET /api/reviews/seller/:sellerId
 */
export const getSellerReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ seller: req.params.sellerId, isHidden: false })
    .populate('reviewer', 'fullName avatar branch academicYear')
    .populate('product', 'title images sellingPrice')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    reviews,
  });
});

/**
 * PUT /api/reviews/:id
 * Allows a reviewer to edit their own review and updates seller aggregate rating.
 */
export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  if (review.reviewer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only edit your own reviews.');
  }

  const { rating, title, comment } = req.body;
  if (rating !== undefined) review.rating = Number(rating);
  if (title !== undefined) review.title = title.trim();
  if (comment !== undefined) review.comment = comment.trim();

  await review.save();
  await recalculateSellerRating(review.seller);

  await review.populate([
    { path: 'reviewer', select: 'fullName avatar branch' },
    { path: 'seller', select: 'fullName avatar ratingAverage ratingCount' },
    { path: 'product', select: 'title images' },
  ]);

  res.json({
    success: true,
    message: 'Review updated successfully.',
    review,
  });
});

/**
 * DELETE /api/reviews/:id
 * Deletes own review (or admin moderation delete) and updates seller average rating.
 */
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  const isOwner = review.reviewer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to delete this review.');
  }

  const sellerId = review.seller;
  await review.deleteOne();
  await recalculateSellerRating(sellerId);

  res.json({
    success: true,
    message: 'Review deleted successfully.',
  });
});

/**
 * POST /api/reviews/:id/report
 * Flags an inappropriate review for administrator moderation.
 */
export const reportReview = asyncHandler(async (req, res) => {
  const { reason = 'Inappropriate Content', details = '' } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  review.isReported = true;
  review.reportReason = reason;
  await review.save();

  const report = await Report.create({
    reporter: req.user._id,
    targetType: 'review',
    targetId: review._id,
    product: review.product,
    reason,
    details,
  });

  res.status(201).json({
    success: true,
    message: 'Review flagged for admin moderation.',
    report,
  });
});
