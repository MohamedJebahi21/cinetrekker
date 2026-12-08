// Constantes et fonctions pures des filtres de recherche (extraites de pages/Search.tsx, sans changement de comportement).
import type { Media } from "@/types/media";

export const LANGUAGES = [
  { code: "en", key: "search.langOptions.english", fallback: "English" },
  { code: "es", key: "search.langOptions.spanish", fallback: "Spanish" },
  { code: "fr", key: "search.langOptions.french", fallback: "French" },
  { code: "de", key: "search.langOptions.german", fallback: "German" },
  { code: "it", key: "search.langOptions.italian", fallback: "Italian" },
  { code: "pt", key: "search.langOptions.portuguese", fallback: "Portuguese" },
  { code: "ja", key: "search.langOptions.japanese", fallback: "Japanese" },
  { code: "ko", key: "search.langOptions.korean", fallback: "Korean" },
  { code: "zh", key: "search.langOptions.chinese", fallback: "Chinese" },
  { code: "ar", key: "search.langOptions.arabic", fallback: "Arabic" },
  { code: "hi", key: "search.langOptions.hindi", fallback: "Hindi" },
  { code: "tr", key: "search.langOptions.turkish", fallback: "Turkish" },
  { code: "ru", key: "search.langOptions.russian", fallback: "Russian" },
];

// Country options (TMDB ISO 3166-1 country codes)
export const COUNTRIES: MultiSelectOption[] = [
  { id: "AR", label: "Argentina" },
  { id: "AU", label: "Australia" },
  { id: "BE", label: "Belgium" },
  { id: "BR", label: "Brazil" },
  { id: "CA", label: "Canada" },
  { id: "CN", label: "China" },
  { id: "DK", label: "Denmark" },
  { id: "FR", label: "France" },
  { id: "DE", label: "Germany" },
  { id: "HK", label: "Hong Kong" },
  { id: "IN", label: "India" },
  { id: "IE", label: "Ireland" },
  { id: "IT", label: "Italy" },
  { id: "JP", label: "Japan" },
  { id: "MX", label: "Mexico" },
  { id: "NL", label: "Netherlands" },
  { id: "NZ", label: "New Zealand" },
  { id: "NO", label: "Norway" },
  { id: "KR", label: "South Korea" },
  { id: "ES", label: "Spain" },
  { id: "SE", label: "Sweden" },
  { id: "TW", label: "Taiwan" },
  { id: "TR", label: "Turkey" },
  { id: "GB", label: "United Kingdom" },
  { id: "US", label: "United States" },
];

// Runtime options
export const RUNTIMES = [
  {
    id: "short",
    key: "search.runtimeOptions.short",
    fallback: "Quick Watch (< 90 min)",
    gte: "0",
    lte: "90",
  },
  {
    id: "medium",
    key: "search.runtimeOptions.medium",
    fallback: "Standard (90-120 min)",
    gte: "90",
    lte: "120",
  },
  {
    id: "long",
    key: "search.runtimeOptions.long",
    fallback: "Epic (2h+)",
    gte: "120",
    lte: "500",
  },
];

// Streaming services (common provider IDs)
export const STREAMING_SERVICES = [
  { id: "8",    key: "search.streamingOptions.netflix",      fallback: "Netflix",     logo: "t2yyOgLhmQRz6xQs8eoxSRCCGnj.jpg" },
  { id: "9",    key: "search.streamingOptions.amazonPrime",  fallback: "Amazon Prime",logo: "ifhbNuuVnlwYy5oXA5VIb2YR8AZ.jpg" },
  { id: "337",  key: "search.streamingOptions.disneyPlus",  fallback: "Disney+",     logo: "7rwgEs15tFwyR9NPzi8FMC6odC9e.jpg" },
  { id: "1899", key: "search.streamingOptions.max",          fallback: "Max",         logo: "Ajqn9O2dF6MERf7Z4mTWuDFjEJR.jpg" },
  { id: "15",   key: "search.streamingOptions.hulu",         fallback: "Hulu",        logo: "zxrVdFjIjLqkfnwyghnveA7fAfk.jpg" },
  { id: "350",  key: "search.streamingOptions.appleTv",      fallback: "Apple TV+",  logo: "6uhKBfmtzFqOcLousHwZuzcrScK.jpg" },
  { id: "531",  key: "search.streamingOptions.paramount",    fallback: "Paramount+", logo: "fi83B1oztoS47xxcemFdPHqDL9K.jpg" },
  { id: "387",  key: "search.streamingOptions.peacock",      fallback: "Peacock",    logo: "8VCV78prwd9IPHfl8O6OlmKrmq7.jpg" },
];

const currentYear = new Date().getFullYear();
export const YEARS = Array.from({ length: 50 }, (_, i) =>
  (currentYear - i).toString(),
);

export type SearchSortOption =
  | "popularity.desc"
  | "vote_average.desc"
  | "primary_release_date.desc"
  | "original_title.asc";

const ALLOWED_SORTS = new Set<SearchSortOption>([
  "popularity.desc",
  "vote_average.desc",
  "primary_release_date.desc",
  "original_title.asc",
]);

export function normalizeSortBy(value: string): SearchSortOption {
  const normalized = value.trim().toLowerCase();

  // Backward compatibility for legacy sort aliases used in older links.
  const aliases: Record<string, SearchSortOption> = {
    popularity: "popularity.desc",
    top_rated: "vote_average.desc",
    rating: "vote_average.desc",
    newest: "primary_release_date.desc",
    latest: "primary_release_date.desc",
    title_asc: "original_title.asc",
  };

  if (normalized in aliases) {
    return aliases[normalized];
  }

  return ALLOWED_SORTS.has(normalized as SearchSortOption)
    ? (normalized as SearchSortOption)
    : "popularity.desc";
}

export function getMediaYear(item: Media): string {
  const date = item.release_date || item.first_air_date;
  return typeof date === "string" && date.length >= 4 ? date.slice(0, 4) : "";
}

export function getMediaCountries(item: Media): string[] {
  return Array.from(
    new Set([
      ...(item.origin_country ?? []),
      ...(item.production_countries?.map((country) => country.iso_3166_1) ?? []),
    ]),
  );
}

function getMediaDateValue(item: Media): number {
  return new Date(
    item.release_date || item.first_air_date || "1900-01-01",
  ).getTime();
}

export function sortClientResults(items: Media[], sortBy: SearchSortOption): Media[] {
  const sorted = [...items];

  switch (sortBy) {
    case "vote_average.desc":
      sorted.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
      break;
    case "primary_release_date.desc":
      sorted.sort((a, b) => getMediaDateValue(b) - getMediaDateValue(a));
      break;
    case "original_title.asc":
      sorted.sort((a, b) =>
        (a.title || a.name || "").localeCompare(
          b.title || b.name || "",
          undefined,
          { sensitivity: "base" },
        ),
      );
      break;
    case "popularity.desc":
    default:
      sorted.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      break;
  }

  return sorted;
}

export function getDiscoverSort(
  sortBy: SearchSortOption,
  mediaType: "movie" | "tv",
): string {
  if (sortBy === "primary_release_date.desc") {
    return mediaType === "tv"
      ? "first_air_date.desc"
      : "primary_release_date.desc";
  }
  if (sortBy === "original_title.asc") {
    return mediaType === "tv" ? "name.asc" : "original_title.asc";
  }
  return sortBy;
}

export type MultiSelectOption = {
  id: string;
  label: string;
  logo?: string;
};

export function parseMultiValue(value: string | null): string[] {
  if (!value) return [];
  return Array.from(
    new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

export function serializeMultiValue(values: string[]): string {
  return values.join(",");
}

export function toggleMultiValue(values: string[], value: string): string[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

export function dedupeMedia(items: Media[]): Media[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const mediaType = item.media_type || ("title" in item ? "movie" : "tv");
    const key = `${mediaType}-${item.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
