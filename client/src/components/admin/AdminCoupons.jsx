import { useState } from 'react';
import { Edit3, Plus, Power, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import Badge from '../Badge';
import Button from '../Button';
import Modal from '../Modal';

const EMPTY_COUPON = {
  code: '',
  description: '',
  discountType: 'percent',
  discountValue: '',
  minOrderAmount: '0',
  maxDiscount: '',
  expiresAt: '',
  usageLimit: '',
  perUserLimit: '1',
  isActive: true,
};

const INPUT_CLASS =
  'w-full px-3.5 py-2 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/45 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40';

function toDateInputValue(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

/**
 * Admin coupon manager supporting create, edit, enable/disable toggle, and confirmed delete.
 */
export default function AdminCoupons({ coupons, onChanged }) {
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_COUPON);
    setModalOpen(true);
  };

  const openEdit = (coupon) => {
    setEditingId(coupon._id);
    setForm({
      code: coupon.code || '',
      description: coupon.description || '',
      discountType: coupon.discountType || 'percent',
      discountValue: String(coupon.discountValue ?? ''),
      minOrderAmount: String(coupon.minOrderAmount ?? 0),
      maxDiscount: coupon.maxDiscount != null ? String(coupon.maxDiscount) : '',
      expiresAt: toDateInputValue(coupon.expiresAt),
      usageLimit: coupon.usageLimit != null ? String(coupon.usageLimit) : '',
      perUserLimit: coupon.perUserLimit != null ? String(coupon.perUserLimit) : '',
      isActive: Boolean(coupon.isActive),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: form.minOrderAmount === '' ? 0 : Number(form.minOrderAmount),
        maxDiscount:
          form.discountType === 'percent' && form.maxDiscount !== ''
            ? Number(form.maxDiscount)
            : null,
        expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59.999Z`).toISOString() : null,
        usageLimit: form.usageLimit !== '' ? Number(form.usageLimit) : null,
        perUserLimit: form.perUserLimit !== '' ? Number(form.perUserLimit) : null,
        isActive: Boolean(form.isActive),
      };

      if (editingId) {
        await api.put(`/coupons/${editingId}`, payload);
        showToast('Coupon updated');
      } else {
        await api.post('/coupons', payload);
        showToast('Coupon created');
      }
      setModalOpen(false);
      onChanged?.();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (coupon) => {
    setTogglingId(coupon._id);
    try {
      await api.put(`/coupons/${coupon._id}`, { isActive: !coupon.isActive });
      showToast(`Coupon ${coupon.code} ${coupon.isActive ? 'disabled' : 'enabled'}`);
      onChanged?.();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/coupons/${deleteTarget._id}`);
      showToast(`Deleted coupon "${deleteTarget.code}"`);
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
          <Plus className="w-4 h-4" /> Add Coupon
        </Button>
      </div>

      <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-linen/70 dark:bg-night-elevated text-xs uppercase text-bark/65 dark:text-night-muted">
            <tr>
              <th className="px-5 py-3.5">Code</th>
              <th className="px-5 py-3.5">Discount</th>
              <th className="px-5 py-3.5">Min Order</th>
              <th className="px-5 py-3.5">Usage</th>
              <th className="px-5 py-3.5">Expires</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bark/10 dark:divide-night-border">
            {coupons.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-bark/60 dark:text-night-muted">
                  No coupons found. Create one to offer customer discounts.
                </td>
              </tr>
            ) : (
              coupons.map((coupon) => {
                const isExpired =
                  coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now();
                return (
                  <tr
                    key={coupon._id}
                    className="hover:bg-cream/50 dark:hover:bg-night-elevated/50"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-bold tracking-wide text-forest dark:text-night-accent">
                        {coupon.code}
                      </p>
                      {coupon.description && (
                        <p className="text-xs text-bark/60 dark:text-night-muted max-w-xs truncate">
                          {coupon.description}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-forest dark:text-night-text">
                      {coupon.discountType === 'percent'
                        ? `${coupon.discountValue}%${
                            coupon.maxDiscount
                              ? ` (max ${formatCurrency(coupon.maxDiscount)})`
                              : ''
                          }`
                        : `${formatCurrency(coupon.discountValue)} flat`}
                    </td>
                    <td className="px-5 py-3.5 text-bark/80 dark:text-night-muted">
                      {coupon.minOrderAmount > 0 ? formatCurrency(coupon.minOrderAmount) : 'None'}
                    </td>
                    <td className="px-5 py-3.5 text-bark/80 dark:text-night-muted">
                      {coupon.usedCount || 0} / {coupon.usageLimit ?? '∞'}
                      <span className="block text-[11px] text-bark/55 dark:text-night-muted/80">
                        {coupon.perUserLimit ?? '∞'} per user
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-bark/80 dark:text-night-muted">
                      {coupon.expiresAt ? formatDate(coupon.expiresAt) : 'Never'}
                    </td>
                    <td className="px-5 py-3.5">
                      {!coupon.isActive ? (
                        <Badge variant="neutral">Disabled</Badge>
                      ) : isExpired ? (
                        <Badge variant="danger">Expired</Badge>
                      ) : (
                        <Badge variant="organic">Active</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={togglingId === coupon._id}
                        onClick={() => handleToggleActive(coupon)}
                        className="p-2 rounded-lg text-forest hover:bg-linen dark:text-night-text dark:hover:bg-night-elevated disabled:opacity-40"
                        title={coupon.isActive ? 'Disable coupon' : 'Enable coupon'}
                        aria-label={`${coupon.isActive ? 'Disable' : 'Enable'} ${coupon.code}`}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(coupon)}
                        className="p-2 rounded-lg text-forest hover:bg-linen dark:text-night-text dark:hover:bg-night-elevated"
                        title="Edit coupon"
                        aria-label={`Edit ${coupon.code}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(coupon)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
                        title="Delete coupon"
                        aria-label={`Delete ${coupon.code}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Coupon' : 'Create Coupon'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Coupon Code
              </label>
              <input
                required
                minLength={2}
                maxLength={40}
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="HARVEST15"
                className={`${INPUT_CLASS} uppercase font-semibold`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Discount Type
              </label>
              <select
                value={form.discountType}
                onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Description
            </label>
            <input
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="15% off seasonal harvest baskets"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                {form.discountType === 'percent' ? 'Discount (%)' : 'Discount (₹)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={form.discountType === 'percent' ? '100' : undefined}
                required
                value={form.discountValue}
                onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Min Order (₹)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={form.minOrderAmount}
                onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Max Discount (₹)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                disabled={form.discountType === 'flat'}
                value={form.discountType === 'flat' ? '' : form.maxDiscount}
                onChange={(e) => setForm((f) => ({ ...f, maxDiscount: e.target.value }))}
                placeholder={form.discountType === 'flat' ? 'N/A' : 'No cap'}
                className={`${INPUT_CLASS} disabled:opacity-50`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Expires At
              </label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Total Usage Limit
              </label>
              <input
                type="number"
                min="1"
                value={form.usageLimit}
                onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))}
                placeholder="Unlimited"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Per-User Limit
              </label>
              <input
                type="number"
                min="1"
                value={form.perUserLimit}
                onChange={(e) => setForm((f) => ({ ...f, perUserLimit: e.target.value }))}
                placeholder="Unlimited"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-forest dark:text-night-text font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="rounded border-bark/30 dark:border-night-border"
            />
            Active coupon
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Coupon'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Coupon"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-bark/80 dark:text-night-muted">
            Are you sure you want to delete coupon{' '}
            <strong className="text-forest dark:text-night-text">{deleteTarget?.code}</strong>?
            This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="dangerSolid"
              disabled={deleting}
              onClick={handleConfirmDelete}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
