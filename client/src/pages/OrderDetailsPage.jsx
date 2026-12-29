import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  PackageCheck,
  Star,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/common/Button';
import { StatusBadge } from '../components/common/Badge';
import RatingStars from '../components/common/RatingStars';
import api from '../services/api';
import useAuthStore from '../store/useAuthStore';
import { formatDate, formatINR, formatTime, getAssetUrl } from '../utils/formatters';

const LIFECYCLE_STEPS = ['Pending', 'Accepted', 'Ready for Pickup', 'Completed'];

export default function OrderDetailsPage() {
  const { id } = useParams();
  const user = useAuthStore((s) => s.user);
  const [order, setOrder] = useState(null);
  const [canReview, setCanReview] = useState(false);
  const [existingReview, setExistingReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [updating, setUpdating] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const fetchOrder = useCallback(() => {
    setLoading(true);
    api
      .get(`/orders/${id}`)
      .then((res) => {
        setOrder(res.data.order);
        setCanReview(Boolean(res.data.canReview));
        setExistingReview(res.data.existingReview || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleStatusChange = async (nextStatus, note = '') => {
    setUpdating(true);
    try {
      await api.patch(`/orders/${id}/status`, {
        status: nextStatus,
        note,
        cancellationReason: nextStatus === 'Cancelled' ? cancelReason : '',
      });
      toast.success(`Order status updated to ${nextStatus}`);
      setCancelOpen(false);
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    } finally {
      setUpdating(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewSubmitting(true);
    try {
      await api.post('/reviews', {
        orderId: order._id,
        productId: order.items[0]?.product?._id || order.items[0]?.product,
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      toast.success('Verified review published!');
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Order Details">
        <div className="cc-card h-80 animate-pulse" />
      </DashboardLayout>
    );
  }

  if (!order) {
    return (
      <DashboardLayout title="Order Not Found">
        <div className="cc-card p-8 text-center text-sm text-brand-muted">
          Order could not be loaded or you lack access permissions.
        </div>
      </DashboardLayout>
    );
  }

  const isBuyer = user?._id === order.buyer?._id;
  const isSeller = user?._id === order.seller?._id;
  const currentStepIdx = LIFECYCLE_STEPS.indexOf(order.status);

  return (
    <DashboardLayout
      title={`Order ${order.orderNumber}`}
      subtitle={`Placed on ${formatDate(order.createdAt)} • ${order.paymentMethod}`}
      actions={<StatusBadge status={order.status} />}
    >
      <div className="space-y-6">
        {/* Progress Stepper */}
        {order.status !== 'Cancelled' ? (
          <div className="cc-card p-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {LIFECYCLE_STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div key={step} className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        done
                          ? 'bg-brand-primary text-white'
                          : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                      }`}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                    </div>
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          done ? 'text-brand-navy dark:text-white' : 'text-brand-muted'
                        }`}
                      >
                        {step}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <strong>Order Cancelled:</strong> {order.cancellationReason || 'No reason provided.'}
          </div>
        )}

        {/* Order Items & Counterpart Info */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="cc-card p-6">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Order Items
              </h2>
              <div className="mt-4 space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
                {order.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-4 pt-4 first:pt-0">
                    <div className="flex items-center gap-3">
                      <img
                        src={getAssetUrl(item.imageSnapshot)}
                        alt={item.titleSnapshot}
                        className="h-16 w-20 rounded-xl object-cover"
                      />
                      <div>
                        <Link
                          to={`/products/${item.product?._id || item.product}`}
                          className="font-heading text-sm font-bold text-brand-navy hover:text-brand-primary dark:text-white"
                        >
                          {item.titleSnapshot}
                        </Link>
                        <p className="text-xs text-brand-muted">
                          Original MRP: {formatINR(item.originalPrice)}
                        </p>
                      </div>
                    </div>
                    <span className="font-heading text-base font-extrabold text-brand-primary">
                      {formatINR(item.unitPrice)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="text-sm font-bold text-brand-navy dark:text-white">
                  Total Meetup Amount
                </span>
                <span className="font-heading text-xl font-extrabold text-brand-primary">
                  {formatINR(order.totalAmount)}
                </span>
              </div>
            </div>

            {/* Action Panel */}
            {!['Completed', 'Cancelled'].includes(order.status) && (
              <div className="cc-card flex flex-wrap items-center justify-between gap-3 p-5">
                <div className="flex flex-wrap gap-2">
                  {isSeller && order.status === 'Pending' && (
                    <Button
                      variant="primary"
                      loading={updating}
                      onClick={() => handleStatusChange('Accepted')}
                    >
                      Accept Order
                    </Button>
                  )}
                  {isSeller && order.status === 'Accepted' && (
                    <Button
                      variant="secondary"
                      loading={updating}
                      onClick={() => handleStatusChange('Ready for Pickup')}
                    >
                      <PackageCheck className="h-4 w-4" />
                      Mark Ready for Pickup
                    </Button>
                  )}
                  {isSeller && ['Accepted', 'Ready for Pickup'].includes(order.status) && (
                    <Button
                      variant="primary"
                      loading={updating}
                      onClick={() => handleStatusChange('Completed')}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Completed
                    </Button>
                  )}
                </div>

                {(isBuyer || isSeller) && (
                  <Button
                    variant="outline"
                    onClick={() => setCancelOpen(true)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel Order
                  </Button>
                )}
              </div>
            )}

            {/* Verified Purchase Review Form */}
            {canReview && (
              <div className="cc-card p-6">
                <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-brand-navy dark:text-white">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  Rate & Review Seller
                </h2>
                <p className="mt-1 text-xs text-brand-muted">
                  Share your experience with {order.seller?.fullName} to help fellow campus students.
                </p>
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                  <div>
                    <label className="cc-label">Star Rating</label>
                    <RatingStars rating={rating} interactive onChange={setRating} size="lg" />
                  </div>
                  <div>
                    <label className="cc-label" htmlFor="rev-title">
                      Headline (Optional)
                    </label>
                    <input
                      id="rev-title"
                      type="text"
                      placeholder="e.g. Prompt meetup and spotless condition"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      className="cc-input"
                    />
                  </div>
                  <div>
                    <label className="cc-label" htmlFor="rev-comment">
                      Written Review *
                    </label>
                    <textarea
                      id="rev-comment"
                      rows={3}
                      required
                      minLength={5}
                      placeholder="How was the item condition and pickup experience?"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="cc-input"
                    />
                  </div>
                  <Button type="submit" variant="primary" loading={reviewSubmitting}>
                    Submit Verified Review
                  </Button>
                </form>
              </div>
            )}

            {existingReview && (
              <div className="cc-card p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-sm font-bold text-brand-navy dark:text-white">
                    Your Verified Review
                  </h3>
                  <RatingStars rating={existingReview.rating} />
                </div>
                <p className="mt-2 text-sm text-brand-muted dark:text-slate-300">
                  {existingReview.comment}
                </p>
              </div>
            )}
          </div>

          {/* Right: Meetup & Timeline */}
          <div className="space-y-6 lg:col-span-4">
            <div className="cc-card space-y-3 p-5 text-sm">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Campus Meetup Info
              </h2>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
                <div>
                  <p className="font-semibold text-brand-navy dark:text-white">
                    {order.pickupLocation}
                  </p>
                  <p className="text-xs text-brand-muted">{order.pickupSlot}</p>
                </div>
              </div>
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="text-xs font-semibold text-brand-muted">
                  {isBuyer ? 'Seller' : 'Buyer'}
                </p>
                <p className="font-bold text-brand-navy dark:text-white">
                  {isBuyer ? order.seller?.fullName : order.buyer?.fullName}
                </p>
                <p className="text-xs text-brand-muted">
                  {isBuyer
                    ? `${order.seller?.branch} • ${order.seller?.academicYear}`
                    : `${order.buyer?.branch} • ${order.buyer?.rollNumber}`}
                </p>
                <Link to="/messages" className="mt-3 inline-block">
                  <Button variant="outline" size="sm">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Open Messages
                  </Button>
                </Link>
              </div>
            </div>

            <div className="cc-card p-5">
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Status Timeline
              </h2>
              <div className="mt-3 space-y-3">
                {order.statusHistory?.map((entry, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-primary" />
                    <div>
                      <p className="font-bold text-brand-navy dark:text-white">{entry.status}</p>
                      <p className="text-brand-muted">{entry.note}</p>
                      <p className="text-[10px] text-slate-400">
                        {formatDate(entry.updatedAt)} {formatTime(entry.updatedAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {cancelOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-order-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-brand-border bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h3 id="cancel-order-title" className="font-heading text-lg font-bold text-brand-navy dark:text-white">
              Cancel Pickup Order
            </h3>
            <p className="mt-1 text-xs text-brand-muted">
              Cancelling restores this item back to Available on CampusCart so other students can buy it.
            </p>
            <div className="mt-4">
              <label className="cc-label" htmlFor="cancel-reason">
                Reason for Cancellation (Optional)
              </label>
              <input
                id="cancel-reason"
                type="text"
                placeholder="e.g. Schedule conflict for campus pickup"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="cc-input"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCancelOpen(false)} disabled={updating}>
                Keep Order
              </Button>
              <Button
                variant="danger"
                loading={updating}
                onClick={() => handleStatusChange('Cancelled', cancelReason)}
              >
                Confirm Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
