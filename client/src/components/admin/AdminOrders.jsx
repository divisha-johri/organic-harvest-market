import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import Badge, { ORDER_STATUS_BADGE_VARIANT } from '../Badge';

const ORDER_STATUSES = ['pending', 'confirmed', 'harvesting', 'shipped', 'delivered', 'cancelled'];

/**
 * Admin order management table supporting status updates and deep-linking to order details.
 */
export default function AdminOrders({ orders, onOrderUpdated }) {
  const { showToast } = useToast();
  const [updatingId, setUpdatingId] = useState(null);

  const handleStatusChange = async (orderId, status) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      showToast(`Order marked as ${status}`);
      onOrderUpdated?.();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border overflow-x-auto shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="bg-linen/70 dark:bg-night-elevated text-xs uppercase text-bark/65 dark:text-night-muted">
          <tr>
            <th className="px-4 py-3">Order</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Items</th>
            <th className="px-4 py-3">Total</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Update</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-bark/10 dark:divide-night-border">
          {orders.map((order) => (
            <tr key={order._id} className="hover:bg-cream/50 dark:hover:bg-night-elevated/50">
              <td className="px-4 py-3 font-semibold text-forest dark:text-night-accent">
                <Link to={`/orders/${order._id}`} className="hover:underline">
                  {order.orderNumber}
                </Link>
              </td>
              <td className="px-4 py-3">
                <div className="font-medium text-bark dark:text-night-text">
                  {order.user?.name || order.shippingAddress.fullName}
                </div>
                <div className="text-xs text-bark/60 dark:text-night-muted">
                  {order.user?.email}
                </div>
              </td>
              <td className="px-4 py-3 text-xs text-bark/75 dark:text-night-muted">
                {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
              </td>
              <td className="px-4 py-3 font-bold text-forest dark:text-night-text">
                {formatCurrency(order.totalPrice)}
              </td>
              <td className="px-4 py-3">
                <Badge
                  variant={ORDER_STATUS_BADGE_VARIANT[order.status] || 'neutral'}
                  className="capitalize"
                >
                  {order.status}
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
                      {st}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-bark/60 dark:text-night-muted">
                No customer orders placed yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
