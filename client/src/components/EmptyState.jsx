import { Link } from 'react-router-dom';

function EmptyIllustration({ type = 'default' }) {
  if (type === 'cart') {
    return (
      <svg
        viewBox="0 0 140 110"
        className="w-32 h-24 mx-auto mb-4 text-forest dark:text-night-accent"
        aria-hidden="true"
      >
        <ellipse cx="70" cy="96" rx="44" ry="8" fill="currentColor" fillOpacity="0.1" />
        <path
          d="M28 42h84l-10 42a8 8 0 0 1-8 6H46a8 8 0 0 1-8-6L28 42z"
          fill="#F3EDE2"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M48 42l14-20m30 20L78 22"
          stroke="#C85A28"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M66 64c2-11 11-17 20-16-2 10-10 16-20 16z"
          fill="#2D6A4F"
        />
      </svg>
    );
  }

  if (type === 'orders') {
    return (
      <svg
        viewBox="0 0 140 110"
        className="w-32 h-24 mx-auto mb-4 text-forest dark:text-night-accent"
        aria-hidden="true"
      >
        <ellipse cx="70" cy="96" rx="44" ry="8" fill="currentColor" fillOpacity="0.1" />
        <rect
          x="34"
          y="34"
          width="72"
          height="52"
          rx="8"
          fill="#F3EDE2"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path d="M34 50h72" stroke="currentColor" strokeWidth="2.5" />
        <path
          d="M70 34V22m0 0c-6-6-14-4-14 2s8 6 14 2m0-4c6-6 14-4 14 2s-8 6-14 2"
          stroke="#2D6A4F"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="94" cy="68" r="10" fill="#E9A825" fillOpacity="0.9" />
      </svg>
    );
  }

  if (type === 'search') {
    return (
      <svg
        viewBox="0 0 140 110"
        className="w-32 h-24 mx-auto mb-4 text-forest dark:text-night-accent"
        aria-hidden="true"
      >
        <ellipse cx="70" cy="96" rx="44" ry="8" fill="currentColor" fillOpacity="0.1" />
        <circle
          cx="62"
          cy="48"
          r="24"
          fill="#D8F3DC"
          fillOpacity="0.6"
          stroke="currentColor"
          strokeWidth="3.2"
        />
        <path
          d="M79 65l20 20"
          stroke="#C85A28"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M54 52c4-9 11-12 18-10-3 8-10 12-18 10z"
          fill="#2D6A4F"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 140 110"
      className="w-32 h-24 mx-auto mb-4 text-forest dark:text-night-accent"
      aria-hidden="true"
    >
      <ellipse cx="70" cy="96" rx="42" ry="8" fill="currentColor" fillOpacity="0.1" />
      <path
        d="M50 56h40l-5 30H55l-5-30z"
        fill="#C85A28"
        fillOpacity="0.9"
      />
      <rect x="46" y="48" width="48" height="10" rx="4" fill="#C85A28" />
      <path
        d="M70 48V24m0 14c-12-8-22-4-20 4s12 8 20-4m0-4c12-8 22-4 20 4s-12 8-20-4"
        stroke="#2D6A4F"
        strokeWidth="3"
        strokeLinecap="round"
        fill="#52B788"
        fillOpacity="0.6"
      />
    </svg>
  );
}

export default function EmptyState({
  title = 'Nothing here yet',
  description = 'Try adjusting your filters or explore our partner farms.',
  actionLabel,
  actionTo,
  onAction,
  illustration = 'default',
}) {
  return (
    <div className="rounded-3xl border border-bark/10 dark:border-night-border bg-white/90 dark:bg-night-surface p-8 sm:p-10 text-center max-w-lg mx-auto my-8 shadow-card">
      <EmptyIllustration type={illustration} />
      <h3 className="font-serif text-xl sm:text-2xl font-bold text-forest dark:text-night-text mb-2">
        {title}
      </h3>
      <p className="text-sm text-bark/75 dark:text-night-muted mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow text-sm font-semibold shadow-sm transition"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow text-sm font-semibold shadow-sm transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
