import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, HelpCircle, Search } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';

const FAQS = [
  {
    category: 'Buying & Checkout',
    q: 'How do I buy a product safely on CampusCart?',
    a: 'Click Buy Now or Add to Cart on any available listing, select a public campus pickup landmark, and submit your order. Meet the seller in person, inspect the product carefully, and pay via Cash or UPI only when satisfied.',
  },
  {
    category: 'Buying & Checkout',
    q: 'Can two students accidentally buy the same single item?',
    a: 'No. CampusCart uses atomic conditional stock locking in MongoDB so once a buyer places an order, the item is instantly reserved and unavailable to others unless cancelled.',
  },
  {
    category: 'Price Negotiation',
    q: 'How does Make an Offer work?',
    a: 'On negotiable items, submit your proposed price. The seller can Accept, Reject, or send a Counteroffer. Once accepted, your negotiated price automatically applies during checkout.',
  },
  {
    category: 'Selling',
    q: 'How many photos can I upload and can I reorder them?',
    a: 'You can upload up to 6 JPG, PNG, or WEBP photos (max 5 MB each), delete unwanted images, and reorder them so your best angle appears as the cover photo.',
  },
  {
    category: 'Reviews',
    q: 'Who is allowed to post a review?',
    a: 'Only students who have a Completed order for that transaction can submit a verified star rating and review. Self-reviews and duplicate reviews are blocked automatically.',
  },
];

export default function HelpFaqPage() {
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState(0);

  const filtered = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(query.toLowerCase()) ||
      f.a.toLowerCase().includes(query.toLowerCase()) ||
      f.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-brand-primary dark:bg-emerald-950">
            <HelpCircle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-heading text-3xl font-extrabold text-brand-navy dark:text-white">
            Help Center & FAQ
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Find answers about campus pickup orders, offers, messaging, and account rules.
          </p>

          <div className="relative mx-auto mt-6 max-w-lg">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <input
              type="text"
              placeholder="Search help topics..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="cc-input pl-10"
            />
          </div>
        </div>

        <div className="mt-8 space-y-3">
          {filtered.map((faq, idx) => (
            <div key={faq.q} className="cc-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                    {faq.category}
                  </span>
                  <p className="font-heading text-sm font-bold text-brand-navy dark:text-white">
                    {faq.q}
                  </p>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-brand-primary transition-transform ${
                    openIdx === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openIdx === idx && (
                <div className="border-t border-slate-100 px-5 py-4 text-sm text-brand-muted dark:border-slate-800 dark:text-slate-300">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-brand-muted">
          Looking for meetup tips? Read our{' '}
          <Link to="/safety" className="font-semibold text-brand-primary hover:underline">
            Campus Safety Guidelines
          </Link>
          .
        </p>
      </div>
    </MainLayout>
  );
}
