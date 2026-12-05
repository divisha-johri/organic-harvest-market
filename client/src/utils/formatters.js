/**
 * Formats a numeric amount into USD currency.
 */
export function formatCurrency(amount) {
  return `$${Number(amount || 0).toFixed(2)}`;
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
