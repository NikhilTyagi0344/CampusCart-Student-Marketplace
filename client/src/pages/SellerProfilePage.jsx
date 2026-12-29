import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, GraduationCap, MapPin } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import ProductCard from '../components/products/ProductCard';
import RatingStars from '../components/common/RatingStars';
import api from '../services/api';
import { formatDate, getAssetUrl } from '../utils/formatters';

export default function SellerProfilePage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/auth/sellers/${id}`)
      .then((res) => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-6xl animate-pulse px-4 py-10">
          <div className="cc-card h-44" />
        </div>
      </MainLayout>
    );
  }

  if (!data?.seller) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <h1 className="font-heading text-2xl font-bold">Seller Not Found</h1>
        </div>
      </MainLayout>
    );
  }

  const { seller, stats, listings = [], reviews = [] } = data;

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Seller Header */}
        <div className="cc-card p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              {seller.avatar ? (
                <img
                  src={getAssetUrl(seller.avatar)}
                  alt={seller.fullName}
                  className="h-20 w-20 rounded-2xl object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-primary font-heading text-3xl font-extrabold text-white">
                  {seller.fullName?.[0]}
                </div>
              )}
              <div>
                <h1 className="font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
                  {seller.fullName}
                </h1>
                <p className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-brand-muted">
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="h-3.5 w-3.5 text-brand-primary" />
                    {seller.branch} • {seller.academicYear}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-brand-primary" />
                    {seller.hostelOrBlock}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Joined {formatDate(seller.createdAt)}
                  </span>
                </p>
                {seller.bio && (
                  <p className="mt-2 max-w-xl text-sm text-brand-navy dark:text-slate-300">
                    {seller.bio}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-950/50">
                <p className="font-heading text-xl font-extrabold text-brand-primary">
                  {stats?.activeListings ?? 0}
                </p>
                <p className="text-[11px] font-medium text-brand-muted">Active</p>
              </div>
              <div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">
                <p className="font-heading text-xl font-extrabold text-brand-navy dark:text-white">
                  {stats?.soldItems ?? 0}
                </p>
                <p className="text-[11px] font-medium text-brand-muted">Sold</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3 dark:bg-amber-950/40">
                <p className="font-heading text-xl font-extrabold text-amber-600">
                  {seller.ratingAverage ? seller.ratingAverage.toFixed(1) : 'New'}
                </p>
                <p className="text-[11px] font-medium text-brand-muted">
                  {seller.ratingCount || 0} reviews
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Seller Listings */}
        <section className="mt-8">
          <h2 className="font-heading text-xl font-extrabold text-brand-navy dark:text-white">
            Active Listings ({listings.length})
          </h2>
          {listings.length === 0 ? (
            <p className="mt-3 text-sm text-brand-muted">No active listings right now.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {listings.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* Verified Reviews */}
        <section className="mt-10">
          <h2 className="font-heading text-xl font-extrabold text-brand-navy dark:text-white">
            Verified Buyer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 text-sm text-brand-muted">No reviews yet.</p>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {reviews.map((rev) => (
                <div key={rev._id} className="cc-card p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-brand-navy dark:text-white">
                        {rev.reviewer?.fullName}
                      </p>
                      <p className="text-xs text-brand-muted">{rev.product?.title}</p>
                    </div>
                    <RatingStars rating={rev.rating} />
                  </div>
                  {rev.title && (
                    <p className="mt-2 text-xs font-bold text-brand-primary">{rev.title}</p>
                  )}
                  <p className="mt-1 text-sm text-brand-muted dark:text-slate-300">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  );
}
