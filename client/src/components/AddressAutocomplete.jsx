import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';
import { searchIndianAddresses, splitLeadingHousePrefix } from '../utils/indiaData';

/**
 * Combines a preserved house/flat prefix with a verified street/locality label.
 */
export function mergeStreetSuggestion(currentStreetValue, verifiedStreetArea) {
  const { prefix } = splitLeadingHousePrefix(currentStreetValue);
  const area = String(verifiedStreetArea || '').trim();
  if (!prefix) return area.slice(0, 150);
  if (area.toLowerCase().startsWith(prefix.toLowerCase())) {
    return area.slice(0, 150);
  }
  return `${prefix}, ${area}`.slice(0, 150);
}

/**
 * Single "House / Flat / Street" input with a 350ms debounced Photon geocoding dropdown.
 * Appends the selected City/Area for pincode-relevant suggestions and preserves leading house/flat numbers.
 */
export default function AddressAutocomplete({
  value,
  onChangeValue,
  city = '',
  locality = '',
  isStreetVerified,
  showVerifyError = false,
  onSelectSuggestion,
  inputClass,
}) {
  const containerRef = useRef(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [searchError, setSearchError] = useState('');

  const { queryCore } = splitLeadingHousePrefix(value);
  const effectiveQueryTerm = queryCore || String(value || '').trim();
  const debouncedTerm = useDebounce(effectiveQueryTerm, 350);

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
    const cleanTerm = String(debouncedTerm || '').trim();
    if (
      isStreetVerified ||
      cleanTerm.length < 3 ||
      cleanTerm !== String(effectiveQueryTerm || '').trim()
    ) {
      if (cleanTerm.length < 3 || isStreetVerified) {
        setSuggestions([]);
        setSearchError('');
        setSearching(false);
      }
      return undefined;
    }

    const areaHint = String(city || locality || '').trim();
    const searchQuery = [cleanTerm, areaHint, 'India'].filter(Boolean).join(', ');

    const controller = new AbortController();
    setSearching(true);
    setSearchError('');

    searchIndianAddresses(searchQuery, { signal: controller.signal }).then((res) => {
      if (res.aborted) return;
      setSearching(false);
      if (!res.ok) {
        setSuggestions([]);
        setSearchError(res.error || 'Could not search streets right now');
        setDropdownOpen(true);
        return;
      }
      setSuggestions(res.suggestions);
      setDropdownOpen(true);
    });

    return () => controller.abort();
  }, [debouncedTerm, effectiveQueryTerm, city, locality, isStreetVerified]);

  const handleStreetInputChange = (e) => {
    const nextVal = e.target.value;
    onChangeValue(nextVal);
    const nextCore = splitLeadingHousePrefix(nextVal).queryCore || nextVal.trim();
    if (nextCore.trim().length >= 3) {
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

  const hasTypedEnough = effectiveQueryTerm.trim().length >= 3;
  const shouldShowWarning = !isStreetVerified && (showVerifyError || String(value || '').trim().length > 0);

  return (
    <div className="sm:col-span-2 relative" ref={containerRef}>
      <label className="block text-xs font-semibold text-bark/75 dark:text-night-muted mb-1">
        House / Flat / Street
      </label>

      <div className="relative">
        <MapPin
          className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
            isStreetVerified
              ? 'text-leaf dark:text-night-accent'
              : 'text-bark/50 dark:text-night-muted'
          }`}
          aria-hidden="true"
        />
        <input
          type="text"
          required
          minLength={8}
          value={value}
          onChange={handleStreetInputChange}
          onFocus={() => {
            if (!isStreetVerified && suggestions.length > 0) {
              setDropdownOpen(true);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setDropdownOpen(false);
            }
          }}
          placeholder="Flat 402, Lotus Enclave, MI Road"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={dropdownOpen && !isStreetVerified}
          className={`${inputClass} pl-9 pr-9 ${
            showVerifyError && !isStreetVerified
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

        {/* Dark-Green Verified Indian Street Suggestions Dropdown */}
        {dropdownOpen && !isStreetVerified && hasTypedEnough && (
          <div
            role="listbox"
            aria-label="Verified Indian streets and localities"
            className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl bg-[#123524] text-[#FBF8F3] border border-[#52B788]/45 dark:bg-[#0D2118] dark:border-[#52B788]/40 shadow-2xl max-h-64 overflow-y-auto divide-y divide-white/10"
          >
            {searching ? (
              <div className="px-4 py-3 text-xs text-[#D8F3DC] flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E9A825]" />
                Searching streets &amp; localities{city || locality ? ` near ${city || locality}` : ''}...
              </div>
            ) : searchError ? (
              <div className="px-4 py-3 text-xs text-red-200">{searchError}</div>
            ) : suggestions.length === 0 ? (
              <div className="px-4 py-3 text-xs text-[#D8F3DC]/90">
                No matching street or locality found. Try typing a nearby road, colony, or landmark.
              </div>
            ) : (
              suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => handlePick(item)}
                  className="w-full text-left px-4 py-2.5 hover:bg-[#1E4D37] focus:bg-[#1E4D37] focus:outline-none transition flex items-start gap-2.5"
                >
                  <MapPin className="w-4 h-4 text-[#E9A825] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {item.primaryLabel}
                    </p>
                    {item.secondaryLabel && (
                      <p className="text-[11px] text-[#D8F3DC]/80 truncate">
                        {item.secondaryLabel}
                      </p>
                    )}
                  </div>
                  {item.pincode && (
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-mono font-semibold text-[#F6CA6B]">
                      {item.pincode}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Status Badge or Inline Verification Helper Right Under the Field */}
      <div className="mt-1.5 min-h-[20px]">
        {isStreetVerified ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-leaf-soft/90 text-forest dark:bg-emerald-950/85 dark:text-night-accent border border-leaf/30 dark:border-emerald-700/60 text-[11px] font-bold">
            ✓ Verified Street / Locality
          </span>
        ) : shouldShowWarning ? (
          <p
            role={showVerifyError ? 'alert' : undefined}
            className={`text-[11px] font-medium ${
              showVerifyError
                ? 'text-red-600 dark:text-red-300'
                : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            Please select a valid street or locality from the dropdown
          </p>
        ) : (
          <p className="text-[11px] text-bark/60 dark:text-night-muted">
            Include your House / Flat No. and pick your street or colony from suggestions
          </p>
        )}
      </div>
    </div>
  );
}
