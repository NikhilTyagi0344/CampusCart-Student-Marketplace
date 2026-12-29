import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Report from '../models/Report.js';

/**
 * Computes real-time marketplace analytics directly from MongoDB collections
 * to power Recharts visualizations on the Admin Analytics Dashboard.
 */
export async function getAdminAnalyticsData() {
  const [
    totalStudents,
    totalProducts,
    activeProducts,
    soldProducts,
    totalOrders,
    completedOrders,
    pendingReports,
    transactionAgg,
    categoryDistribution,
    orderStatusDistribution,
    popularProducts,
    monthlyOrdersAgg,
    monthlyUsersAgg,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Product.countDocuments(),
    Product.countDocuments({ status: 'available', approvalStatus: 'approved' }),
    Product.countDocuments({ status: 'sold' }),
    Order.countDocuments(),
    Order.countDocuments({ status: 'Completed' }),
    Report.countDocuments({ status: 'Pending' }),
    Order.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: null, totalValue: { $sum: '$totalAmount' } } },
    ]),
    Product.aggregate([
      {
        $group: {
          _id: '$categoryName',
          listings: { $sum: 1 },
          totalViews: { $sum: '$viewCount' },
          avgPrice: { $avg: '$sellingPrice' },
        },
      },
      { $sort: { listings: -1 } },
    ]),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$totalAmount' } } },
    ]),
    Product.find()
      .select('title categoryName sellingPrice viewCount wishlistCount status')
      .sort({ viewCount: -1 })
      .limit(8)
      .lean(),
    Order.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          ordersCount: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [{ $eq: ['$status', 'Completed'] }, '$totalAmount', 0],
            },
          },
          gmv: { $sum: '$totalAmount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    User.aggregate([
      { $match: { role: 'student' } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          registrations: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Format last 6 months consistently even if certain months have zero rows
  const now = new Date();
  const orderMap = new Map(
    monthlyOrdersAgg.map((m) => [`${m._id.year}-${m._id.month}`, m])
  );
  const userMap = new Map(
    monthlyUsersAgg.map((m) => [`${m._id.year}-${m._id.month}`, m])
  );

  const monthlySalesChart = [];
  const registrationTrends = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`;
    const ord = orderMap.get(key);
    const usr = userMap.get(key);

    monthlySalesChart.push({
      month: label,
      revenue: ord?.revenue || 0,
      gmv: ord?.gmv || 0,
      orders: ord?.ordersCount || 0,
    });
    registrationTrends.push({
      month: label,
      students: usr?.registrations || 0,
    });
  }

  return {
    kpis: {
      totalStudents,
      totalProducts,
      activeProducts,
      soldProducts,
      totalOrders,
      completedTransactions: completedOrders,
      transactionValue: transactionAgg[0]?.totalValue || 0,
      pendingReports,
    },
    monthlySalesChart,
    categoryDistribution: categoryDistribution.map((c) => ({
      name: c._id || 'Others',
      listings: c.listings,
      views: c.totalViews,
      avgPrice: Math.round(c.avgPrice || 0),
    })),
    registrationTrends,
    orderStatusDistribution: orderStatusDistribution.map((o) => ({
      status: o._id,
      count: o.count,
      value: o.value,
    })),
    popularProducts,
    topPerformingCategories: categoryDistribution.slice(0, 6).map((c) => ({
      name: c._id || 'Others',
      listings: c.listings,
      views: c.totalViews,
    })),
  };
}
