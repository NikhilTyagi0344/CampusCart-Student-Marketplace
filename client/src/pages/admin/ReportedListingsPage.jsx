import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, EyeOff, ShieldAlert, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../layouts/AdminLayout';
import Button from '../../components/common/Button';
import { StatusBadge } from '../../components/common/Badge';
import RatingStars from '../../components/common/RatingStars';
import api from '../../services/api';
import { formatRelativeTime } from '../../utils/formatters';

export default function ReportedListingsPage() {
  const [tab, setTab] = useState('reports');
  const [reports, setReports] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadModerationData = () => {
    setLoading(true);
    Promise.all([
      api.get('/admin/reports'),
      api.get('/admin/reviews'),
      api.get('/admin/activity-logs?limit=80'),
    ])
      .then(([repRes, revRes, logRes]) => {
        setReports(repRes.data.reports || []);
        setReviews(revRes.data.reviews || []);
        setLogs(logRes.data.logs || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadModerationData();
  }, []);

  const handleResolveReport = async (id, status, takeAction = false) => {
    try {
      await api.patch(`/admin/reports/${id}`, {
        status,
        takeAction,
        adminNotes: takeAction ? 'Flagged target disabled by admin' : 'Reviewed by admin',
      });
      toast.success(`Report marked ${status}`);
      loadModerationData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resolve report');
    }
  };

  const handleModerateReview = async (id, isHidden) => {
    try {
      await api.patch(`/admin/reviews/${id}/moderate`, { isHidden });
      toast.success(isHidden ? 'Review hidden' : 'Review restored');
      loadModerationData();
    } catch {
      toast.error('Review moderation failed');
    }
  };

  return (
    <AdminLayout
      title="Reported Listings, Review Moderation & Activity Logs"
      subtitle="Investigate flagged student reports, moderate reviews, and inspect platform audit logs."
      actions={
        <a href="/api/admin/export/activity-logs">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4" />
            Export Logs CSV
          </Button>
        </a>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'reports'
              ? 'bg-brand-primary text-white'
              : 'border border-brand-border bg-white text-brand-navy dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          Reported Items ({reports.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reviews')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'reviews'
              ? 'bg-brand-primary text-white'
              : 'border border-brand-border bg-white text-brand-navy dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          Moderate Reviews ({reviews.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('logs')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'logs'
              ? 'bg-brand-primary text-white'
              : 'border border-brand-border bg-white text-brand-navy dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          Activity Logs ({logs.length})
        </button>
      </div>

      {loading ? (
        <div className="cc-card h-64 animate-pulse" />
      ) : tab === 'reports' ? (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="cc-card p-8 text-center text-sm text-brand-muted">
              No reports in the moderation queue.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep._id}
                className="cc-card flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {rep.targetType.toUpperCase()}
                    </span>
                    <StatusBadge status={rep.status} />
                    <span className="text-xs text-brand-muted">
                      {formatRelativeTime(rep.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 font-heading text-base font-bold text-brand-navy dark:text-white">
                    {rep.reason}
                  </p>
                  {rep.product && (
                    <Link
                      to={`/products/${rep.product._id}`}
                      className="text-xs font-semibold text-brand-primary hover:underline"
                    >
                      Target Listing: {rep.product.title}
                    </Link>
                  )}
                  <p className="mt-1 text-xs text-brand-muted">
                    Reported by: {rep.reporter?.fullName} • {rep.details || 'No additional notes'}
                  </p>
                </div>

                {rep.status === 'Pending' && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleResolveReport(rep._id, 'Resolved', true)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Take Action & Resolve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleResolveReport(rep._id, 'Dismissed', false)}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Dismiss
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : tab === 'reviews' ? (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev._id}
              className="cc-card flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <RatingStars rating={rev.rating} />
                  {rev.isReported && (
                    <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                      Reported
                    </span>
                  )}
                  {rev.isHidden && (
                    <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-bold text-brand-navy dark:text-white">
                  {rev.comment}
                </p>
                <p className="text-xs text-brand-muted">
                  By {rev.reviewer?.fullName} on {rev.product?.title}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleModerateReview(rev._id, !rev.isHidden)}
              >
                <EyeOff className="h-3.5 w-3.5" />
                {rev.isHidden ? 'Restore Review' : 'Hide Review'}
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="cc-card overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {logs.map((log) => (
              <div key={log._id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs">
                <div>
                  <span className="mr-2 rounded bg-emerald-50 px-2 py-0.5 font-bold text-brand-dark">
                    {log.action}
                  </span>
                  <span className="text-brand-navy dark:text-slate-200">{log.description}</span>
                </div>
                <span className="text-brand-muted">{formatRelativeTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
