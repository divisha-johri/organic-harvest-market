import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';

export default function EmptyState({
  title = 'Nothing here yet',
  description = 'Try adjusting your filters or explore our partner farms.',
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="rounded-2xl border border-bark/10 dark:border-night-border bg-white/80 dark:bg-night-surface p-10 text-center max-w-lg mx-auto my-8">
      <div className="w-12 h-12 rounded-full bg-sage-soft text-forest dark:bg-night-elevated dark:text-night-accent flex items-center justify-center mx-auto mb-4">
        <Sprout className="w-6 h-6" />
      </div>
      <h3 className="text-xl font-semibold text-forest dark:text-night-text mb-2">{title}</h3>
      <p className="text-sm text-bark/70 dark:text-night-muted mb-6">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft text-sm font-semibold transition"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft text-sm font-semibold transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
