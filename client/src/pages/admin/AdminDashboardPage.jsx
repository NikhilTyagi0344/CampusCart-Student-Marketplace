import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AdminLayout from '../../layouts/AdminLayout';
import { DashboardSkeleton } from '../../components/common/Skeletons';
import Button from '../../components/common/Button';
import api from '../../services/api';
import useThemeStore from '../../store/useThemeStore';
import { getChartTooltipStyle } from '../../utils/chartTheme';
import { formatINR, formatRelativeTime } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const theme = useThemeStore((s) => s.theme);
  const tooltipStyle = getChartTooltipStyle(theme);
  const [analytics, setAnalytics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/admin/analytics'), api.get('/admin/activity-logs?limit=8')])
      .then(([anaRes, logRes]) => {
        setAnalytics(anaRes.data);
        setLogs(logRes.data.logs || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const kpis = analytics?.kpis || {};

  const kpiCards = [
    { label: 'Total Students', value: kpis.totalStudents ?? 0, icon: Users, to: '/admin/users' },
    { label: 'Total Listings', value: kpis.totalProducts ?? 0, icon: Package, to: '/admin/products' },
    { label: 'Active Products', value: kpis.activeProducts ?? 0, icon: Package, to: '/admin/products' },
    { label: 'Sold Products', value: kpis.soldProducts ?? 0, icon: CheckCircle2, to: '/admin/products' },
    { label: 'Total Orders', value: kpis.totalOrders ?? 0, icon: ShoppingBag, to: '/admin/orders' },
    {
      label: 'Completed Orders',
      value: kpis.completedTransactions ?? 0,
      icon: CheckCircle2,
      to: '/admin/orders',
    },
    {
      label: 'Transaction Value',
      value: formatINR(kpis.transactionValue ?? 0),
      icon: IndianRupee,
      to: '/admin/analytics',
    },
    {
      label: 'Pending Reports',
      value: kpis.pendingReports ?? 0,
      icon: AlertTriangle,
      to: '/admin/reports',
    },
  ];

  return (
    <AdminLayout
      title="Administrator Dashboard"
      subtitle="CampusCart marketplace oversight, moderation queues, and live MongoDB metrics."
      actions={
        <div className="flex flex-wrap gap-2">
          <a href="/api/admin/export/orders" className="inline-block">
            <Button variant="outline" size="sm">
              <Download className="h-3.5 w-3.5" />
              Export Orders CSV
            </Button>
          </a>
          <a href="/api/admin/export/products" className="inline-block">
            <Button variant="outline" size="sm">
              <Download className="h-3.5 w-3.5" />
              Export Products CSV
            </Button>
          </a>
        </div>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpiCards.map((c) => (
              <Link
                key={c.label}
                to={c.to}
                className="cc-card flex items-center justify-between p-4 hover:shadow-card-hover"
              >
                <div>
                  <p className="text-xs font-semibold text-brand-muted">{c.label}</p>
                  <p className="mt-1.5 font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
                    {c.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-brand-primary dark:bg-emerald-950/60">
                  <c.icon className="h-5 w-5" />
                </div>
              </Link>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="cc-card p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                    Monthly Transaction Revenue (₹)
                  </h2>
                  <p className="text-xs text-brand-muted">Completed student-to-student sales</p>
                </div>
                <Link
                  to="/admin/analytics"
                  className="text-xs font-semibold text-brand-primary hover:underline"
                >
                  Full Analytics →
                </Link>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.monthlySalesChart || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => formatINR(val)} contentStyle={tooltipStyle} />
                    <Bar dataKey="revenue" fill="#059669" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="cc-card p-6 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                  Recent Platform Logs
                </h2>
                <Link
                  to="/admin/reports"
                  className="text-xs font-semibold text-brand-primary hover:underline"
                >
                  View All Logs
                </Link>
              </div>
              <div className="space-y-3">
                {logs.map((log) => (
                  <div
                    key={log._id}
                    className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-brand-primary">{log.action}</span>
                      <span className="text-[11px] text-brand-muted">
                        {formatRelativeTime(log.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-brand-navy dark:text-slate-200">{log.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
