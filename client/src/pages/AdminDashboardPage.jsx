import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Package,
  RefreshCw,
  ShieldCheck,
  Sprout,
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

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, ordersRes, productsRes, farmsRes] = await Promise.all([
        getAdminStats(),
        api.get('/orders'),
        api.get('/products?limit=50&includeInactive=true'),
        api.get('/farms?includeInactive=true'),
      ]);
      setStats(statsData);
      setOrders(ordersRes.data.data.orders || []);
      setProducts(productsRes.data.data.products || []);
      setFarms(farmsRes.data.data.farms || []);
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
          <ShieldCheck className="w-7 h-7 text-harvest" />
          <div>
            <h1 className="font-serif text-3xl font-bold text-forest">Farm Operations Console</h1>
            <p className="text-xs text-bark/65">Manage harvests, partner farms, and customer dispatches</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={loadAdminData}>
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Stats
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
          <p className="text-xs text-bark/60 font-semibold uppercase">Gross Revenue</p>
          <p className="font-serif text-2xl font-bold text-forest mt-1">
            {formatCurrency(stats.totalRevenue)}
          </p>
          <p className="text-[11px] text-bark/55 mt-1">Excludes cancelled orders</p>
        </div>
        <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
          <p className="text-xs text-bark/60 font-semibold uppercase">Total Orders</p>
          <p className="font-serif text-2xl font-bold text-forest mt-1">{stats.totalOrders}</p>
          <p className="text-[11px] text-bark/55 mt-1">
            {stats.ordersByStatus?.pending || 0} pending · {stats.ordersByStatus?.delivered || 0} delivered
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-bark/60 font-semibold uppercase">Customers</p>
            <Users className="w-4 h-4 text-forest-light" />
          </div>
          <p className="font-serif text-2xl font-bold text-forest mt-1">{stats.totalCustomers}</p>
          <p className="text-[11px] text-bark/55 mt-1">Registered shoppers</p>
        </div>
        <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
          <p className="text-xs text-bark/60 font-semibold uppercase">Listed Produce</p>
          <p className="font-serif text-2xl font-bold text-forest mt-1">{stats.totalProducts}</p>
          <p className="text-[11px] text-bark/55 mt-1">
            {(stats.lowStockProducts || []).length} low stock (≤ 10)
          </p>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-bark/10 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-forest-light" />
              <h2 className="font-serif text-lg font-bold text-forest">7-Day Revenue</h2>
            </div>
            <span className="text-xs text-bark/60">UTC daily totals</span>
          </div>

          <div className="overflow-x-auto">
            <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-6 border-b border-bark/10 pb-2 min-w-[420px] sm:min-w-0">
            {(stats.revenueLast7Days || []).map((day) => {
              const heightPct = day.amount > 0 ? Math.max(8, Math.round((day.amount / maxDailyRevenue) * 100)) : 4;
              const shortLabel = day.date.slice(5);
              return (
                <div key={day.date} className="flex flex-col items-center justify-end h-full group">
                  <span className="text-[10px] font-semibold text-forest mb-1 opacity-80 group-hover:opacity-100">
                    {day.amount > 0 ? formatCurrency(day.amount) : '$0'}
                  </span>
                  <div className="w-full max-w-[42px] flex-1 flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      title={`${day.date}: ${formatCurrency(day.amount)}`}
                      className={`w-full rounded-t-lg transition-all ${
                        day.amount > 0 ? 'bg-forest hover:bg-forest-light' : 'bg-linen'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] text-bark/65 mt-2 font-medium">{shortLabel}</span>
                </div>
              );
            })}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-harvest" />
                <h2 className="font-serif text-base font-bold text-forest">Low-Stock Alerts (≤ 10)</h2>
              </div>
              <span className="text-xs font-semibold text-harvest">
                {(stats.lowStockProducts || []).length}
              </span>
            </div>
            {(stats.lowStockProducts || []).length === 0 ? (
              <p className="text-xs text-bark/60">All produce items have healthy stock levels.</p>
            ) : (
              <ul className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {stats.lowStockProducts.map((item) => (
                  <li
                    key={item._id}
                    className="flex items-center justify-between text-xs bg-amber-50/70 border border-amber-200/70 rounded-xl px-3 py-2"
                  >
                    <span className="font-medium text-bark truncate pr-2">{item.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold shrink-0">
                      {item.stock} {item.unit || ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-forest-light" />
              <h2 className="font-serif text-base font-bold text-forest">Top Selling Produce</h2>
            </div>
            {(stats.topProducts || []).length === 0 ? (
              <p className="text-xs text-bark/60">No completed sales recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {stats.topProducts.map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="flex items-center justify-between text-xs">
                    <span className="text-bark/85 truncate pr-2">
                      {idx + 1}. {item.name}
                    </span>
                    <span className="font-semibold text-forest shrink-0">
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
      <div className="flex flex-wrap gap-2 border-b border-bark/10 pb-3">
        {[
          { id: 'orders', label: 'Orders', icon: Package },
          { id: 'products', label: 'Produce Catalog', icon: Sprout },
          { id: 'farms', label: 'Partner Farms', icon: Tractor },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition ${
                tab === item.id
                  ? 'bg-forest text-cream'
                  : 'bg-linen text-bark/75 hover:bg-sage-soft/70'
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
    </div>
  );
}
