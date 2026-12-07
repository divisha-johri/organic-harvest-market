const INDIAN_STATES = [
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

const INDIAN_UNION_TERRITORIES = [
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

const INDIAN_STATES_AND_UTS = [...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES];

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

const INDIA_PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const INDIA_PHONE_REGEX = /^[6-9][0-9]{9}$/;
const ADDRESS_TYPES = ['Home', 'Work'];

/**
 * Normalizes known Indian state/UT spellings or aliases to the canonical name,
 * or returns null when not recognized.
 */
function normalizeIndianState(rawState) {
  if (!rawState || typeof rawState !== 'string') return null;
  const cleaned = rawState.trim().replace(/\s+/g, ' ').toLowerCase();
  return STATE_ALIAS_MAP.get(cleaned) || null;
}

/**
 * Validates that an Indian street address contains real words rather than keyboard mashes.
 * Rejects fewer than 2 alphabetic words, 4+ repeated identical letters, or 4+ consecutive consonants.
 */
function isPlausibleIndianStreet(rawStreet) {
  const street = String(rawStreet || '').trim();
  if (street.length < 8) return false;

  const letterWords = street.match(/[a-z]{2,}/gi) || [];
  if (letterWords.length < 2) return false;

  if (/([a-z])\1{3,}/i.test(street)) return false;

  for (const word of letterWords) {
    const normalized = word
      .toLowerCase()
      .replace(/ght|ksh|nch|bldg/g, 'a');
    if (/[bcdfghjklmnpqrstvwxyz]{4,}/i.test(normalized)) {
      return false;
    }
  }

  return true;
}

module.exports = {
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
  INDIAN_STATES_AND_UTS,
  INDIA_PINCODE_REGEX,
  INDIA_PHONE_REGEX,
  ADDRESS_TYPES,
  normalizeIndianState,
  isPlausibleIndianStreet,
};
