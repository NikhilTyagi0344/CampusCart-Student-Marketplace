import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Flag, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import RatingStars from '../components/common/RatingStars';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import api from '../services/api';
import { formatDate } from '../utils/formatters';

export default function ReviewsPage() {
  const [data, setData] = useState({
    receivedReviews: [],
    writtenReviews: [],
    eligibleToReview: [],
  });
  const [loading, setLoading] = useState(true);
  const [editTarget, setEditTarget] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadReviews = () => {
    setLoading(true);
    api
      .get('/reviews/my')
      .then((res) => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    try {
      await api.put(`/reviews/${editTarget._id}`, {
        rating: editRating,
        comment: editComment,
      });
      toast.success('Review updated!');
      setEditTarget(null);
      loadReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update review');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/reviews/${deleteTarget._id}`);
      toast.success('Review deleted.');
      setDeleteTarget(null);
      loadReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete review');
    }
  };

  const handleReportReview = async (reviewId) => {
    try {
      await api.post(`/reviews/${reviewId}/report`, {
        reason: 'Inappropriate Content',
        details: 'Flagged by seller from reviews dashboard.',
      });
      toast.success('Review reported to moderators.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Report failed');
    }
  };

  return (
    <DashboardLayout
      title="Ratings & Reviews"
      subtitle="Verified buyer reviews for completed campus purchases and seller feedback."
    >
      {loading ? (
        <div className="cc-card h-64 animate-pulse" />
      ) : (
        <div className="space-y-8">
          {/* Eligible Completed Purchases */}
          {data.eligibleToReview.length > 0 && (
            <section>
              <h2 className="mb-3 font-heading text-lg font-bold text-brand-navy dark:text-white">
                Completed Orders Awaiting Review ({data.eligibleToReview.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {data.eligibleToReview.map((ord) => (
                  <div
                    key={ord._id}
                    className="cc-card flex items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-brand-navy dark:text-white">
                        {ord.items?.[0]?.titleSnapshot}
                      </p>
                      <p className="text-xs text-brand-muted">
                        Order {ord.orderNumber} • Seller: {ord.seller?.fullName}
                      </p>
                    </div>
                    <Link to={`/orders/${ord._id}`}>
                      <Button size="sm" variant="primary">
                        <Star className="h-3.5 w-3.5" />
                        Write Review
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Received Reviews */}
          <section>
            <h2 className="mb-3 font-heading text-lg font-bold text-brand-navy dark:text-white">
              Reviews Received as Seller ({data.receivedReviews.length})
            </h2>
            {data.receivedReviews.length === 0 ? (
              <p className="text-sm text-brand-muted">No seller reviews received yet.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {data.receivedReviews.map((rev) => (
                  <div key={rev._id} className="cc-card p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-brand-navy dark:text-white">
                          {rev.reviewer?.fullName}
                        </p>
                        <p className="text-xs text-brand-muted">
                          {rev.product?.title} • {formatDate(rev.createdAt)}
                        </p>
                      </div>
                      <RatingStars rating={rev.rating} />
                    </div>
                    <p className="mt-2.5 text-sm text-brand-navy dark:text-slate-200">
                      {rev.comment}
                    </p>
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleReportReview(rev._id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-muted hover:text-red-500"
                      >
                        <Flag className="h-3 w-3" />
                        Report inappropriate review
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Written Reviews */}
          <section>
            <h2 className="mb-3 font-heading text-lg font-bold text-brand-navy dark:text-white">
              Reviews You Wrote ({data.writtenReviews.length})
            </h2>
            {data.writtenReviews.length === 0 ? (
              <p className="text-sm text-brand-muted">You have not written any reviews yet.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {data.writtenReviews.map((rev) => (
                  <div key={rev._id} className="cc-card p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-brand-navy dark:text-white">
                          Seller: {rev.seller?.fullName}
                        </p>
                        <p className="text-xs text-brand-muted">{rev.product?.title}</p>
                      </div>
                      <RatingStars rating={rev.rating} />
                    </div>
                    <p className="mt-2.5 text-sm text-brand-navy dark:text-slate-200">
                      {rev.comment}
                    </p>
                    <div className="mt-3 flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditTarget(rev);
                          setEditRating(rev.rating);
                          setEditComment(rev.comment);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleteTarget(rev)}
                        className="text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-review-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-brand-border bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h3 id="edit-review-title" className="font-heading text-lg font-bold">
              Edit Your Review
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="cc-label">Rating</label>
                <RatingStars rating={editRating} interactive onChange={setEditRating} size="lg" />
              </div>
              <div>
                <label className="cc-label">Comment</label>
                <textarea
                  rows={3}
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  className="cc-input"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditTarget(null)}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveEdit}>
                  Save Review
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Review"
        message="Are you sure you want to remove this review?"
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
