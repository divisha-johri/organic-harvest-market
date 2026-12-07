import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CreditCard,
  MapPin,
  Package,
  Truck,
  XCircle,
} from 'lucide-react';
import { cancelOrder, getApiErrorMessage, getOrderById } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  formatDate,
  formatOrderStatus,
  formatPaymentMethod,
} from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';
import Badge, {
  ORDER_STATUS_BADGE_VARIANT,
  PAYMENT_STATUS_BADGE_VARIANT,
} from '../components/Badge';

const TIMELINE_STEPS = [
  { key: 'placed', label: 'Placed', statuses: ['pending', 'confirmed', 'placed'] },
  { key: 'packed', label: 'Packed', statuses: ['harvesting', 'packed'] },
  { key: 'shipped', label: 'Shipped', statuses: ['shipped'] },
  { key: 'delivered', label: 'Delivered', statuses: ['delivered'] },
];

const CANCELLABLE_STATUSES = new Set(['pending', 'confirmed', 'placed']);

function getStepIndex(status) {
  const idx = TIMELINE_STEPS.findIndex((step) => step.statuses.includes(status));
  return idx >= 0 ? idx : 0;
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fetched = await getOrderById(id);
      setOrder(fetched);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load order details.'));
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const updated = await cancelOrder(id);
      setOrder(updated);
      showToast('Order cancelled and item stock restored.');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading order details..." />;

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <EmptyState
          title="Order not accessible"
          description={error || 'This order could not be found or you do not have permission to view it.'}
          actionLabel="Back to My Orders"
          actionTo="/orders"
        />
      </div>
    );
  }

  const isCancelled = order.status === 'cancelled';
  const canCancel = CANCELLABLE_STATUSES.has(order.status);
  const currentStep = getStepIndex(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-forest-light dark:text-night-accent dark:hover:text-sage-soft"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Orders
        </Link>

        {canCancel && (
          <Button variant="danger" size="sm" disabled={cancelling} onClick={handleCancelOrder}>
            <XCircle className="w-4 h-4" />
            {cancelling ? 'Cancelling...' : 'Cancel Order'}
          </Button>
        )}
      </div>

      {/* Header & Timeline */}
      <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-bark/10 dark:border-night-border pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <Package className="w-6 h-6 text-forest dark:text-night-accent" />
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-night-text">
                Order {order.orderNumber}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-bark/65 dark:text-night-muted mt-2">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Placed on {formatDate(order.createdAt)}
              </span>
              <span>Order ID: {order._id}</span>
            </div>
          </div>

          <Badge
            variant={ORDER_STATUS_BADGE_VARIANT[order.status] || 'neutral'}
            withLeaf={false}
            className="capitalize px-3.5 py-1.5"
          >
            {formatOrderStatus(order.status)}
          </Badge>
        </div>

        {/* Status Timeline */}
        {isCancelled ? (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 p-4 flex items-center gap-3 text-sm text-red-800 dark:text-red-200">
            <XCircle className="w-5 h-5 text-red-600 dark:text-red-300 shrink-0" />
            <div>
              <p className="font-semibold">This order was cancelled.</p>
              <p className="text-xs text-red-700/80 dark:text-red-300/80">
                Any reserved farm inventory has been returned to stock.
              </p>
            </div>
          </div>
        ) : (
          <div className="py-2">
            <div className="grid grid-cols-4 gap-2 relative">
              {TIMELINE_STEPS.map((step, idx) => {
                const completed = idx <= currentStep;
                const isCurrent = idx === currentStep;
                return (
                  <div key={step.key} className="flex flex-col items-center text-center relative">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border-2 transition z-10 ${
                        completed
                          ? 'bg-forest border-forest text-cream dark:bg-sage dark:border-sage dark:text-forest-dark'
                          : 'bg-white border-bark/20 text-bark/40 dark:bg-night-elevated dark:border-night-border dark:text-night-muted/50'
                      } ${isCurrent ? 'ring-4 ring-sage-soft dark:ring-emerald-900/60' : ''}`}
                    >
                      {completed ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <span
                      className={`text-xs mt-2 font-semibold ${
                        completed
                          ? 'text-forest dark:text-night-accent'
                          : 'text-bark/45 dark:text-night-muted/50'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Items & Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-4">
          <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
            Produce Items ({order.items.length})
          </h2>

          <div className="divide-y divide-bark/10 dark:divide-night-border">
            {order.items.map((item, idx) => (
              <div
                key={`${item.product}-${idx}`}
                className="py-4 first:pt-0 last:pb-0 flex items-center gap-4"
              >
                <Link
                  to={`/products/${item.product}`}
                  className="w-20 h-16 rounded-xl overflow-hidden bg-linen dark:bg-night-elevated shrink-0 block"
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                    />
                  )}
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/products/${item.product}`}
                    className="font-serif text-base font-semibold text-forest dark:text-night-text hover:underline block truncate"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-bark/65 dark:text-night-muted">
                    {item.farmName ? `${item.farmName} · ` : ''}
                    {item.quantity} × {formatCurrency(item.price)} / {item.unit}
                  </p>
                </div>

                <div className="font-bold text-sm text-forest dark:text-night-text shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Price Breakdown & Shipping Details */}
        <div className="space-y-6">
          <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-3 text-sm">
            <h2 className="font-serif text-lg font-bold text-forest dark:text-night-text">
              Price Breakdown
            </h2>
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
              <span>Estimated Tax</span>
              <span>{formatCurrency(order.taxPrice)}</span>
            </div>
            <div className="border-t border-bark/10 dark:border-night-border pt-2.5 flex justify-between font-bold text-base text-forest dark:text-night-text">
              <span>Total Paid</span>
              <span>{formatCurrency(order.totalPrice)}</span>
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm space-y-4 text-sm">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light dark:text-night-accent mb-1">
                <MapPin className="w-3.5 h-3.5" /> Shipping Details
              </div>
              <p className="font-semibold text-forest dark:text-night-text">
                {order.shippingAddress.fullName}{' '}
                {order.shippingAddress.addressType ? `(${order.shippingAddress.addressType})` : ''}
              </p>
              <p className="text-xs text-bark/75 dark:text-night-muted leading-relaxed">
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

            <div className="border-t border-bark/10 dark:border-night-border pt-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light dark:text-night-accent">
                <CreditCard className="w-3.5 h-3.5" /> Payment
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-bark/80 dark:text-night-muted">
                <span className="font-semibold text-forest dark:text-night-text">
                  {formatPaymentMethod(order.paymentMethod)}
                </span>
                <Badge
                  variant={PAYMENT_STATUS_BADGE_VARIANT[order.paymentStatus] || 'neutral'}
                  withLeaf={false}
                  className="capitalize"
                >
                  {order.paymentStatus}
                </Badge>
              </div>
              {order.razorpayPaymentId && (
                <p className="text-[11px] font-mono text-bark/65 dark:text-night-muted break-all">
                  Payment ID: {order.razorpayPaymentId}
                </p>
              )}
              {order.paidAt && (
                <p className="text-[11px] text-bark/65 dark:text-night-muted">
                  Paid on {formatDate(order.paidAt)}
                </p>
              )}
            </div>

            {order.notes && (
              <div className="border-t border-bark/10 dark:border-night-border pt-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light dark:text-night-accent mb-1">
                  <Truck className="w-3.5 h-3.5" /> Delivery Notes
                </div>
                <p className="text-xs text-bark/75 dark:text-night-muted">{order.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
