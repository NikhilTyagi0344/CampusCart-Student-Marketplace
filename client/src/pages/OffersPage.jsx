import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Handshake, ShoppingBag, X } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/common/Button';
import { StatusBadge } from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import api from '../services/api';
import { formatINR, formatRelativeTime, getAssetUrl } from '../utils/formatters';

export default function OffersPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('received');
  const [sentOffers, setSentOffers] = useState([]);
  const [receivedOffers, setReceivedOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [counterTarget, setCounterTarget] = useState(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [counterMsg, setCounterMsg] = useState('');

  const loadOffers = () => {
    setLoading(true);
    api
      .get('/offers')
      .then((res) => {
        setSentOffers(res.data.sentOffers || []);
        setReceivedOffers(res.data.receivedOffers || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const handleAction = async (offerId, action, extra = {}) => {
    try {
      await api.patch(`/offers/${offerId}/respond`, { action, ...extra });
      toast.success('Offer updated!');
      setCounterTarget(null);
      loadOffers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const activeList = tab === 'received' ? receivedOffers : sentOffers;

  return (
    <DashboardLayout
      title="Price Offers & Negotiations"
      subtitle="Respond to buyer proposals, send counteroffers, or check out at your agreed price."
    >
      <div className="mb-5 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('received')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'received'
              ? 'bg-brand-primary text-white'
              : 'border border-brand-border bg-white text-brand-navy dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          Received Offers ({receivedOffers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sent')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'sent'
              ? 'bg-brand-primary text-white'
              : 'border border-brand-border bg-white text-brand-navy dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          Sent Offers ({sentOffers.length})
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="cc-card h-28 animate-pulse" />
          ))}
        </div>
      ) : activeList.length === 0 ? (
        <EmptyState
          variant="orders"
          title={tab === 'received' ? 'No offers received yet' : 'No sent offers yet'}
          description="Negotiable listings let buyers propose fair student prices directly."
          actionLabel="Explore Negotiable Deals"
          actionTo="/explore?negotiable=true"
        />
      ) : (
        <div className="space-y-4">
          {activeList.map((offer) => (
            <div key={offer._id} className="cc-card p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-start gap-3.5">
                  <Link
                    to={`/products/${offer.product?._id}`}
                    className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100"
                  >
                    <img
                      src={getAssetUrl(offer.product?.images?.[0]?.url)}
                      alt={offer.product?.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={offer.status} />
                      <span className="text-xs text-brand-muted">
                        {formatRelativeTime(offer.updatedAt)}
                      </span>
                    </div>
                    <Link
                      to={`/products/${offer.product?._id}`}
                      className="mt-1 block font-heading text-base font-bold text-brand-navy hover:text-brand-primary dark:text-white"
                    >
                      {offer.product?.title}
                    </Link>
                    <p className="text-xs text-brand-muted">
                      Listed Price: {formatINR(offer.product?.sellingPrice)} •{' '}
                      {tab === 'received'
                        ? `Buyer: ${offer.buyer?.fullName}`
                        : `Seller: ${offer.seller?.fullName}`}
                    </p>
                    {offer.message && (
                      <p className="mt-1.5 text-xs italic text-brand-navy dark:text-slate-300">
                        &ldquo;{offer.message}&rdquo;
                      </p>
                    )}
                    {offer.sellerMessage && (
                      <p className="mt-1 text-xs font-medium text-brand-primary">
                        Seller note: &ldquo;{offer.sellerMessage}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="text-right">
                    <p className="text-xs text-brand-muted">Proposed Offer</p>
                    <p className="font-heading text-xl font-extrabold text-brand-primary">
                      {formatINR(offer.proposedPrice)}
                    </p>
                    {offer.counterPrice && (
                      <p className="text-xs font-bold text-brand-accent">
                        Counteroffer: {formatINR(offer.counterPrice)}
                      </p>
                    )}
                  </div>

                  {/* Seller Controls */}
                  {tab === 'received' && offer.status === 'Pending' && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleAction(offer._id, 'accept')}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() => {
                          setCounterTarget(offer);
                          setCounterPrice(
                            String(
                              Math.round((offer.proposedPrice + offer.product.sellingPrice) / 2)
                            )
                          );
                        }}
                      >
                        <Handshake className="h-3.5 w-3.5" />
                        Counter
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAction(offer._id, 'reject')}
                        className="text-red-500"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </div>
                  )}

                  {/* Buyer Controls */}
                  {tab === 'sent' && offer.status === 'Pending' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleAction(offer._id, 'withdraw')}
                    >
                      Withdraw Offer
                    </Button>
                  )}

                  {tab === 'sent' && offer.status === 'Countered' && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleAction(offer._id, 'accept_counter')}
                      >
                        Accept {formatINR(offer.counterPrice)}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAction(offer._id, 'reject_counter')}
                      >
                        Decline
                      </Button>
                    </div>
                  )}

                  {tab === 'sent' &&
                    offer.status === 'Accepted' &&
                    offer.product?.status === 'available' && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => navigate(`/checkout?productId=${offer.product._id}`)}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Buy at {formatINR(offer.acceptedPrice)}
                      </Button>
                    )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Counteroffer Modal */}
      {counterTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="counter-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-brand-border bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h3 className="font-heading text-lg font-bold text-brand-navy dark:text-white">
              Send Counteroffer
            </h3>
            <p className="mt-1 text-xs text-brand-muted">
              Buyer offered {formatINR(counterTarget.proposedPrice)}. Listed price:{' '}
              {formatINR(counterTarget.product?.sellingPrice)}.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="cc-label">Counter Price (₹)</label>
                <input
                  type="number"
                  min="1"
                  max={counterTarget.product?.sellingPrice}
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(e.target.value)}
                  className="cc-input"
                />
              </div>
              <div>
                <label className="cc-label">Note to Buyer (Optional)</label>
                <textarea
                  rows={2}
                  value={counterMsg}
                  onChange={(e) => setCounterMsg(e.target.value)}
                  placeholder="e.g. Final campus price including protective case."
                  className="cc-input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setCounterTarget(null)}>
                  Cancel
                </Button>
                <Button
                  variant="accent"
                  onClick={() =>
                    handleAction(counterTarget._id, 'counter', {
                      counterPrice: Number(counterPrice),
                      message: counterMsg,
                    })
                  }
                >
                  Send Counteroffer
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
