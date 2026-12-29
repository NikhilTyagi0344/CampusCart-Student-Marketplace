import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, MapPin, ShoppingCart, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { ConditionBadge } from '../common/Badge';
import RatingStars from '../common/RatingStars';
import { formatINR, getAssetUrl } from '../../utils/formatters';
import useAuthStore from '../../store/useAuthStore';
import useWishlistStore from '../../store/useWishlistStore';
import useCartStore from '../../store/useCartStore';

/**
 * Reusable marketplace product card supporting both Grid and List layouts,
 * animated Framer Motion wishlist toggling, discount badges, and quick cart add.
 */
export default function ProductCard({ product, layout = 'grid' }) {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentUser = useAuthStore((s) => s.user);
  const wishlistedIds = useWishlistStore((s) => s.wishlistedIds);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const addToCart = useCartStore((s) => s.addToCart);

  const isWishlisted = wishlistedIds.includes(product._id);
  const isOwnListing =
    currentUser &&
    (product.seller?._id === currentUser._id || product.seller === currentUser._id);
  const primaryImage = getAssetUrl(product.images?.[0]?.url);

  const handleWishlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.error('Please log in to save items to your wishlist.');
      navigate('/login');
      return;
    }
    try {
      const res = await toggleWishlist(product._id);
      toast.success(res.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update wishlist');
    }
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.error('Please log in to add items to your cart.');
      navigate('/login');
      return;
    }
    try {
      await addToCart(product._id);
      toast.success('Added to shopping cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add to cart');
    }
  };

  if (layout === 'list') {
    return (
      <Link
        to={`/products/${product._id}`}
        className="cc-card group flex flex-col gap-4 overflow-hidden p-4 hover:shadow-card-hover sm:flex-row"
      >
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 sm:w-56">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-brand-muted">
              No image
            </div>
          )}
          {product.discountPercent > 0 && (
            <span className="absolute left-2.5 top-2.5 rounded-lg bg-brand-accent px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
              -{product.discountPercent}%
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between gap-2">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
                  {product.category?.name || product.categoryName}
                </p>
                <h3 className="mt-0.5 font-heading text-base font-bold text-brand-navy transition-colors group-hover:text-brand-primary dark:text-white">
                  {product.title}
                </h3>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.8 }}
                onClick={handleWishlistClick}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className={`rounded-full p-2 transition ${
                  isWishlisted
                    ? 'bg-red-50 text-red-500 dark:bg-red-950/60'
                    : 'bg-slate-100 text-slate-500 hover:text-red-500 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </motion.button>
            </div>
            <p className="mt-1.5 line-clamp-2 text-sm text-brand-muted dark:text-slate-400">
              {product.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-xl font-extrabold text-brand-navy dark:text-white">
                {formatINR(product.sellingPrice)}
              </span>
              {product.originalPrice > product.sellingPrice && (
                <span className="text-xs text-brand-muted line-through">
                  {formatINR(product.originalPrice)}
                </span>
              )}
              <ConditionBadge condition={product.condition} />
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-xs text-brand-muted dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-brand-primary" />
                {product.pickupLocation}
              </span>
              {!isOwnListing && product.status === 'available' && (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Add to Cart
                </button>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/products/${product._id}`}
      className="cc-card group flex flex-col overflow-hidden p-3 hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      {/* Product Photo Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-emerald-50/50 dark:bg-slate-800">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-brand-muted">
            No image uploaded
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
          {product.discountPercent > 0 && (
            <span className="rounded-lg bg-brand-accent px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
              -{product.discountPercent}% OFF
            </span>
          )}
          {product.status !== 'available' && (
            <span className="rounded-lg bg-slate-900/85 px-2 py-0.5 text-[11px] font-semibold uppercase text-white">
              {product.status}
            </span>
          )}
        </div>

        {/* Animated Wishlist Heart */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.78 }}
          animate={isWishlisted ? { scale: [1, 1.2, 1] } : { scale: 1 }}
          transition={{ duration: 0.25 }}
          onClick={handleWishlistClick}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-2.5 top-2.5 rounded-full p-2 shadow-sm backdrop-blur transition ${
            isWishlisted
              ? 'bg-red-500 text-white'
              : 'bg-white/90 text-slate-600 hover:text-red-500 dark:bg-slate-900/85 dark:text-slate-300'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </motion.button>

        {/* Quick Negotiable Pill */}
        {product.isNegotiable && product.status === 'available' && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-brand-dark shadow-sm backdrop-blur dark:bg-slate-900/85 dark:text-emerald-300">
            <Tag className="h-3 w-3 text-brand-primary" />
            Negotiable
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className="mt-3 flex flex-1 flex-col justify-between px-1">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-brand-primary">
              {product.category?.name || product.categoryName}
            </span>
            <ConditionBadge condition={product.condition} />
          </div>

          <h3 className="mt-1.5 line-clamp-2 font-heading text-sm font-bold leading-snug text-brand-navy transition-colors group-hover:text-brand-primary dark:text-white">
            {product.title}
          </h3>
        </div>

        <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-heading text-lg font-extrabold text-brand-navy dark:text-white">
                {formatINR(product.sellingPrice)}
              </span>
              {product.originalPrice > product.sellingPrice && (
                <span className="text-xs text-brand-muted line-through">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
            {!isOwnListing && product.status === 'available' && (
              <button
                type="button"
                onClick={handleAddToCart}
                aria-label="Add to cart"
                className="rounded-lg bg-emerald-50 p-1.5 text-brand-primary transition hover:bg-brand-primary hover:text-white dark:bg-emerald-950/60 dark:hover:bg-brand-primary"
              >
                <ShoppingCart className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-brand-muted dark:text-slate-400">
            <span className="truncate font-medium">
              {product.seller?.fullName || 'Student Seller'}
            </span>
            <RatingStars
              rating={product.seller?.ratingAverage || 0}
              count={product.seller?.ratingCount || 0}
            />
          </div>

          <div className="flex items-center gap-1 truncate text-[11px] text-brand-muted dark:text-slate-400">
            <MapPin className="h-3 w-3 shrink-0 text-brand-primary" />
            <span className="truncate">{product.pickupLocation}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
