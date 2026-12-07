import { useState } from 'react';
import { Edit3, MapPin, Plus, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Badge from '../Badge';
import Button from '../Button';
import Modal from '../Modal';

const EMPTY_FARM = {
  name: '',
  farmerName: '',
  location: '',
  region: 'Local Valley',
  bio: '',
  certifications: 'USDA Organic, Regenerative',
  imageUrl: '',
  establishedYear: '2015',
};

const INPUT_CLASS =
  'w-full px-3.5 py-2 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/45 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40';

/**
 * Admin partner farm manager supporting create, edit, and confirmed delete.
 */
export default function AdminFarms({ farms, onChanged }) {
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FARM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FARM);
    setModalOpen(true);
  };

  const openEdit = (farm) => {
    setEditingId(farm._id);
    setForm({
      name: farm.name || '',
      farmerName: farm.farmerName || '',
      location: farm.location || '',
      region: farm.region || 'Local Valley',
      bio: farm.bio || '',
      certifications: Array.isArray(farm.certifications)
        ? farm.certifications.join(', ')
        : 'USDA Organic',
      imageUrl: farm.imageUrl || '',
      establishedYear: String(farm.establishedYear || 2015),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        establishedYear: Number(form.establishedYear) || 2015,
        certifications: form.certifications
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editingId) {
        await api.put(`/farms/${editingId}`, payload);
        showToast('Partner farm updated');
      } else {
        await api.post('/farms', payload);
        showToast('Partner farm added');
      }
      setModalOpen(false);
      setForm(EMPTY_FARM);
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
      await api.delete(`/farms/${deleteTarget._id}`);
      showToast('Partner farm removed');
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
          <Plus className="w-4 h-4" /> Register Partner Farm
        </Button>
      </div>

      {farms.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-8 text-center text-sm text-bark/65 dark:text-night-muted">
          No partner farms registered yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {farms.map((farm) => (
            <div
              key={farm._id}
              className="rounded-2xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-5 flex items-start justify-between gap-4 shadow-sm"
            >
              <div className="space-y-2 min-w-0">
                <div>
                  <h3 className="font-serif text-lg font-bold text-forest dark:text-night-text">
                    {farm.name}
                  </h3>
                  <p className="text-xs text-bark/65 dark:text-night-muted flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-forest-light dark:text-night-accent shrink-0" />
                    <span>
                      {farm.farmerName} · {farm.location} (Est. {farm.establishedYear})
                    </span>
                  </p>
                </div>
                <p className="text-xs text-bark/75 dark:text-night-muted line-clamp-2">{farm.bio}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(farm.certifications || []).map((cert) => (
                    <Badge key={cert} variant="success">
                      {cert}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(farm)}
                  className="p-2 rounded-lg hover:bg-linen text-forest dark:hover:bg-night-elevated dark:text-night-accent"
                  title="Edit farm"
                  aria-label={`Edit ${farm.name}`}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(farm)}
                  className="p-2 rounded-lg hover:bg-red-50 text-red-600 dark:hover:bg-red-950/40 dark:text-red-300"
                  title="Delete farm"
                  aria-label={`Delete ${farm.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Farm Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Partner Farm' : 'Register Partner Farm'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <input
            required
            placeholder="Farm Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className={INPUT_CLASS}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Farmer Name"
              value={form.farmerName}
              onChange={(e) => setForm((f) => ({ ...f, farmerName: e.target.value }))}
              className={INPUT_CLASS}
            />
            <input
              required
              placeholder="Location (City, State)"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="Region"
              value={form.region}
              onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
              className={INPUT_CLASS}
            />
            <input
              type="number"
              min="1900"
              max="2100"
              placeholder="Established Year"
              value={form.establishedYear}
              onChange={(e) => setForm((f) => ({ ...f, establishedYear: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <textarea
            required
            rows={3}
            placeholder="Farm story & practices (min 10 chars)"
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            className={INPUT_CLASS}
          />
          <input
            placeholder="Certifications (comma separated)"
            value={form.certifications}
            onChange={(e) => setForm((f) => ({ ...f, certifications: e.target.value }))}
            className={INPUT_CLASS}
          />
          <input
            placeholder="Image URL (optional)"
            value={form.imageUrl}
            onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
            className={INPUT_CLASS}
          />
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? 'Saving...' : editingId ? 'Save Farm Changes' : 'Create Farm'}
          </Button>
        </form>
      </Modal>

      {/* Delete Farm Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Partner Farm"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-bark/80 dark:text-night-muted mb-6">
          Are you sure you want to remove{' '}
          <strong className="text-forest dark:text-night-text">{deleteTarget?.name}</strong>? Farms
          with linked produce items cannot be deleted until those products are reassigned or
          removed.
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
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
