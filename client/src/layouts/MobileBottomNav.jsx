import { NavLink } from 'react-router-dom';
import { Compass, Home, LayoutDashboard, MessageSquare, PlusCircle } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';

export default function MobileBottomNav() {
  const unreadMessages = useAuthStore((s) => s.badges.unreadMessages);

  const linkClass = ({ isActive }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition ${
      isActive ? 'text-brand-primary font-semibold' : 'text-brand-muted dark:text-slate-400'
    }`;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-brand-border bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-950/95"
    >
      <NavLink to="/" end className={linkClass}>
        <Home className="h-5 w-5" />
        <span>Home</span>
      </NavLink>
      <NavLink to="/explore" className={linkClass}>
        <Compass className="h-5 w-5" />
        <span>Explore</span>
      </NavLink>
      <NavLink to="/sell" className={linkClass}>
        <PlusCircle className="h-5 w-5 text-brand-primary" />
        <span>Sell</span>
      </NavLink>
      <NavLink to="/messages" className={linkClass}>
        <div className="relative">
          <MessageSquare className="h-5 w-5" />
          {unreadMessages > 0 && (
            <span className="absolute -right-1.5 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-brand-accent px-1 text-[9px] font-bold text-white">
              {unreadMessages}
            </span>
          )}
        </div>
        <span>Messages</span>
      </NavLink>
      <NavLink to="/dashboard" className={linkClass}>
        <LayoutDashboard className="h-5 w-5" />
        <span>Dashboard</span>
      </NavLink>
    </nav>
  );
}
