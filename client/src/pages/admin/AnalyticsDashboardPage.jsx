import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AdminLayout from '../../layouts/AdminLayout';
import { DashboardSkeleton } from '../../components/common/Skeletons';
import api from '../../services/api';
import useThemeStore from '../../store/useThemeStore';
import { getChartTooltipStyle } from '../../utils/chartTheme';
import { formatINR } from '../../utils/formatters';

const CHART_COLORS = ['#059669', '#F97316', '#2563EB', '#7C3AED', '#0D9488', '#EF4444'];

export default function AnalyticsDashboardPage() {
  const theme = useThemeStore((s) => s.theme);
  const tooltipStyle = getChartTooltipStyle(theme);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <AdminLayout
      title="Analytics Dashboard"
      subtitle="Interactive Recharts visualizations computed live from MongoDB collections."
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Monthly Sales & GMV Trends */}
            <div className="cc-card p-6">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Monthly Sales Revenue & GMV Trends
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.monthlySalesChart || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => formatINR(val)} contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="gmv"
                      name="Total Order GMV"
                      stroke="#F97316"
                      fill="#FFEDD5"
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Completed Sales"
                      stroke="#059669"
                      fill="#D1FAE5"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Student Registration Trends */}
            <div className="cc-card p-6">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Student Registration Trends
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data?.registrationTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="students"
                      name="New Students"
                      stroke="#059669"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#059669' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Distribution */}
            <div className="cc-card p-6">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Top Performing Categories (Listings & Views)
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.topPerformingCategories || []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="views" name="Total Views" fill="#059669" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Order Status Distribution */}
            <div className="cc-card p-6">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Order Status Distribution
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.orderStatusDistribution || []}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="46%"
                      outerRadius={76}
                      innerRadius={38}
                      paddingAngle={3}
                    >
                      {(data?.orderStatusDistribution || []).map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Most Popular Products Table */}
          <div className="cc-card p-6">
            <h2 className="mb-4 font-heading text-base font-bold text-brand-navy dark:text-white">
              Most Popular Campus Listings
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs uppercase text-brand-muted dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-4">Product</th>
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4">Price</th>
                    <th className="py-2.5 pr-4">Views</th>
                    <th className="py-2.5">Wishlist Saves</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(data?.popularProducts || []).map((p) => (
                    <tr key={p._id}>
                      <td className="py-2.5 pr-4 font-bold text-brand-navy dark:text-white">
                        {p.title}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-brand-muted">{p.categoryName}</td>
                      <td className="py-2.5 pr-4 font-semibold text-brand-primary">
                        {formatINR(p.sellingPrice)}
                      </td>
                      <td className="py-2.5 pr-4 font-semibold">{p.viewCount}</td>
                      <td className="py-2.5">{p.wishlistCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
