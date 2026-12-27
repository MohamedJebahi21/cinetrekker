/**
 * Insert an expiring entry while keeping warm-instance memory bounded.
 * @template {{ expiresAt: number }} T
 * @param {Map<string, T>} cache
 * @param {string} key
 * @param {T} entry
 * @param {number} [capacity]
 */
export function setBoundedCache(cache, key, entry, capacity = 500) {
  cache.delete(key);
  if (cache.size >= capacity) {
    const now = Date.now();
    for (const [existingKey, value] of cache) {
      if (value.expiresAt <= now) cache.delete(existingKey);
    }
    while (cache.size >= capacity && cache.size > 0) {
      cache.delete(cache.keys().next().value);
    }
  }
  cache.set(key, entry);
}
