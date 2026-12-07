import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, Sprout, Sun, Truck, MapPin, Award } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';

const CATEGORIES = [
  { name: 'Vegetables', desc: 'Crisp roots & leafy greens', icon: '🥬' },
  { name: 'Fruits', desc: 'Sun-ripened orchard picks', icon: '🍓' },
  { name: 'Herbs', desc: 'Aromatic culinary bundles', icon: '🌿' },
  { name: 'Dairy & Eggs', desc: 'Pasture-raised & grass-fed', icon: '🥚' },
  { name: 'Grains & Honey', desc: 'Raw apiary & stone-milled', icon: '🍯' },
];

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadHighlights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, farmRes] = await Promise.all([
        api.get('/products?featured=true&limit=6'),
        api.get('/farms'),
      ]);
      setFeaturedProducts(prodRes.data.data.products || []);
      setFarms((farmRes.data.data.farms || []).slice(0, 3));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load featured harvests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHighlights();
  }, [loadHighlights]);

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-forest dark:bg-night-surface text-cream">
        <div className="absolute inset-0 opacity-20 dark:opacity-15">
          <img
            src="https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1600&q=80"
            alt="Fresh organic farm harvest"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-sage-soft dark:text-night-accent text-xs font-semibold uppercase tracking-wider mb-6">
              <Sprout className="w-3.5 h-3.5" />
              Direct From Certified Organic Farms
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-white mb-6">
              Harvested at Dawn, Delivered to Your Kitchen.
            </h1>
            <p className="text-base sm:text-lg text-cream/85 dark:text-night-text/85 max-w-xl mb-8 leading-relaxed">
              Skip the warehouse cold storage. Order heirloom vegetables, orchard fruits, and pasture-raised staples directly from local regenerative farmers.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-sage text-forest-dark font-semibold text-sm hover:bg-sage-soft transition shadow-md"
              >
                Shop Today&apos;s Harvest
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/farms"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/30 text-white font-semibold text-sm hover:bg-white/10 transition"
              >
                Meet Our Farmers
              </Link>
            </div>
          </div>

          <div className="hidden lg:grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6">
              <Sun className="w-8 h-8 text-harvest-light mb-3" />
              <h3 className="font-serif text-xl font-semibold text-white mb-1">24-Hour Freshness</h3>
              <p className="text-sm text-cream/75">Picked to order and dispatched straight from the field.</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 mt-6">
              <Leaf className="w-8 h-8 text-sage mb-3" />
              <h3 className="font-serif text-xl font-semibold text-white mb-1">100% Chemical-Free</h3>
              <p className="text-sm text-cream/75">Verified USDA Organic & regenerative soil partners.</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6">
              <Truck className="w-8 h-8 text-sage-soft mb-3" />
              <h3 className="font-serif text-xl font-semibold text-white mb-1">
                Free Delivery {formatCurrency(50)}+
              </h3>
              <p className="text-sm text-cream/75">Compostable crates delivered straight to your doorstep.</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 mt-6">
              <Award className="w-8 h-8 text-harvest-light mb-3" />
              <h3 className="font-serif text-xl font-semibold text-white mb-1">85% To Growers</h3>
              <p className="text-sm text-cream/75">Transparent farm-gate pricing that sustains family farms.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-forest-light dark:text-night-accent font-semibold mb-1">
              Browse by Aisle
            </p>
            <h2 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
              Seasonal Organic Aisles
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-forest hover:text-forest-light dark:text-night-accent dark:hover:text-sage-soft inline-flex items-center gap-1"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 hover:border-forest/40 dark:hover:border-night-accent/60 hover:shadow-md transition group"
            >
              <div className="text-3xl mb-3">{cat.icon}</div>
              <h3 className="font-serif font-semibold text-forest dark:text-night-text group-hover:text-forest-light dark:group-hover:text-night-accent transition">
                {cat.name}
              </h3>
              <p className="text-xs text-bark/65 dark:text-night-muted mt-1">{cat.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Produce */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-forest-light dark:text-night-accent font-semibold mb-1">
              Picked This Week
            </p>
            <h2 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
              Featured Harvests
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-forest hover:text-forest-light dark:text-night-accent dark:hover:text-sage-soft inline-flex items-center gap-1"
          >
            Explore market <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : error ? (
          <ErrorState
            title="Could not load featured harvests"
            message={error}
            onRetry={loadHighlights}
          />
        ) : featuredProducts.length === 0 ? (
          <EmptyState
            title="No featured harvests right now"
            description="Browse the full Harvest Market to see all seasonal produce."
            actionLabel="Browse Market"
            actionTo="/shop"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Partner Farms Preview */}
      {farms.length > 0 && (
        <section className="bg-linen/80 dark:bg-night-surface/60 border-y border-bark/10 dark:border-night-border mt-16 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-xs uppercase tracking-widest text-forest-light dark:text-night-accent font-semibold mb-1">
                  Know Your Grower
                </p>
                <h2 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
                  Partner Regenerative Farms
                </h2>
              </div>
              <Link
                to="/farms"
                className="text-sm font-semibold text-forest hover:text-forest-light dark:text-night-accent dark:hover:text-sage-soft inline-flex items-center gap-1"
              >
                All farms <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {farms.map((farm) => (
                <Link
                  key={farm._id}
                  to={`/shop?farm=${farm._id}`}
                  className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border overflow-hidden hover:shadow-md transition group flex flex-col"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-linen dark:bg-night-elevated">
                    <img
                      src={farm.imageUrl}
                      alt={farm.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs text-forest-light dark:text-night-accent font-semibold mb-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {farm.location}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-forest dark:text-night-text mb-2">
                      {farm.name}
                    </h3>
                    <p className="text-sm text-bark/70 dark:text-night-muted line-clamp-2 mb-4 flex-1">
                      {farm.bio}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(farm.certifications || []).slice(0, 2).map((cert) => (
                        <span
                          key={cert}
                          className="px-2.5 py-0.5 rounded-full bg-sage-soft text-forest dark:bg-emerald-950/70 dark:text-night-accent dark:border dark:border-emerald-800/50 text-xs font-medium"
                        >
                          {cert}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
