import { Sprout } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading fresh harvest...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-forest">
      <div className="w-11 h-11 rounded-full border-4 border-sage-soft border-t-forest animate-spin mb-3" />
      <div className="flex items-center gap-2 text-sm font-medium text-bark/70">
        <Sprout className="w-4 h-4 text-forest-light" />
        <span>{label}</span>
      </div>
    </div>
  );
}
