import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Package,
  RefreshCw,
  ShieldCheck,
  Sprout,
  Tag,
  Tractor,
  TrendingUp,
  Users,
} from 'lucide-react';
import api, { getAdminStats, getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorState from '../components/ErrorState';
import Button from '../components/Button';
import AdminOrders from '../components/admin/AdminOrders';
import AdminProducts from '../components/admin/AdminProducts';
import AdminFarms from '../components/admin/AdminFarms';
import AdminCoupons from '../components/admin/AdminCoupons';

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('orders');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalCustomers: 0,
    totalProducts: 0,
    ordersByStatus: {},
    lowStockProducts: [],
    revenueLast7Days: [],
    topProducts: [],
  });
  const [products, setProducts] = useState([]);
  const [farms, setFarms] = useState([]);
  const [coupons, setCoupons] = useState([]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, ordersRes, productsRes, farmsRes, couponsRes] = await Promise.all([
        getAdminStats(),
        api.get('/orders'),
        api.get('/products?limit=50&includeInactive=true'),
        api.get('/farms?includeInactive=true'),
        api.get('/coupons'),
      ]);
      setStats(statsData);
      setOrders(ordersRes.data.data.orders || []);
      setProducts(productsRes.data.data.products || []);
      setFarms(farmsRes.data.data.farms || []);
      setCoupons(couponsRes.data.data.coupons || []);
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to load admin dashboard metrics.');
      setError(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (loading) return <LoadingSpinner label="Loading farm operations..." />;

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <ErrorState
          title="Unable to Load Dashboard"
          message={error}
          onRetry={loadAdminData}
        />
      </div>
    );
  }

  const maxDailyRevenue = Math.max(
    ...(stats.revenueLast7Days || []).map((d) => d.amount),
    1
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-7 h-7 text-harvest dark:text-amber-400" />
          <div>
            <h1 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
              Farm Operations Console
            </h1>
            <p className="text-xs text-bark/65 dark:text-night-muted">
              Manage harvests, partner farms, and customer dispatches
            </p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={loadAdminData}>
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Stats
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 shadow-sm hover:shadow-card transition-shadow">
          <p className="text-xs text-bark/75 dark:text-night-muted font-semibold uppercase tracking-wide">
            Gross Revenue
          </p>
          <p className="font-serif text-2xl font-bold text-forest dark:text-night-text mt-1 tabular-nums">
            {formatCurrency(stats.totalRevenue)}
          </p>
          <p className="text-[11px] text-bark/75 dark:text-night-muted mt-1">
            Excludes cancelled orders
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 shadow-sm hover:shadow-card transition-shadow">
          <p className="text-xs text-bark/75 dark:text-night-muted font-semibold uppercase tracking-wide">
            Total Orders
          </p>
          <p className="font-serif text-2xl font-bold text-forest dark:text-night-text mt-1 tabular-nums">
            {stats.totalOrders}
          </p>
          <p className="text-[11px] text-bark/75 dark:text-night-muted mt-1">
            {stats.ordersByStatus?.pending || 0} pending · {stats.ordersByStatus?.delivered || 0} delivered
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 shadow-sm hover:shadow-card transition-shadow">
          <div className="flex items-center justify-between">
            <p className="text-xs text-bark/75 dark:text-night-muted font-semibold uppercase tracking-wide">
              Customers
            </p>
            <Users className="w-4 h-4 text-forest-light dark:text-night-accent" aria-hidden="true" />
          </div>
          <p className="font-serif text-2xl font-bold text-forest dark:text-night-text mt-1 tabular-nums">
            {stats.totalCustomers}
          </p>
          <p className="text-[11px] text-bark/75 dark:text-night-muted mt-1">Registered shoppers</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 shadow-sm hover:shadow-card transition-shadow">
          <p className="text-xs text-bark/75 dark:text-night-muted font-semibold uppercase tracking-wide">
            Listed Produce
          </p>
          <p className="font-serif text-2xl font-bold text-forest dark:text-night-text mt-1 tabular-nums">
            {stats.totalProducts}
          </p>
          <p className="text-[11px] text-bark/75 dark:text-night-muted mt-1">
            {(stats.lowStockProducts || []).length} low stock (≤ 10)
          </p>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-forest-light dark:text-night-accent" aria-hidden="true" />
              <h2 className="font-serif text-lg font-bold text-forest dark:text-night-text">
                7-Day Revenue
              </h2>
            </div>
            <span className="text-xs text-bark/75 dark:text-night-muted font-medium">UTC daily totals</span>
          </div>

          <div className="overflow-x-auto">
            <div className="relative min-w-[420px] sm:min-w-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between"
              >
                <span className="border-t border-dashed border-bark/10 dark:border-night-border" />
                <span className="border-t border-dashed border-bark/10 dark:border-night-border" />
                <span className="border-t border-dashed border-bark/10 dark:border-night-border" />
              </div>

              <div className="relative grid grid-cols-7 gap-2 sm:gap-4 items-end h-48 pt-7 border-b border-bark/15 dark:border-night-border pb-2">
                {(stats.revenueLast7Days || []).map((day, idx) => {
                  const heightPct =
                    day.amount > 0 ? Math.max(10, Math.round((day.amount / maxDailyRevenue) * 100)) : 5;
                  const shortLabel = day.date.slice(5);
                  return (
                    <div key={day.date} className="flex flex-col items-center justify-end h-full group">
                      <span className="text-[10px] font-semibold text-forest dark:text-night-accent mb-1.5 tabular-nums transition-transform duration-200 group-hover:-translate-y-0.5">
                        {formatCurrency(day.amount)}
                      </span>
                      <div className="w-full max-w-[44px] flex-1 flex items-end">
                        <div
                          style={{
                            height: `${heightPct}%`,
                            animationDelay: `${idx * 45}ms`,
                          }}
                          title={`${day.date}: ${formatCurrency(day.amount)}`}
                          className={`gr-bar-grow w-full rounded-t-xl transition-all duration-200 ${
                            day.amount > 0
                              ? 'bg-gradient-to-t from-forest to-leaf hover:from-forest-light hover:to-leaf shadow-sm dark:from-emerald-600 dark:to-sage dark:hover:to-sage-soft'
                              : 'bg-linen dark:bg-night-elevated'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] text-bark/75 dark:text-night-muted mt-2 font-medium tabular-nums">
                        {shortLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-harvest dark:text-amber-400" />
                <h2 className="font-serif text-base font-bold text-forest dark:text-night-text">
                  Low-Stock Alerts (≤ 10)
                </h2>
              </div>
              <span className="text-xs font-semibold text-harvest dark:text-amber-400">
                {(stats.lowStockProducts || []).length}
              </span>
            </div>
            {(stats.lowStockProducts || []).length === 0 ? (
              <p className="text-xs text-bark/60 dark:text-night-muted">
                All produce items have healthy stock levels.
              </p>
            ) : (
              <ul className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {stats.lowStockProducts.map((item) => (
                  <li
                    key={item._id}
                    className="flex items-center justify-between text-xs bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50 rounded-xl px-3 py-2"
                  >
                    <span className="font-medium text-bark dark:text-night-text truncate pr-2">
                      {item.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/70 dark:text-amber-200 font-bold shrink-0">
                      {item.stock} {item.unit || ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-forest-light dark:text-night-accent" />
              <h2 className="font-serif text-base font-bold text-forest dark:text-night-text">
                Top Selling Produce
              </h2>
            </div>
            {(stats.topProducts || []).length === 0 ? (
              <p className="text-xs text-bark/60 dark:text-night-muted">
                No completed sales recorded yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {stats.topProducts.map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="flex items-center justify-between text-xs">
                    <span className="text-bark/85 dark:text-night-muted truncate pr-2">
                      {idx + 1}. {item.name}
                    </span>
                    <span className="font-semibold text-forest dark:text-night-accent shrink-0">
                      {item.quantitySold} sold
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-bark/10 dark:border-night-border pb-3">
        {[
          { id: 'orders', label: 'Orders', icon: Package },
          { id: 'products', label: 'Produce Catalog', icon: Sprout },
          { id: 'farms', label: 'Partner Farms', icon: Tractor },
          { id: 'coupons', label: 'Coupons', icon: Tag },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition ${
                tab === item.id
                  ? 'bg-forest text-cream dark:bg-sage dark:text-forest-dark'
                  : 'bg-linen text-bark/75 hover:bg-sage-soft/70 dark:bg-night-elevated dark:text-night-muted dark:hover:bg-night-border dark:hover:text-night-text'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'orders' && <AdminOrders orders={orders} onOrderUpdated={loadAdminData} />}
      {tab === 'products' && (
        <AdminProducts products={products} farms={farms} onChanged={loadAdminData} />
      )}
      {tab === 'farms' && <AdminFarms farms={farms} onChanged={loadAdminData} />}
      {tab === 'coupons' && <AdminCoupons coupons={coupons} onChanged={loadAdminData} />}
    </div>
  );
}
