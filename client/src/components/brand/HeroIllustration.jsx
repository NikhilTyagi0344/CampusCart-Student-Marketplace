/**
 * Original shopping marketplace SVG illustration depicting campus student essentials:
 * a coding laptop, stacked engineering textbooks, wireless headphones, and a backpack.
 */
export default function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg select-none">
      <div className="rounded-2xl border border-emerald-100 bg-white/90 p-5 shadow-card backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <svg
          viewBox="0 0 540 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-full"
          role="img"
          aria-label="CampusCart student shopping illustration with laptop, books, headphones, and backpack"
        >
          {/* Soft Emerald Canvas Backdrop */}
          <rect width="540" height="400" rx="20" fill="#ECFDF5" className="dark:fill-slate-800/70" />
          <circle cx="420" cy="95" r="68" fill="#D1FAE5" opacity="0.8" />
          <circle cx="115" cy="295" r="56" fill="#FFEDD5" opacity="0.8" />

          {/* Desk Surface */}
          <rect x="40" y="316" width="460" height="16" rx="8" fill="#064E3B" />

          {/* Laptop (Center-Left) */}
          <rect x="135" y="130" width="215" height="142" rx="12" fill="#111827" />
          <rect x="147" y="142" width="191" height="118" rx="6" fill="#FFFFFF" />
          <rect x="147" y="142" width="191" height="24" rx="4" fill="#059669" />
          <circle cx="160" cy="154" r="4" fill="#ECFDF5" />
          <circle cx="172" cy="154" r="4" fill="#F97316" />
          <rect x="163" y="178" width="84" height="58" rx="8" fill="#ECFDF5" />
          <rect x="257" y="178" width="66" height="22" rx="5" fill="#F97316" />
          <rect x="257" y="208" width="66" height="12" rx="4" fill="#E5E7EB" />
          <rect x="257" y="226" width="48" height="10" rx="4" fill="#D1FAE5" />
          <path d="M115 272H370L388 316H97L115 272Z" fill="#334155" />
          <rect x="208" y="286" width="68" height="16" rx="5" fill="#94A3B8" />

          {/* Stack of Textbooks (Left) */}
          <rect x="58" y="268" width="98" height="24" rx="6" fill="#059669" />
          <rect x="64" y="274" width="64" height="5" rx="2.5" fill="#ECFDF5" />
          <rect x="62" y="242" width="92" height="24" rx="6" fill="#F97316" />
          <rect x="70" y="248" width="56" height="5" rx="2.5" fill="#FFF7ED" />
          <rect x="54" y="292" width="106" height="24" rx="6" fill="#1E293B" />
          <rect x="64" y="298" width="70" height="5" rx="2.5" fill="#CBD5E1" />

          {/* Campus Backpack (Right) */}
          <path
            d="M398 158C398 142 411 130 427 130C443 130 456 142 456 158"
            stroke="#111827"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <rect x="372" y="156" width="110" height="160" rx="28" fill="#059669" />
          <rect x="386" y="232" width="82" height="66" rx="14" fill="#064E3B" />
          <line x1="392" y1="214" x2="462" y2="214" stroke="#ECFDF5" strokeWidth="5" strokeLinecap="round" />
          <rect x="418" y="248" width="18" height="14" rx="4" fill="#F97316" />

          {/* Wireless Headphones (Top-Left Floating) */}
          <path
            d="M78 156C78 122 104 96 136 96C168 96 194 122 194 156"
            stroke="#111827"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <rect x="66" y="148" width="24" height="44" rx="12" fill="#F97316" />
          <rect x="182" y="148" width="24" height="44" rx="12" fill="#F97316" />

          {/* Floating Deal Tag */}
          <rect x="310" y="54" width="156" height="46" rx="14" fill="#FFFFFF" stroke="#D1FAE5" strokeWidth="2" />
          <circle cx="334" cy="77" r="11" fill="#ECFDF5" />
          <path d="M329 77L333 81L340 73" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="353" y="74" fill="#111827" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
            Verified Student
          </text>
          <text x="353" y="89" fill="#059669" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
            Save up to 60%
          </text>
        </svg>
      </div>
    </div>
  );
}
