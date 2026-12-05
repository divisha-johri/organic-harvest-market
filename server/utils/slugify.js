/**
 * Generates a URL-safe slug from a human-readable string.
 */
function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Generates a unique slug for a Mongoose model by appending a numeric suffix if needed.
 */
async function generateUniqueSlug(Model, text, excludeId = null) {
  const baseSlug = slugify(text) || 'item';
  let candidate = baseSlug;
  let counter = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const existing = await Model.exists(query);
    if (!existing) return candidate;
    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
}

module.exports = { slugify, generateUniqueSlug };
