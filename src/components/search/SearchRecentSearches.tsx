// Raccourcis vers les recherches récentes (affichés seulement sans requête ni filtre).
import type { TFunction } from "i18next";
import type { SearchHistoryItem } from "@/lib/searchHistory";

export function SearchRecentSearches({
  recentSearches,
  setQuery,
  t,
}: {
  recentSearches: SearchHistoryItem[];
  setQuery: (query: string) => void;
  t: TFunction;
}) {
  return (
    <div className="mb-6 rounded-[1.5rem] border border-border/60 bg-card/55 px-4 py-4 shadow-[0_14px_35px_rgba(0,0,0,0.12)] backdrop-blur-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t("search.recentSearches", "Recent Searches")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              "search.recentSearchesHint",
              "Jump back into something you were already exploring.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {recentSearches.map((item) => (
            <button
              key={`${item.query}-${item.timestamp}`}
              type="button"
              onClick={() => setQuery(item.query)}
              aria-label={t("search.searchRecentQuery", "Search for {{query}}", { query: item.query })}
              className="rounded-full border border-border/60 bg-background/60 px-3 py-2 text-sm text-foreground transition-colors hover:border-primary/30 hover:bg-accent/50"
            >
              {item.query}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
