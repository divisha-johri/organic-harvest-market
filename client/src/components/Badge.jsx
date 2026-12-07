import { useEffect, useRef, useState } from 'react';
import { Check, Leaf } from 'lucide-react';

const VARIANT_CLASSES = {
  organic:
    'bg-leaf text-cream shadow-sm dark:bg-emerald-900/95 dark:text-emerald-100 dark:border dark:border-emerald-700/60',
  success:
    'bg-leaf-soft text-forest dark:bg-emerald-950/80 dark:text-night-accent dark:border dark:border-emerald-800/60',
  warning:
    'bg-turmeric-light text-turmeric-dark border border-turmeric/30 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700/60',
  danger:
    'bg-red-100 text-red-800 border border-red-200 dark:bg-red-950/80 dark:text-red-300 dark:border-red-800/60',
  info:
    'bg-blue-100 text-blue-900 dark:bg-blue-950/80 dark:text-blue-200 dark:border dark:border-blue-800/60',
  indigo:
    'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/80 dark:text-indigo-200 dark:border dark:border-indigo-800/60',
  terracotta:
    'bg-terracotta-light text-terracotta-dark border border-terracotta/25 dark:bg-terracotta/20 dark:text-terracotta-soft dark:border-terracotta-soft/30',
  neutral:
    'bg-linen text-bark/85 border border-bark/10 dark:bg-night-elevated dark:text-night-muted dark:border-night-border',
};

export const ORDER_STATUS_BADGE_VARIANT = {
  awaiting_payment: 'terracotta',
  pending: 'warning',
  confirmed: 'info',
  harvesting: 'success',
  shipped: 'indigo',
  delivered: 'organic',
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

const CHECKOUT_STEPS = [
  { key: 'cart', label: 'Cart' },
  { key: 'address', label: 'Address' },
  { key: 'payment', label: 'Payment' },
  { key: 'done', label: 'Done' },
];

/**
 * Horizontal 4-step progress bar shared across Cart, Checkout, and Order Success pages.
 */
export function CheckoutStepper({ activeStep = 0 }) {
  return (
    <nav aria-label="Checkout progress" className="mb-8">
      <ol className="grid grid-cols-4 gap-2 sm:gap-4 max-w-2xl mx-auto">
        {CHECKOUT_STEPS.map((step, idx) => {
          const completed = idx < activeStep;
          const current = idx === activeStep;
          return (
            <li key={step.key} className="flex flex-col items-center text-center relative">
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className={`hidden sm:block absolute top-4 -left-1/2 w-full h-0.5 transition-colors duration-300 ${
                    idx <= activeStep
                      ? 'bg-leaf dark:bg-night-accent'
                      : 'bg-bark/15 dark:bg-night-border'
                  }`}
                />
              )}
              <span
                aria-current={current ? 'step' : undefined}
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-transform duration-200 ${
                  completed
                    ? 'bg-leaf border-leaf text-cream dark:bg-night-accent dark:border-night-accent dark:text-night-bg'
                    : current
                      ? 'bg-terracotta border-terracotta text-cream dark:bg-turmeric dark:border-turmeric dark:text-night-bg scale-110 shadow-sm'
                      : 'bg-white border-bark/20 text-bark/70 dark:bg-night-surface dark:border-night-border dark:text-night-muted'
                }`}
              >
                {completed ? <Check className="w-4 h-4" /> : idx + 1}
              </span>
              <span
                className={`text-xs mt-1.5 font-semibold ${
                  completed || current
                    ? 'text-forest dark:text-night-text'
                    : 'text-bark/70 dark:text-night-muted'
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Smoothly tweens displayed currency values using requestAnimationFrame,
 * snapping immediately when prefers-reduced-motion is enabled.
 */
export function AnimatedCurrency({ value, formatter, className = '' }) {
  const numericValue = Number(value) || 0;
  const [displayValue, setDisplayValue] = useState(numericValue);
  const currentRef = useRef(numericValue);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || Math.abs(currentRef.current - numericValue) < 0.01) {
      currentRef.current = numericValue;
      setDisplayValue(numericValue);
      return undefined;
    }

    const from = currentRef.current;
    const diff = numericValue - from;
    const duration = 300;
    const start = performance.now();
    let frameId = 0;

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + diff * eased;
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = numericValue;
        setDisplayValue(numericValue);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [numericValue]);

  const formatted = formatter ? formatter(displayValue) : String(Math.round(displayValue));
  return <span className={`${className} tabular-nums`}>{formatted}</span>;
}
