import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import Button from '../components/common/Button';
import api from '../services/api';
import useCartStore from '../store/useCartStore';
import { CAMPUS_PICKUP_LOCATIONS } from '../utils/categoryIcons';
import { formatINR, getAssetUrl } from '../utils/formatters';

const PICKUP_SLOTS = [
  'Today 4:00 PM - 6:00 PM',
  'Tomorrow 12:30 PM - 2:00 PM (Lunch Break)',
  'Tomorrow 5:00 PM - 6:30 PM',
  'Flexible Campus Hours (10 AM - 6 PM)',
];

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const productIdParam = searchParams.get('productId');

  const { items: cartItems, summary: cartSummary, fetchCart } = useCartStore();
  const [directProduct, setDirectProduct] = useState(null);
  const [directOfferPrice, setDirectOfferPrice] = useState(null);
  const [loading, setLoading] = useState(true);

  const [pickupLocation, setPickupLocation] = useState(CAMPUS_PICKUP_LOCATIONS[0]);
  const [pickupSlot, setPickupSlot] = useState(PICKUP_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState('Campus Pickup - UPI on Meet');
  const [buyerNote, setBuyerNote] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (productIdParam) {
      Promise.all([
        api.get(`/products/${productIdParam}`),
        api.get('/offers').catch(() => ({ data: { sentOffers: [] } })),
      ])
        .then(([prodRes, offerRes]) => {
          if (!active) return;
          const p = prodRes.data.product;
          setDirectProduct(p);
          setPickupLocation(p.pickupLocation || CAMPUS_PICKUP_LOCATIONS[0]);
          const accepted = (offerRes.data.sentOffers || []).find(
            (o) => o.product?._id === productIdParam && o.status === 'Accepted'
          );
          setDirectOfferPrice(accepted?.acceptedPrice || null);
          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    } else {
      fetchCart().finally(() => {
        if (active) setLoading(false);
      });
    }
    return () => {
      active = false;
    };
  }, [productIdParam, fetchCart]);

  // Derive checkout line items either from direct Buy Now URL param or active Cart items.
  // Backend re-verifies product availability and any accepted negotiated offer prices on submit.
  const checkoutItems = productIdParam
    ? directProduct
      ? [
          {
            product: directProduct,
            effectivePrice: directOfferPrice || directProduct.sellingPrice,
            agreedPrice: directOfferPrice,
          },
        ]
      : []
    : cartItems.filter((i) => !i.savedForLater && i.isAvailable);

  const totalPayable = productIdParam
    ? checkoutItems.reduce((sum, i) => sum + i.effectivePrice, 0)
    : cartSummary.subtotalSelling;

  const totalOriginal = productIdParam
    ? checkoutItems.reduce((sum, i) => sum + (i.product.originalPrice || i.effectivePrice), 0)
    : cartSummary.subtotalOriginal;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!checkoutItems.length) {
      toast.error('No available items to place order.');
      return;
    }

    setPlacingOrder(true);
    try {
      const payload = {
        ...(productIdParam ? { productId: productIdParam } : { fromCart: true }),
        pickupLocation,
        pickupSlot,
        paymentMethod,
        buyerNote,
      };
      const { data } = await api.post('/orders', payload);
      if (!productIdParam) {
        await fetchCart();
      }
      toast.success(data.message || 'Order placed!');
      navigate(`/orders/${data.order._id}/confirmation`, {
        state: { orders: data.orders },
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not place order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl dark:text-white">
          Campus Pickup Checkout
        </h1>
        <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
          Reserve your item atomically and coordinate a safe campus meetup. Zero online payment required.
        </p>

        {loading ? (
          <div className="mt-6 cc-card h-64 animate-pulse" />
        ) : checkoutItems.length === 0 ? (
          <div className="mt-6 cc-card p-8 text-center">
            <p className="text-sm text-brand-muted">No available items ready for checkout.</p>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="mt-6 grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="cc-card space-y-4 p-6">
                <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-brand-navy dark:text-white">
                  <MapPin className="h-5 w-5 text-brand-primary" />
                  Pickup Details
                </h2>

                <div>
                  <label className="cc-label" htmlFor="pickup-loc">
                    Campus Pickup Landmark
                  </label>
                  <select
                    id="pickup-loc"
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    className="cc-input"
                  >
                    {CAMPUS_PICKUP_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="cc-label" htmlFor="pickup-slot">
                    Preferred Meetup Window
                  </label>
                  <select
                    id="pickup-slot"
                    value={pickupSlot}
                    onChange={(e) => setPickupSlot(e.target.value)}
                    className="cc-input"
                  >
                    {PICKUP_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="cc-label">Payment Method (Offline Only)</label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      'Campus Pickup - UPI on Meet',
                      'Campus Pickup - Cash on Meet',
                    ].map((method) => (
                      <label
                        key={method}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-sm font-medium transition ${
                          paymentMethod === method
                            ? 'border-brand-primary bg-emerald-50 text-brand-dark dark:bg-emerald-950/50 dark:text-emerald-200'
                            : 'border-brand-border dark:border-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method}
                          checked={paymentMethod === method}
                          onChange={() => setPaymentMethod(method)}
                          className="text-brand-primary focus:ring-emerald-500"
                        />
                        <span>{method.replace('Campus Pickup - ', '')}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="cc-label" htmlFor="buyer-note">
                    Note for Seller (Optional)
                  </label>
                  <textarea
                    id="buyer-note"
                    rows={3}
                    placeholder="e.g. I have a 4 PM lab nearby, can meet at Library Steps at 5:15 PM."
                    value={buyerNote}
                    onChange={(e) => setBuyerNote(e.target.value)}
                    className="cc-input"
                  />
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-brand-dark dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" />
                <p>
                  CampusCart never asks for bank cards, CVV, or online prepayment. Inspect the
                  product physically in person at the meetup spot before handing over Cash or UPI.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="cc-card sticky top-20 p-6">
                <h2 className="font-heading text-lg font-extrabold text-brand-navy dark:text-white">
                  Items Reserved ({checkoutItems.length})
                </h2>
                <div className="mt-4 space-y-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {checkoutItems.map((entry) => (
                    <div key={entry.product._id} className="flex items-center gap-3 pt-3 first:pt-0">
                      <img
                        src={getAssetUrl(entry.product.images?.[0]?.url)}
                        alt={entry.product.title}
                        className="h-14 w-16 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-brand-navy dark:text-white">
                          {entry.product.title}
                        </p>
                        <p className="text-xs text-brand-muted">
                          Seller: {entry.product.seller?.fullName}
                        </p>
                      </div>
                      <span className="font-heading text-sm font-extrabold text-brand-primary">
                        {formatINR(entry.effectivePrice)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                  <div className="flex justify-between text-brand-muted">
                    <span>Original Value</span>
                    <span>{formatINR(totalOriginal)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-emerald-600">
                    <span>Total Savings</span>
                    <span>-{formatINR(Math.max(0, totalOriginal - totalPayable))}</span>
                  </div>
                  <div className="flex justify-between pt-1 font-heading text-lg font-extrabold text-brand-navy dark:text-white">
                    <span>Pay on Meetup</span>
                    <span className="text-brand-primary">{formatINR(totalPayable)}</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={placingOrder}
                  className="mt-5 w-full"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Campus Pickup Order
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </MainLayout>
  );
}
