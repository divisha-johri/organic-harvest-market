import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, MapPin, Package, ShoppingBag, Truck } from 'lucide-react';
import { getApiErrorMessage, getOrderById } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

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
          title="Order confirmation unavailable"
          description={error || 'We could not locate this order.'}
          actionLabel="Go to My Orders"
          actionTo="/orders"
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="rounded-3xl bg-white border border-bark/10 p-6 sm:p-10 shadow-sm space-y-8">
        {/* Thank-you banner */}
        <div className="text-center space-y-3 border-b border-bark/10 pb-8">
          <div className="w-16 h-16 rounded-full bg-sage-soft text-forest flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9 text-forest" />
          </div>
          <p className="text-xs uppercase tracking-widest text-forest-light font-semibold">
            Harvest Order Confirmed
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest">
            Thank You for Supporting Local Farms!
          </h1>
          <p className="text-sm text-bark/75 max-w-lg mx-auto">
            Our partner growers have received your order and will harvest your produce fresh for dispatch.
          </p>
          <div className="inline-flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
            <span className="px-3.5 py-1.5 rounded-full bg-linen font-semibold text-forest">
              Order Number: {order.orderNumber}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-cream border border-bark/10 text-bark/70">
              ID: {order._id}
            </span>
          </div>
        </div>

        {/* Key info grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
          <div className="rounded-2xl bg-cream/70 border border-bark/10 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light">
              <MapPin className="w-3.5 h-3.5" /> Shipping Address
            </div>
            <p className="font-semibold text-forest">{order.shippingAddress.fullName}</p>
            <p className="text-xs text-bark/75">
              {order.shippingAddress.street}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.postalCode}
              <br />
              Phone: {order.shippingAddress.phone}
            </p>
          </div>

          <div className="rounded-2xl bg-cream/70 border border-bark/10 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light">
              <CreditCard className="w-3.5 h-3.5" /> Payment Method
            </div>
            <p className="font-semibold text-forest">
              {order.paymentMethod === 'card' ? 'Card Payment' : 'Cash on Delivery'}
            </p>
            <p className="text-xs text-bark/70 capitalize">
              Payment status: <span className="font-semibold">{order.paymentStatus}</span>
            </p>
          </div>

          <div className="rounded-2xl bg-cream/70 border border-bark/10 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-forest-light">
              <Truck className="w-3.5 h-3.5" /> Estimated Delivery
            </div>
            <p className="font-semibold text-forest">{getEstimatedDeliveryRange(order.createdAt)}</p>
            <p className="text-xs text-bark/70">Fresh farm crate dispatch (2–3 business days)</p>
          </div>
        </div>

        {/* Ordered Items */}
        <div className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-forest">Items Ordered</h2>
          <div className="divide-y divide-bark/10 rounded-2xl border border-bark/10 overflow-hidden">
            {order.items.map((item, idx) => (
              <div
                key={`${item.product}-${idx}`}
                className="flex items-center justify-between gap-4 p-4 bg-white"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-12 rounded-xl object-cover bg-linen shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-forest truncate">{item.name}</p>
                    <p className="text-xs text-bark/65">
                      {item.quantity} × {formatCurrency(item.price)} / {item.unit}
                      {item.farmName ? ` · ${item.farmName}` : ''}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-sm text-forest shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <div className="w-full sm:w-72 space-y-1.5 text-sm">
              <div className="flex justify-between text-bark/75">
                <span>Items Subtotal</span>
                <span>{formatCurrency(order.itemsPrice)}</span>
              </div>
              <div className="flex justify-between text-bark/75">
                <span>Farm Delivery</span>
                <span>
                  {order.shippingPrice === 0 ? 'Free' : formatCurrency(order.shippingPrice)}
                </span>
              </div>
              <div className="flex justify-between text-bark/75">
                <span>Tax</span>
                <span>{formatCurrency(order.taxPrice)}</span>
              </div>
              <div className="border-t border-bark/10 pt-2 flex justify-between font-bold text-base text-forest">
                <span>Order Total</span>
                <span>{formatCurrency(order.totalPrice)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4 border-t border-bark/10">
          <Link
            to={`/orders/${order._id}`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light transition"
          >
            <Package className="w-4 h-4" /> View order
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-forest/25 text-forest text-sm font-semibold hover:bg-linen transition"
          >
            <ShoppingBag className="w-4 h-4" /> Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
