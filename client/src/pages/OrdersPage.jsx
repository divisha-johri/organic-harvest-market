import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Calendar, MapPin, ArrowRight } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import {
  formatCurrency,
  formatDate,
  formatOrderStatus,
  formatPaymentMethod,
} from '../utils/formatters';
import { OrdersListSkeleton } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Badge, {
  ORDER_STATUS_BADGE_VARIANT,
  PAYMENT_STATUS_BADGE_VARIANT,
} from '../components/Badge';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/orders/my');
      setOrders(res.data.data.orders || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load your harvest orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (loading) return <OrdersListSkeleton />;
  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <ErrorState title="Could not load orders" message={error} onRetry={loadOrders} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-2.5 mb-8">
        <Package className="w-7 h-7 text-forest dark:text-night-accent" />
        <h1 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
          My Harvest Orders
        </h1>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          illustration="orders"
          title="You haven't placed an order yet"
          description="Start building your first farm-fresh organic crate from our local growers."
          actionLabel="Explore Produce"
          actionTo="/shop"
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <Link
              key={order._id}
              to={`/orders/${order._id}`}
              className="block rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 sm:p-6 shadow-sm hover:border-forest/35 dark:hover:border-night-accent/60 hover:shadow-md transition space-y-4 group"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bark/10 dark:border-night-border pb-3.5">
                <div>
                  <span className="font-serif text-lg font-bold text-forest dark:text-night-text group-hover:text-forest-light dark:group-hover:text-night-accent inline-flex items-center gap-1.5">
                    {order.orderNumber}
                    <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                  <div className="flex items-center gap-3 text-xs text-bark/75 dark:text-night-muted mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(order.createdAt)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {order.shippingAddress.city}, {order.shippingAddress.state}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {order.discountAmount > 0 && (
                    <Badge variant="organic">
                      Saved {formatCurrency(order.discountAmount)}
                      {order.couponCode ? ` (${order.couponCode})` : ''}
                    </Badge>
                  )}
                  <Badge variant="neutral" withLeaf={false}>
                    {formatPaymentMethod(order.paymentMethod)}
                  </Badge>
                  <Badge
                    variant={PAYMENT_STATUS_BADGE_VARIANT[order.paymentStatus] || 'neutral'}
                    withLeaf={false}
                    className="capitalize"
                  >
                    Payment: {order.paymentStatus}
                  </Badge>
                  <Badge
                    variant={ORDER_STATUS_BADGE_VARIANT[order.status] || 'neutral'}
                    withLeaf={false}
                    className="capitalize"
                  >
                    {formatOrderStatus(order.status)}
                  </Badge>
                  <span className="text-lg font-bold text-forest dark:text-night-text">
                    {formatCurrency(order.totalPrice)}
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.product}-${idx}`}
                    className="flex items-center gap-3 bg-cream/60 dark:bg-night-elevated rounded-xl p-2.5"
                  >
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-14 h-12 rounded-lg object-cover bg-linen dark:bg-night-bg"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-forest dark:text-night-text truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-bark/75 dark:text-night-muted">
                        {item.quantity} × {formatCurrency(item.price)} / {item.unit} · {item.farmName}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-forest dark:text-night-text shrink-0">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
