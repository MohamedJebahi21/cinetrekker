// Panneau des filtres partagé entre la barre desktop et le tiroir mobile.
// Composant défini au niveau du module : son identité reste stable entre les rendus,
// donc React ne démonte pas les menus ouverts pendant la saisie.
import type { TFunction } from "i18next";
import { useId } from "react";
import { Filter, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { MediaType } from "@/types/media";
import { safeT } from "@/lib/i18n";
import { SearchMultiSelect } from "./SearchMultiSelect";
import {
  RUNTIMES,
  YEARS,
  normalizeSortBy,
  type MultiSelectOption,
  type SearchSortOption,
} from "./searchFilters";

type SearchFiltersPanelProps = {
  t: TFunction;
  activeFiltersCount: number;
  clearFilters: () => void;
  mediaTypeFilter: MediaType;
  setMediaTypeFilter: (value: MediaType) => void;
  genreOptions: MultiSelectOption[];
  genreFilters: string[];
  setGenreFilters: (values: string[]) => void;
  runtimeFilter: string;
  setRuntimeFilter: (value: string) => void;
  streamingOptions: MultiSelectOption[];
  streamingFilters: string[];
  setStreamingFilters: (values: string[]) => void;
  yearFilter: string;
  setYearFilter: (value: string) => void;
  languageOptions: MultiSelectOption[];
  languageFilters: string[];
  setLanguageFilters: (values: string[]) => void;
  countryOptions: MultiSelectOption[];
  countryFilters: string[];
  setCountryFilters: (values: string[]) => void;
  sortBy: SearchSortOption;
  setSortBy: (value: SearchSortOption) => void;
};

export function SearchFiltersPanel({
  t,
  activeFiltersCount,
  clearFilters,
  mediaTypeFilter,
  setMediaTypeFilter,
  genreOptions,
  genreFilters,
  setGenreFilters,
  runtimeFilter,
  setRuntimeFilter,
  streamingOptions,
  streamingFilters,
  setStreamingFilters,
  yearFilter,
  setYearFilter,
  languageOptions,
  languageFilters,
  setLanguageFilters,
  countryOptions,
  countryFilters,
  setCountryFilters,
  sortBy,
  setSortBy,
}: SearchFiltersPanelProps) {
  const filterId = useId();
  return (
    <>
      <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-primary" />
            <span className="font-semibold">{safeT(t, "search.filters", "Filters")}</span>
          {activeFiltersCount > 0 && (
            <Badge
              variant="secondary"
              className="ml-2 bg-primary/10 text-primary border-0"
            >
              {activeFiltersCount} {t("search.active")}
            </Badge>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-muted-foreground md:hover:text-primary active:text-primary focus-visible:text-primary"
          >
            <X className="w-4 h-4 mr-1" />
            {t("search.clearFilters")}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
        {/* Type Filter */}
        <div className="space-y-1">
          <label id={`${filterId}-type`} className="text-xs font-medium text-muted-foreground">
            {t("filters.type")}
          </label>
          <Select
            value={mediaTypeFilter}
            onValueChange={(v) => setMediaTypeFilter(v as MediaType)}
          >
            <SelectTrigger aria-labelledby={`${filterId}-type`} className="bg-background/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              <SelectItem value="movie">{t("common.movies")}</SelectItem>
              <SelectItem value="tv">{t("common.tvShows")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Genre Filter */}
        <SearchMultiSelect
          label={t("filters.genre")}
          options={genreOptions}
          selectedValues={genreFilters}
          onChange={setGenreFilters}
          allLabel={t("common.all")}
          t={t}
        />

        {/* Runtime Filter */}
        <div className="space-y-1">
          <label id={`${filterId}-runtime`} className="text-xs font-medium text-muted-foreground">
            {t("filters.runtime") || "Runtime"}
          </label>
          <Select
            value={runtimeFilter || "__all__"}
            onValueChange={(v) => setRuntimeFilter(v === "__all__" ? "" : v)}
          >
            <SelectTrigger aria-labelledby={`${filterId}-runtime`} className="bg-background/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{t("common.all")}</SelectItem>
              {RUNTIMES.map((runtime) => (
                <SelectItem key={runtime.id} value={runtime.id}>
                  {t(runtime.key, runtime.fallback)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Streaming Service Filter */}
        <SearchMultiSelect
          label={t("filters.streaming") || "Streaming"}
          options={streamingOptions}
          selectedValues={streamingFilters}
          onChange={setStreamingFilters}
          allLabel={t("common.all")}
          t={t}
        />

        {/* Year Filter */}
        <div className="space-y-1">
          <label id={`${filterId}-year`} className="text-xs font-medium text-muted-foreground">
            {t("filters.year")}
          </label>
          <Select
            value={yearFilter || "__all__"}
            onValueChange={(v) => setYearFilter(v === "__all__" ? "" : v)}
          >
            <SelectTrigger aria-labelledby={`${filterId}-year`} className="bg-background/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{t("common.all")}</SelectItem>
              {YEARS.map((year) => (
                <SelectItem key={year} value={year}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Language Filter */}
        <SearchMultiSelect
          label={t("filters.language")}
          options={languageOptions}
          selectedValues={languageFilters}
          onChange={setLanguageFilters}
          allLabel={t("common.all")}
          t={t}
        />

        {/* Country Filter */}
        <SearchMultiSelect
          label={t("filters.country", "Country")}
          options={countryOptions}
          selectedValues={countryFilters}
          onChange={setCountryFilters}
          allLabel={t("common.all")}
          t={t}
        />

        {/* Sort */}
        <div className="space-y-1 sm:col-span-1">
          <label id={`${filterId}-sort`} className="text-xs font-medium text-muted-foreground">
            {t("filters.sort")}
          </label>
          <Select
            value={sortBy}
            onValueChange={(v) => setSortBy(normalizeSortBy(v))}
          >
            <SelectTrigger aria-labelledby={`${filterId}-sort`} className="bg-background/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="popularity.desc">
                {t("filters.sortOptions.popularity")}
              </SelectItem>
              <SelectItem value="vote_average.desc">
                {t("filters.sortOptions.rating")}
              </SelectItem>
              <SelectItem value="primary_release_date.desc">
                {t("filters.sortOptions.newest")}
              </SelectItem>
              <SelectItem value="original_title.asc">
                {t("filters.sortOptions.title")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  );
}
