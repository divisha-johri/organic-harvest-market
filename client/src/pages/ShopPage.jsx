import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Herbs', 'Dairy & Eggs', 'Grains & Honey'];
const SEASONS = ['All', 'Spring', 'Summer', 'Autumn', 'Winter', 'Year-Round'];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [farms, setFarms] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || 'All';
  const farm = searchParams.get('farm') || '';
  const season = searchParams.get('season') || 'All';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    api
      .get('/farms')
      .then((res) => setFarms(res.data.data.farms || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (category && category !== 'All') params.set('category', category);
        if (farm) params.set('farm', farm);
        if (season && season !== 'All') params.set('season', season);
        params.set('sort', sort);
        params.set('page', String(page));
        params.set('limit', '9');

        const { data } = await api.get(`/products?${params.toString()}`);
        if (!active) return;
        setProducts(data.data.products || []);
        setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      active = false;
    };
  }, [search, category, farm, season, sort, page]);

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
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(search || category !== 'All' || farm || season !== 'All');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-forest-light font-semibold mb-1">
          Certified Organic Harvest
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest">Harvest Market</h1>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white border border-bark/10 p-4 sm:p-5 mb-8 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-bark/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search heirloom tomatoes, honey, kale..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-bark/15 bg-cream/60 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-forest text-cream text-sm font-semibold hover:bg-forest-light transition"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2.5 items-center">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-bark/60">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filter:</span>
            </div>

            <select
              value={farm}
              onChange={(e) => updateFilter('farm', e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-bark/15 bg-cream/60 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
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
              className="px-3 py-2.5 rounded-xl border border-bark/15 bg-cream/60 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
              aria-label="Filter by season"
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Seasons' : s}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-bark/15 bg-cream/60 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
              aria-label="Sort produce"
            >
              <option value="newest">Freshly Listed</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-bark/10">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => updateFilter('category', cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  category === cat
                    ? 'bg-forest text-cream'
                    : 'bg-linen text-bark/75 hover:bg-sage-soft/70 hover:text-forest'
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
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
            >
              <X className="w-3.5 h-3.5" /> Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner />
      ) : products.length === 0 ? (
        <EmptyState
          title="No produce matches those filters"
          description="Try clearing your search or choosing a different harvest category."
          actionLabel="Show All Produce"
          onAction={clearFilters}
        />
      ) : (
        <>
          <p className="text-xs text-bark/60 mb-4">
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
                className="px-4 py-2 rounded-full border border-bark/15 text-sm font-medium disabled:opacity-40 hover:bg-linen"
              >
                Previous
              </button>
              <span className="text-sm text-bark/70 px-3">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => updateFilter('page', String(page + 1))}
                className="px-4 py-2 rounded-full border border-bark/15 text-sm font-medium disabled:opacity-40 hover:bg-linen"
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
