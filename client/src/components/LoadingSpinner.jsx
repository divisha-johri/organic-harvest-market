import { Sprout } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading fresh harvest...' }) {
  return (
    <div
      className="flex flex-col items-center justify-center py-16 text-forest dark:text-night-accent"
      role="status"
      aria-live="polite"
    >
      <div className="w-11 h-11 rounded-full border-4 border-sage-soft border-t-forest dark:border-night-elevated dark:border-t-night-accent animate-spin motion-reduce:animate-none mb-3" />
      <div className="flex items-center gap-2 text-sm font-medium text-bark/80 dark:text-night-muted">
        <Sprout className="w-4 h-4 text-leaf dark:text-night-accent" />
        <span>{label}</span>
      </div>
    </div>
  );
}

/**
 * Responsive skeleton grid matching ProductCard proportions on ShopPage.
 */
export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      aria-label="Loading produce catalog"
      role="status"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border overflow-hidden shadow-card"
        >
          <div className="aspect-[5/4] gr-skeleton rounded-none" />
          <div className="p-5 space-y-3">
            <div className="flex justify-between">
              <div className="h-3.5 w-20 gr-skeleton" />
              <div className="h-3.5 w-16 gr-skeleton" />
            </div>
            <div className="h-5 w-3/4 gr-skeleton" />
            <div className="h-6 w-36 gr-skeleton rounded-full" />
            <div className="h-4 w-full gr-skeleton" />
            <div className="pt-3 border-t border-bark/10 dark:border-night-border flex justify-between items-center">
              <div className="h-6 w-20 gr-skeleton" />
              <div className="h-8 w-20 gr-skeleton rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Two-column skeleton matching ProductDetailPage layout.
 */
export function ProductDetailSkeleton() {
  return (
    <div
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8"
      aria-label="Loading produce details"
      role="status"
    >
      <div className="h-4 w-36 gr-skeleton" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
        <div className="aspect-[4/3] gr-skeleton rounded-3xl" />
        <div className="space-y-5">
          <div className="flex gap-2">
            <div className="h-6 w-24 gr-skeleton rounded-full" />
            <div className="h-6 w-28 gr-skeleton rounded-full" />
          </div>
          <div className="h-10 w-3/4 gr-skeleton" />
          <div className="h-8 w-32 gr-skeleton" />
          <div className="space-y-2">
            <div className="h-4 w-full gr-skeleton" />
            <div className="h-4 w-5/6 gr-skeleton" />
          </div>
          <div className="flex gap-3 pt-2">
            <div className="h-12 w-32 gr-skeleton rounded-full" />
            <div className="h-12 w-44 gr-skeleton rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton cards matching OrdersPage history rows.
 */
export function OrdersListSkeleton({ count = 3 }) {
  return (
    <div
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-5"
      aria-label="Loading order history"
      role="status"
    >
      <div className="h-9 w-56 gr-skeleton mb-6" />
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 space-y-4 shadow-card"
        >
          <div className="flex flex-wrap justify-between gap-3 border-b border-bark/10 dark:border-night-border pb-3">
            <div className="space-y-2">
              <div className="h-5 w-36 gr-skeleton" />
              <div className="h-3.5 w-48 gr-skeleton" />
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-24 gr-skeleton rounded-full" />
              <div className="h-6 w-16 gr-skeleton" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="h-16 gr-skeleton rounded-xl" />
            <div className="h-16 gr-skeleton rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}
