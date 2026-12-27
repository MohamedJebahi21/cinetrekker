// Remove caches written by older versions. Guest library keys are preserved.
export function clearLegacyAccountLibraryCaches() {
  if (typeof window === "undefined") return;
  try {
    const storage = window.localStorage;
    const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
    for (const key of keys) {
      if (key?.startsWith("mywatch_watched_cache_") || key?.startsWith("mywatch_watchlist_cache_")) {
        storage.removeItem(key);
      }
    }
  } catch {
    // Storage may be disabled by the browser.
  }
}
