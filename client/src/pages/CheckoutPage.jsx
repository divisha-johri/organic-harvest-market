import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CreditCard, Truck, CheckCircle2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import EmptyState from '../components/EmptyState';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/45 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40';

export default function CheckoutPage() {
  const { user } = useAuth();
  const {
    items,
    validating,
    subtotal,
    shippingEstimate,
    taxEstimate,
    totalEstimate,
    clearCart,
    validateCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState({
    fullName: user?.name || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
    phone: user?.phone || '',
  });
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);

  useEffect(() => {
    validateCart({ showNotification: true });
    // Validate cart once whenever the checkout page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <EmptyState
          title="No items to check out"
          description="Add fresh organic produce to your basket before checking out."
          actionLabel="Shop Harvest Market"
          actionTo="/shop"
        />
      </div>
    );
  }

  const handleField = (field, value) => {
    setShippingAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setCheckoutError(null);
    setSubmitting(true);
    try {
      const syncResult = await validateCart({ showNotification: false });
      const activeItems = syncResult?.items || items;

      if (syncResult?.changed) {
        const msg =
          'Some items in your basket were updated or removed based on current farm availability. Please review your basket before placing the order.';
        setCheckoutError({ message: msg, items: [] });
        showToast('Some items in your cart were updated or removed.', 'warning');
        return;
      }

      if (activeItems.length === 0) {
        return;
      }

      const payload = {
        items: activeItems.map((i) => ({
          productId: i.productId,
          name: i.name,
          quantity: i.quantity,
        })),
        shippingAddress,
        paymentMethod,
        notes,
      };
      const { data } = await api.post('/orders', payload);
      const createdOrder = data.data.order;
      clearCart();
      showToast(`Order ${createdOrder.orderNumber} placed!`);
      navigate(`/order-success/${createdOrder._id}`, { state: { order: createdOrder } });
    } catch (err) {
      const message = getApiErrorMessage(err);
      const unavailableItems = err?.response?.data?.data?.unavailableItems || [];
      setCheckoutError({ message, items: unavailableItems });
      showToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-serif text-3xl font-bold text-forest dark:text-night-text mb-8">
        Farm-to-Door Checkout
      </h1>

      {checkoutError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 dark:border-red-800/70 dark:bg-red-950/50 p-5 text-red-900 dark:text-red-100 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-300 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-2">
              <p className="font-semibold text-sm">{checkoutError.message}</p>
              {checkoutError.items?.length > 0 && (
                <ul className="list-disc pl-5 text-xs space-y-1 text-red-800 dark:text-red-200">
                  {checkoutError.items.map((item, idx) => (
                    <li key={`${item.productId || idx}`}>{item.message}</li>
                  ))}
                </ul>
              )}
              <div className="pt-1">
                <Link
                  to="/cart"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-700 text-white hover:bg-red-800 dark:bg-red-700 dark:hover:bg-red-600 text-xs font-semibold transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Cart
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-4">
            <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
              Delivery Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={shippingAddress.fullName}
                  onChange={(e) => handleField('fullName', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Street Address
                </label>
                <input
                  required
                  value={shippingAddress.street}
                  onChange={(e) => handleField('street', e.target.value)}
                  placeholder="742 Evergreen Terrace"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  City
                </label>
                <input
                  required
                  value={shippingAddress.city}
                  onChange={(e) => handleField('city', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  State / Region
                </label>
                <input
                  required
                  value={shippingAddress.state}
                  onChange={(e) => handleField('state', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Postal Code
                </label>
                <input
                  required
                  value={shippingAddress.postalCode}
                  onChange={(e) => handleField('postalCode', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                  Phone Number
                </label>
                <input
                  required
                  value={shippingAddress.phone}
                  onChange={(e) => handleField('phone', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-4">
            <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
              Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`p-4 rounded-2xl border text-left transition flex items-start gap-3 ${
                  paymentMethod === 'card'
                    ? 'border-forest bg-sage-soft/40 dark:border-night-accent dark:bg-emerald-950/60'
                    : 'border-bark/15 hover:bg-linen/60 dark:border-night-border dark:hover:bg-night-elevated'
                }`}
              >
                <CreditCard className="w-5 h-5 text-forest dark:text-night-accent shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-forest dark:text-night-text">
                    Pay Now (Card)
                  </p>
                  <p className="text-xs text-bark/65 dark:text-night-muted">
                    Instant order confirmation
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 rounded-2xl border text-left transition flex items-start gap-3 ${
                  paymentMethod === 'cod'
                    ? 'border-forest bg-sage-soft/40 dark:border-night-accent dark:bg-emerald-950/60'
                    : 'border-bark/15 hover:bg-linen/60 dark:border-night-border dark:hover:bg-night-elevated'
                }`}
              >
                <Truck className="w-5 h-5 text-forest dark:text-night-accent shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-forest dark:text-night-text">
                    Cash on Delivery
                  </p>
                  <p className="text-xs text-bark/65 dark:text-night-muted">
                    Pay when your crate arrives
                  </p>
                </div>
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Delivery Instructions (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Leave crate on shaded front porch..."
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-4">
          <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
            Harvest Crate
          </h2>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.productId} className="flex justify-between text-xs gap-2">
                <span className="text-bark/80 dark:text-night-muted">
                  {item.quantity} × {item.name} ({formatCurrency(item.price)} / {item.unit})
                </span>
                <span className="font-semibold text-forest dark:text-night-text shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-bark/10 dark:border-night-border pt-3 space-y-2 text-sm">
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Delivery</span>
              <span>{shippingEstimate === 0 ? 'Free' : formatCurrency(shippingEstimate)}</span>
            </div>
            <div className="flex justify-between text-bark/75 dark:text-night-muted">
              <span>Tax (8%)</span>
              <span>{formatCurrency(taxEstimate)}</span>
            </div>
            <div className="border-t border-bark/10 dark:border-night-border pt-2.5 flex justify-between font-bold text-base text-forest dark:text-night-text">
              <span>Total</span>
              <span>{formatCurrency(totalEstimate)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || validating}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft font-semibold text-sm disabled:opacity-60 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {validating
              ? 'Verifying Basket...'
              : submitting
                ? 'Placing Harvest Order...'
                : 'Place Harvest Order'}
          </button>
        </div>
      </form>
    </div>
  );
}
