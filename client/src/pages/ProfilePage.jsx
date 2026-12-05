import { useState } from 'react';
import { User, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: {
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      postalCode: user?.address?.postalCode || '',
    },
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      showToast('Profile updated successfully');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-2.5 mb-8">
        <User className="w-7 h-7 text-forest" />
        <div>
          <h1 className="font-serif text-3xl font-bold text-forest">Your Profile</h1>
          <p className="text-xs text-bark/65">
            {user?.email} · Role: <span className="capitalize font-semibold">{user?.role}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-bark/10 p-6 sm:p-8 shadow-sm space-y-5">
        <div>
          <label className="block text-xs font-semibold text-bark/75 mb-1">Full Name</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-bark/75 mb-1">Phone Number</label>
          <input
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
          />
        </div>

        <div className="pt-2 border-t border-bark/10 space-y-4">
          <h2 className="font-serif text-lg font-semibold text-forest">Default Delivery Address</h2>
          <div>
            <label className="block text-xs font-semibold text-bark/75 mb-1">Street</label>
            <input
              value={form.address.street}
              onChange={(e) =>
                setForm((f) => ({ ...f, address: { ...f.address, street: e.target.value } }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-bark/75 mb-1">City</label>
              <input
                value={form.address.city}
                onChange={(e) =>
                  setForm((f) => ({ ...f, address: { ...f.address, city: e.target.value } }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bark/75 mb-1">State</label>
              <input
                value={form.address.state}
                onChange={(e) =>
                  setForm((f) => ({ ...f, address: { ...f.address, state: e.target.value } }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bark/75 mb-1">Postal Code</label>
              <input
                value={form.address.postalCode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, address: { ...f.address, postalCode: e.target.value } }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light disabled:opacity-60 transition"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
