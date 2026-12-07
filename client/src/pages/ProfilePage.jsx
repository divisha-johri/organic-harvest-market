import { useEffect, useMemo, useState } from 'react';
import { Briefcase, Check, Edit3, Home, MapPin, Plus, Save, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import {
  ADDRESS_TYPES,
  INDIA_PHONE_REGEX,
  INDIA_PINCODE_REGEX,
  INDIAN_STATES_AND_UTS,
  MAJOR_CITIES_BY_STATE,
  lookupIndianPincode,
  sanitizeIndianPhoneInput,
} from '../utils/indiaData';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import AddressAutocomplete, { composeVerifiedStreet } from '../components/AddressAutocomplete';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/45 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/60 dark:focus:ring-night-accent/40';

const EMPTY_ADDRESS = {
  fullName: '',
  phone: '',
  street: '',
  landmark: '',
  locality: '',
  pincode: '',
  city: '',
  state: '',
  country: 'India',
  addressType: 'Home',
  isDefault: false,
  coordinates: undefined,
};

export default function ProfilePage() {
  const { user, updateProfile, addAddress, updateAddress, deleteAddress, setDefaultAddress } =
    useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: sanitizeIndianPhoneInput(user?.phone || ''),
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDRESS);
  const [flatNo, setFlatNo] = useState('');
  const [streetArea, setStreetArea] = useState('');
  const [isAddressVerified, setIsAddressVerified] = useState(false);
  const [showAddressVerifyError, setShowAddressVerifyError] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);

  const [pincodeInfo, setPincodeInfo] = useState(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState('');

  const [deletingId, setDeletingId] = useState(null);
  const [defaultingId, setDefaultingId] = useState(null);

  const savedAddresses = user?.addresses || [];

  useEffect(() => {
    if (!modalOpen) return;
    const pin = addrForm.pincode.trim();
    if (!pin) {
      setPincodeInfo(null);
      setPincodeError('');
      return;
    }
    if (pin.length < 6) {
      setPincodeInfo(null);
      setPincodeError('');
      return;
    }
    if (!INDIA_PINCODE_REGEX.test(pin)) {
      setPincodeInfo(null);
      setPincodeError('Enter a valid Indian pincode');
      return;
    }

    const controller = new AbortController();
    setPincodeLoading(true);
    setPincodeError('');
    lookupIndianPincode(pin, { signal: controller.signal }).then((res) => {
      if (res.aborted) return;
      setPincodeLoading(false);
      if (!res.ok) {
        setPincodeInfo(null);
        setPincodeError(res.error || 'Enter a valid Indian pincode');
        return;
      }
      setPincodeInfo(res);
      setPincodeError('');
      setAddrForm((prev) => ({
        ...prev,
        state: res.state,
        city: res.city || prev.city,
        locality:
          prev.locality && res.postOffices.includes(prev.locality)
            ? prev.locality
            : res.defaultLocality,
      }));
    });

    return () => controller.abort();
  }, [addrForm.pincode, modalOpen]);

  const citySuggestions = useMemo(() => {
    const merged = [
      ...(pincodeInfo?.districts || []),
      ...(MAJOR_CITIES_BY_STATE[addrForm.state] || []),
      ...(addrForm.city ? [addrForm.city] : []),
    ].filter(Boolean);
    return Array.from(new Set(merged));
  }, [pincodeInfo, addrForm.state, addrForm.city]);

  const stateMismatch =
    Boolean(pincodeInfo?.state) &&
    Boolean(addrForm.state) &&
    addrForm.state !== pincodeInfo.state;

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (profileForm.phone && !INDIA_PHONE_REGEX.test(profileForm.phone)) {
      showToast('Enter a valid 10-digit Indian mobile number starting with 6-9.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        name: profileForm.name,
        phone: profileForm.phone,
      });
      showToast('Profile updated successfully');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddModal = () => {
    setEditingAddressId(null);
    setPincodeInfo(null);
    setPincodeError('');
    setFlatNo('');
    setStreetArea('');
    setIsAddressVerified(false);
    setShowAddressVerifyError(false);
    setAddrForm({
      ...EMPTY_ADDRESS,
      fullName: user?.name || '',
      phone: sanitizeIndianPhoneInput(user?.phone || ''),
      isDefault: savedAddresses.length === 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (addr) => {
    setEditingAddressId(addr._id);
    setPincodeInfo(null);
    setPincodeError('');
    setFlatNo('');
    setStreetArea(addr.street || '');
    setIsAddressVerified(Boolean(addr.street && addr.street.trim().length >= 8));
    setShowAddressVerifyError(false);
    setAddrForm({
      fullName: addr.fullName || '',
      phone: sanitizeIndianPhoneInput(addr.phone || ''),
      street: addr.street || '',
      landmark: addr.landmark || '',
      locality: addr.locality || '',
      pincode: addr.pincode || '',
      city: addr.city || '',
      state: addr.state || '',
      country: 'India',
      addressType: addr.addressType || 'Home',
      isDefault: Boolean(addr.isDefault),
      coordinates: addr.coordinates || undefined,
    });
    setModalOpen(true);
  };

  const handleAddressSave = async (e) => {
    e.preventDefault();
    if (!isAddressVerified) {
      setShowAddressVerifyError(true);
      showToast('Please select a verified area/street from the dropdown', 'error');
      return;
    }
    const finalStreet = composeVerifiedStreet(flatNo, streetArea).trim();
    if (finalStreet.length < 8) {
      showToast('Street / delivery address must be at least 8 characters.', 'error');
      return;
    }
    if (!INDIA_PHONE_REGEX.test(addrForm.phone)) {
      showToast('Enter a valid 10-digit Indian mobile number starting with 6-9.', 'error');
      return;
    }
    if (!INDIA_PINCODE_REGEX.test(addrForm.pincode) || pincodeError || !pincodeInfo?.ok) {
      showToast('Enter a valid Indian pincode', 'error');
      return;
    }
    if (stateMismatch) {
      showToast(
        `Selected state (${addrForm.state}) does not match pincode ${addrForm.pincode} (${pincodeInfo.state}).`,
        'error'
      );
      return;
    }

    setSavingAddr(true);
    try {
      const payload = {
        ...addrForm,
        street: finalStreet,
        country: 'India',
        ...(addrForm.coordinates ? { coordinates: addrForm.coordinates } : {}),
      };
      if (editingAddressId) {
        await updateAddress(editingAddressId, payload);
        showToast('Delivery address updated');
      } else {
        await addAddress(payload);
        showToast('Delivery address saved');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDelete = async (addressId) => {
    setDeletingId(addressId);
    try {
      await deleteAddress(addressId);
      showToast('Delivery address removed');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSetDefault = async (addressId) => {
    setDefaultingId(addressId);
    try {
      await setDefaultAddress(addressId);
      showToast('Default delivery address updated');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setDefaultingId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center gap-2.5">
        <User className="w-7 h-7 text-forest dark:text-night-accent" />
        <div>
          <h1 className="font-serif text-3xl font-bold text-forest dark:text-night-text">
            Your Profile & Addresses
          </h1>
          <p className="text-xs text-bark/65 dark:text-night-muted">
            {user?.email} · Role: <span className="capitalize font-semibold">{user?.role}</span>
          </p>
        </div>
      </div>

      {/* Account Details */}
      <form
        onSubmit={handleProfileSubmit}
        className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 sm:p-8 shadow-sm space-y-5"
      >
        <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
          Account Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Full Name
            </label>
            <input
              required
              minLength={2}
              value={profileForm.name}
              onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
              Indian Mobile Number
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-bark/15 bg-linen/80 text-bark/80 text-sm font-semibold dark:border-night-border dark:bg-night-bg dark:text-night-muted">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, phone: sanitizeIndianPhoneInput(e.target.value) }))
                }
                placeholder="9876543210"
                className={`${INPUT_CLASS} rounded-l-none`}
              />
            </div>
          </div>
        </div>

        <Button type="submit" disabled={savingProfile}>
          <Save className="w-4 h-4" />
          {savingProfile ? 'Saving...' : 'Save Account Details'}
        </Button>
      </form>

      {/* Saved Delivery Addresses */}
      <section className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">
              Saved Delivery Addresses (India)
            </h2>
            <p className="text-xs text-bark/65 dark:text-night-muted">
              Manage your Home and Work addresses for fast checkout
            </p>
          </div>
          <Button size="sm" onClick={openAddModal}>
            <Plus className="w-4 h-4" /> Add Address
          </Button>
        </div>

        {savedAddresses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-bark/20 dark:border-night-border p-8 text-center space-y-3">
            <MapPin className="w-8 h-8 text-forest/60 dark:text-night-accent/70 mx-auto" />
            <p className="text-sm text-bark/75 dark:text-night-muted">
              No Indian delivery addresses saved yet. Add one to prefill checkout automatically.
            </p>
            <Button size="sm" variant="secondary" onClick={openAddModal}>
              <Plus className="w-4 h-4" /> Add Your First Address
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedAddresses.map((addr) => (
              <div
                key={addr._id}
                className={`rounded-2xl border p-4 space-y-3 transition ${
                  addr.isDefault
                    ? 'border-forest bg-sage-soft/25 dark:border-night-accent dark:bg-emerald-950/35'
                    : 'border-bark/15 bg-cream/40 dark:border-night-border dark:bg-night-elevated/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="neutral" className="inline-flex items-center gap-1">
                      {addr.addressType === 'Work' ? (
                        <Briefcase className="w-3 h-3" />
                      ) : (
                        <Home className="w-3 h-3" />
                      )}
                      {addr.addressType || 'Home'}
                    </Badge>
                    {addr.isDefault && <Badge variant="organic">Default</Badge>}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(addr)}
                      className="p-1.5 rounded-lg text-forest hover:bg-linen dark:text-night-text dark:hover:bg-night-border"
                      aria-label={`Edit address ${addr.street}`}
                      title="Edit address"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === addr._id}
                      onClick={() => handleDelete(addr._id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40 disabled:opacity-40"
                      aria-label={`Delete address ${addr.street}`}
                      title="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-sm space-y-1">
                  <p className="font-semibold text-forest dark:text-night-text">{addr.fullName}</p>
                  <p className="text-xs text-bark/80 dark:text-night-muted leading-relaxed">
                    {addr.street}
                    {addr.landmark ? `, Near ${addr.landmark}` : ''}
                    {addr.locality ? `, ${addr.locality}` : ''}
                    <br />
                    {addr.city}, {addr.state} - {addr.pincode}
                    <br />
                    {addr.country || 'India'} · Mobile: +91 {addr.phone}
                  </p>
                </div>

                {!addr.isDefault && (
                  <button
                    type="button"
                    disabled={defaultingId === addr._id}
                    onClick={() => handleSetDefault(addr._id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline dark:text-night-accent disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {defaultingId === addr._id ? 'Updating...' : 'Set as Default'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Indian Address Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !savingAddr && setModalOpen(false)}
        title={editingAddressId ? 'Edit Delivery Address' : 'Add Delivery Address'}
      >
        <form onSubmit={handleAddressSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Full Name
              </label>
              <input
                required
                minLength={2}
                value={addrForm.fullName}
                onChange={(e) => setAddrForm((f) => ({ ...f, fullName: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Mobile Number (10 digits)
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-bark/15 bg-linen/80 text-bark/80 text-sm font-semibold dark:border-night-border dark:bg-night-bg dark:text-night-muted">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  inputMode="numeric"
                  maxLength={10}
                  value={addrForm.phone}
                  onChange={(e) =>
                    setAddrForm((f) => ({ ...f, phone: sanitizeIndianPhoneInput(e.target.value) }))
                  }
                  placeholder="9876543210"
                  className={`${INPUT_CLASS} rounded-l-none`}
                />
              </div>
            </div>
          </div>

          <AddressAutocomplete
            flatNo={flatNo}
            onFlatNoChange={(val) => {
              setFlatNo(val);
              setAddrForm((f) => ({ ...f, street: composeVerifiedStreet(val, streetArea) }));
            }}
            streetArea={streetArea}
            onStreetAreaChange={(val) => {
              setStreetArea(val);
              setIsAddressVerified(false);
              setShowAddressVerifyError(false);
              setAddrForm((f) => ({
                ...f,
                street: composeVerifiedStreet(flatNo, val),
                coordinates: undefined,
              }));
            }}
            isAddressVerified={isAddressVerified}
            showVerifyError={showAddressVerifyError}
            onSelectSuggestion={(item) => {
              const composedStreet = composeVerifiedStreet(flatNo, item.streetArea);
              setStreetArea(item.streetArea);
              setIsAddressVerified(true);
              setShowAddressVerifyError(false);
              setAddrForm((f) => ({
                ...f,
                street: composedStreet,
                city: item.city || f.city,
                state: item.state || f.state,
                pincode: item.pincode || f.pincode,
                locality: item.locality || f.locality,
                coordinates: item.coordinates || undefined,
              }));
            }}
            inputClass={INPUT_CLASS}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Landmark (optional)
              </label>
              <input
                value={addrForm.landmark}
                onChange={(e) => setAddrForm((f) => ({ ...f, landmark: e.target.value }))}
                placeholder="Opposite Central Park"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Pincode (6 digits)
              </label>
              <input
                required
                inputMode="numeric"
                maxLength={6}
                value={addrForm.pincode}
                onChange={(e) =>
                  setAddrForm((f) => ({
                    ...f,
                    pincode: e.target.value.replace(/\D/g, '').slice(0, 6),
                  }))
                }
                placeholder="302001"
                className={INPUT_CLASS}
              />
              {pincodeLoading && (
                <p className="text-[11px] text-forest-light dark:text-night-accent mt-1">
                  Looking up pincode...
                </p>
              )}
              {pincodeError && (
                <p className="text-[11px] text-red-600 dark:text-red-300 mt-1">{pincodeError}</p>
              )}
            </div>
          </div>

          {pincodeInfo?.postOffices?.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Post Office / Area
              </label>
              <select
                value={addrForm.locality}
                onChange={(e) => setAddrForm((f) => ({ ...f, locality: e.target.value }))}
                className={INPUT_CLASS}
              >
                {pincodeInfo.postOffices.map((po) => (
                  <option key={po} value={po}>
                    {po}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                State / Union Territory
              </label>
              <select
                required
                value={addrForm.state}
                onChange={(e) => setAddrForm((f) => ({ ...f, state: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="">Select State / UT</option>
                {INDIAN_STATES_AND_UTS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {stateMismatch && (
                <p className="text-[11px] text-red-600 dark:text-red-300 mt-1">
                  State does not match pincode {addrForm.pincode} ({pincodeInfo.state}).
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                City / District
              </label>
              <input
                required
                list="profile-india-cities"
                value={addrForm.city}
                onChange={(e) => setAddrForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="Jaipur"
                className={INPUT_CLASS}
              />
              <datalist id="profile-india-cities">
                {citySuggestions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Address Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ADDRESS_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setAddrForm((f) => ({ ...f, addressType: type }))}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      addrForm.addressType === type
                        ? 'border-forest bg-sage-soft/50 text-forest dark:border-night-accent dark:bg-emerald-950/60 dark:text-night-accent'
                        : 'border-bark/15 text-bark/75 hover:bg-linen dark:border-night-border dark:text-night-muted dark:hover:bg-night-elevated'
                    }`}
                  >
                    {type === 'Work' ? <Briefcase className="w-3.5 h-3.5" /> : <Home className="w-3.5 h-3.5" />}
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
                Country
              </label>
              <input
                readOnly
                value="India"
                className={`${INPUT_CLASS} bg-linen/70 dark:bg-night-bg opacity-80 cursor-not-allowed font-medium`}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-forest dark:text-night-text font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={addrForm.isDefault}
              onChange={(e) => setAddrForm((f) => ({ ...f, isDefault: e.target.checked }))}
              className="rounded border-bark/30 dark:border-night-border"
            />
            Set as default delivery address
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingAddr || pincodeLoading || stateMismatch}>
              {savingAddr ? 'Saving...' : editingAddressId ? 'Update Address' : 'Save Address'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
