import { useState } from 'react';
import { Star } from 'lucide-react';

const SIZE_CLASS = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

/**
 * Reusable star rating component supporting both read-only display and interactive selection.
 */
export default function Rating({
  value = 0,
  count,
  size = 'md',
  showValue = false,
  interactive = false,
  onChange,
}) {
  const [hovered, setHovered] = useState(0);
  const starSize = SIZE_CLASS[size] || SIZE_CLASS.md;
  const activeValue = interactive && hovered > 0 ? hovered : Number(value) || 0;

  if (interactive) {
    return (
      <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= activeValue;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange?.(star)}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              aria-label={`Rate ${star} out of 5 stars`}
              className="p-0.5 rounded focus:outline-none focus:ring-2 focus:ring-forest/30 dark:focus:ring-night-accent/40 transition-transform hover:scale-110"
            >
              <Star
                className={`${starSize} transition-colors ${
                  filled
                    ? 'fill-harvest text-harvest dark:fill-amber-400 dark:text-amber-400'
                    : 'text-bark/25 dark:text-night-muted/40'
                }`}
              />
            </button>
          );
        })}
      </div>
    );
  }

  const rounded = Math.round(activeValue);

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        role="img"
        className="inline-flex items-center gap-0.5"
        aria-label={`${activeValue.toFixed(1)} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${starSize} ${
              star <= rounded
                ? 'fill-harvest text-harvest dark:fill-amber-400 dark:text-amber-400'
                : 'text-bark/20 dark:text-night-muted/35'
            }`}
          />
        ))}
      </span>
      {showValue && (
        <span className="text-xs font-semibold text-bark dark:text-night-text">
          {Number(value || 0).toFixed(1)}
        </span>
      )}
      {count !== undefined && (
        <span className="text-xs text-bark/75 dark:text-night-muted">({count})</span>
      )}
    </span>
  );
}
