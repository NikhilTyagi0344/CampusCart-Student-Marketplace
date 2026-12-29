import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, FolderPlus, Star, X } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../layouts/AdminLayout';
import Button from '../../components/common/Button';
import { StatusBadge } from '../../components/common/Badge';
import api from '../../services/api';
import { formatINR, getAssetUrl } from '../../utils/formatters';

export default function ManageProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState('');
  const [approvalFilter, setApprovalFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [newCatName, setNewCatName] = useState('');

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get('/admin/products', { params: { q, approvalStatus: approvalFilter } }),
      api.get('/categories?includeInactive=true'),
    ])
      .then(([pRes, cRes]) => {
        setProducts(pRes.data.products || []);
        setCategories(cRes.data.categories || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [q, approvalFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleModerate = async (productId, payload) => {
    try {
      await api.patch(`/admin/products/${productId}/moderate`, payload);
      toast.success('Product moderation updated');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Moderation failed');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await api.post('/categories', { name: newCatName.trim() });
      toast.success('Category added!');
      setNewCatName('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add category');
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      await api.put(`/categories/${cat._id}`, { isActive: !cat.isActive });
      toast.success(`Category ${cat.isActive ? 'deactivated' : 'activated'}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update category');
    }
  };

  return (
    <AdminLayout
      title="Manage Products & Categories"
      subtitle="Approve or reject listings, highlight featured items, and curate categories."
      actions={
        <a href="/api/admin/export/products">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4" />
            Export Products CSV
          </Button>
        </a>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadData();
            }}
            className="flex flex-1 gap-2 min-w-[240px]"
          >
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products by title, brand, or category..."
              className="cc-input flex-1"
            />
            <Button type="submit" variant="primary">
              Search
            </Button>
          </form>

          <select
            value={approvalFilter}
            onChange={(e) => setApprovalFilter(e.target.value)}
            className="cc-input w-48"
          >
            <option value="all">All Approvals</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending Review</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="cc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-brand-muted dark:border-slate-800 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Approval</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-brand-muted">
                      Loading products...
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p._id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={getAssetUrl(p.images?.[0]?.url)}
                            alt={p.title}
                            className="h-10 w-12 rounded-lg object-cover"
                          />
                          <div>
                            <Link
                              to={`/products/${p._id}`}
                              className="font-bold text-brand-navy hover:text-brand-primary dark:text-white"
                            >
                              {p.title}
                            </Link>
                            <p className="text-xs text-brand-muted">{p.categoryName}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold">{p.seller?.fullName}</p>
                        <p className="text-brand-muted">{p.seller?.rollNumber}</p>
                      </td>
                      <td className="px-4 py-3 font-bold text-brand-primary">
                        {formatINR(p.sellingPrice)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.approvalStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant={p.isFeatured ? 'accent' : 'outline'}
                            onClick={() =>
                              handleModerate(p._id, { isFeatured: !p.isFeatured })
                            }
                            title="Toggle Featured"
                          >
                            <Star className="h-3.5 w-3.5" />
                          </Button>
                          {p.approvalStatus !== 'approved' && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() =>
                                handleModerate(p._id, { approvalStatus: 'approved' })
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                          )}
                          {p.approvalStatus !== 'rejected' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleModerate(p._id, {
                                  approvalStatus: 'rejected',
                                  rejectionReason: 'Violates campus listing guidelines',
                                })
                              }
                              className="text-red-500"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category Management */}
        <div className="cc-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
                Manage Marketplace Categories ({categories.length})
              </h2>
              <p className="text-xs text-brand-muted">
                Add new campus categories or toggle visibility.
              </p>
            </div>
            <form onSubmit={handleCreateCategory} className="flex gap-2">
              <input
                type="text"
                placeholder="New category name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="cc-input w-48 py-1.5 text-sm"
              />
              <Button type="submit" variant="primary" size="sm">
                <FolderPlus className="h-4 w-4" />
                Add
              </Button>
            </form>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => handleToggleCategory(cat)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  cat.isActive
                    ? 'border-emerald-200 bg-emerald-50 text-brand-dark dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-100 text-slate-400 line-through dark:border-slate-700 dark:bg-slate-800'
                }`}
              >
                {cat.name} ({cat.productCount || 0})
              </button>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
