import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  formatCurrency,
  formatOrderStatus,
  formatPaymentMethod,
} from '../../utils/formatters';
import Badge, {
  ORDER_STATUS_BADGE_VARIANT,
  PAYMENT_STATUS_BADGE_VARIANT,
} from '../Badge';

const ORDER_STATUSES = [
  'awaiting_payment',
  'pending',
  'confirmed',
  'harvesting',
  'shipped',
  'delivered',
  'cancelled',
];

/**
 * Admin order management table supporting fulfillment status updates, payment inspection,
 * and marking COD orders as paid on delivery.
 */
export default function AdminOrders({ orders, onOrderUpdated }) {
  const { showToast } = useToast();
  const [updatingId, setUpdatingId] = useState(null);

  const handleStatusChange = async (orderId, status) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      showToast(`Order marked as ${formatOrderStatus(status)}`);
      onOrderUpdated?.();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkCodPaid = async (orderId) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { paymentStatus: 'paid' });
      showToast('COD payment marked as paid');
      onOrderUpdated?.();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border overflow-x-auto shadow-sm">
      <table className="w-full text-left text-sm border-collapse">
        <thead className="bg-linen/90 dark:bg-night-elevated border-b border-bark/10 dark:border-night-border text-xs uppercase tracking-wider text-bark/80 dark:text-night-muted">
          <tr>
            <th className="px-4 py-3.5 font-semibold">Order</th>
            <th className="px-4 py-3.5 font-semibold">Customer</th>
            <th className="px-4 py-3.5 font-semibold">Items</th>
            <th className="px-4 py-3.5 font-semibold">Total</th>
            <th className="px-4 py-3.5 font-semibold">Payment</th>
            <th className="px-4 py-3.5 font-semibold">Status</th>
            <th className="px-4 py-3.5 font-semibold">Update</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-bark/10 dark:divide-night-border">
          {orders.map((order) => {
            const isCodUnpaid =
              String(order.paymentMethod || '').toUpperCase() === 'COD' &&
              order.paymentStatus !== 'paid' &&
              order.status !== 'cancelled';

            return (
              <tr
                key={order._id}
                className="odd:bg-white even:bg-cream/35 dark:odd:bg-night-surface dark:even:bg-night-elevated/30 hover:bg-linen/50 dark:hover:bg-night-elevated/60 transition-colors"
              >
                <td className="px-4 py-3.5 font-semibold text-forest dark:text-night-accent whitespace-nowrap">
                  <Link to={`/orders/${order._id}`} className="hover:underline">
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3.5">
                  <div className="font-medium text-bark dark:text-night-text">
                    {order.user?.name || order.shippingAddress.fullName}
                  </div>
                  <div className="text-xs text-bark/75 dark:text-night-muted">
                    {order.user?.email}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs text-bark/80 dark:text-night-muted max-w-xs">
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </td>
                <td className="px-4 py-3.5 font-bold text-forest dark:text-night-text tabular-nums whitespace-nowrap">
                  {formatCurrency(order.totalPrice)}
                </td>
                <td className="px-4 py-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral" withLeaf={false}>
                      {formatPaymentMethod(order.paymentMethod)}
                    </Badge>
                    <Badge
                      variant={PAYMENT_STATUS_BADGE_VARIANT[order.paymentStatus] || 'neutral'}
                      withLeaf={false}
                      className="capitalize"
                    >
                      {order.paymentStatus}
                    </Badge>
                  </div>
                  {order.razorpayPaymentId && (
                    <div className="text-[11px] font-mono text-bark/75 dark:text-night-muted">
                      {order.razorpayPaymentId}
                    </div>
                  )}
                  {isCodUnpaid && (
                    <button
                      type="button"
                      disabled={updatingId === order._id}
                      onClick={() => handleMarkCodPaid(order._id)}
                      className="inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft disabled:opacity-50 transition"
                    >
                      Mark Paid
                    </button>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant={ORDER_STATUS_BADGE_VARIANT[order.status] || 'neutral'}
                    withLeaf={false}
                    className="capitalize"
                  >
                    {formatOrderStatus(order.status)}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={order.status}
                    disabled={updatingId === order._id}
                    onChange={(e) => handleStatusChange(order._id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-bark/15 bg-cream text-bark text-xs font-semibold capitalize disabled:opacity-50 dark:border-night-border dark:bg-night-elevated dark:text-night-text focus:outline-none focus:ring-2 focus:ring-forest/30 dark:focus:ring-night-accent/40"
                    aria-label={`Status for order ${order.orderNumber}`}
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {formatOrderStatus(st)}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            );
          })}
          {orders.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-bark/75 dark:text-night-muted">
                No customer orders placed yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
