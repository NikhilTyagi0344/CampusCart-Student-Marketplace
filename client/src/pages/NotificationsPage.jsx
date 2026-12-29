import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import useNotificationStore from '../store/useNotificationStore';
import { formatRelativeTime } from '../utils/formatters';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markRead,
    markAllRead,
    deleteNotification,
  } = useNotificationStore();

  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const displayed =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <DashboardLayout
      title="Notifications"
      subtitle={`${unreadCount} unread updates across orders, offers, messages, and price drops.`}
      actions={
        unreadCount > 0 && (
          <Button variant="secondary" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        )
      }
    >
      <div className="mb-4 flex gap-2">
        {['all', 'unread'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-xl px-4 py-1.5 text-xs font-bold capitalize ${
              filter === tab
                ? 'bg-brand-primary text-white'
                : 'border border-brand-border bg-white text-brand-navy dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="cc-card h-20 animate-pulse" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <EmptyState
          variant="search"
          title="No notifications"
          description="You are all caught up! Alerts for offers, orders, messages, and price drops appear here."
        />
      ) : (
        <div className="space-y-3">
          {displayed.map((n) => (
            <div
              key={n._id}
              className={`cc-card flex items-start justify-between gap-4 p-4 ${
                !n.isRead ? 'border-l-4 border-l-brand-primary bg-emerald-50/40 dark:bg-emerald-950/20' : ''
              }`}
            >
              <button
                type="button"
                onClick={async () => {
                  if (!n.isRead) await markRead(n._id);
                  navigate(n.link || '/dashboard');
                }}
                className="flex flex-1 items-start gap-3 text-left"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-brand-primary dark:bg-emerald-950">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-brand-navy dark:text-white">
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-sm text-brand-muted dark:text-slate-300">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatRelativeTime(n.createdAt)}</p>
                </div>
              </button>

              <div className="flex items-center gap-2">
                {!n.isRead && (
                  <Button size="sm" variant="outline" onClick={() => markRead(n._id)}>
                    Mark read
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => deleteNotification(n._id)}
                  aria-label="Delete notification"
                  className="rounded-lg p-1.5 text-brand-muted hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
