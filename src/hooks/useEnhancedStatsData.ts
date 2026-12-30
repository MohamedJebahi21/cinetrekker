import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUserLists } from "@/contexts/UserListsContext";
import { useWatchTime } from "@/hooks/useWatchTime";
import { enrichMediaItems } from "@/lib/mediaEnrichment";
import type { EnrichedUserMedia } from "@/types/enriched-media";
import {
  getEnrichedMediaDate,
  getEnrichedMediaLanguage,
  getEnrichedMediaType,
} from "@/types/enriched-media";

export type MediaTypeFilter = "all" | "movie" | "tv";

type GenreRecord = {
  id: number;
  name: string;
};

export function useEnhancedStatsData(language: string) {
  const { watched, loading: userListsLoading } = useUserLists();
  const [selectedYear, setSelectedYear] = useState<number | "all">("all");
  const [selectedType, setSelectedType] = useState<MediaTypeFilter>("all");
  const [selectedLang, setSelectedLang] = useState<string>("all");

  const detailsQuery = useQuery({
    queryKey: [
      "enhanced-stats-details",
      watched.map((item) => `${item.mediaType}-${item.mediaId}`),
      language,
    ],
    queryFn: async () =>
      enrichMediaItems(watched, {
        language,
        getReference: (item) => ({
          mediaId: item.mediaId,
          mediaType: item.mediaType,
        }),
        mapExtras: (item) => ({
          userRating: item.rating,
          userNote: item.note,
          userStatus: item.status,
          watchedAt: item.watchedAt,
          addedAt: item.addedAt,
        }),
        logScope: "enhanced-stats",
      }) as Promise<EnrichedUserMedia[]>,
    enabled: watched.length > 0,
  });

  const watchTime = useWatchTime();

  const mediaDetails = useMemo(
    () => (Array.isArray(detailsQuery.data) ? detailsQuery.data : []),
    [detailsQuery.data],
  );

  const years = useMemo(() => {
    const allYears = mediaDetails
      .map((item) => {
        const date = getEnrichedMediaDate(item);
        return date ? new Date(date).getFullYear() : null;
      })
      .filter((year): year is number => year !== null);

    for (const entry of watchTime.entries) {
      if (entry.date) allYears.push(new Date(entry.date).getFullYear());
    }

    return Array.from(new Set(allYears)).sort((a, b) => b - a);
  }, [mediaDetails, watchTime.entries]);

  const languages = useMemo(() => {
    const allLanguages = mediaDetails
      .map((item) => getEnrichedMediaLanguage(item))
      .filter((entry): entry is string => Boolean(entry));
    return Array.from(new Set(allLanguages)).sort();
  }, [mediaDetails]);

  const filteredMedia = useMemo(() => {
    return mediaDetails.filter((item) => {
      if (selectedType !== "all" && getEnrichedMediaType(item) !== selectedType) {
        return false;
      }

      if (selectedLang !== "all" && getEnrichedMediaLanguage(item) !== selectedLang) {
        return false;
      }

      if (selectedYear !== "all") {
        const date = getEnrichedMediaDate(item);
        if (!date || new Date(date).getFullYear() !== selectedYear) {
          return false;
        }
      }

      return true;
    });
  }, [mediaDetails, selectedLang, selectedType, selectedYear]);

  const totalMovies = useMemo(
    () => filteredMedia.filter((item) => getEnrichedMediaType(item) === "movie").length,
    [filteredMedia],
  );

  const totalTV = useMemo(
    () => filteredMedia.filter((item) => getEnrichedMediaType(item) === "tv").length,
    [filteredMedia],
  );

  // Watch time is filtered by when each movie or episode was watched.
  const filteredEntries = useMemo(() => {
    const languageKeys = new Set(
      mediaDetails
        .filter((item) => getEnrichedMediaLanguage(item) === selectedLang)
        .map((item) => `${getEnrichedMediaType(item)}-${item.id}`),
    );
    return watchTime.entries.filter(
      (entry) =>
        (selectedType === "all" || entry.mediaType === selectedType) &&
        (selectedLang === "all" || languageKeys.has(entry.key)) &&
        (selectedYear === "all" || (entry.date !== null && new Date(entry.date).getFullYear() === selectedYear)),
    );
  }, [mediaDetails, watchTime.entries, selectedLang, selectedType, selectedYear]);

  const totalEpisodes = useMemo(
    () => filteredEntries.reduce((sum, entry) => sum + entry.episodes, 0),
    [filteredEntries],
  );

  const totalHours = useMemo(
    () => filteredEntries.reduce((sum, entry) => sum + entry.minutes / 60, 0),
    [filteredEntries],
  );

  const genreStats = useMemo(() => {
    const map = new Map<number, { name: string; count: number; hours: number }>();

    const minutesByKey = new Map<string, number>();
    for (const entry of filteredEntries) {
      minutesByKey.set(entry.key, (minutesByKey.get(entry.key) ?? 0) + entry.minutes);
    }

    filteredMedia.forEach((item) => {
      const minutes = minutesByKey.get(`${getEnrichedMediaType(item)}-${item.id}`) ?? 0;

      (item.genres ?? []).forEach((genre: GenreRecord) => {
        const existing = map.get(genre.id);
        if (existing) {
          existing.count += 1;
          existing.hours += minutes / 60;
          return;
        }

        map.set(genre.id, {
          name: genre.name,
          count: 1,
          hours: minutes / 60,
        });
      });
    });

    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [filteredMedia, filteredEntries]);

  return {
    filteredEntries,
    mediaLoading: userListsLoading || detailsQuery.isLoading || watchTime.isLoading,
    hasWatchedItems: watched.length > 0,
    selectedYear,
    setSelectedYear,
    selectedType,
    setSelectedType,
    selectedLang,
    setSelectedLang,
    years,
    languages,
    filteredMedia,
    totalMovies,
    totalTV,
    totalEpisodes,
    totalHours,
    genreStats,
  };
}
