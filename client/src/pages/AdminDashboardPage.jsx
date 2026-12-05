import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Package, Sprout, Tractor, Plus, Trash2, Edit3, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORIES = ['Vegetables', 'Fruits', 'Herbs', 'Dairy & Eggs', 'Grains & Honey'];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter', 'Year-Round'];
const ORDER_STATUSES = ['pending', 'confirmed', 'harvesting', 'shipped', 'delivered', 'cancelled'];

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  category: 'Vegetables',
  price: '',
  unit: 'lb',
  stock: '',
  farm: '',
  season: 'Year-Round',
  imageUrl: '',
  featured: false,
};

const EMPTY_FARM = {
  name: '',
  farmerName: '',
  location: '',
  region: 'Local Valley',
  bio: '',
  certifications: 'USDA Organic, Regenerative',
  imageUrl: '',
};

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('orders');
  const [loading, setLoading] = useState(true);

  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({ totalOrders: 0, totalRevenue: 0, pendingCount: 0 });
  const [products, setProducts] = useState([]);
  const [farms, setFarms] = useState([]);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);

  const [farmModalOpen, setFarmModalOpen] = useState(false);
  const [farmForm, setFarmForm] = useState(EMPTY_FARM);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, productsRes, farmsRes] = await Promise.all([
        api.get('/orders'),
        api.get('/products?limit=50&includeInactive=true'),
        api.get('/farms?includeInactive=true'),
      ]);
      setOrders(ordersRes.data.data.orders || []);
      setSummary(ordersRes.data.data.summary || { totalOrders: 0, totalRevenue: 0, pendingCount: 0 });
      setProducts(productsRes.data.data.products || []);
      setFarms(farmsRes.data.data.farms || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleStatusChange = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      showToast(`Order marked as ${status}`);
      loadAdminData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const openCreateProduct = () => {
    setEditingProductId(null);
    setProductForm({ ...EMPTY_PRODUCT, farm: farms[0]?._id || '' });
    setProductModalOpen(true);
  };

  const openEditProduct = (prod) => {
    setEditingProductId(prod._id);
    setProductForm({
      name: prod.name,
      description: prod.description,
      category: prod.category,
      price: String(prod.price),
      unit: prod.unit,
      stock: String(prod.stock),
      farm: prod.farm?._id || prod.farm || '',
      season: prod.season || 'Year-Round',
      imageUrl: prod.imageUrl || '',
      featured: Boolean(prod.featured),
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...productForm,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
      };
      if (editingProductId) {
        await api.put(`/products/${editingProductId}`, payload);
        showToast('Produce updated');
      } else {
        await api.post('/products', payload);
        showToast('New produce added');
      }
      setProductModalOpen(false);
      loadAdminData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      showToast('Produce removed');
      loadAdminData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCreateFarm = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...farmForm,
        certifications: farmForm.certifications
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await api.post('/farms', payload);
      showToast('Partner farm added');
      setFarmModalOpen(false);
      setFarmForm(EMPTY_FARM);
      loadAdminData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDeleteFarm = async (id) => {
    try {
      await api.delete(`/farms/${id}`);
      showToast('Farm removed');
      loadAdminData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading farm operations..." />;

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
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
          <p className="text-xs text-bark/60 font-semibold uppercase">Gross Revenue</p>
          <p className="font-serif text-2xl font-bold text-forest mt-1">
            ${Number(summary.totalRevenue || 0).toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
          <p className="text-xs text-bark/60 font-semibold uppercase">Total Orders</p>
          <p className="font-serif text-2xl font-bold text-forest mt-1">{summary.totalOrders}</p>
        </div>
        <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
          <p className="text-xs text-bark/60 font-semibold uppercase">Listed Produce</p>
          <p className="font-serif text-2xl font-bold text-forest mt-1">{products.length}</p>
        </div>
        <div className="rounded-2xl bg-white border border-bark/10 p-5 shadow-sm">
          <p className="text-xs text-bark/60 font-semibold uppercase">Partner Farms</p>
          <p className="font-serif text-2xl font-bold text-forest mt-1">{farms.length}</p>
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

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="rounded-2xl bg-white border border-bark/10 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-linen/70 text-xs uppercase text-bark/65">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bark/10">
              {orders.map((order) => (
                <tr key={order._id} className="hover:bg-cream/50">
                  <td className="px-4 py-3 font-semibold text-forest">{order.orderNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{order.user?.name || order.shippingAddress.fullName}</div>
                    <div className="text-xs text-bark/60">{order.user?.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-bark/75">
                    {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-bold text-forest">${order.totalPrice.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order._id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-bark/15 bg-cream text-xs font-semibold capitalize"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-bark/60">
                    No customer orders placed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Products Tab */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openCreateProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-forest text-cream text-xs font-semibold hover:bg-forest-light transition"
            >
              <Plus className="w-4 h-4" /> Add New Produce
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-bark/10 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-linen/70 text-xs uppercase text-bark/65">
                <tr>
                  <th className="px-4 py-3">Produce</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Farm</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bark/10">
                {products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-cream/50">
                    <td className="px-4 py-3 font-semibold text-forest">{prod.name}</td>
                    <td className="px-4 py-3 text-xs">{prod.category}</td>
                    <td className="px-4 py-3 text-xs text-bark/75">{prod.farm?.name || '—'}</td>
                    <td className="px-4 py-3 font-medium">
                      ${prod.price.toFixed(2)} / {prod.unit}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          prod.stock <= 5 ? 'bg-amber-100 text-amber-800' : 'bg-sage-soft text-forest'
                        }`}
                      >
                        {prod.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => openEditProduct(prod)}
                        className="p-1.5 rounded-lg hover:bg-linen text-forest"
                        title="Edit produce"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod._id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                        title="Delete produce"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Farms Tab */}
      {tab === 'farms' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setFarmModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-forest text-cream text-xs font-semibold hover:bg-forest-light transition"
            >
              <Plus className="w-4 h-4" /> Register Partner Farm
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {farms.map((farm) => (
              <div
                key={farm._id}
                className="rounded-2xl bg-white border border-bark/10 p-5 flex items-start justify-between gap-4 shadow-sm"
              >
                <div>
                  <h3 className="font-serif text-lg font-bold text-forest">{farm.name}</h3>
                  <p className="text-xs text-bark/65 mb-2">
                    {farm.farmerName} · {farm.location}
                  </p>
                  <p className="text-xs text-bark/75 line-clamp-2">{farm.bio}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteFarm(farm._id)}
                  className="p-2 rounded-lg hover:bg-red-50 text-red-600 shrink-0"
                  title="Delete farm"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-bold text-forest">
                {editingProductId ? 'Edit Produce' : 'Add Organic Produce'}
              </h2>
              <button type="button" onClick={() => setProductModalOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-3">
              <input
                required
                placeholder="Product Name"
                value={productForm.name}
                onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-bark/15 text-sm"
              />
              <textarea
                required
                rows={2}
                placeholder="Description (min 10 chars)"
                value={productForm.description}
                onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-bark/15 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm((f) => ({ ...f, category: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-bark/15 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={productForm.farm}
                  onChange={(e) => setProductForm((f) => ({ ...f, farm: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-bark/15 text-sm"
                >
                  <option value="">Select Farm</option>
                  {farms.map((farm) => (
                    <option key={farm._id} value={farm._id}>
                      {farm.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Price ($)"
                  value={productForm.price}
                  onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-bark/15 text-sm"
                />
                <input
                  required
                  placeholder="Unit (lb, bunch)"
                  value={productForm.unit}
                  onChange={(e) => setProductForm((f) => ({ ...f, unit: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-bark/15 text-sm"
                />
                <input
                  required
                  type="number"
                  min="0"
                  placeholder="Stock"
                  value={productForm.stock}
                  onChange={(e) => setProductForm((f) => ({ ...f, stock: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-bark/15 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <select
                  value={productForm.season}
                  onChange={(e) => setProductForm((f) => ({ ...f, season: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-bark/15 text-sm"
                >
                  {SEASONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(e) => setProductForm((f) => ({ ...f, featured: e.target.checked }))}
                  />
                  Featured on Home
                </label>
              </div>
              <input
                placeholder="Image URL (optional)"
                value={productForm.imageUrl}
                onChange={(e) => setProductForm((f) => ({ ...f, imageUrl: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-bark/15 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light"
              >
                {editingProductId ? 'Save Changes' : 'Create Produce'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Farm Modal */}
      {farmModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-bold text-forest">Register Partner Farm</h2>
              <button type="button" onClick={() => setFarmModalOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateFarm} className="space-y-3">
              <input
                required
                placeholder="Farm Name"
                value={farmForm.name}
                onChange={(e) => setFarmForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-bark/15 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Farmer Name"
                  value={farmForm.farmerName}
                  onChange={(e) => setFarmForm((f) => ({ ...f, farmerName: e.target.value }))}
                  className="px-3.5 py-2 rounded-xl border border-bark/15 text-sm"
                />
                <input
                  required
                  placeholder="Location (City, State)"
                  value={farmForm.location}
                  onChange={(e) => setFarmForm((f) => ({ ...f, location: e.target.value }))}
                  className="px-3.5 py-2 rounded-xl border border-bark/15 text-sm"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="Farm story & practices (min 10 chars)"
                value={farmForm.bio}
                onChange={(e) => setFarmForm((f) => ({ ...f, bio: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-bark/15 text-sm"
              />
              <input
                placeholder="Certifications (comma separated)"
                value={farmForm.certifications}
                onChange={(e) => setFarmForm((f) => ({ ...f, certifications: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-bark/15 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light"
              >
                Create Farm
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
