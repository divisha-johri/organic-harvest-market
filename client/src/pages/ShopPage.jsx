import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';

const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Herbs', 'Dairy & Eggs', 'Grains & Honey'];
const SEASONS = ['All', 'Spring', 'Summer', 'Autumn', 'Winter', 'Year-Round'];

const CONTROL_CLASS =
  'px-3 py-2.5 rounded-xl border border-bark/15 bg-cream/60 text-bark placeholder:text-bark/45 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [farms, setFarms] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || 'All';
  const farm = searchParams.get('farm') || '';
  const season = searchParams.get('season') || 'All';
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

  useEffect(() => {
    api
      .get('/farms')
      .then((res) => setFarms(res.data.data.farms || []))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (category && category !== 'All') params.set('category', category);
      if (farm) params.set('farm', farm);
      if (season && season !== 'All') params.set('season', season);
      if (minPrice !== '') params.set('minPrice', minPrice);
      if (maxPrice !== '') params.set('maxPrice', maxPrice);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '9');

      const { data } = await api.get(`/products?${params.toString()}`);
      setProducts(data.data.products || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load produce from the market.'));
    } finally {
      setLoading(false);
    }
  }, [search, category, farm, season, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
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
    search ||
      category !== 'All' ||
      farm ||
      season !== 'All' ||
      minPrice !== '' ||
      maxPrice !== '' ||
      sort !== 'newest'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-forest-light dark:text-night-accent font-semibold mb-1">
          Certified Organic Harvest
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-night-text">
          Harvest Market
        </h1>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-4 sm:p-5 mb-8 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-bark/45 dark:text-night-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search heirloom tomatoes, honey, kale..."
                className={`w-full pl-10 pr-4 ${CONTROL_CLASS}`}
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft text-sm font-semibold transition"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2.5 items-center">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-bark/60 dark:text-night-muted">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters:</span>
            </div>

            <select
              value={farm}
              onChange={(e) => updateFilter('farm', e.target.value)}
              className={CONTROL_CLASS}
              aria-label="Filter by farm"
            >
              <option value="">All Partner Farms</option>
              {farms.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name}
                </option>
              ))}
            </select>

            <select
              value={season}
              onChange={(e) => updateFilter('season', e.target.value)}
              className={CONTROL_CLASS}
              aria-label="Filter by season"
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Seasons' : s}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                step="0.5"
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
                step="0.5"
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
              aria-label="Sort produce"
            >
              <option value="newest">Freshly Listed</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* Category Pills & Clear Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-bark/10 dark:border-night-border">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => updateFilter('category', cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  category === cat
                    ? 'bg-forest text-cream dark:bg-sage dark:text-forest-dark'
                    : 'bg-linen text-bark/75 hover:bg-sage-soft/70 hover:text-forest dark:bg-night-elevated dark:text-night-muted dark:hover:bg-night-border dark:hover:text-night-text'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-900/60 transition"
            >
              <X className="w-3.5 h-3.5" /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorState
          title="Could not load produce"
          message={error}
          onRetry={fetchProducts}
        />
      ) : products.length === 0 ? (
        <EmptyState
          title="No produce matches those filters"
          description="Try clearing your search or widening your price range."
          actionLabel="Clear filters"
          onAction={clearFilters}
        />
      ) : (
        <>
          <p className="text-xs text-bark/60 dark:text-night-muted mb-4">
            Showing {products.length} of {pagination.total} organic items
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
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
              <span className="text-sm text-bark/70 dark:text-night-muted px-3">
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
    </div>
  );
}
