import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Offer from '../models/Offer.js';
import Wishlist from '../models/Wishlist.js';
import Conversation from '../models/Conversation.js';
import ActivityLog from '../models/ActivityLog.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/dashboard/student
 * Aggregates personalized student dashboard metrics, monthly sales charts,
 * listing view performance, recent activity, and recently viewed items.
 */
export const getStudentDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [
    activeListings,
    productsSold,
    totalPurchases,
    completedSalesOrders,
    pendingOffers,
    wishlist,
    conversations,
    topListings,
    recentActivity,
  ] = await Promise.all([
    Product.countDocuments({ seller: userId, status: 'available' }),
    Product.countDocuments({ seller: userId, status: 'sold' }),
    Order.countDocuments({ buyer: userId, status: { $ne: 'Cancelled' } }),
    Order.find({ seller: userId, status: 'Completed' }).select('totalAmount completedAt createdAt').lean(),
    Offer.countDocuments({
      $or: [
        { seller: userId, status: 'Pending' },
        { buyer: userId, status: 'Countered' },
      ],
    }),
    Wishlist.findOne({ user: userId }).select('items').lean(),
    Conversation.find({ participants: userId }).select('unreadCounts').lean(),
    Product.find({ seller: userId })
      .select('title sellingPrice viewCount wishlistCount status images createdAt')
      .sort({ viewCount: -1 })
      .limit(6)
      .lean(),
    ActivityLog.find({ actor: userId }).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const totalSalesValue = completedSalesOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const wishlistCount = wishlist?.items?.length || 0;
  const unreadMessages = conversations.reduce(
    (sum, c) => sum + (c.unreadCounts?.[userId.toString()] || 0),
    0
  );

  // Build 6-month sales series from MongoDB completed seller orders
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  const salesSeries = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`;
    const monthRevenue = completedSalesOrders
      .filter((o) => {
        const dt = new Date(o.completedAt || o.createdAt);
        return dt.getMonth() === d.getMonth() && dt.getFullYear() === d.getFullYear();
      })
      .reduce((sum, o) => sum + o.totalAmount, 0);
    salesSeries.push({ month: label, revenue: monthRevenue });
  }

  // Hydrate recently viewed items for dashboard quick return
  let recentlyViewed = [];
  if (req.user.recentlyViewed?.length) {
    const ids = req.user.recentlyViewed.map((rv) => rv.product).slice(0, 4);
    const docs = await Product.find({ _id: { $in: ids }, approvalStatus: 'approved' })
      .populate('category', 'name slug')
      .lean();
    const map = new Map(docs.map((d) => [d._id.toString(), d]));
    recentlyViewed = ids.map((id) => map.get(id.toString())).filter(Boolean);
  }

  res.json({
    success: true,
    cards: {
      activeListings,
      productsSold,
      totalPurchases,
      totalSalesValue,
      pendingOffers,
      wishlistCount,
      unreadMessages,
    },
    salesGraph: salesSeries,
    listingPerformance: topListings,
    recentActivity,
    recentlyViewed,
  });
});
