/**
 * Best guess at the visitor's country from the browser's language list.
 * This reflects browser settings, not physical location.
 */
export function getViewerRegion(languages: readonly string[] = navigator.languages ?? [], fallback = "US"): string {
  for (const tag of languages) {
    try {
      const region = new Intl.Locale(tag).region;
      if (region && /^[A-Z]{2}$/.test(region)) return region;
    } catch {
      // Ignore malformed language tags.
    }
  }
  return fallback;
}
