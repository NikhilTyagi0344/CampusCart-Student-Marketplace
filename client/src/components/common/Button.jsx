import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-brand-primary text-white hover:bg-emerald-700 focus-visible:ring-emerald-500 shadow-sm',
  secondary:
    'bg-brand-tint text-brand-dark hover:bg-emerald-100 focus-visible:ring-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60',
  accent:
    'bg-brand-accent text-white hover:bg-orange-600 focus-visible:ring-orange-500 shadow-sm',
  outline:
    'border border-brand-border bg-white text-brand-navy hover:bg-slate-50 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
  ghost:
    'text-brand-navy hover:bg-slate-100 focus-visible:ring-emerald-500 dark:text-slate-200 dark:hover:bg-slate-800',
  danger:
    'bg-brand-danger text-white hover:bg-red-600 focus-visible:ring-red-500 shadow-sm',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-xl',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-2xl',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
