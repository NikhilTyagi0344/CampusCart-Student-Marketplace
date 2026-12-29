import { Link } from 'react-router-dom';

/**
 * Custom CampusCart brand mark combining a shopping bag and graduation cap
 * in Primary Emerald (#059669), Dark Emerald (#064E3B), and Accent Orange (#F97316).
 */
export default function BrandLogo({ showTagline = false, to = '/', size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-8 w-8 sm:h-9 sm:w-9';
  const textSize =
    size === 'sm' ? 'text-base sm:text-lg' : size === 'lg' ? 'text-2xl' : 'text-lg sm:text-xl';

  return (
    <Link to={to} className="group inline-flex items-center gap-2 focus:outline-none sm:gap-2.5">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconSize} shrink-0 transition-transform duration-200 group-hover:scale-105`}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#064E3B" />
        <path
          d="M17 26C17 24.3431 18.3431 23 20 23H44C45.6569 23 47 24.3431 47 26L49 48C49.18 50.2 47.45 52 45.25 52H18.75C16.55 52 14.82 50.2 15 48L17 26Z"
          fill="#059669"
          stroke="#ECFDF5"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M25 23V19.5C25 15.9101 28.134 13 32 13C35.866 13 39 15.9101 39 19.5V23"
          stroke="#ECFDF5"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M32 29L44 34.5L32 40L20 34.5L32 29Z" fill="#ECFDF5" />
        <path
          d="M25 37V41.5C25 43.433 28.134 45 32 45C35.866 45 39 43.433 39 41.5V37"
          stroke="#ECFDF5"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M43 35V42" stroke="#F97316" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="43" cy="43.5" r="2" fill="#F97316" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-heading ${textSize} font-extrabold tracking-tight text-brand-navy dark:text-white`}
        >
          Campus<span className="text-brand-primary">Cart</span>
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] font-medium text-brand-muted dark:text-slate-400">
            Buy Smart. Sell Easy. Stay Connected.
          </span>
        )}
      </div>
    </Link>
  );
}
