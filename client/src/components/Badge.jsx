import { Leaf } from 'lucide-react';

const VARIANT_CLASSES = {
  organic: 'bg-forest text-cream dark:bg-emerald-900/90 dark:text-emerald-100 dark:border dark:border-emerald-700/60',
  success: 'bg-sage-soft text-forest dark:bg-emerald-950/70 dark:text-night-accent dark:border dark:border-emerald-800/60',
  warning: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 dark:border dark:border-amber-800/50',
  danger: 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300 dark:border dark:border-red-800/50',
  info: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 dark:border dark:border-blue-800/50',
  indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border dark:border-indigo-800/50',
  neutral: 'bg-linen text-bark/80 dark:bg-night-elevated dark:text-night-muted dark:border dark:border-night-border',
};

export const ORDER_STATUS_BADGE_VARIANT = {
  awaiting_payment: 'warning',
  pending: 'warning',
  confirmed: 'info',
  harvesting: 'success',
  shipped: 'indigo',
  delivered: 'success',
  cancelled: 'danger',
};

export const PAYMENT_STATUS_BADGE_VARIANT = {
  pending: 'warning',
  paid: 'success',
  failed: 'danger',
  refunded: 'info',
};

/**
 * Reusable pill badge for certifications ("Certified Organic"), stock alerts, and order statuses.
 */
export default function Badge({
  children = 'Certified Organic',
  variant = 'organic',
  withLeaf = variant === 'organic',
  className = '',
}) {
  const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${variantCls} ${className}`}
    >
      {withLeaf && <Leaf className="w-3 h-3 text-sage dark:text-night-accent shrink-0" />}
      {children}
    </span>
  );
}
