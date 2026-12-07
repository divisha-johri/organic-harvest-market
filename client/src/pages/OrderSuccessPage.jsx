import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CreditCard, MapPin, Package, ShoppingBag, Truck } from 'lucide-react';
import { getApiErrorMessage, getOrderById } from '../services/api';
import {
  formatCurrency,
  formatDate,
  formatPaymentMethod,
} from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Badge, { CheckoutStepper, PAYMENT_STATUS_BADGE_VARIANT } from '../components/Badge';

function getEstimatedDeliveryRange(createdAt) {
  const base = createdAt ? new Date(createdAt) : new Date();
  const minDate = new Date(base.getTime() + 2 * 24 * 60 * 60 * 1000);
  const maxDate = new Date(base.getTime() + 3 * 24 * 60 * 60 * 1000);
  return `${formatDate(minDate)} – ${formatDate(maxDate)}`;
}

export default function OrderSuccessPage() {
  const { id } = useParams();
  const location = useLocation();
  const initialOrder = location.state?.order || null;

  const [order, setOrder] = useState(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    if (initialOrder && initialOrder._id === id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    getOrderById(id)
      .then((fetched) => {
        if (active) setOrder(fetched);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Unable to load your order confirmation.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, initialOrder]);

  if (loading) return <LoadingSpinner label="Confirming your harvest order..." />;

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <EmptyState
          illustration="orders"
          title="Order confirmation unavailable"
          description={error || 'We could not locate this order.'}
          actionLabel="Go to My Orders"
          actionTo="/orders"
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <CheckoutStepper activeStep={3} />
      <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 sm:p-10 shadow-sm space-y-8">
        {/* Thank-you banner */}
        <div className="text-center space-y-3 border-b border-bark/10 dark:border-night-border pb-8">
          <div
            className="relative w-28 h-24 mx-auto flex items-center justify-center"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              className="gr-float-slow absolute top-1 left-2 w-5 h-5 text-leaf/80 dark:text-night-accent/80"
              fill="none"
            >
              <path
                d="M5 19C6 11 11 5 19 4C18 12 13 18 5 19Z"
                fill="currentColor"
                opacity="0.85"
              />
              <path
                d="M5 19C9 15 13 10 18 5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="gr-float-drift absolute top-2 right-1 w-4 h-4 text-sage dark:text-sage-soft"
              fill="none"
            >
              <path
                d="M19 19C18 11 13 5 5 4C6 12 11 18 19 19Z"
                fill="currentColor"
                opacity="0.85"
              />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="gr-float-slow absolute bottom-1 right-4 w-4 h-4 text-turmeric dark:text-turmeric"
              fill="none"
            >
              <path
                d="M12 3C16 7 18 12 12 20C6 12 8 7 12 3Z"
                fill="currentColor"
                opacity="0.85"
              />
            </svg>
            <div className="gr-check-circle w-16 h-16 rounded-full bg-sage-soft text-forest dark:bg-emerald-950/70 dark:text-night-accent flex items-center justify-center shadow-sm">
              <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeOpacity="0.25"
                />
                <path
                  d="M10.5 18.5L15.5 23.5L25.5 12.5"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="gr-check-stroke"
                />
              </svg>
            </div>
          </div>
          <p className="text-xs uppercase tracking-widest text-forest-light dark:text-night-accent font-semibold">
            Harvest Order Confirmed
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-night-text">
            Thank You for Supporting Local Farms!
          </h1>
          <p className="text-sm text-bark/75 dark:text-night-muted max-w-lg mx-auto">
            Our partner growers have received your order and will harvest your produce fresh for dispatch.
          </p>
          <div className="inline-flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
            <span className="px-3.5 py-1.5 rounded-full bg-linen dark:bg-night-elevated font-semibold text-forest dark:text-night-text">
              Order Number: {order.orderNumber}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-cream dark:bg-night-bg border border-bark/10 dark:border-night-border text-bark/70 dark:text-night-muted">
              ID: {order._id}
            </span>
          </div>
        </div>

        {/* Key info grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
          <div className="rounded-2xl bg-cream/70 dark:bg-night-elevated border border-bark/10 dark:border-night-border p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light dark:text-night-accent">
              <MapPin className="w-3.5 h-3.5" /> Shipping Address
            </div>
            <p className="font-semibold text-forest dark:text-night-text">
              {order.shippingAddress.fullName}{' '}
              {order.shippingAddress.addressType ? `(${order.shippingAddress.addressType})` : ''}
            </p>
            <p className="text-xs text-bark/75 dark:text-night-muted">
              {order.shippingAddress.street}
              {order.shippingAddress.landmark ? `, Near ${order.shippingAddress.landmark}` : ''}
              {order.shippingAddress.locality ? `, ${order.shippingAddress.locality}` : ''}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state} -{' '}
              {order.shippingAddress.pincode || order.shippingAddress.postalCode}
              <br />
              {order.shippingAddress.country || 'India'} · Mobile: +91 {order.shippingAddress.phone}
            </p>
          </div>

          <div className="rounded-2xl bg-cream/70 dark:bg-night-elevated border border-bark/10 dark:border-night-border p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light dark:text-night-accent">
              <CreditCard className="w-3.5 h-3.5" /> Payment Method
            </div>
            <p className="font-semibold text-forest dark:text-night-text">
              {formatPaymentMethod(order.paymentMethod)}
            </p>
            <div className="flex items-center gap-2 text-xs text-bark/70 dark:text-night-muted">
              <span>Status:</span>
              <Badge
                variant={PAYMENT_STATUS_BADGE_VARIANT[order.paymentStatus] || 'neutral'}
                withLeaf={false}
                className="capitalize"
              >
                {order.paymentStatus}
              </Badge>
            </div>
            {order.razorpayPaymentId && (
              <p className="text-[11px] text-bark/60 dark:text-night-muted font-mono truncate">
                Payment ID: {order.razorpayPaymentId}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-cream/70 dark:bg-night-elevated border border-bark/10 dark:border-night-border p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light dark:text-night-accent">
              <Truck className="w-3.5 h-3.5" /> Estimated Delivery
            </div>
            <p className="font-semibold text-forest dark:text-night-text">
              {getEstimatedDeliveryRange(order.createdAt)}
            </p>
            <p className="text-xs text-bark/70 dark:text-night-muted">
              Fresh farm crate dispatch (2–3 business days)
            </p>
          </div>
        </div>

        {/* Ordered Items */}
        <div className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
            Items Ordered
          </h2>
          <div className="divide-y divide-bark/10 dark:divide-night-border rounded-2xl border border-bark/10 dark:border-night-border overflow-hidden">
            {order.items.map((item, idx) => (
              <div
                key={`${item.product}-${idx}`}
                className="flex items-center justify-between gap-4 p-4 bg-white dark:bg-night-surface"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-12 rounded-xl object-cover bg-linen dark:bg-night-elevated shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-forest dark:text-night-text truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-bark/65 dark:text-night-muted">
                      {item.quantity} × {formatCurrency(item.price)} / {item.unit}
                      {item.farmName ? ` · ${item.farmName}` : ''}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-sm text-forest dark:text-night-text shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <div className="w-full sm:w-72 space-y-1.5 text-sm">
              <div className="flex justify-between text-bark/75 dark:text-night-muted">
                <span>Items Subtotal</span>
                <span>{formatCurrency(order.itemsPrice)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-forest-light dark:text-night-accent font-medium">
                  <span>
                    Coupon Discount{order.couponCode ? ` (${order.couponCode})` : ''}
                  </span>
                  <span>-{formatCurrency(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-bark/75 dark:text-night-muted">
                <span>Farm Delivery</span>
                <span>
                  {order.shippingPrice === 0 ? 'Free' : formatCurrency(order.shippingPrice)}
                </span>
              </div>
              <div className="flex justify-between text-bark/75 dark:text-night-muted">
                <span>Tax</span>
                <span>{formatCurrency(order.taxPrice)}</span>
              </div>
              <div className="border-t border-bark/10 dark:border-night-border pt-2 flex justify-between font-bold text-base text-forest dark:text-night-text">
                <span>Order Total</span>
                <span>{formatCurrency(order.totalPrice)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4 border-t border-bark/10 dark:border-night-border">
          <Link
            to={`/orders/${order._id}`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft text-sm font-semibold transition"
          >
            <Package className="w-4 h-4" /> View order
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-forest/25 text-forest hover:bg-linen dark:border-night-border dark:text-night-text dark:hover:bg-night-elevated text-sm font-semibold transition"
          >
            <ShoppingBag className="w-4 h-4" /> Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
