import { Link } from 'react-router-dom';
import { Sprout, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-10 shadow-sm space-y-5">
        <div className="w-14 h-14 rounded-full bg-sage-soft text-forest dark:bg-night-elevated dark:text-night-accent flex items-center justify-center mx-auto">
          <Sprout className="w-7 h-7" />
        </div>
        <p className="text-xs uppercase tracking-widest text-forest-light dark:text-night-accent font-semibold">
          404
        </p>
        <h1 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
          Field Not Found
        </h1>
        <p className="text-sm text-bark/75 dark:text-night-muted">
          The page you are looking for does not exist or may have been moved after the harvest.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft text-sm font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back Home
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-forest/25 text-forest hover:bg-linen dark:border-night-border dark:text-night-text dark:hover:bg-night-elevated text-sm font-semibold transition"
          >
            Browse Market
          </Link>
        </div>
      </div>
    </div>
  );
}
