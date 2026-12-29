import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, MessageSquare, PackageCheck } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import Button from '../components/common/Button';
import api from '../services/api';
import { formatINR } from '../utils/formatters';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.orders?.[0] || null);
  const [loading, setLoading] = useState(!order);

  useEffect(() => {
    if (!order) {
      api
        .get(`/orders/${id}`)
        .then((res) => {
          setOrder(res.data.order);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id, order]);

  return (
    <MainLayout>
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        {loading ? (
          <div className="cc-card h-72 animate-pulse" />
        ) : !order ? (
          <div className="cc-card p-8 text-center">
            <p className="text-sm text-brand-muted">Order details unavailable.</p>
          </div>
        ) : (
          <div className="cc-card p-6 text-center sm:p-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-brand-primary dark:bg-emerald-950">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <h1 className="mt-4 font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl dark:text-white">
              Order Reserved Successfully!
            </h1>
            <p className="mt-2 text-sm text-brand-muted dark:text-slate-400">
              Order Number:{' '}
              <span className="font-heading font-bold text-brand-primary">{order.orderNumber}</span>
            </p>

            <div className="mt-6 rounded-2xl bg-slate-50 p-5 text-left text-sm dark:bg-slate-800/60">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
                <div>
                  <p className="font-bold text-brand-navy dark:text-white">
                    {order.pickupLocation}
                  </p>
                  <p className="text-xs text-brand-muted">{order.pickupSlot}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                <span className="text-xs text-brand-muted">{order.paymentMethod}</span>
                <span className="font-heading text-lg font-extrabold text-brand-primary">
                  {formatINR(order.totalAmount)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to={`/orders/${order._id}`}>
                <Button variant="primary">
                  <PackageCheck className="h-4 w-4" />
                  Track Order Details
                </Button>
              </Link>
              <Link to="/messages">
                <Button variant="outline">
                  <MessageSquare className="h-4 w-4" />
                  Message Seller
                </Button>
              </Link>
              <Link to="/explore">
                <Button variant="ghost">Continue Shopping</Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
