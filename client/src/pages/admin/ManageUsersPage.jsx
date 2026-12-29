import { useCallback, useEffect, useState } from 'react';
import { Download, Search, ShieldAlert, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../layouts/AdminLayout';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';

export default function ManageUsersPage() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [targetUser, setTargetUser] = useState(null);
  const [reason, setReason] = useState('');

  const loadUsers = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/users', { params: { q, status: statusFilter } })
      .then((res) => {
        setUsers(res.data.users || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [q, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleSuspend = async () => {
    if (!targetUser) return;
    try {
      await api.patch(`/admin/users/${targetUser._id}/suspend`, {
        isSuspended: !targetUser.isSuspended,
        suspensionReason: reason,
      });
      toast.success(targetUser.isSuspended ? 'Student reactivated' : 'Student suspended');
      setTargetUser(null);
      setReason('');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <AdminLayout
      title="Manage Users"
      subtitle="Search student accounts, inspect ratings, and suspend or reactivate accounts."
      actions={
        <a href="/api/admin/export/users">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4" />
            Export Users CSV
          </Button>
        </a>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadUsers();
          }}
          className="relative flex-1 min-w-[240px]"
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, roll number, email, or branch..."
            className="cc-input pl-10"
          />
        </form>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="cc-input w-44"
        >
          <option value="all">All Students</option>
          <option value="active">Active Only</option>
          <option value="suspended">Suspended Only</option>
        </select>
        <Button variant="primary" onClick={loadUsers}>
          Search
        </Button>
      </div>

      <div className="cc-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-brand-muted dark:border-slate-800 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Roll & Branch</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-brand-muted">
                    Loading students...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-brand-muted">
                    No matching students found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-brand-navy dark:text-white">{u.fullName}</p>
                      <p className="text-xs text-brand-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{u.rollNumber}</p>
                      <p className="text-brand-muted">
                        {u.branch} • {u.academicYear}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {u.ratingAverage ? `${u.ratingAverage.toFixed(1)}★ (${u.ratingCount})` : 'New'}
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.isSuspended
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {u.isSuspended ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant={u.isSuspended ? 'secondary' : 'outline'}
                        onClick={() => setTargetUser(u)}
                        className={u.isSuspended ? '' : 'text-red-600'}
                      >
                        {u.isSuspended ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Reactivate
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Suspend
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(targetUser)}
        title={targetUser?.isSuspended ? 'Reactivate Student' : 'Suspend Student Account'}
        message={
          targetUser?.isSuspended
            ? `Restore CampusCart access for ${targetUser?.fullName}?`
            : `Suspending ${targetUser?.fullName} prevents them from signing in or creating listings.`
        }
        confirmLabel={targetUser?.isSuspended ? 'Reactivate' : 'Suspend Account'}
        variant={targetUser?.isSuspended ? 'primary' : 'danger'}
        onConfirm={handleToggleSuspend}
        onCancel={() => setTargetUser(null)}
      />
    </AdminLayout>
  );
}
