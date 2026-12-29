import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, LayoutGrid, List, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import SearchBar from '../components/products/SearchBar';
import ProductCard from '../components/products/ProductCard';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import { ProductGridSkeleton } from '../components/common/Skeletons';
import Button from '../components/common/Button';
import api from '../services/api';
import { CAMPUS_PICKUP_LOCATIONS, PRODUCT_CONDITIONS } from '../utils/categoryIcons';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [facets, setFacets] = useState({ brands: [], pickupLocations: [] });
  const [loading, setLoading] = useState(true);
  const [layout, setLayout] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Keep all search & filter state in URL query parameters so filtered results are shareable
  // and browser back/forward navigation restores the exact filter combination.
  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const condition = searchParams.get('condition') || '';
  const brand = searchParams.get('brand') || 'all';
  const pickupLocation = searchParams.get('pickupLocation') || 'all';
  const negotiable = searchParams.get('negotiable') || '';
  const availableOnly = searchParams.get('availableOnly') || 'true';
  const minSellerRating = searchParams.get('minSellerRating') || '';
  const featured = searchParams.get('featured') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/products', {
        params: {
          q,
          category,
          minPrice,
          maxPrice,
          condition,
          brand,
          pickupLocation,
          negotiable,
          availableOnly,
          minSellerRating,
          featured,
          sort,
          page,
          limit: 12,
        },
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.products || []);
        setPagination(res.data.pagination || { total: 0, page: 1, pages: 1 });
        setFacets(res.data.facets || { brands: [], pickupLocations: [] });
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    q,
    category,
    minPrice,
    maxPrice,
    condition,
    brand,
    pickupLocation,
    negotiable,
    availableOnly,
    minSellerRating,
    featured,
    sort,
    page,
  ]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const toggleCondition = (cond) => {
    const current = condition ? condition.split(',').filter(Boolean) : [];
    const updated = current.includes(cond)
      ? current.filter((c) => c !== cond)
      : [...current, cond];
    updateParam('condition', updated.join(','));
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const selectedConditions = condition ? condition.split(',').filter(Boolean) : [];

  const filterPanelContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-heading text-base font-bold text-brand-navy dark:text-white">
          <Filter className="h-4 w-4 text-brand-primary" />
          Filters
        </h2>
        <button
          type="button"
          onClick={clearAllFilters}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Clear all
        </button>
      </div>

      {/* Category */}
      <div>
        <label className="cc-label text-xs uppercase tracking-wider text-brand-muted">
          Category
        </label>
        <select
          value={category}
          onChange={(e) => updateParam('category', e.target.value)}
          className="cc-input py-2 text-xs"
        >
          <option value="all">All 15 Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.slug}>
              {cat.name} ({cat.productCount})
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <label className="cc-label text-xs uppercase tracking-wider text-brand-muted">
          Price Range (₹)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="cc-input py-2 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="cc-input py-2 text-xs"
          />
        </div>
      </div>

      {/* Condition */}
      <div>
        <p className="cc-label text-xs uppercase tracking-wider text-brand-muted">Condition</p>
        <div className="space-y-1.5">
          {PRODUCT_CONDITIONS.map((cond) => (
            <label
              key={cond}
              className="flex cursor-pointer items-center gap-2 text-sm text-brand-navy dark:text-slate-200"
            >
              <input
                type="checkbox"
                checked={selectedConditions.includes(cond)}
                onChange={() => toggleCondition(cond)}
                className="h-4 w-4 rounded border-slate-300 text-brand-primary focus:ring-emerald-500"
              />
              <span>{cond}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div>
        <label className="cc-label text-xs uppercase tracking-wider text-brand-muted">Brand</label>
        <select
          value={brand}
          onChange={(e) => updateParam('brand', e.target.value)}
          className="cc-input py-2 text-xs"
        >
          <option value="all">All Brands</option>
          {facets.brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Pickup Location */}
      <div>
        <label className="cc-label text-xs uppercase tracking-wider text-brand-muted">
          Campus Pickup Spot
        </label>
        <select
          value={pickupLocation}
          onChange={(e) => updateParam('pickupLocation', e.target.value)}
          className="cc-input py-2 text-xs"
        >
          <option value="all">All Pickup Locations</option>
          {(facets.pickupLocations.length ? facets.pickupLocations : CAMPUS_PICKUP_LOCATIONS).map(
            (loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            )
          )}
        </select>
      </div>

      {/* Seller Rating */}
      <div>
        <label className="cc-label text-xs uppercase tracking-wider text-brand-muted">
          Minimum Seller Rating
        </label>
        <select
          value={minSellerRating}
          onChange={(e) => updateParam('minSellerRating', e.target.value)}
          className="cc-input py-2 text-xs"
        >
          <option value="">Any Rating</option>
          <option value="4.5">4.5★ & above</option>
          <option value="4">4.0★ & above</option>
          <option value="3">3.0★ & above</option>
        </select>
      </div>

      {/* Toggles */}
      <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <label className="flex cursor-pointer items-center justify-between text-sm text-brand-navy dark:text-slate-200">
          <span>Negotiable Only</span>
          <input
            type="checkbox"
            checked={negotiable === 'true'}
            onChange={(e) => updateParam('negotiable', e.target.checked ? 'true' : '')}
            className="h-4 w-4 rounded text-brand-primary focus:ring-emerald-500"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between text-sm text-brand-navy dark:text-slate-200">
          <span>Available Only</span>
          <input
            type="checkbox"
            checked={availableOnly !== 'false'}
            onChange={(e) => updateParam('availableOnly', e.target.checked ? 'true' : 'false')}
            className="h-4 w-4 rounded text-brand-primary focus:ring-emerald-500"
          />
        </label>
      </div>
    </div>
  );

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Search & Controls */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl dark:text-white">
                Explore Campus Marketplace
              </h1>
              <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
                Showing {pagination.total} verified campus {pagination.total === 1 ? 'listing' : 'listings'}
                {q ? ` for "${q}"` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="flex-1">
              <SearchBar
                initialValue={q}
                onSearchSubmit={(term) => updateParam('q', term)}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="lg:hidden"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>

              <select
                aria-label="Sort listings"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="cc-input h-11 w-48 py-2 text-sm"
              >
                <option value="newest">Newest Listings</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="most_viewed">Most Viewed</option>
                <option value="discount_desc">Biggest Discount</option>
              </select>

              <div className="flex rounded-xl border border-brand-border bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setLayout('grid')}
                  aria-label="Grid view"
                  className={`rounded-lg p-1.5 ${
                    layout === 'grid'
                      ? 'bg-brand-primary text-white'
                      : 'text-brand-muted hover:text-brand-navy'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLayout('list')}
                  aria-label="List view"
                  className={`rounded-lg p-1.5 ${
                    layout === 'list'
                      ? 'bg-brand-primary text-white'
                      : 'text-brand-muted hover:text-brand-navy'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-6">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden w-64 shrink-0 lg:block">
            <div className="cc-card sticky top-20 p-5">{filterPanelContent}</div>
          </aside>

          {/* Results Grid / List */}
          <div className="min-w-0 flex-1">
            {loading ? (
              <ProductGridSkeleton count={8} />
            ) : products.length === 0 ? (
              <EmptyState
                variant="search"
                title="No matching campus items found"
                description="Try broadening your price range, clearing condition filters, or searching another keyword."
                actionLabel="Clear All Filters"
                onAction={clearAllFilters}
              />
            ) : layout === 'grid' ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} layout="grid" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} layout="list" />
                ))}
              </div>
            )}

            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              onPageChange={(nextPage) => updateParam('page', String(nextPage))}
            />
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 h-full w-80 overflow-y-auto bg-white p-5 shadow-xl dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-heading text-base font-bold">Filter Listings</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}
    </MainLayout>
  );
}
