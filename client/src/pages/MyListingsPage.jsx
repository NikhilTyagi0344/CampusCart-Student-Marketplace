import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Edit3, Eye, Heart, PlusCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/common/Button';
import { StatusBadge } from '../components/common/Badge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import api from '../services/api';
import { formatINR, getAssetUrl } from '../utils/formatters';

export default function MyListingsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products/my-listings', {
        params: { status: statusFilter },
      });
      setProducts(data.products || []);
    } catch {
      toast.error('Failed to load your listings');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const handleStatusToggle = async (productId, nextStatus) => {
    try {
      await api.patch(`/products/${productId}/status`, { status: nextStatus });
      toast.success(`Listing marked as ${nextStatus}`);
      loadListings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      toast.success('Listing deleted');
      setDeleteTarget(null);
      loadListings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete this listing');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="My Listings"
      subtitle="Manage active listings, drafts, view metrics, and mark items sold."
      actions={
        <Link to="/sell">
          <Button variant="primary">
            <PlusCircle className="h-4 w-4" />
            New Listing
          </Button>
        </Link>
      }
    >
      {/* Status Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {['all', 'available', 'draft', 'reserved', 'sold'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-4 py-2 text-xs font-bold capitalize transition ${
              statusFilter === st
                ? 'bg-brand-primary text-white'
                : 'border border-brand-border bg-white text-brand-navy hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="cc-card h-28 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          variant="listings"
          title="No listings in this status"
          description="Turn unused semester books, electronics, or hostel gear into quick cash."
          actionLabel="Sell Your First Item"
          actionTo="/sell"
        />
      ) : (
        <div className="space-y-4">
          {products.map((item) => (
            <div
              key={item._id}
              className="cc-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
            >
              <Link
                to={`/products/${item._id}`}
                className="h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800"
              >
                <img
                  src={getAssetUrl(item.images?.[0]?.url)}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  {item.approvalStatus !== 'approved' && (
                    <StatusBadge status={item.approvalStatus} />
                  )}
                  <span className="text-xs text-brand-muted">{item.categoryName}</span>
                </div>

                <Link
                  to={`/products/${item._id}`}
                  className="mt-1 block truncate font-heading text-base font-bold text-brand-navy hover:text-brand-primary dark:text-white"
                >
                  {item.title}
                </Link>

                <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-brand-muted">
                  <span className="font-heading text-sm font-extrabold text-brand-primary">
                    {formatINR(item.sellingPrice)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" /> {item.viewCount} views
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5" /> {item.wishlistCount} saves
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {item.status === 'available' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleStatusToggle(item._id, 'sold')}
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    Mark Sold
                  </Button>
                )}
                {(item.status === 'draft' || item.status === 'sold') && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleStatusToggle(item._id, 'available')}
                  >
                    Publish Live
                  </Button>
                )}
                <Link to={`/products/${item._id}/edit`}>
                  <Button size="sm" variant="outline">
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDeleteTarget(item)}
                  className="text-red-600 hover:bg-red-50 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Listing"
        message={`Are you sure you want to permanently remove "${deleteTarget?.title}"?`}
        confirmLabel="Delete Listing"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
