import { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import Badge from '../Badge';
import Button from '../Button';
import Modal from '../Modal';

const CATEGORIES = ['Vegetables', 'Fruits', 'Herbs', 'Dairy & Eggs', 'Grains & Honey', 'Fast Food'];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter', 'Year-Round'];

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

const INPUT_CLASS =
  'w-full px-3.5 py-2 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/45 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40';

/**
 * Admin produce catalog manager supporting create, edit, and confirmed delete.
 */
export default function AdminProducts({ products, farms, onChanged }) {
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_PRODUCT, farm: farms[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (prod) => {
    setEditingId(prod._id);
    setForm({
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
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
      };
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Produce updated');
      } else {
        await api.post('/products', payload);
        showToast('New produce added');
      }
      setModalOpen(false);
      onChanged?.();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      showToast('Produce removed');
      setDeleteTarget(null);
      onChanged?.();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add New Produce
        </Button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border overflow-x-auto shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-linen/70 dark:bg-night-elevated text-xs uppercase text-bark/65 dark:text-night-muted">
            <tr>
              <th className="px-4 py-3">Produce</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Farm</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bark/10 dark:divide-night-border">
            {products.map((prod) => (
              <tr key={prod._id} className="hover:bg-cream/50 dark:hover:bg-night-elevated/50">
                <td className="px-4 py-3 font-semibold text-forest dark:text-night-text">
                  {prod.name}
                </td>
                <td className="px-4 py-3 text-xs text-bark/80 dark:text-night-muted">
                  {prod.category}
                </td>
                <td className="px-4 py-3 text-xs text-bark/75 dark:text-night-muted">
                  {prod.farm?.name || '—'}
                </td>
                <td className="px-4 py-3 font-medium text-bark dark:text-night-text">
                  {formatCurrency(prod.price)} / {prod.unit}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={prod.stock <= 10 ? 'warning' : 'success'}>
                    {prod.stock}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right space-x-1">
                  <button
                    type="button"
                    onClick={() => openEdit(prod)}
                    className="p-1.5 rounded-lg hover:bg-linen text-forest dark:hover:bg-night-elevated dark:text-night-accent"
                    title="Edit produce"
                    aria-label={`Edit ${prod.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(prod)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 dark:hover:bg-red-950/40 dark:text-red-300"
                    title="Delete produce"
                    aria-label={`Delete ${prod.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-bark/60 dark:text-night-muted">
                  No produce items listed yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Produce Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Produce' : 'Add Organic Produce'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <input
            required
            placeholder="Product Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className={INPUT_CLASS}
          />
          <textarea
            required
            rows={2}
            placeholder="Description (min 10 chars)"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className={INPUT_CLASS}
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className={INPUT_CLASS}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              required
              value={form.farm}
              onChange={(e) => setForm((f) => ({ ...f, farm: e.target.value }))}
              className={INPUT_CLASS}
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
              placeholder="Price (₹)"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              className={INPUT_CLASS}
            />
            <input
              required
              placeholder="Unit (lb, bunch)"
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
              className={INPUT_CLASS}
            />
            <input
              required
              type="number"
              min="0"
              placeholder="Stock"
              value={form.stock}
              onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 items-center">
            <select
              value={form.season}
              onChange={(e) => setForm((f) => ({ ...f, season: e.target.value }))}
              className={INPUT_CLASS}
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 text-sm text-bark dark:text-night-text">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
              />
              Featured on Home
            </label>
          </div>
          <input
            placeholder="Image URL (optional)"
            value={form.imageUrl}
            onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
            className={INPUT_CLASS}
          />
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Produce'}
          </Button>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove Produce Item"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-bark/80 dark:text-night-muted mb-6">
          Are you sure you want to delete{' '}
          <strong className="text-forest dark:text-night-text">{deleteTarget?.name}</strong> from the
          harvest catalog? This action cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="dangerSolid"
            size="sm"
            disabled={deleting}
            onClick={handleConfirmDelete}
          >
            {deleting ? 'Deleting...' : 'Delete Produce'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
