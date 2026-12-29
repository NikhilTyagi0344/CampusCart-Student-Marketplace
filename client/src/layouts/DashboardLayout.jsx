import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  Heart,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Tag,
  User as UserIcon,
} from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import MobileBottomNav from './MobileBottomNav';
import useAuthStore from '../store/useAuthStore';

const SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/explore', label: 'Explore Products', icon: Compass },
  { to: '/sell', label: 'Sell Product', icon: PlusCircle },
  { to: '/dashboard/listings', label: 'My Listings', icon: Package },
  { to: '/dashboard/purchases', label: 'My Purchases', icon: ShoppingBag },
  { to: '/dashboard/sales', label: 'My Sales', icon: Receipt },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/cart', label: 'Shopping Cart', icon: ShoppingCart },
  { to: '/offers', label: 'Offers', icon: Tag },
  { to: '/messages', label: 'Messages', icon: MessageSquare },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: UserIcon },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout({ children, title, subtitle, actions }) {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg dark:bg-slate-950">
      <Navbar />
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="cc-card sticky top-20 p-3">
            <p className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
              Student Menu
            </p>
            <nav className="space-y-1" aria-label="Student dashboard sidebar">
              {SIDEBAR_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-brand-primary text-white shadow-sm'
                        : 'text-brand-navy hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        </aside>

        {/* Main Dashboard Workspace */}
        <div className="min-w-0 flex-1">
          {/* Horizontal quick-nav on tablet/mobile */}
          <div className="mb-4 flex gap-2 overflow-x-auto pb-2 lg:hidden">
            {SIDEBAR_ITEMS.slice(0, 10).map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-brand-primary text-white'
                      : 'border border-brand-border bg-white text-brand-navy dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </div>

          {(title || actions) && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                {title && (
                  <h1 className="font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">{subtitle}</p>
                )}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}

          {children}
        </div>
      </div>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
