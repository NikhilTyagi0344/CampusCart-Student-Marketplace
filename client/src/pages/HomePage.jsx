import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Handshake,
  Search as SearchIcon,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import HeroIllustration from '../components/brand/HeroIllustration';
import SearchBar from '../components/products/SearchBar';
import ProductCard from '../components/products/ProductCard';
import { ProductGridSkeleton } from '../components/common/Skeletons';
import Button from '../components/common/Button';
import api from '../services/api';
import { formatINR } from '../utils/formatters';
import { getCategoryIcon } from '../utils/categoryIcons';
import useAuthStore from '../store/useAuthStore';

const HOME_FAQS = [
  {
    q: 'How does payment work on CampusCart?',
    a: 'CampusCart uses safe, zero-fee campus pickup and offline payment only (Cash or UPI directly when you inspect the item face-to-face on campus). We never collect banking or card credentials.',
  },
  {
    q: 'Where should buyers and sellers meet on campus?',
    a: 'Always choose well-lit public campus landmarks such as Main Library Steps, Student Activity Center (SAC), Central Cafeteria Courtyard, or Hostel Gates during daytime hours.',
  },
  {
    q: 'Can I negotiate the price before placing an order?',
    a: 'Yes! On negotiable listings, click "Make an Offer" on the product details page to propose a custom price. Once the seller accepts, your agreed price is automatically applied at checkout.',
  },
  {
    q: 'What prevents two students from buying the same single-stock item?',
    a: 'Our backend uses atomic conditional MongoDB stock reservation so the moment one student places an order, the listing switches to reserved and cannot be double-booked.',
  },
];

function ProductRowSection({ title, subtitle, products = [], viewAllTo, loading }) {
  if (!loading && products.length === 0) return null;

  return (
    <section className="py-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-extrabold text-brand-navy sm:text-2xl dark:text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {loading ? (
        <ProductGridSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function HomePage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/products/homepage')
      .then((res) => {
        if (active) {
          setData(res.data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const stats = data?.stats || {};
  const categories = data?.categories || [];

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="border-b border-emerald-100 bg-gradient-to-b from-emerald-50/90 via-brand-bg to-brand-bg pb-12 pt-8 sm:pt-12 dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-dark shadow-sm dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
                Trusted Student-to-Student Campus Marketplace
              </div>

              <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-navy sm:text-5xl sm:leading-[1.12] dark:text-white">
                Everything You Need,{' '}
                <span className="text-brand-primary">Right Inside Your Campus.</span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-muted sm:text-lg dark:text-slate-300">
                Discover affordable books, electronics and student essentials from people around
                you.
              </p>

              {/* Prominent Search Bar */}
              <div className="mt-6 max-w-xl">
                <SearchBar size="lg" />
              </div>

              {/* Hero CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/explore">
                  <Button variant="primary" size="lg">
                    Start Shopping
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/sell">
                  <Button variant="accent" size="lg">
                    Sell an Item
                  </Button>
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-xs font-medium text-brand-muted dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-primary" />
                  Zero Commission Fees
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-brand-primary" />
                  Safe Campus Pickup
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Handshake className="h-4 w-4 text-brand-accent" />
                  Direct Price Negotiation
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroIllustration />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Shop by Category */}
        <section className="py-10">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-brand-navy sm:text-2xl dark:text-white">
                Shop by Category
              </h2>
              <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
                Browse 15 dedicated student categories across academics, tech, and hostel life.
              </p>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
            >
              All Categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {categories.map((cat) => {
              const Icon = getCategoryIcon(cat.icon);
              return (
                <Link
                  key={cat._id}
                  to={`/categories/${cat.slug}`}
                  className="cc-card group flex items-center gap-3 p-3.5 hover:-translate-y-0.5 hover:border-brand-primary hover:shadow-card-hover"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-brand-primary transition group-hover:bg-brand-primary group-hover:text-white dark:bg-emerald-950/70">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-xs font-bold leading-snug text-brand-navy sm:text-[13px] dark:text-white">
                      {cat.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                      {cat.productCount || 0} items
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recently Listed */}
        <ProductRowSection
          title="Recently Listed"
          subtitle="Fresh student listings added around campus."
          products={data?.recentlyListed}
          viewAllTo="/explore?sort=newest"
          loading={loading}
        />

        {/* Featured Products */}
        <ProductRowSection
          title="Featured Products"
          subtitle="Top-quality campus picks highlighted for students."
          products={data?.featuredProducts}
          viewAllTo="/explore?featured=true"
          loading={loading}
        />

        {/* Best Deals */}
        <ProductRowSection
          title="Best Deals"
          subtitle="Biggest student savings compared to retail MRP."
          products={data?.bestDeals}
          viewAllTo="/explore?sort=discount_desc"
          loading={loading}
        />

        {/* Products Under ₹500 */}
        <ProductRowSection
          title="Products Under ₹500"
          subtitle="Pocket-friendly textbooks, lamps, stationery, and hostel must-haves."
          products={data?.under500}
          viewAllTo="/explore?maxPrice=500"
          loading={loading}
        />

        {/* Recommended Products */}
        <ProductRowSection
          title="Recommended Products"
          subtitle={
            isAuthenticated
              ? 'Tailored from your campus browsing, wishlist, and purchase interests.'
              : 'Popular campus listings chosen by student demand and condition.'
          }
          products={data?.recommended}
          viewAllTo="/explore"
          loading={loading}
        />

        {/* Popular Electronics */}
        <ProductRowSection
          title="Popular Electronics"
          subtitle="Laptops, smartphones, ANC headphones, calculators, and Arduino kits."
          products={data?.popularElectronics}
          viewAllTo="/categories/laptops"
          loading={loading}
        />

        {/* Academic Essentials */}
        <ProductRowSection
          title="Academic Essentials"
          subtitle="Core engineering textbooks, mini-drafters, lab coats, and notebooks."
          products={data?.academicEssentials}
          viewAllTo="/categories/academic-books"
          loading={loading}
        />

        {/* Recently Viewed (shown when user has browsed items) */}
        {data?.recentlyViewed?.length > 0 && (
          <ProductRowSection
            title="Recently Viewed"
            subtitle="Pick up right where you left off."
            products={data.recentlyViewed}
            loading={loading}
          />
        )}

        {/* How It Works */}
        <section className="my-10 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-6 sm:p-10 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-center">
            <h2 className="font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
              How CampusCart Works
            </h2>
            <p className="mt-2 text-sm text-brand-muted dark:text-slate-400">
              Three straightforward steps for safe peer-to-peer student trading.
            </p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: SearchIcon,
                title: 'Discover & Filter',
                desc: 'Search across 15 campus categories by price, condition, brand, and nearest hostel or academic pickup point.',
              },
              {
                step: '02',
                icon: Tag,
                title: 'Chat & Make an Offer',
                desc: 'Message sellers directly in real time, propose a fair student price, and lock in an accepted counteroffer.',
              },
              {
                step: '03',
                icon: Handshake,
                title: 'Inspect & Pay on Meetup',
                desc: 'Meet at a verified public campus landmark, verify the item condition in person, and pay via Cash or UPI.',
              },
            ].map((item) => (
              <div key={item.step} className="cc-card p-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-brand-primary dark:bg-emerald-950">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <span className="font-heading text-2xl font-extrabold text-emerald-200 dark:text-slate-700">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-base font-bold text-brand-navy dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-brand-muted dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Live MongoDB Marketplace Statistics */}
        <section className="py-8">
          <div className="rounded-2xl bg-brand-dark p-8 text-white shadow-lg sm:p-10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800/80 px-3 py-1 text-xs font-semibold text-emerald-100">
                  <TrendingUp className="h-3.5 w-3.5 text-brand-accent" />
                  Live Campus Database Metrics
                </span>
                <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                  Built by Students, Verified by Transactions
                </h2>
                <p className="mt-1 text-sm text-emerald-100/80">
                  Every number below is aggregated live from CampusCart’s MongoDB collections.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <Users className="h-5 w-5 text-emerald-300" />
                  <p className="mt-2 font-heading text-2xl font-extrabold">
                    {stats.totalStudents ?? '—'}
                  </p>
                  <p className="text-xs text-emerald-100/80">Active Students</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <Sparkles className="h-5 w-5 text-brand-accent" />
                  <p className="mt-2 font-heading text-2xl font-extrabold">
                    {stats.activeListings ?? '—'}
                  </p>
                  <p className="text-xs text-emerald-100/80">Live Listings</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                  <p className="mt-2 font-heading text-2xl font-extrabold">
                    {stats.completedTransactions ?? '—'}
                  </p>
                  <p className="text-xs text-emerald-100/80">Completed Orders</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <Tag className="h-5 w-5 text-brand-accent" />
                  <p className="mt-2 font-heading text-2xl font-extrabold">
                    {stats.totalSavingsPotential ? formatINR(stats.totalSavingsPotential) : '—'}
                  </p>
                  <p className="text-xs text-emerald-100/80">Catalog Savings</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="py-10">
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
                Frequently Asked Questions
              </h2>
              <p className="mt-1.5 text-sm text-brand-muted dark:text-slate-400">
                Everything you need to know about buying and selling on campus.
              </p>
            </div>
            <div className="mt-6 space-y-3">
              {HOME_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="cc-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between px-5 py-4 text-left font-heading text-sm font-bold text-brand-navy dark:text-white"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-brand-primary transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 py-3.5 text-sm leading-relaxed text-brand-muted dark:border-slate-800 dark:text-slate-300">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}
