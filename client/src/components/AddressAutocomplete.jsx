import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, MapPin } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';
import { searchIndianAddresses } from '../utils/indiaData';

/**
 * Combines optional flat/house prefix with the verified street/locality into a clean street string.
 */
export function composeVerifiedStreet(flatNo, streetArea) {
  const flat = String(flatNo || '').trim();
  const area = String(streetArea || '').trim();
  if (flat && area) {
    return `${flat}, ${area}`.slice(0, 150);
  }
  return (flat || area).slice(0, 150);
}

/**
 * Live Indian street/locality autocomplete backed by OpenStreetMap's Photon geocoder.
 * Resets verification whenever the user edits the street/area text manually.
 */
export default function AddressAutocomplete({
  flatNo,
  onFlatNoChange,
  streetArea,
  onStreetAreaChange,
  isAddressVerified,
  showVerifyError = false,
  onSelectSuggestion,
  inputClass,
}) {
  const containerRef = useRef(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [searchError, setSearchError] = useState('');

  const debouncedQuery = useDebounce(streetArea, 350);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = String(debouncedQuery || '').trim();
    if (isAddressVerified || trimmed.length < 3 || trimmed !== String(streetArea || '').trim()) {
      if (trimmed.length < 3 || isAddressVerified) {
        setSuggestions([]);
        setSearchError('');
        setSearching(false);
      }
      return undefined;
    }

    const controller = new AbortController();
    setSearching(true);
    setSearchError('');

    searchIndianAddresses(trimmed, { signal: controller.signal }).then((res) => {
      if (res.aborted) return;
      setSearching(false);
      if (!res.ok) {
        setSuggestions([]);
        setSearchError(res.error || 'Could not search locations right now');
        setDropdownOpen(true);
        return;
      }
      setSuggestions(res.suggestions);
      setDropdownOpen(true);
    });

    return () => controller.abort();
  }, [debouncedQuery, streetArea, isAddressVerified]);

  const handleStreetChange = (e) => {
    const val = e.target.value;
    onStreetAreaChange(val);
    if (val.trim().length >= 3) {
      setDropdownOpen(true);
    } else {
      setSuggestions([]);
      setDropdownOpen(false);
    }
  };

  const handlePick = (item) => {
    setDropdownOpen(false);
    setSuggestions([]);
    setSearchError('');
    onSelectSuggestion(item);
  };

  return (
    <div className="sm:col-span-2 space-y-3" ref={containerRef}>
      <div>
        <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
          Flat / House / Building No. (optional)
        </label>
        <input
          type="text"
          value={flatNo}
          onChange={(e) => onFlatNoChange(e.target.value)}
          placeholder="e.g. Flat 402, Lotus Enclave"
          maxLength={70}
          className={inputClass}
        />
      </div>

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted">
            Street / Locality / Landmark
          </label>
          {isAddressVerified ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-leaf-soft/90 text-forest dark:bg-emerald-950/80 dark:text-night-accent border border-leaf/25 dark:border-emerald-700/60 text-[11px] font-bold">
              ✓ Verified Location
            </span>
          ) : (
            <span className="text-[11px] font-medium text-bark/65 dark:text-night-muted">
              Type &amp; select your area from suggestions
            </span>
          )}
        </div>

        <div className="relative">
          <MapPin
            className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
              isAddressVerified
                ? 'text-leaf dark:text-night-accent'
                : 'text-bark/50 dark:text-night-muted'
            }`}
            aria-hidden="true"
          />
          <input
            type="text"
            required
            minLength={3}
            value={streetArea}
            onChange={handleStreetChange}
            onFocus={() => {
              if (!isAddressVerified && suggestions.length > 0) {
                setDropdownOpen(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setDropdownOpen(false);
              }
            }}
            placeholder="Start typing street, colony, or area (e.g. MI Road Jaipur)"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={dropdownOpen && !isAddressVerified}
            className={`${inputClass} pl-9 pr-9 ${
              showVerifyError && !isAddressVerified
                ? 'border-red-500 dark:border-red-500 ring-1 ring-red-500/30'
                : ''
            }`}
          />
          {searching && (
            <Loader2
              className="w-4 h-4 animate-spin text-forest dark:text-night-accent absolute right-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          )}
        </div>

        {showVerifyError && !isAddressVerified && (
          <p role="alert" className="text-[11px] font-medium text-red-600 dark:text-red-300 mt-1">
            Please select a verified area/street from the dropdown
          </p>
        )}

        {dropdownOpen && !isAddressVerified && String(streetArea || '').trim().length >= 3 && (
          <div
            role="listbox"
            aria-label="Matching Indian street addresses"
            className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl bg-white dark:bg-night-surface border border-bark/15 dark:border-night-border shadow-xl max-h-64 overflow-y-auto divide-y divide-bark/10 dark:divide-night-border"
          >
            {searching ? (
              <div className="px-4 py-3 text-xs text-bark/70 dark:text-night-muted flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Searching Indian streets &amp; localities...
              </div>
            ) : searchError ? (
              <div className="px-4 py-3 text-xs text-red-600 dark:text-red-300">
                {searchError}
              </div>
            ) : suggestions.length === 0 ? (
              <div className="px-4 py-3 text-xs text-bark/70 dark:text-night-muted">
                No matching Indian locations found. Try adding your colony or city name.
              </div>
            ) : (
              suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => handlePick(item)}
                  className="w-full text-left px-4 py-2.5 hover:bg-linen/80 dark:hover:bg-night-elevated transition flex items-start gap-2.5"
                >
                  <MapPin
                    className="w-4 h-4 text-terracotta dark:text-turmeric shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-forest dark:text-night-text truncate">
                      {item.primaryLabel}
                    </p>
                    {item.secondaryLabel && (
                      <p className="text-[11px] text-bark/70 dark:text-night-muted truncate">
                        {item.secondaryLabel}
                      </p>
                    )}
                  </div>
                  {item.pincode && (
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-linen dark:bg-night-elevated text-[10px] font-mono font-semibold text-bark/80 dark:text-night-muted">
                      {item.pincode}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
