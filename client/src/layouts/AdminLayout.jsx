import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  ShoppingBag,
  Sun,
  Users,
} from 'lucide-react';
import BrandLogo from '../components/brand/BrandLogo';
import useAuthStore from '../store/useAuthStore';
import useThemeStore from '../store/useThemeStore';

const ADMIN_NAV = [
  { to: '/admin', label: 'Admin Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Manage Users', icon: Users },
  { to: '/admin/products', label: 'Manage Products', icon: Package },
  { to: '/admin/orders', label: 'Manage Orders', icon: ShoppingBag },
  { to: '/admin/analytics', label: 'Analytics Dashboard', icon: BarChart3 },
  { to: '/admin/reports', label: 'Reported Listings', icon: AlertTriangle },
];

export default function AdminLayout({ children, title, subtitle, actions }) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="flex min-h-screen bg-brand-bg dark:bg-slate-950">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-brand-border bg-white p-4 lg:flex lg:flex-col dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 px-2">
          <BrandLogo to="/admin" />
          <span className="mt-2 inline-block rounded-lg bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-dark dark:bg-emerald-950 dark:text-emerald-300">
            Admin Console
          </span>
        </div>

        <nav className="flex-1 space-y-1">
          {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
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
        </nav>

        <div className="space-y-1 border-t border-slate-100 pt-4 dark:border-slate-800">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-brand-muted hover:bg-slate-100 hover:text-brand-navy dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Storefront Home
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-brand-border bg-white/95 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <BrandLogo to="/admin" size="sm" />
            </div>
            <span className="hidden text-sm font-medium text-brand-muted lg:inline">
              Signed in as <strong className="text-brand-navy dark:text-white">{user?.fullName}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-xl p-2 text-brand-muted hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
            </button>
            <Link
              to="/"
              className="rounded-xl border border-brand-border px-3 py-1.5 text-xs font-semibold text-brand-navy hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-white"
            >
              Storefront
            </Link>
          </div>
        </header>

        {/* Mobile Admin Nav Pills */}
        <div className="flex gap-2 overflow-x-auto border-b border-brand-border bg-white px-4 py-2 lg:hidden dark:border-slate-800 dark:bg-slate-900">
          {ADMIN_NAV.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  isActive
                    ? 'bg-brand-primary text-white'
                    : 'bg-slate-100 text-brand-navy dark:bg-slate-800 dark:text-slate-200'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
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
        </main>
      </div>
    </div>
  );
}
