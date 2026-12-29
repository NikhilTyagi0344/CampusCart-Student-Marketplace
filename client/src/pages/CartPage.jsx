import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark, ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/Badge';
import useCartStore from '../store/useCartStore';
import { formatINR, getAssetUrl } from '../utils/formatters';

export default function CartPage() {
  const navigate = useNavigate();
  const { items, summary, loading, fetchCart, toggleSaveForLater, removeFromCart, clearCart } =
    useCartStore();

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const activeItems = items.filter((i) => !i.savedForLater);
  const savedItems = items.filter((i) => i.savedForLater);
  const hasUnavailableActive = activeItems.some((i) => !i.isAvailable);

  return (
    <MainLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl dark:text-white">
              Shopping Cart
            </h1>
            <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
              {summary.activeCount} active {summary.activeCount === 1 ? 'item' : 'items'} ready for
              campus pickup
            </p>
          </div>
          {activeItems.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await clearCart();
                toast.success('Cart cleared');
              }}
            >
              Clear Active Cart
            </Button>
          )}
        </div>

        {loading ? (
          <div className="cc-card h-64 animate-pulse" />
        ) : items.length === 0 ? (
          <EmptyState
            variant="cart"
            title="Your shopping cart is empty"
            description="Add textbooks, scientific calculators, or gadgets to coordinate a campus meetup."
            actionLabel="Start Shopping"
            actionTo="/explore"
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Cart Items List */}
            <div className="space-y-6 lg:col-span-8">
              {activeItems.length === 0 ? (
                <div className="cc-card p-6 text-center text-sm text-brand-muted">
                  No active items in cart. Move an item up from Saved for Later below!
                </div>
              ) : (
                <div className="space-y-3">
                  {activeItems.map((item) => (
                    <div
                      key={item._id}
                      className="cc-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <Link
                        to={`/products/${item.product._id}`}
                        className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800"
                      >
                        <img
                          src={getAssetUrl(item.product.images?.[0]?.url)}
                          alt={item.product.title}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={item.product.status} />
                          {item.agreedPrice && (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-brand-dark">
                              Accepted Offer
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/products/${item.product._id}`}
                          className="mt-1 block truncate font-heading text-base font-bold text-brand-navy hover:text-brand-primary dark:text-white"
                        >
                          {item.product.title}
                        </Link>
                        <p className="text-xs text-brand-muted">
                          Seller: {item.product.seller?.fullName} • {item.product.pickupLocation}
                        </p>
                        {!item.isAvailable && (
                          <p className="mt-1 text-xs font-semibold text-red-500">
                            Unavailable — remove or save for later before checkout.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <div className="text-right">
                          <span className="font-heading text-lg font-extrabold text-brand-primary">
                            {formatINR(item.effectivePrice)}
                          </span>
                          {item.product.originalPrice > item.effectivePrice && (
                            <span className="ml-2 text-xs text-brand-muted line-through">
                              {formatINR(item.product.originalPrice)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSaveForLater(item.product._id, true)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-muted hover:text-brand-primary"
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                            Save for later
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product._id)}
                            aria-label="Remove item"
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Saved for Later */}
              {savedItems.length > 0 && (
                <div>
                  <h2 className="mb-3 font-heading text-base font-bold text-brand-navy dark:text-white">
                    Saved for Later ({savedItems.length})
                  </h2>
                  <div className="space-y-3">
                    {savedItems.map((item) => (
                      <div
                        key={item._id}
                        className="cc-card flex items-center justify-between gap-4 p-4 opacity-90"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={getAssetUrl(item.product.images?.[0]?.url)}
                            alt={item.product.title}
                            className="h-14 w-16 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/products/${item.product._id}`}
                              className="block truncate text-sm font-bold text-brand-navy dark:text-white"
                            >
                              {item.product.title}
                            </Link>
                            <p className="text-xs font-bold text-brand-primary">
                              {formatINR(item.effectivePrice)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={!item.isAvailable}
                            onClick={() => toggleSaveForLater(item.product._id, false)}
                          >
                            Move to Cart
                          </Button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product._id)}
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Price Summary */}
            <div className="lg:col-span-4">
              <div className="cc-card sticky top-20 p-6">
                <h2 className="font-heading text-lg font-extrabold text-brand-navy dark:text-white">
                  Order Summary
                </h2>
                <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-sm dark:border-slate-800">
                  <div className="flex justify-between text-brand-muted">
                    <span>Original MRP Value</span>
                    <span>{formatINR(summary.subtotalOriginal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Student & Offer Savings</span>
                    <span>-{formatINR(summary.totalSavings)}</span>
                  </div>
                  <div className="flex justify-between text-brand-muted">
                    <span>Campus Pickup Fee</span>
                    <span className="font-semibold text-emerald-600">FREE</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-heading text-base font-bold text-brand-navy dark:text-white">
                    Payable on Meetup
                  </span>
                  <span className="font-heading text-2xl font-extrabold text-brand-primary">
                    {formatINR(summary.subtotalSelling)}
                  </span>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  disabled={activeItems.length === 0 || hasUnavailableActive}
                  onClick={() => navigate('/checkout')}
                  className="mt-5 w-full"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <p className="mt-3 text-center text-xs text-brand-muted">
                  Offline Cash or UPI payment only after inspecting item on campus.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
