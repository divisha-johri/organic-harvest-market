import { Leaf } from 'lucide-react';

const VARIANT_CLASSES = {
  organic: 'bg-forest text-cream',
  success: 'bg-sage-soft text-forest',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-800',
  indigo: 'bg-indigo-100 text-indigo-800',
  neutral: 'bg-linen text-bark/80',
};

export const ORDER_STATUS_BADGE_VARIANT = {
  pending: 'warning',
  confirmed: 'info',
  harvesting: 'success',
  shipped: 'indigo',
  delivered: 'success',
  cancelled: 'danger',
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
      {withLeaf && <Leaf className="w-3 h-3 text-sage shrink-0" />}
      {children}
    </span>
  );
}
