export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const INDIAN_UNION_TERRITORIES = [
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export const INDIAN_STATES_AND_UTS = [...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES];

export const MAJOR_CITIES_BY_STATE = {
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati', 'Kurnool', 'Rajahmundry'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Tawang', 'Pasighat'],
  Assam: ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Tezpur'],
  Bihar: ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga'],
  Chhattisgarh: ['Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg'],
  Goa: ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'North Goa', 'South Goa'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar'],
  Haryana: ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Karnal', 'Hisar'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Mandi', 'Solan', 'Kullu'],
  Jharkhand: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Hazaribagh'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi', 'Udupi'],
  Kerala: ['Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam', 'Ernakulam'],
  'Madhya Pradesh': ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Ujjain'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad'],
  Manipur: ['Imphal', 'Thoubal', 'Bishnupur'],
  Meghalaya: ['Shillong', 'Tura', 'Jowai'],
  Mizoram: ['Aizawl', 'Lunglei', 'Champhai'],
  Nagaland: ['Kohima', 'Dimapur', 'Mokokchung'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri', 'Sambalpur'],
  Punjab: ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Mohali'],
  Rajasthan: ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota', 'Ajmer', 'Bikaner'],
  Sikkim: ['Gangtok', 'Namchi', 'Gyalshing'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Erode'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad', 'Khammam', 'Karimnagar'],
  Tripura: ['Agartala', 'Udaipur', 'Dharmanagar'],
  'Uttar Pradesh': ['Lucknow', 'Noida', 'Ghaziabad', 'Kanpur', 'Varanasi', 'Agra', 'Prayagraj'],
  Uttarakhand: ['Dehradun', 'Haridwar', 'Nainital', 'Haldwani', 'Rishikesh'],
  'West Bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur', 'Darjeeling'],
  'Andaman and Nicobar Islands': ['Port Blair', 'South Andaman', 'North and Middle Andaman'],
  Chandigarh: ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Diu', 'Silvassa'],
  Delhi: ['New Delhi', 'Central Delhi', 'South Delhi', 'North Delhi', 'East Delhi', 'West Delhi'],
  'Jammu and Kashmir': ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla'],
  Ladakh: ['Leh', 'Kargil'],
  Lakshadweep: ['Kavaratti', 'Agatti', 'Minicoy'],
  Puducherry: ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
};

const STATE_ALIAS_MAP = new Map([
  ...INDIAN_STATES_AND_UTS.map((s) => [s.toLowerCase(), s]),
  ['nct of delhi', 'Delhi'],
  ['new delhi', 'Delhi'],
  ['orissa', 'Odisha'],
  ['pondicherry', 'Puducherry'],
  ['uttaranchal', 'Uttarakhand'],
  ['telengana', 'Telangana'],
  ['jammu & kashmir', 'Jammu and Kashmir'],
  ['andaman & nicobar islands', 'Andaman and Nicobar Islands'],
  ['andaman & nicobar', 'Andaman and Nicobar Islands'],
  ['dadra & nagar haveli', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['daman & diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['dadra and nagar haveli', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['daman and diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['chattisgarh', 'Chhattisgarh'],
]);

export const INDIA_PINCODE_REGEX = /^[1-9][0-9]{5}$/;
export const INDIA_PHONE_REGEX = /^[6-9][0-9]{9}$/;
export const ADDRESS_TYPES = ['Home', 'Work'];

/**
 * Normalizes any Indian state/UT name or India Post alias to our canonical label.
 */
export function normalizeIndianState(rawState) {
  if (!rawState || typeof rawState !== 'string') return '';
  const cleaned = rawState.trim().replace(/\s+/g, ' ').toLowerCase();
  return STATE_ALIAS_MAP.get(cleaned) || '';
}

/**
 * Strips non-digit characters (and optional leading 91/+91 if 12 digits) down to 10 digits.
 */
export function sanitizeIndianPhoneInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(0, 10);
}

/**
 * Looks up a 6-digit Indian pincode via the free India Post API.
 * Returns state, city/district, district list, and post office choices.
 */
export async function lookupIndianPincode(rawPincode, { signal } = {}) {
  const pincode = String(rawPincode || '').trim();
  if (!INDIA_PINCODE_REGEX.test(pincode)) {
    return { ok: false, error: 'Enter a valid Indian pincode' };
  }

  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
      method: 'GET',
      signal,
    });
    if (!response.ok) {
      return { ok: false, error: 'Enter a valid Indian pincode' };
    }

    const payload = await response.json();
    const first = Array.isArray(payload) ? payload[0] : null;
    const offices = first?.Status === 'Success' && Array.isArray(first.PostOffice) ? first.PostOffice : [];
    if (offices.length === 0) {
      return { ok: false, error: 'Enter a valid Indian pincode' };
    }

    const canonicalState = normalizeIndianState(offices[0].State);
    if (!canonicalState) {
      return { ok: false, error: 'Enter a valid Indian pincode' };
    }

    const districts = Array.from(
      new Set(
        offices
          .map((o) => String(o.District || o.Division || '').trim())
          .filter(Boolean)
      )
    );

    const postOffices = Array.from(
      new Set(
        offices
          .map((o) => String(o.Name || '').trim())
          .filter(Boolean)
      )
    );

    return {
      ok: true,
      pincode,
      state: canonicalState,
      city: districts[0] || '',
      districts,
      postOffices,
      defaultLocality: postOffices[0] || '',
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, aborted: true, error: '' };
    }
    return { ok: false, error: 'Enter a valid Indian pincode' };
  }
}

/**
 * Formats deduplicated Photon address parts into a clean street/locality label.
 */
function joinUniqueParts(parts) {
  const seen = new Set();
  const out = [];
  for (const part of parts) {
    const trimmed = String(part || '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out.join(', ');
}

/**
 * Extracts a leading house/flat number prefix (e.g. "23, Ajmer" -> prefix "23", queryCore "Ajmer")
 * so Photon geocoding searches the street/locality while keeping the flat/house number intact.
 */
export function splitLeadingHousePrefix(rawStreet) {
  const trimmed = String(rawStreet || '').trim();
  if (!trimmed) return { prefix: '', queryCore: '' };

  const commaMatch = trimmed.match(/^([^,]{1,28}),\s*(.*)$/);
  if (commaMatch) {
    const firstSeg = commaMatch[1].trim();
    const restSeg = commaMatch[2].trim();
    const looksLikeArea = /^(sector|phase|stage)\b/i.test(firstSeg);
    const looksLikeHouse =
      !looksLikeArea &&
      (/\d/.test(firstSeg) ||
        /\b(flat|house|plot|apt|apartment|door|shop|room|tower|wing|villa|floor|bldg|building|h\.?\s*no\.?)\b/i.test(
          firstSeg
        ));
    if (looksLikeHouse) {
      return { prefix: firstSeg, queryCore: restSeg };
    }
  }

  const spaceHouseMatch = trimmed.match(
    /^((?:flat|house|plot|apt|door|h\.?\s*no\.?)\s*#?[a-z0-9/-]+)\s+(.+)$/i
  );
  if (spaceHouseMatch) {
    return { prefix: spaceHouseMatch[1].trim(), queryCore: spaceHouseMatch[2].trim() };
  }

  return { prefix: '', queryCore: trimmed };
}

/**
 * Searches real Indian street/locality addresses via OpenStreetMap's free Photon geocoder.
 */
export async function searchIndianAddresses(rawQuery, { signal } = {}) {
  const query = String(rawQuery || '').trim();
  if (query.length < 2) {
    return { ok: true, suggestions: [] };
  }

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      query
    )}&limit=6&lat=26.9124&lon=75.7873`;
    const response = await fetch(url, { method: 'GET', signal });
    if (!response.ok) {
      return { ok: false, suggestions: [], error: 'Unable to reach address search service' };
    }

    const data = await response.json();
    const features = Array.isArray(data?.features) ? data.features : [];

    const suggestions = features
      .filter((feat) => {
        const props = feat?.properties || {};
        const cc = String(props.countrycode || '').toUpperCase();
        const countryName = String(props.country || '').toLowerCase();
        return cc === 'IN' || countryName === 'india';
      })
      .map((feat, idx) => {
        const props = feat.properties || {};
        const coords = Array.isArray(feat.geometry?.coordinates)
          ? feat.geometry.coordinates
          : [];
        const lng = Number(coords[0]);
        const lat = Number(coords[1]);
        const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

        const city = String(
          props.city || props.town || props.village || props.county || props.state_district || ''
        ).trim();
        const state = normalizeIndianState(props.state) || '';
        const rawPin = String(props.postcode || '').replace(/\D/g, '').slice(0, 6);
        const pincode = INDIA_PINCODE_REGEX.test(rawPin) ? rawPin : '';
        const locality = String(props.suburb || props.district || props.locality || '').trim();

        const streetCore = joinUniqueParts([
          props.housenumber && props.street
            ? `${props.housenumber} ${props.street}`
            : props.street,
          props.name,
          locality,
        ]);

        // Ensure formatted street/area satisfies backend min(8) even for short road names
        const streetArea =
          streetCore.length >= 8
            ? streetCore
            : joinUniqueParts([streetCore, city, state]);

        const primaryLabel =
          joinUniqueParts([
            props.housenumber && props.street
              ? `${props.housenumber} ${props.street}`
              : props.street || props.name,
            locality,
          ]) ||
          streetArea ||
          city ||
          'Verified Location';

        const secondaryLabel = joinUniqueParts([city, state, pincode]);

        return {
          id: `${props.osm_type || 'osm'}-${props.osm_id || idx}-${idx}`,
          streetArea,
          primaryLabel,
          secondaryLabel,
          locality,
          city,
          state,
          pincode,
          coordinates: hasCoords ? { lat, lng } : undefined,
        };
      })
      .filter((item) => item.streetArea.length >= 3);

    return { ok: true, suggestions };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, aborted: true, suggestions: [] };
    }
    return { ok: false, suggestions: [], error: 'Address search unavailable' };
  }
}
