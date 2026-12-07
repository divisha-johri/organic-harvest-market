import { useEffect } from 'react';
import { AlertTriangle, RefreshCw, ServerCog } from 'lucide-react';
import { SERVER_STARTING_MESSAGE } from '../services/api';
import Button from './Button';

/**
 * Reusable inline error card with a Try Again button and automatic 3s retry
 * when the backend server is still starting or temporarily unreachable.
 */
export default function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this content right now. Please try again.',
  onRetry,
  autoRetry = false,
}) {
  const isServerStarting = autoRetry || message === SERVER_STARTING_MESSAGE;

  useEffect(() => {
    if (!isServerStarting || !onRetry) return undefined;
    const timer = setInterval(() => {
      onRetry();
    }, 3000);
    return () => clearInterval(timer);
  }, [isServerStarting, onRetry]);

  return (
    <div className="rounded-2xl border border-bark/15 dark:border-night-border bg-white dark:bg-night-surface p-8 text-center max-w-lg mx-auto my-8 shadow-sm">
      <div
        className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
          isServerStarting
            ? 'bg-amber-50 text-harvest dark:bg-amber-950/60 dark:text-amber-300'
            : 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300'
        }`}
      >
        {isServerStarting ? (
          <ServerCog className="w-6 h-6 animate-spin" />
        ) : (
          <AlertTriangle className="w-6 h-6" />
        )}
      </div>
      <h3 className="font-serif text-xl font-semibold text-forest dark:text-night-text mb-2">
        {isServerStarting ? SERVER_STARTING_MESSAGE : title}
      </h3>
      <p className="text-sm text-bark/75 dark:text-night-muted mb-5">
        {isServerStarting
          ? 'The GreenRoots API is warming up. Checking automatically every 3 seconds...'
          : message}
      </p>
      {onRetry && (
        <Button onClick={onRetry}>
          <RefreshCw className="w-4 h-4" />
          Try Again
        </Button>
      )}
    </div>
  );
}
