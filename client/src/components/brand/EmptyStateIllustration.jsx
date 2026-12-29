/**
 * Reusable SVG empty-state illustrations tailored to cart, wishlist, search, orders, and chat.
 */
export default function EmptyStateIllustration({ variant = 'search' }) {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto h-32 w-40"
      aria-hidden="true"
    >
      <circle cx="90" cy="70" r="56" fill="#ECFDF5" className="dark:fill-slate-800" />
      {variant === 'cart' && (
        <>
          <path
            d="M52 48H64L74 92H122L130 58H68"
            stroke="#059669"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="106" r="6" fill="#064E3B" />
          <circle cx="116" cy="106" r="6" fill="#064E3B" />
          <circle cx="122" cy="40" r="10" fill="#F97316" opacity="0.9" />
        </>
      )}
      {variant === 'wishlist' && (
        <path
          d="M90 104C90 104 48 78 48 52C48 40 57 32 68 32C76 32 84 37 90 45C96 37 104 32 112 32C123 32 132 40 132 52C132 78 90 104 90 104Z"
          fill="#FFFFFF"
          stroke="#EF4444"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      )}
      {variant === 'messages' && (
        <>
          <rect x="44" y="38" width="92" height="58" rx="14" fill="#FFFFFF" stroke="#059669" strokeWidth="4" />
          <path d="M64 96L56 112L78 96" fill="#FFFFFF" stroke="#059669" strokeWidth="4" strokeLinejoin="round" />
          <line x1="62" y1="60" x2="118" y2="60" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
          <line x1="62" y1="76" x2="98" y2="76" stroke="#F97316" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {(variant === 'search' || variant === 'orders' || variant === 'listings') && (
        <>
          <rect x="50" y="36" width="80" height="68" rx="14" fill="#FFFFFF" stroke="#059669" strokeWidth="4" />
          <circle cx="88" cy="68" r="16" stroke="#064E3B" strokeWidth="4" />
          <line x1="100" y1="80" x2="114" y2="94" stroke="#F97316" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
