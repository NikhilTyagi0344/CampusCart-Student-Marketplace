import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Eye, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import { StatusBadge } from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import api from '../services/api';
import { formatDate, formatINR, getAssetUrl } from '../utils/formatters';

export default function MyPurchasesPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/orders/purchases', { params: { status: statusFilter } })
      .then((res) => {
        setOrders(res.data.orders || []);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Failed to load purchase history');
        setLoading(false);
      });
  }, [statusFilter]);

  return (
    <DashboardLayout
      title="My Purchases"
      subtitle="Track campus pickup orders, seller confirmations, and completed items."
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
            {st === 'all' ? 'All Orders' : st}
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
          title="No purchase orders found"
          description="Browse affordable books, calculators, and electronics around campus."
          actionLabel="Explore Marketplace"
          actionTo="/explore"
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

              <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <img
                    src={getAssetUrl(ord.items?.[0]?.imageSnapshot)}
                    alt={ord.items?.[0]?.titleSnapshot}
                    className="h-16 w-20 rounded-xl object-cover"
                  />
                  <div>
                    <p className="font-heading text-base font-bold text-brand-navy dark:text-white">
                      {ord.items?.[0]?.titleSnapshot}
                      {ord.items?.length > 1 ? ` +${ord.items.length - 1} more` : ''}
                    </p>
                    <p className="text-xs text-brand-muted">
                      Seller: {ord.seller?.fullName} •{' '}
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-brand-primary" />
                        {ord.pickupLocation}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <p className="font-heading text-lg font-extrabold text-brand-primary">
                      {formatINR(ord.totalAmount)}
                    </p>
                    <p className="text-[11px] text-brand-muted">{ord.paymentMethod}</p>
                  </div>
                  <Link to={`/orders/${ord._id}`}>
                    <Button variant="outline" size="sm">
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
