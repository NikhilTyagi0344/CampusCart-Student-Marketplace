import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  Eye,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Tag,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import ProductImageGallery from '../components/products/ProductImageGallery';
import ProductCard from '../components/products/ProductCard';
import Button from '../components/common/Button';
import { ConditionBadge, StatusBadge } from '../components/common/Badge';
import RatingStars from '../components/common/RatingStars';
import api from '../services/api';
import useAuthStore from '../store/useAuthStore';
import useCartStore from '../store/useCartStore';
import useWishlistStore from '../store/useWishlistStore';
import { formatDate, formatINR, getAssetUrl } from '../utils/formatters';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const addToCart = useCartStore((s) => s.addToCart);
  const wishlistedIds = useWishlistStore((s) => s.wishlistedIds);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  const [product, setProduct] = useState(null);
  const [sellerStats, setSellerStats] = useState({ soldCount: 0 });
  const [similarProducts, setSimilarProducts] = useState([]);
  const [affordableAlternatives, setAffordableAlternatives] = useState([]);
  const [sellerReviews, setSellerReviews] = useState([]);
  const [acceptedOffer, setAcceptedOffer] = useState(null);
  const [loading, setLoading] = useState(true);

  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerSubmitting, setOfferSubmitting] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Counterfeit or Misleading');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => {
        if (!active) return;
        const p = res.data.product;
        setProduct(p);
        setSellerStats(res.data.sellerStats || { soldCount: 0 });
        setSimilarProducts(res.data.similarProducts || []);
        setAffordableAlternatives(res.data.affordableAlternatives || []);
        setSellerReviews(res.data.sellerReviews || []);
        setOfferPrice(String(Math.max(1, Math.round(p.sellingPrice * 0.85))));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    if (isAuthenticated) {
      api
        .get('/offers')
        .then((res) => {
          if (!active) return;
          const matched = (res.data.sentOffers || []).find(
            (o) => o.product?._id === id && o.status === 'Accepted'
          );
          setAcceptedOffer(matched || null);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [id, isAuthenticated]);

  if (loading) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="aspect-[4/3] rounded-2xl bg-slate-200 lg:col-span-6 dark:bg-slate-800" />
            <div className="space-y-4 lg:col-span-6">
              <div className="h-8 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-10 w-40 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-32 w-full rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!product) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <h1 className="font-heading text-2xl font-bold text-brand-navy dark:text-white">
            Product Listing Not Found
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            This item may have been removed or marked as draft by the seller.
          </p>
          <Link to="/explore" className="mt-6 inline-block">
            <Button variant="primary">Explore Marketplace</Button>
          </Link>
        </div>
      </MainLayout>
    );
  }

  const isOwner = user && product.seller?._id === user._id;
  const isAvailable = product.status === 'available' && product.stock >= 1;
  const isWishlisted = wishlistedIds.includes(product._id);
  const effectivePrice = acceptedOffer?.acceptedPrice || product.sellingPrice;

  const requireAuth = () => {
    if (!isAuthenticated) {
      toast.error('Please sign in first to continue.');
      navigate('/login', { state: { from: `/products/${product._id}` } });
      return false;
    }
    return true;
  };

  const handleBuyNow = () => {
    if (!requireAuth()) return;
    navigate(`/checkout?productId=${product._id}`);
  };

  const handleAddToCart = async () => {
    if (!requireAuth()) return;
    try {
      await addToCart(product._id);
      toast.success('Added to your shopping cart!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add item to cart');
    }
  };

  const handleWishlist = async () => {
    if (!requireAuth()) return;
    try {
      const res = await toggleWishlist(product._id);
      toast.success(res.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Wishlist update failed');
    }
  };

  const handleMessageSeller = async () => {
    if (!requireAuth()) return;
    try {
      const { data } = await api.post('/conversations', {
        productId: product._id,
        recipientId: product.seller._id,
      });
      navigate(`/messages/${data.conversation._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not open chat with seller');
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Product link copied to clipboard!');
      }
    } catch {
      await navigator.clipboard?.writeText(shareUrl).catch(() => {});
      toast.success('Product link copied!');
    }
  };

  const handleOfferSubmit = async (e) => {
    e.preventDefault();
    setOfferSubmitting(true);
    try {
      await api.post('/offers', {
        productId: product._id,
        proposedPrice: Number(offerPrice),
        message: offerMessage,
      });
      toast.success('Offer sent! Track seller responses under Offers.');
      setOfferModalOpen(false);
      setOfferMessage('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send offer');
    } finally {
      setOfferSubmitting(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReportSubmitting(true);
    try {
      await api.post('/reports', {
        targetType: 'product',
        targetId: product._id,
        reason: reportReason,
        details: reportDetails,
      });
      toast.success('Listing reported to campus administrators.');
      setReportModalOpen(false);
      setReportDetails('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit report');
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-brand-muted">
          <Link to="/" className="hover:text-brand-primary">
            Home
          </Link>
          <span>/</span>
          <Link
            to={`/categories/${product.category?.slug || ''}`}
            className="hover:text-brand-primary"
          >
            {product.category?.name || product.categoryName}
          </Link>
          <span>/</span>
          <span className="truncate font-semibold text-brand-navy dark:text-slate-200">
            {product.title}
          </span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Image Gallery */}
          <div className="lg:col-span-6">
            <ProductImageGallery images={product.images} title={product.title} />
          </div>

          {/* Right: Product Info & Actions */}
          <div className="space-y-6 lg:col-span-6">
            <div className="cc-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/categories/${product.category?.slug || ''}`}
                    className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-brand-primary dark:bg-emerald-950/70"
                  >
                    {product.category?.name || product.categoryName}
                  </Link>
                  <ConditionBadge condition={product.condition} />
                  <StatusBadge status={product.status} />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share product"
                    className="rounded-xl border border-brand-border p-2 text-brand-muted hover:text-brand-primary dark:border-slate-700"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  {!isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        if (requireAuth()) setReportModalOpen(true);
                      }}
                      aria-label="Report listing"
                      className="rounded-xl border border-brand-border p-2 text-brand-muted hover:text-red-500 dark:border-slate-700"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <h1 className="mt-3 font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl dark:text-white">
                {product.title}
              </h1>

              {/* Pricing Row */}
              <div className="mt-4 flex flex-wrap items-baseline gap-3">
                <span className="font-heading text-3xl font-extrabold text-brand-primary">
                  {formatINR(effectivePrice)}
                </span>
                {product.originalPrice > effectivePrice && (
                  <span className="text-base text-brand-muted line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                )}
                {product.discountPercent > 0 && (
                  <span className="rounded-lg bg-brand-accent px-2.5 py-1 text-xs font-bold text-white">
                    {product.discountPercent}% OFF
                  </span>
                )}
                {acceptedOffer && (
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-brand-dark">
                    Accepted Offer Applied
                  </span>
                )}
              </div>

              {/* Metadata Grid */}
              <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-xs dark:bg-slate-800/60">
                <div className="flex items-center gap-2 text-brand-navy dark:text-slate-200">
                  <MapPin className="h-4 w-4 shrink-0 text-brand-primary" />
                  <span>
                    <strong className="block text-[11px] text-brand-muted">Pickup Point</strong>
                    {product.pickupLocation}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-brand-navy dark:text-slate-200">
                  <Calendar className="h-4 w-4 shrink-0 text-brand-primary" />
                  <span>
                    <strong className="block text-[11px] text-brand-muted">Listed On</strong>
                    {formatDate(product.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-brand-navy dark:text-slate-200">
                  <Tag className="h-4 w-4 shrink-0 text-brand-accent" />
                  <span>
                    <strong className="block text-[11px] text-brand-muted">Brand / Year</strong>
                    {product.brand} ({product.purchaseYear})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-brand-navy dark:text-slate-200">
                  <Eye className="h-4 w-4 shrink-0 text-brand-muted" />
                  <span>
                    <strong className="block text-[11px] text-brand-muted">Listing Views</strong>
                    {product.viewCount} student views
                  </span>
                </div>
              </div>

              {/* Description */}
              <div className="mt-5">
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-muted">
                  Product Description
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-brand-navy dark:text-slate-200">
                  {product.description}
                </p>
              </div>

              {/* Action Buttons */}
              {isOwner ? (
                <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                  <Link to={`/products/${product._id}/edit`} className="flex-1">
                    <Button variant="primary" size="lg" className="w-full">
                      Edit This Listing
                    </Button>
                  </Link>
                  <Link to="/dashboard/listings">
                    <Button variant="outline" size="lg">
                      My Listings
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Button
                      variant="primary"
                      size="lg"
                      disabled={!isAvailable}
                      onClick={handleBuyNow}
                      className="w-full"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      {isAvailable ? 'Buy Now' : `Currently ${product.status}`}
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      disabled={!isAvailable}
                      onClick={handleAddToCart}
                      className="w-full"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Add to Cart
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {product.isNegotiable && isAvailable && (
                      <Button
                        variant="accent"
                        onClick={() => {
                          if (requireAuth()) setOfferModalOpen(true);
                        }}
                      >
                        <Tag className="h-4 w-4" />
                        Make an Offer
                      </Button>
                    )}

                    <Button variant="outline" onClick={handleMessageSeller}>
                      <MessageSquare className="h-4 w-4 text-brand-primary" />
                      Message Seller
                    </Button>

                    <motion.div whileTap={{ scale: 0.95 }}>
                      <Button
                        variant="outline"
                        onClick={handleWishlist}
                        className={`w-full ${isWishlisted ? 'border-red-300 text-red-600' : ''}`}
                      >
                        <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                        {isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}
                      </Button>
                    </motion.div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-xs text-brand-dark dark:bg-emerald-950/40 dark:text-emerald-300">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-brand-primary" />
                    <span>
                      Pay offline via Cash or UPI only after inspecting the item at{' '}
                      <strong>{product.pickupLocation}</strong>.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Seller Card */}
            {product.seller && (
              <div className="cc-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    {product.seller.avatar ? (
                      <img
                        src={getAssetUrl(product.seller.avatar)}
                        alt={product.seller.fullName}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-primary font-heading text-lg font-bold text-white">
                        {product.seller.fullName?.[0]}
                      </div>
                    )}
                    <div>
                      <Link
                        to={`/sellers/${product.seller._id}`}
                        className="font-heading text-base font-bold text-brand-navy hover:text-brand-primary dark:text-white"
                      >
                        {product.seller.fullName}
                      </Link>
                      <p className="text-xs text-brand-muted">
                        {product.seller.branch} • {product.seller.academicYear}
                      </p>
                      <div className="mt-1 flex items-center gap-3">
                        <RatingStars
                          rating={product.seller.ratingAverage || 0}
                          count={product.seller.ratingCount || 0}
                        />
                        <span className="text-xs text-brand-muted">
                          • {sellerStats.soldCount} items sold
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link to={`/sellers/${product.seller._id}`}>
                    <Button variant="outline" size="sm">
                      View Seller Store
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Seller Verified Reviews */}
        {sellerReviews.length > 0 && (
          <section className="mt-10">
            <h2 className="font-heading text-xl font-extrabold text-brand-navy dark:text-white">
              Recent Seller Reviews
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {sellerReviews.map((rev) => (
                <div key={rev._id} className="cc-card p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-brand-navy dark:text-white">
                      {rev.reviewer?.fullName}
                    </span>
                    <RatingStars rating={rev.rating} />
                  </div>
                  {rev.title && (
                    <p className="mt-1.5 text-xs font-bold text-brand-primary">{rev.title}</p>
                  )}
                  <p className="mt-1 text-sm text-brand-muted dark:text-slate-300">{rev.comment}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Similar Products */}
        {similarProducts.length > 0 && (
          <section className="mt-12">
            <h2 className="font-heading text-xl font-extrabold text-brand-navy dark:text-white">
              Similar Products in {product.category?.name || product.categoryName}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similarProducts.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Affordable Alternatives */}
        {affordableAlternatives.length > 0 && (
          <section className="mt-12">
            <h2 className="font-heading text-xl font-extrabold text-brand-navy dark:text-white">
              Affordable Alternatives
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {affordableAlternatives.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Make an Offer Modal */}
      {offerModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-brand-border bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              aria-label="Close offer modal"
              onClick={() => setOfferModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-brand-muted hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
            <h3
              id="offer-modal-title"
              className="font-heading text-lg font-extrabold text-brand-navy dark:text-white"
            >
              Make a Price Offer
            </h3>
            <p className="mt-1 text-xs text-brand-muted">
              Listed at {formatINR(product.sellingPrice)}. Propose a fair campus price for{' '}
              <strong>{product.title}</strong>.
            </p>
            <form onSubmit={handleOfferSubmit} className="mt-4 space-y-4">
              <div>
                <label className="cc-label" htmlFor="offer-price">
                  Your Offer Price (₹)
                </label>
                <input
                  id="offer-price"
                  type="number"
                  min="1"
                  max={product.sellingPrice - 1}
                  required
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="cc-input"
                />
              </div>
              <div>
                <label className="cc-label" htmlFor="offer-msg">
                  Optional Message to Seller
                </label>
                <textarea
                  id="offer-msg"
                  rows={3}
                  placeholder="e.g. Can meet at Main Library Steps at 5 PM today."
                  value={offerMessage}
                  onChange={(e) => setOfferMessage(e.target.value)}
                  className="cc-input"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOfferModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="accent" loading={offerSubmitting}>
                  Submit Offer
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Listing Modal */}
      {reportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-brand-border bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              aria-label="Close report modal"
              onClick={() => setReportModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-brand-muted hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
            <h3
              id="report-modal-title"
              className="font-heading text-lg font-extrabold text-brand-navy dark:text-white"
            >
              Report Listing
            </h3>
            <p className="mt-1 text-xs text-brand-muted">
              Help keep CampusCart safe. Reports are reviewed by college administrators.
            </p>
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
              <div>
                <label className="cc-label" htmlFor="report-reason">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="cc-input"
                >
                  <option value="Counterfeit or Misleading">Counterfeit or Misleading</option>
                  <option value="Prohibited Campus Item">Prohibited Campus Item</option>
                  <option value="Overpriced or Spam">Overpriced or Spam</option>
                  <option value="Inappropriate Content">Inappropriate Content</option>
                  <option value="Harassment or Fraud">Harassment or Fraud</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="cc-label" htmlFor="report-details">
                  Details
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  placeholder="Describe what looks suspicious..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="cc-input"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setReportModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" loading={reportSubmitting}>
                  Submit Report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
