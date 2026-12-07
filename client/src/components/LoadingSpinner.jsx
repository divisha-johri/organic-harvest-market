import { Sprout } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading fresh harvest...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-forest dark:text-night-accent">
      <div className="w-11 h-11 rounded-full border-4 border-sage-soft border-t-forest dark:border-night-elevated dark:border-t-night-accent animate-spin mb-3" />
      <div className="flex items-center gap-2 text-sm font-medium text-bark/70 dark:text-night-muted">
        <Sprout className="w-4 h-4 text-forest-light dark:text-night-accent" />
        <span>{label}</span>
      </div>
    </div>
  );
}
