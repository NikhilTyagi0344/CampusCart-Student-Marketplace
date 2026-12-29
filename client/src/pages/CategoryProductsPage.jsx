import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import ProductCard from '../components/products/ProductCard';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import { ProductGridSkeleton } from '../components/common/Skeletons';
import api from '../services/api';
import { getCategoryIcon } from '../utils/categoryIcons';

export default function CategoryProductsPage() {
  const { slug } = useParams();
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [slug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const reqs = [
      api.get('/products', {
        params: {
          category: slug || 'all',
          sort,
          page,
          limit: 12,
        },
      }),
    ];
    if (slug) {
      reqs.push(api.get(`/categories/${slug}`).catch(() => ({ data: { category: null } })));
    }

    Promise.all(reqs)
      .then(([prodRes, catRes]) => {
        if (!active) return;
        setProducts(prodRes.data.products || []);
        setPagination(prodRes.data.pagination || { page: 1, pages: 1, total: 0 });
        setActiveCategory(catRes?.data?.category || null);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, sort, page]);

  const ActiveIcon = getCategoryIcon(activeCategory?.icon);

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Category Directory Strip */}
        {!slug ? (
          <div className="mb-8">
            <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl dark:text-white">
              All Product Categories
            </h1>
            <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
              Select a campus category to filter textbooks, electronics, hostel essentials, and more.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {categories.map((cat) => {
                const Icon = getCategoryIcon(cat.icon);
                return (
                  <Link
                    key={cat._id}
                    to={`/categories/${cat.slug}`}
                    className="cc-card group flex flex-col justify-between p-4 hover:-translate-y-0.5 hover:border-brand-primary hover:shadow-card-hover"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-brand-primary transition group-hover:bg-brand-primary group-hover:text-white dark:bg-emerald-950/70">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-brand-navy dark:bg-slate-800 dark:text-slate-200">
                        {cat.productCount || 0}
                      </span>
                    </div>
                    <div className="mt-3">
                      <h2 className="font-heading text-sm font-bold text-brand-navy dark:text-white">
                        {cat.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-brand-muted dark:text-slate-400">
                        {cat.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mb-8 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-6 dark:border-slate-800 dark:bg-slate-900">
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Categories
            </Link>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-primary text-white shadow-sm">
                  <ActiveIcon className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl dark:text-white">
                    {activeCategory?.name || 'Category Listings'}
                  </h1>
                  <p className="mt-0.5 text-sm text-brand-muted dark:text-slate-400">
                    {activeCategory?.description || 'Browse verified campus listings.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="cc-input w-44 py-2 text-sm"
                >
                  <option value="newest">Newest Listings</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="most_viewed">Most Viewed</option>
                </select>
                <Link
                  to={`/explore?category=${slug}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-primary hover:underline"
                >
                  Advanced Filters
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Filtered Listings */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold text-brand-navy dark:text-white">
            {slug ? `${pagination.total} Available Listings` : 'Browse Latest Listings Across Categories'}
          </h2>
        </div>

        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : products.length === 0 ? (
          <EmptyState
            variant="listings"
            title="No active listings in this category yet"
            description="Be the first student to sell an item in this category or explore other campus deals."
            actionLabel="Sell an Item"
            actionTo="/sell"
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}

        <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
      </div>
    </MainLayout>
  );
}
