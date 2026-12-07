import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Flame,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import { formatCurrency } from '../utils/formatters';
import ProductCard, { CartActionButton } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Rating from '../components/Rating';

const SORT_LABELS = {
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  rating: 'Top Rated',
};

const CONTROL_CLASS =
  'px-3 py-2.5 rounded-xl border border-bark/15 bg-cream/60 text-bark placeholder:text-bark/60 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/70 dark:focus:ring-night-accent/40';

export default function FastFoodPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [minPriceInput, setMinPriceInput] = useState(minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPrice);

  const debouncedSearch = useDebounce(searchInput, 350);
  const debouncedMinPrice = useDebounce(minPriceInput, 400);
  const debouncedMaxPrice = useDebounce(maxPriceInput, 400);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    setMinPriceInput(minPrice);
  }, [minPrice]);

  useEffect(() => {
    setMaxPriceInput(maxPrice);
  }, [maxPrice]);

  useEffect(() => {
    const trimmedSearch = debouncedSearch.trim();
    const trimmedMin = debouncedMinPrice.trim();
    const trimmedMax = debouncedMaxPrice.trim();

    if (
      trimmedSearch !== searchInput.trim() ||
      trimmedMin !== minPriceInput.trim() ||
      trimmedMax !== maxPriceInput.trim()
    ) {
      return;
    }

    if (trimmedSearch === search && trimmedMin === minPrice && trimmedMax === maxPrice) {
      return;
    }

    const next = new URLSearchParams(searchParams);
    if (trimmedSearch) next.set('search', trimmedSearch);
    else next.delete('search');

    if (trimmedMin !== '' && !Number.isNaN(Number(trimmedMin)) && Number(trimmedMin) >= 0) {
      next.set('minPrice', trimmedMin);
    } else if (trimmedMin === '') {
      next.delete('minPrice');
    }

    if (trimmedMax !== '' && !Number.isNaN(Number(trimmedMax)) && Number(trimmedMax) >= 0) {
      next.set('maxPrice', trimmedMax);
    } else if (trimmedMax === '') {
      next.delete('maxPrice');
    }

    next.delete('page');
    setSearchParams(next, { replace: true });
  }, [
    debouncedSearch,
    debouncedMinPrice,
    debouncedMaxPrice,
    searchInput,
    minPriceInput,
    maxPriceInput,
    search,
    minPrice,
    maxPrice,
    searchParams,
    setSearchParams,
  ]);

  const fetchFastFood = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('category', 'Fast Food');
      if (search) params.set('search', search);
      if (minPrice !== '') params.set('minPrice', minPrice);
      if (maxPrice !== '') params.set('maxPrice', maxPrice);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '12');

      const { data } = await api.get(`/products?${params.toString()}`);
      setProducts(data.data.products || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load Farm Café menu items.'));
    } finally {
      setLoading(false);
    }
  }, [search, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    fetchFastFood();
  }, [fetchFastFood]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(
    search || minPrice !== '' || maxPrice !== '' || sort !== 'newest'
  );

  const activeChips = [];
  if (search) {
    activeChips.push({
      key: 'search',
      label: `Search: "${search}"`,
      onRemove: () => {
        setSearchInput('');
        updateFilter('search', '');
      },
    });
  }
  if (minPrice !== '') {
    activeChips.push({
      key: 'minPrice',
      label: `Min ₹${minPrice}`,
      onRemove: () => {
        setMinPriceInput('');
        updateFilter('minPrice', '');
      },
    });
  }
  if (maxPrice !== '') {
    activeChips.push({
      key: 'maxPrice',
      label: `Max ₹${maxPrice}`,
      onRemove: () => {
        setMaxPriceInput('');
        updateFilter('maxPrice', '');
      },
    });
  }
  if (sort !== 'newest') {
    activeChips.push({
      key: 'sort',
      label: `Sort: ${SORT_LABELS[sort] || sort}`,
      onRemove: () => updateFilter('sort', 'newest'),
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Warm Café / Kitchen Hero Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2B1710] via-[#4A2516] to-[#123524] dark:from-[#1A110E] dark:via-[#2C1912] dark:to-[#0F241B] text-cream border border-turmeric/25 shadow-float p-7 sm:p-10 mb-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-terracotta/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 w-80 h-60 rounded-full bg-turmeric/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/30 border border-turmeric/45 text-turmeric-light text-xs font-bold uppercase tracking-[0.16em]">
              <UtensilsCrossed className="w-3.5 h-3.5 text-turmeric" aria-hidden="true" />
              GreenRoots Farm Kitchen
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
              Artisanal Farm-to-Table Fast Food
            </h1>
            <p className="text-sm sm:text-base text-cream/90 leading-relaxed">
              Wood-fired flatbreads, sourdough burgers, wraps &amp; cold-pressed shakes—crafted fresh to order from certified organic partner harvests with zero refined seed oils.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-xs font-semibold text-turmeric-light">
              <Flame className="w-3.5 h-3.5 text-turmeric" aria-hidden="true" />
              Prepared Fresh • From {formatCurrency(129)}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-xs font-medium text-cream/90">
              <Sparkles className="w-3.5 h-3.5 text-leaf-soft" aria-hidden="true" />
              Combines seamlessly in your shared Basket
            </span>
          </div>
        </div>
      </section>

      {/* Search, Price & Sort Toolbar */}
      <div className="rounded-2xl bg-white/95 dark:bg-night-surface/95 backdrop-blur-md border border-bark/10 dark:border-night-border p-4 sm:p-5 mb-8 space-y-4 shadow-sm md:sticky md:top-[72px] z-30 transition-shadow">
        <div className="flex flex-col lg:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-bark/65 dark:text-night-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search sourdough burgers, flatbreads, shakes..."
                aria-label="Search farm fast food menu"
                className={`w-full pl-10 pr-4 ${CONTROL_CLASS}`}
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-terracotta text-cream hover:bg-terracotta-dark dark:bg-turmeric dark:text-night-bg dark:hover:bg-turmeric-glow text-sm font-semibold transition"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2.5 items-center">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-bark/75 dark:text-night-muted">
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>Filters:</span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                step="10"
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                placeholder="Min ₹"
                aria-label="Minimum price"
                className={`w-24 ${CONTROL_CLASS}`}
              />
              <span className="text-bark/40 dark:text-night-muted text-xs">–</span>
              <input
                type="number"
                min="0"
                step="10"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                placeholder="Max ₹"
                aria-label="Maximum price"
                className={`w-24 ${CONTROL_CLASS}`}
              />
            </div>

            <select
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className={CONTROL_CLASS}
              aria-label="Sort menu items"
            >
              <option value="newest">Freshly Prepared</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-900/60 transition"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {activeChips.length > 0 && (
          <div
            aria-label="Active filters"
            className="flex flex-wrap items-center gap-2 pt-2 border-t border-bark/10 dark:border-night-border"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-bark/70 dark:text-night-muted">
              Active:
            </span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove filter ${chip.label}`}
                className="gr-chip-enter inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-terracotta-light/70 text-terracotta-dark dark:bg-night-elevated dark:text-night-text border border-terracotta/20 dark:border-night-border text-xs font-semibold hover:bg-terracotta-light dark:hover:bg-night-border transition"
              >
                <span>{chip.label}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Menu Grid */}
      {loading ? (
        <ProductGridSkeleton count={6} />
      ) : error ? (
        <ErrorState
          title="Could not load Farm Café menu"
          message={error}
          onRetry={fetchFastFood}
        />
      ) : products.length === 0 ? (
        <EmptyState
          illustration="search"
          title="No kitchen items match those filters"
          description="Try clearing your search or widening your price range."
          actionLabel="Show Full Menu"
          onAction={clearFilters}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-xs text-bark/75 dark:text-night-muted">
              Showing {products.length} of {pagination.total} freshly prepared items
            </p>
            <Link
              to="/shop"
              className="text-xs font-semibold text-forest dark:text-night-accent hover:underline inline-flex items-center gap-1"
            >
              Looking for raw organic produce? Visit Harvest Market <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateFilter('page', String(page - 1))}
                className="px-4 py-2 rounded-full border border-bark/15 dark:border-night-border text-sm font-medium text-forest dark:text-night-text disabled:opacity-40 hover:bg-linen dark:hover:bg-night-elevated"
              >
                Previous
              </button>
              <span className="text-sm text-bark/75 dark:text-night-muted px-3">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => updateFilter('page', String(page + 1))}
                className="px-4 py-2 rounded-full border border-bark/15 dark:border-night-border text-sm font-medium text-forest dark:text-night-text disabled:opacity-40 hover:bg-linen dark:hover:bg-night-elevated"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Quick View Modal */}
      <Modal
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        title={quickViewProduct?.name || 'Quick View'}
        maxWidthClass="max-w-2xl"
      >
        {quickViewProduct && (
          <div className="grid sm:grid-cols-2 gap-6 items-start">
            <div className="relative rounded-2xl overflow-hidden bg-linen dark:bg-night-elevated aspect-[5/4]">
              <img
                src={quickViewProduct.imageUrl}
                alt={quickViewProduct.name}
                className="w-full h-full object-cover"
              />
              {quickViewProduct.isOrganicCertified && (
                <div className="absolute top-3 left-3">
                  <Badge
                    variant="organic"
                    className="bg-forest/80 backdrop-blur-md text-cream border border-white/25 dark:bg-night-bg/85 dark:text-night-accent dark:border-night-accent/35"
                  >
                    100% Organic Ingredients
                  </Badge>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="uppercase tracking-wider font-semibold text-terracotta dark:text-turmeric">
                  {quickViewProduct.category}
                </span>
                <Rating
                  value={quickViewProduct.rating}
                  count={quickViewProduct.numReviews}
                  size="sm"
                  showValue
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-bark/80 dark:text-night-muted">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-linen dark:bg-night-elevated border border-bark/10 dark:border-night-border">
                  <MapPin className="w-3.5 h-3.5 text-leaf dark:text-night-accent" aria-hidden="true" />
                  Sourced from {quickViewProduct.farm?.name || 'Partner Organic Farm'}
                </span>
              </div>

              <p className="text-sm text-bark/85 dark:text-night-muted leading-relaxed">
                {quickViewProduct.description}
              </p>

              <div className="pt-2 border-t border-bark/10 dark:border-night-border flex items-baseline justify-between">
                <div>
                  <span className="gr-price text-2xl">{formatCurrency(quickViewProduct.price)}</span>
                  <span className="text-xs text-bark/75 dark:text-night-muted">
                    {' '}
                    / {quickViewProduct.unit}
                  </span>
                </div>
                <span className="text-xs font-medium text-bark/75 dark:text-night-muted">
                  {quickViewProduct.stock > 0
                    ? `${quickViewProduct.stock} portions available`
                    : 'Currently sold out'}
                </span>
              </div>

              <div className="pt-1">
                <CartActionButton
                  product={quickViewProduct}
                  size="md"
                  addLabel="Add to Basket"
                  className="w-full"
                  onBeforeNavigate={() => setQuickViewProduct(null)}
                />
              </div>

              <div className="pt-1">
                <Link
                  to={`/products/${quickViewProduct._id}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest dark:text-night-accent hover:underline"
                >
                  View full dish &amp; ingredient details <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
