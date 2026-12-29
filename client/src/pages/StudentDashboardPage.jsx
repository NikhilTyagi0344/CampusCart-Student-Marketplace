import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  Heart,
  MessageSquare,
  Package,
  PlusCircle,
  ShoppingBag,
  Tag,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import { DashboardSkeleton } from '../components/common/Skeletons';
import Button from '../components/common/Button';
import { StatusBadge } from '../components/common/Badge';
import ProductCard from '../components/products/ProductCard';
import api from '../services/api';
import useThemeStore from '../store/useThemeStore';
import { getChartTooltipStyle } from '../utils/chartTheme';
import { formatINR, formatRelativeTime } from '../utils/formatters';

export default function StudentDashboardPage() {
  const theme = useThemeStore((s) => s.theme);
  const tooltipStyle = getChartTooltipStyle(theme);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/student')
      .then((res) => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const cards = data?.cards || {};

  const kpiItems = [
    {
      label: 'Active Listings',
      value: cards.activeListings ?? 0,
      icon: Package,
      color: 'text-brand-primary bg-emerald-50 dark:bg-emerald-950/60',
      to: '/dashboard/listings',
    },
    {
      label: 'Products Sold',
      value: cards.productsSold ?? 0,
      icon: TrendingUp,
      color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60',
      to: '/dashboard/sales',
    },
    {
      label: 'Total Purchases',
      value: cards.totalPurchases ?? 0,
      icon: ShoppingBag,
      color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60',
      to: '/dashboard/purchases',
    },
    {
      label: 'Total Sales Value',
      value: formatINR(cards.totalSalesValue ?? 0),
      icon: TrendingUp,
      color: 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/80',
      to: '/dashboard/sales',
    },
    {
      label: 'Pending Offers',
      value: cards.pendingOffers ?? 0,
      icon: Tag,
      color: 'text-brand-accent bg-orange-50 dark:bg-orange-950/60',
      to: '/offers',
    },
    {
      label: 'Wishlist Count',
      value: cards.wishlistCount ?? 0,
      icon: Heart,
      color: 'text-red-500 bg-red-50 dark:bg-red-950/60',
      to: '/wishlist',
    },
    {
      label: 'Unread Messages',
      value: cards.unreadMessages ?? 0,
      icon: MessageSquare,
      color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/60',
      to: '/messages',
    },
  ];

  return (
    <DashboardLayout
      title="Student Dashboard"
      subtitle="Overview of your listings, sales revenue, offers, and recent campus activity."
      actions={
        <div className="flex gap-2">
          <Link to="/sell">
            <Button variant="primary">
              <PlusCircle className="h-4 w-4" />
              Sell an Item
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="outline">Explore Deals</Button>
          </Link>
        </div>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          {/* 7 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpiItems.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="cc-card flex items-center justify-between p-4 hover:-translate-y-0.5 hover:shadow-card-hover"
              >
                <div>
                  <p className="text-xs font-semibold text-brand-muted dark:text-slate-400">
                    {item.label}
                  </p>
                  <p className="mt-1.5 font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
                    {item.value}
                  </p>
                </div>
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}
                >
                  <item.icon className="h-5 w-5" />
                </div>
              </Link>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Sales Graph */}
            <div className="cc-card p-6 lg:col-span-7">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Monthly Sales Revenue (₹)
              </h2>
              <p className="text-xs text-brand-muted">Completed peer-to-peer sales over 6 months</p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.salesGraph || []}>
                    <defs>
                      <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => formatINR(val)} contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#059669"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#salesFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="cc-card p-6 lg:col-span-5">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Recent Activity
              </h2>
              <div className="mt-4 space-y-3">
                {(data?.recentActivity || []).length === 0 ? (
                  <p className="text-sm text-brand-muted">No recent account activity yet.</p>
                ) : (
                  data.recentActivity.map((act) => (
                    <div
                      key={act._id}
                      className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                    >
                      <p className="font-semibold text-brand-navy dark:text-slate-100">
                        {act.description}
                      </p>
                      <p className="mt-1 text-[11px] text-brand-muted">
                        {formatRelativeTime(act.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Listing Performance */}
          <div className="cc-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Listing View Performance
              </h2>
              <Link
                to="/dashboard/listings"
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Manage All Listings
              </Link>
            </div>
            {(data?.listingPerformance || []).length === 0 ? (
              <p className="text-sm text-brand-muted">
                You haven&apos;t posted any listings yet. Click &ldquo;Sell an Item&rdquo; to begin!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 text-xs uppercase text-brand-muted dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 pr-4">Product</th>
                      <th className="py-2.5 pr-4">Price</th>
                      <th className="py-2.5 pr-4">Views</th>
                      <th className="py-2.5 pr-4">Saves</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.listingPerformance.map((item) => (
                      <tr key={item._id}>
                        <td className="py-3 pr-4 font-semibold text-brand-navy dark:text-white">
                          <Link to={`/products/${item._id}`} className="hover:text-brand-primary">
                            {item.title}
                          </Link>
                        </td>
                        <td className="py-3 pr-4 font-bold text-brand-primary">
                          {formatINR(item.sellingPrice)}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex items-center gap-1 text-xs">
                            <Eye className="h-3.5 w-3.5 text-brand-muted" />
                            {item.viewCount}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs">{item.wishlistCount}</td>
                        <td className="py-3">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recently Viewed */}
          {data?.recentlyViewed?.length > 0 && (
            <div>
              <h2 className="mb-4 font-heading text-lg font-extrabold text-brand-navy dark:text-white">
                Recently Viewed Products
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {data.recentlyViewed.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
