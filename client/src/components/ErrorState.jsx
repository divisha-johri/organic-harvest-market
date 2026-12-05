import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './Button';

/**
 * Reusable inline error card with an optional Retry action.
 */
export default function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this content right now. Please try again.',
  onRetry,
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-white p-8 text-center max-w-lg mx-auto my-8 shadow-sm">
      <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h3 className="font-serif text-xl font-semibold text-forest mb-2">{title}</h3>
      <p className="text-sm text-bark/75 mb-6">{message}</p>
      {onRetry && (
        <Button onClick={onRetry}>
          <RefreshCw className="w-4 h-4" />
          Try Again
        </Button>
      )}
    </div>
  );
}
