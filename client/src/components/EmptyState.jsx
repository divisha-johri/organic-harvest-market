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
    <div className="rounded-2xl border border-bark/10 bg-white/70 p-10 text-center max-w-lg mx-auto my-8">
      <div className="w-12 h-12 rounded-full bg-sage-soft text-forest flex items-center justify-center mx-auto mb-4">
        <Sprout className="w-6 h-6" />
      </div>
      <h3 className="text-xl font-semibold text-forest mb-2">{title}</h3>
      <p className="text-sm text-bark/70 mb-6">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-forest text-cream text-sm font-medium hover:bg-forest-light transition"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-forest text-cream text-sm font-medium hover:bg-forest-light transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
