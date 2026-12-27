const FILTER_KEYS = ["type", "genre", "year", "lang", "country", "sort", "runtime", "streaming"] as const;
export const SAVED_FILTERS_KEY = "cinetrekker_saved_search_filters_v1";
export type SavedSearchFilter = { name: string; filters: string };

export function filterSearchParams(input: URLSearchParams) {
  const output = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = input.get(key);
    if (value && value.length <= 300) output.set(key, value);
  }
  return output.toString();
}

export function parseSavedSearchFilters(raw: string | null): SavedSearchFilter[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((entry): entry is SavedSearchFilter =>
      entry && typeof entry.name === "string" && entry.name.trim().length > 0 &&
      entry.name.length <= 60 && typeof entry.filters === "string" && entry.filters.length <= 2048
    ).slice(0, 20).map((entry) => ({
      name: entry.name.trim(), filters: filterSearchParams(new URLSearchParams(entry.filters)),
    })).filter((entry) => Boolean(entry.filters));
  } catch {
    return [];
  }
}
