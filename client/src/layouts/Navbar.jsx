import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sun,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import BrandLogo from '../components/brand/BrandLogo';
import useAuthStore from '../store/useAuthStore';
import useThemeStore from '../store/useThemeStore';
import useNotificationStore from '../store/useNotificationStore';
import { formatRelativeTime, getAssetUrl } from '../utils/formatters';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, isAuthenticated, badges, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { notifications, unreadCount, fetchNotifications, markRead, markAllRead } =
    useNotificationStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleOpenNotif = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && isAuthenticated) {
      fetchNotifications();
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emerald-50 text-brand-primary dark:bg-emerald-950/60 dark:text-emerald-300'
        : 'text-brand-navy hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
    }`;

  const displayNotifCount = unreadCount || badges.unreadNotifications || 0;

  return (
    <header className="sticky top-0 z-40 border-b border-brand-border bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="rounded-xl p-1.5 text-brand-navy hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800 sm:p-2"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <BrandLogo />
        </div>

        {/* Center: Primary Navigation Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/explore" className={navLinkClass}>
            Explore
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            Categories
          </NavLink>
          <NavLink to="/sell" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5 font-semibold text-brand-primary">
              <PlusCircle className="h-4 w-4" />
              Sell Product
            </span>
          </NavLink>
        </nav>

        {/* Right: Utility Icons & Profile */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {/* Dark/Light Mode Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-xl p-1.5 text-brand-muted transition hover:bg-slate-100 hover:text-brand-navy sm:p-2 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
          </button>

          {/* Wishlist Link */}
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative hidden rounded-xl p-2 text-brand-navy transition hover:bg-slate-100 sm:inline-flex dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Heart className="h-5 w-5" />
            {badges.wishlistCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {badges.wishlistCount}
              </span>
            )}
          </Link>

          {/* Messages Link */}
          <Link
            to="/messages"
            aria-label="Messages"
            className="relative hidden rounded-xl p-2 text-brand-navy transition hover:bg-slate-100 sm:inline-flex dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <MessageSquare className="h-5 w-5" />
            {badges.unreadMessages > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-accent px-1 text-[10px] font-bold text-white">
                {badges.unreadMessages}
              </span>
            )}
          </Link>

          {/* Shopping Cart Link */}
          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative rounded-xl p-1.5 text-brand-navy transition hover:bg-slate-100 sm:p-2 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ShoppingCart className="h-5 w-5" />
            {badges.cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-bold text-white">
                {badges.cartCount}
              </span>
            )}
          </Link>

          {/* Notifications Bell Popover */}
          {isAuthenticated && (
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={handleOpenNotif}
                aria-label="Notifications"
                className="relative rounded-xl p-1.5 text-brand-navy transition hover:bg-slate-100 sm:p-2 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Bell className="h-5 w-5" />
                {displayNotifCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-accent px-1 text-[10px] font-bold text-white">
                    {displayNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-brand-border bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                    <span className="font-heading text-sm font-bold text-brand-navy dark:text-white">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => markAllRead()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-brand-muted">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={async () => {
                            if (!n.isRead) await markRead(n._id);
                            setNotifOpen(false);
                            navigate(n.link || '/notifications');
                          }}
                          className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                            !n.isRead ? 'bg-emerald-50/60 dark:bg-emerald-950/20' : ''
                          }`}
                        >
                          <span className="text-xs font-bold text-brand-navy dark:text-white">
                            {n.title}
                          </span>
                          <span className="line-clamp-2 text-xs text-brand-muted dark:text-slate-400">
                            {n.message}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatRelativeTime(n.createdAt)}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block border-t border-slate-100 py-2.5 text-center text-xs font-bold text-brand-primary hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Auth / Profile Dropdown */}
          {isAuthenticated && user ? (
            <div ref={profileRef} className="relative ml-0.5 sm:ml-1">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-full border border-brand-border bg-slate-50 p-1 text-sm font-semibold text-brand-navy transition hover:border-brand-primary md:pr-3 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {user.avatar ? (
                  <img
                    src={getAssetUrl(user.avatar)}
                    alt={user.fullName}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">
                    {user.fullName?.[0]?.toUpperCase() || 'U'}
                  </span>
                )}
                <span className="hidden max-w-[110px] truncate md:inline">{user.fullName.split(' ')[0]}</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-brand-border bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
                    <p className="truncate text-sm font-bold text-brand-navy dark:text-white">
                      {user.fullName}
                    </p>
                    <p className="truncate text-xs text-brand-muted">{user.email}</p>
                  </div>

                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setProfileOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-brand-primary hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Admin Dashboard
                    </Link>
                  )}

                  <Link
                    to="/dashboard"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-brand-navy hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <LayoutDashboard className="h-4 w-4 text-brand-primary" />
                    Student Dashboard
                  </Link>
                  <Link
                    to="/offers"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-brand-navy hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Tag className="h-4 w-4 text-brand-accent" />
                    Price Offers
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-brand-navy hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <UserIcon className="h-4 w-4 text-brand-muted" />
                    My Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-brand-navy hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-4 w-4 text-brand-muted" />
                    Settings
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                to="/login"
                className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-brand-navy hover:bg-slate-100 sm:px-3 sm:py-2 sm:text-sm dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="hidden rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:inline-flex"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-brand-border bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col space-y-1">
            <NavLink to="/" end onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/explore" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
              Explore Products
            </NavLink>
            <NavLink to="/categories" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
              Categories
            </NavLink>
            <NavLink to="/sell" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
              Sell Product
            </NavLink>
            <NavLink to="/wishlist" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
              Wishlist ({badges.wishlistCount})
            </NavLink>
            <NavLink to="/messages" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
              Messages ({badges.unreadMessages})
            </NavLink>
            <NavLink to="/notifications" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
              Notifications ({displayNotifCount})
            </NavLink>
            {!isAuthenticated && (
              <NavLink to="/register" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
                Student Registration
              </NavLink>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
