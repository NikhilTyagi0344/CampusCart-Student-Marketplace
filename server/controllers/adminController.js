import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import Report from '../models/Report.js';
import ActivityLog from '../models/ActivityLog.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getAdminAnalyticsData } from '../services/analyticsService.js';
import { createNotification } from '../utils/notificationHelper.js';
import { logActivity } from '../utils/activityLogger.js';
import { toCsv } from '../utils/csvExport.js';
import { escapeRegex } from '../utils/slugify.js';

/**
 * GET /api/admin/analytics
 * Returns KPI summary cards and Recharts time-series / category analytics.
 */
export const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await getAdminAnalyticsData();
  res.json({
    success: true,
    ...analytics,
  });
});

/**
 * GET /api/admin/users
 * Lists registered students with search, branch, and suspension status filtering.
 */
export const getAdminUsers = asyncHandler(async (req, res) => {
  const { q = '', status = 'all', page = 1, limit = 20 } = req.query;
  const filter = { role: 'student' };

  if (status === 'suspended') filter.isSuspended = true;
  if (status === 'active') filter.isSuspended = false;

  if (q.trim()) {
    const regex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { rollNumber: regex }, { branch: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    users,
    pagination: { total, page: pageNum, limit: pageSize, pages: Math.ceil(total / pageSize) },
  });
});

/**
 * PATCH /api/admin/users/:id/suspend
 * Suspends or reactivates a student account with an audit log entry.
 */
export const toggleSuspendUser = asyncHandler(async (req, res) => {
  const { isSuspended, suspensionReason = '' } = req.body;
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new ApiError(404, 'Student account not found.');
  }
  if (user.role === 'admin') {
    throw new ApiError(400, 'Cannot suspend an administrator account.');
  }

  user.isSuspended = Boolean(isSuspended);
  user.suspensionReason = user.isSuspended
    ? suspensionReason.trim() || 'Suspended by campus administrator'
    : '';
  await user.save();

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: user.isSuspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
    entityType: 'User',
    entityId: user._id,
    description: `${user.fullName} (${user.email}) was ${user.isSuspended ? 'suspended' : 'reactivated'}.`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: user.isSuspended ? 'Student account suspended.' : 'Student account reactivated.',
    user,
  });
});

/**
 * GET /api/admin/products
 * Lists all marketplace listings across all statuses for moderation.
 */
export const getAdminProducts = asyncHandler(async (req, res) => {
  const { q = '', approvalStatus = 'all', status = 'all', page = 1, limit = 20 } = req.query;
  const filter = {};

  if (approvalStatus !== 'all') filter.approvalStatus = approvalStatus;
  if (status !== 'all') filter.status = status;

  if (q.trim()) {
    const regex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ title: regex }, { brand: regex }, { categoryName: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('seller', 'fullName email rollNumber')
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: { total, page: pageNum, limit: pageSize, pages: Math.ceil(total / pageSize) },
  });
});

/**
 * PATCH /api/admin/products/:id/moderate
 * Approves or rejects a listing, toggles featured flag, and notifies the seller.
 */
export const moderateProduct = asyncHandler(async (req, res) => {
  const { approvalStatus, rejectionReason = '', isFeatured } = req.body;
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new ApiError(404, 'Product listing not found.');
  }

  const io = req.app.get('io');

  if (approvalStatus && ['approved', 'pending', 'rejected'].includes(approvalStatus)) {
    product.approvalStatus = approvalStatus;
    product.rejectionReason = approvalStatus === 'rejected' ? rejectionReason.trim() : '';

    // Push instant Socket.IO + persistent notifications only for terminal moderation decisions
    if (approvalStatus === 'approved' || approvalStatus === 'rejected') {
      await createNotification(
        {
          recipient: product.seller,
          actor: req.user._id,
          type: approvalStatus === 'approved' ? 'product_approved' : 'product_rejected',
          title:
            approvalStatus === 'approved'
              ? 'Listing Approved!'
              : 'Listing Rejected by Moderator',
          message:
            approvalStatus === 'approved'
              ? `Your listing "${product.title}" is approved and live on CampusCart.`
              : `Your listing "${product.title}" was rejected${rejectionReason ? `: ${rejectionReason}` : '.'}`,
          link: `/products/${product._id}`,
          metadata: { productId: product._id },
        },
        io
      );
    }

    await logActivity({
      actor: req.user._id,
      actorRole: 'admin',
      action: `PRODUCT_${approvalStatus.toUpperCase()}`,
      entityType: 'Product',
      entityId: product._id,
      description: `Admin marked "${product.title}" as ${approvalStatus}.`,
      ipAddress: req.ip,
    });
  }

  if (isFeatured !== undefined) {
    product.isFeatured = Boolean(isFeatured);
  }

  await product.save();

  res.json({
    success: true,
    message: 'Listing moderation updated.',
    product,
  });
});

/**
 * GET /api/admin/orders
 */
export const getAdminOrders = asyncHandler(async (req, res) => {
  const { status = 'all', q = '', page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status !== 'all') filter.status = status;
  if (q.trim()) {
    filter.orderNumber = new RegExp(escapeRegex(q.trim()), 'i');
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('buyer', 'fullName email rollNumber')
      .populate('seller', 'fullName email rollNumber')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: { total, page: pageNum, limit: pageSize, pages: Math.ceil(total / pageSize) },
  });
});

/**
 * GET /api/admin/reports
 */
export const getAdminReports = asyncHandler(async (req, res) => {
  const { status = 'all' } = req.query;
  const filter = {};
  if (status !== 'all') filter.status = status;

  const reports = await Report.find(filter)
    .populate('reporter', 'fullName email rollNumber')
    .populate('product', 'title sellingPrice status approvalStatus images')
    .populate('resolvedBy', 'fullName')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    reports,
  });
});

/**
 * PATCH /api/admin/reports/:id
 * Resolves or dismisses a report and optionally hides/rejects the flagged target.
 */
export const resolveReport = asyncHandler(async (req, res) => {
  const { status, adminNotes = '', takeAction = false } = req.body;
  if (!['Reviewed', 'Resolved', 'Dismissed'].includes(status)) {
    throw new ApiError(400, 'Invalid report status.');
  }

  const report = await Report.findById(req.params.id);
  if (!report) {
    throw new ApiError(404, 'Report not found.');
  }

  report.status = status;
  report.adminNotes = adminNotes.trim();
  report.resolvedBy = req.user._id;
  report.resolvedAt = new Date();
  await report.save();

  if (takeAction && status === 'Resolved') {
    if (report.targetType === 'product') {
      await Product.findByIdAndUpdate(report.targetId, {
        approvalStatus: 'rejected',
        rejectionReason: adminNotes || report.reason,
      });
    } else if (report.targetType === 'review') {
      await Review.findByIdAndUpdate(report.targetId, { isHidden: true });
    }
  }

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: 'REPORT_RESOLVED',
    entityType: 'Report',
    entityId: report._id,
    description: `Admin marked report (${report.targetType}) as ${status}.`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: `Report marked as ${status}.`,
    report,
  });
});

/**
 * GET /api/admin/reviews
 */
export const getAdminReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find()
    .populate('reviewer', 'fullName email')
    .populate('seller', 'fullName email')
    .populate('product', 'title')
    .sort({ isReported: -1, createdAt: -1 })
    .limit(100)
    .lean();

  res.json({
    success: true,
    reviews,
  });
});

/**
 * PATCH /api/admin/reviews/:id/moderate
 */
export const moderateReview = asyncHandler(async (req, res) => {
  const { isHidden } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  review.isHidden = Boolean(isHidden);
  await review.save();

  res.json({
    success: true,
    message: review.isHidden ? 'Review hidden from public view.' : 'Review restored.',
    review,
  });
});

/**
 * GET /api/admin/activity-logs
 */
export const getActivityLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 60));
  const logs = await ActivityLog.find()
    .populate('actor', 'fullName email role')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  res.json({
    success: true,
    logs,
  });
});

/**
 * GET /api/admin/export/:type
 * Generates downloadable CSV reports for users, products, orders, or activity logs.
 */
export const exportAdminCsv = asyncHandler(async (req, res) => {
  const { type } = req.params;
  let csvContent = '';
  let filename = `campuscart-${type}-${new Date().toISOString().slice(0, 10)}.csv`;

  if (type === 'users') {
    const rows = await User.find({ role: 'student' }).sort({ createdAt: -1 }).lean();
    csvContent = toCsv(rows, [
      { label: 'Full Name', key: 'fullName' },
      { label: 'College Email', key: 'email' },
      { label: 'Roll Number', key: 'rollNumber' },
      { label: 'Branch', key: 'branch' },
      { label: 'Academic Year', key: 'academicYear' },
      { label: 'Rating Average', key: 'ratingAverage' },
      { label: 'Suspended', key: 'isSuspended' },
      { label: 'Joined At', value: (r) => new Date(r.createdAt).toISOString() },
    ]);
  } else if (type === 'products') {
    const rows = await Product.find().populate('seller', 'fullName email').sort({ createdAt: -1 }).lean();
    csvContent = toCsv(rows, [
      { label: 'Title', key: 'title' },
      { label: 'Category', key: 'categoryName' },
      { label: 'Brand', key: 'brand' },
      { label: 'Condition', key: 'condition' },
      { label: 'Original Price (INR)', key: 'originalPrice' },
      { label: 'Selling Price (INR)', key: 'sellingPrice' },
      { label: 'Discount (%)', key: 'discountPercent' },
      { label: 'Status', key: 'status' },
      { label: 'Approval Status', key: 'approvalStatus' },
      { label: 'Views', key: 'viewCount' },
      { label: 'Seller Name', value: (r) => r.seller?.fullName || '' },
      { label: 'Pickup Location', key: 'pickupLocation' },
    ]);
  } else if (type === 'orders') {
    const rows = await Order.find()
      .populate('buyer', 'fullName rollNumber')
      .populate('seller', 'fullName rollNumber')
      .sort({ createdAt: -1 })
      .lean();
    csvContent = toCsv(rows, [
      { label: 'Order Number', key: 'orderNumber' },
      { label: 'Buyer', value: (r) => r.buyer?.fullName || '' },
      { label: 'Seller', value: (r) => r.seller?.fullName || '' },
      { label: 'Total Amount (INR)', key: 'totalAmount' },
      { label: 'Savings (INR)', key: 'discountSavings' },
      { label: 'Status', key: 'status' },
      { label: 'Pickup Location', key: 'pickupLocation' },
      { label: 'Payment Method', key: 'paymentMethod' },
      { label: 'Created At', value: (r) => new Date(r.createdAt).toISOString() },
    ]);
  } else if (type === 'activity-logs') {
    const rows = await ActivityLog.find().populate('actor', 'fullName email').sort({ createdAt: -1 }).limit(500).lean();
    csvContent = toCsv(rows, [
      { label: 'Action', key: 'action' },
      { label: 'Actor', value: (r) => r.actor?.fullName || 'System' },
      { label: 'Role', key: 'actorRole' },
      { label: 'Entity Type', key: 'entityType' },
      { label: 'Description', key: 'description' },
      { label: 'Timestamp', value: (r) => new Date(r.createdAt).toISOString() },
    ]);
  } else {
    throw new ApiError(400, 'Unsupported CSV export type. Use users, products, orders, or activity-logs.');
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(csvContent);
});
