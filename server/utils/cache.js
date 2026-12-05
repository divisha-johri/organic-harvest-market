const NodeCache = require('node-cache');

const DEFAULT_TTL_SECONDS = 60;

const cache = new NodeCache({
  stdTTL: DEFAULT_TTL_SECONDS,
  checkperiod: 120,
  useClones: false,
});

/**
 * Deletes all cached keys starting with any of the provided prefixes.
 */
function invalidateCachePrefixes(...prefixes) {
  const keys = cache.keys();
  const matching = keys.filter((key) => prefixes.some((prefix) => key.startsWith(prefix)));
  if (matching.length > 0) {
    cache.del(matching);
  }
}

module.exports = {
  cache,
  invalidateCachePrefixes,
};
