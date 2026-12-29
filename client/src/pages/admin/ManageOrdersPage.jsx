import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../layouts/AdminLayout';
import Button from '../../components/common/Button';
import { StatusBadge } from '../../components/common/Badge';
import api from '../../services/api';
import { formatDate, formatINR } from '../../utils/formatters';

export default function ManageOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/orders', { params: { status: statusFilter, q } })
      .then((res) => {
        setOrders(res.data.orders || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [statusFilter, q]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleAdminCancel = async (orderId) => {
    try {
      await api.patch(`/orders/${orderId}/status`, {
        status: 'Cancelled',
        cancellationReason: 'Cancelled by CampusCart administrator',
      });
      toast.success('Order cancelled & inventory restored');
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel order');
    }
  };

  return (
    <AdminLayout
      title="Manage Orders"
      subtitle="Monitor campus pickup orders, resolve disputes, and export transaction reports."
      actions={
        <a href="/api/admin/export/orders">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4" />
            Export Orders CSV
          </Button>
        </a>
      }
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadOrders();
          }}
          className="flex flex-1 gap-2 min-w-[240px]"
        >
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by Order Number (e.g. CC-2026)..."
            className="cc-input flex-1"
          />
          <Button type="submit" variant="primary">
            Search
          </Button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="cc-input w-48"
        >
          <option value="all">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Accepted">Accepted</option>
          <option value="Ready for Pickup">Ready for Pickup</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      <div className="cc-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-brand-muted dark:border-slate-800 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Seller</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-brand-muted">
                    Loading orders...
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord._id}>
                    <td className="px-4 py-3 font-bold text-brand-navy dark:text-white">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-xs">{ord.buyer?.fullName}</td>
                    <td className="px-4 py-3 text-xs">{ord.seller?.fullName}</td>
                    <td className="px-4 py-3 font-bold text-brand-primary">
                      {formatINR(ord.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">
                      {formatDate(ord.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ord.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link to={`/orders/${ord._id}`}>
                          <Button size="sm" variant="outline">
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </Link>
                        {!['Completed', 'Cancelled'].includes(ord.status) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAdminCancel(ord._id)}
                            className="text-red-500"
                          >
                            <XCircle className="h-3.5 w-3.5" />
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
    </AdminLayout>
  );
}
