import { Link } from 'react-router-dom';
import { Sprout, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="rounded-3xl bg-white border border-bark/10 p-10 shadow-sm space-y-5">
        <div className="w-14 h-14 rounded-full bg-sage-soft text-forest flex items-center justify-center mx-auto">
          <Sprout className="w-7 h-7" />
        </div>
        <p className="text-xs uppercase tracking-widest text-forest-light font-semibold">404</p>
        <h1 className="font-serif text-3xl font-bold text-forest">Field Not Found</h1>
        <p className="text-sm text-bark/75">
          The page you are looking for does not exist or may have been moved after the harvest.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back Home
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-forest/25 text-forest text-sm font-semibold hover:bg-linen transition"
          >
            Browse Market
          </Link>
        </div>
      </div>
    </div>
  );
}
