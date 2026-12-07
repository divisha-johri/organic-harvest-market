import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Award, Calendar, ArrowRight } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';

export default function FarmsPage() {
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadFarms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/farms');
      setFarms(res.data.data.farms || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load partner farms.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFarms();
  }, [loadFarms]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="max-w-2xl mb-10">
        <p className="text-xs uppercase tracking-widest text-forest-light dark:text-night-accent font-semibold mb-1">
          Our Growing Partners
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-night-text mb-3">
          Meet the Farms Behind Your Harvest
        </h1>
        <p className="text-sm sm:text-base text-bark/75 dark:text-night-muted leading-relaxed">
          Every GreenRoots grower is vetted for organic soil stewardship, zero synthetic inputs, and ethical labor practices.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Visiting partner farms..." />
      ) : error ? (
        <ErrorState
          title="Could not load partner farms"
          message={error}
          onRetry={loadFarms}
        />
      ) : farms.length === 0 ? (
        <EmptyState
          title="No partner farms listed yet"
          description="Check back soon as new certified organic growers join GreenRoots."
          actionLabel="Explore Market"
          actionTo="/shop"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {farms.map((farm) => (
            <div
              key={farm._id}
              className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border overflow-hidden shadow-sm flex flex-col"
            >
              <div className="aspect-[16/9] bg-linen dark:bg-night-elevated overflow-hidden">
                <img src={farm.imageUrl} alt={farm.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-bark/65 dark:text-night-muted mb-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-forest-light dark:text-night-accent">
                    <MapPin className="w-3.5 h-3.5" /> {farm.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Est. {farm.establishedYear}
                  </span>
                </div>

                <h2 className="font-serif text-2xl font-bold text-forest dark:text-night-text mb-1">
                  {farm.name}
                </h2>
                <p className="text-xs font-medium text-bark/65 dark:text-night-muted mb-3">
                  Stewarded by {farm.farmerName}
                </p>
                <p className="text-sm text-bark/80 dark:text-night-muted leading-relaxed mb-5 flex-1">
                  {farm.bio}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-5">
                  {(farm.certifications || []).map((cert) => (
                    <span
                      key={cert}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sage-soft text-forest dark:bg-emerald-950/70 dark:text-night-accent dark:border dark:border-emerald-800/50 text-xs font-medium"
                    >
                      <Award className="w-3 h-3" /> {cert}
                    </span>
                  ))}
                </div>

                <div className="pt-4 border-t border-bark/10 dark:border-night-border flex items-center justify-between">
                  <span className="text-xs font-semibold text-bark/60 dark:text-night-muted">
                    {farm.productCount ?? 0} fresh items available
                  </span>
                  <Link
                    to={`/shop?farm=${farm._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft text-xs font-semibold transition"
                  >
                    Shop Farm Harvest <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
