import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Eye, PackageCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import { StatusBadge } from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import api from '../services/api';
import { formatDate, formatINR, getAssetUrl } from '../utils/formatters';

export default function MySalesPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadSales = useCallback(() => {
    setLoading(true);
    api
      .get('/orders/sales', { params: { status: statusFilter } })
      .then((res) => {
        setOrders(res.data.orders || []);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Failed to load sales orders');
        setLoading(false);
      });
  }, [statusFilter]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  const handleQuickAction = async (orderId, nextStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      toast.success(`Order updated to ${nextStatus}`);
      loadSales();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update order');
    }
  };

  return (
    <DashboardLayout
      title="My Sales"
      subtitle="Accept buyer orders, mark pickups ready, and complete campus handoffs."
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {['all', 'Pending', 'Accepted', 'Ready for Pickup', 'Completed', 'Cancelled'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              statusFilter === st
                ? 'bg-brand-primary text-white'
                : 'border border-brand-border bg-white text-brand-navy dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {st === 'all' ? 'All Sales' : st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="cc-card h-28 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          variant="orders"
          title="No incoming sales orders yet"
          description="When students reserve your listings, they appear here for campus pickup confirmation."
          actionLabel="Manage My Listings"
          actionTo="/dashboard/listings"
        />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord._id} className="cc-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="font-heading text-sm font-extrabold text-brand-navy dark:text-white">
                    {ord.orderNumber}
                  </span>
                  <StatusBadge status={ord.status} />
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-brand-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDate(ord.createdAt)}
                </span>
              </div>

              <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-center gap-3">
                  <img
                    src={getAssetUrl(ord.items?.[0]?.imageSnapshot)}
                    alt={ord.items?.[0]?.titleSnapshot}
                    className="h-16 w-20 rounded-xl object-cover"
                  />
                  <div>
                    <p className="font-heading text-base font-bold text-brand-navy dark:text-white">
                      {ord.items?.[0]?.titleSnapshot}
                    </p>
                    <p className="text-xs text-brand-muted">
                      Buyer: {ord.buyer?.fullName} ({ord.buyer?.rollNumber}) • {ord.pickupLocation}
                    </p>
                    <p className="mt-1 font-heading text-base font-extrabold text-brand-primary">
                      {formatINR(ord.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ord.status === 'Pending' && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleQuickAction(ord._id, 'Accepted')}
                    >
                      Accept Order
                    </Button>
                  )}
                  {ord.status === 'Accepted' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleQuickAction(ord._id, 'Ready for Pickup')}
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      Ready for Pickup
                    </Button>
                  )}
                  {(ord.status === 'Accepted' || ord.status === 'Ready for Pickup') && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleQuickAction(ord._id, 'Completed')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Complete Handoff
                    </Button>
                  )}
                  <Link to={`/orders/${ord._id}`}>
                    <Button size="sm" variant="outline">
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
