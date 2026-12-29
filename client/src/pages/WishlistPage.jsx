import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Trash2, TrendingDown } from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import { ConditionBadge, StatusBadge } from '../components/common/Badge';
import useWishlistStore from '../store/useWishlistStore';
import useCartStore from '../store/useCartStore';
import { formatINR, getAssetUrl } from '../utils/formatters';

export default function WishlistPage() {
  const { items, loading, fetchWishlist, removeFromWishlist } = useWishlistStore();
  const addToCart = useCartStore((s) => s.addToCart);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const handleMoveToCart = async (productId) => {
    try {
      await addToCart(productId);
      toast.success('Added to shopping cart!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add item to cart');
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl dark:text-white">
              My Wishlist
            </h1>
            <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
              Saved campus listings with automatic price-drop tracking.
            </p>
          </div>
          <Link to="/explore">
            <Button variant="outline">Explore More</Button>
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="cc-card h-64 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            variant="wishlist"
            title="Your wishlist is empty"
            description="Tap the heart icon on any textbook, gadget, or bike to save it here."
            actionLabel="Browse Campus Deals"
            actionTo="/explore"
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(({ _id, product, priceDropped, priceDropAmount }) => (
              <div key={_id} className="cc-card flex flex-col overflow-hidden p-4">
                <Link
                  to={`/products/${product._id}`}
                  className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800"
                >
                  <img
                    src={getAssetUrl(product.images?.[0]?.url)}
                    alt={product.title}
                    className="h-full w-full object-cover"
                  />
                  {priceDropped && (
                    <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-brand-accent px-2.5 py-1 text-[11px] font-bold text-white shadow">
                      <TrendingDown className="h-3.5 w-3.5" />
                      Price Dropped {formatINR(priceDropAmount)}!
                    </span>
                  )}
                </Link>

                <div className="mt-3 flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <ConditionBadge condition={product.condition} />
                      <StatusBadge status={product.status} />
                    </div>
                    <Link
                      to={`/products/${product._id}`}
                      className="mt-2 block font-heading text-base font-bold text-brand-navy hover:text-brand-primary dark:text-white"
                    >
                      {product.title}
                    </Link>
                    <p className="mt-1 font-heading text-lg font-extrabold text-brand-primary">
                      {formatINR(product.sellingPrice)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={product.status !== 'available'}
                      onClick={() => handleMoveToCart(product._id)}
                      className="flex-1"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Add to Cart
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeFromWishlist(product._id)}
                      aria-label="Remove from wishlist"
                      className="text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
