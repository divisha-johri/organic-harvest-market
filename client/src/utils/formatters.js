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
