const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Formats a numeric amount into Indian Rupees (₹).
 */
export function formatCurrency(amount) {
  return inrFormatter.format(Number(amount || 0));
}

/**
 * Formats an ISO date string into a readable short date.
 */
export function formatDate(dateInput) {
  if (!dateInput) return '';
  return new Date(dateInput).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Formats stored payment method codes into user-friendly labels.
 */
export function formatPaymentMethod(method) {
  const upper = String(method || '').toUpperCase();
  if (upper === 'ONLINE' || upper === 'CARD') return 'Pay Online';
  if (upper === 'COD') return 'Cash on Delivery';
  return method || 'Cash on Delivery';
}

/**
 * Formats order fulfillment status identifiers into readable text.
 */
export function formatOrderStatus(status) {
  return String(status || '').replace(/_/g, ' ');
}
