import { useQuery } from "@tanstack/react-query";
import { useUserLists } from "@/contexts/UserListsContext";
import { useWatchedEpisodes } from "@/hooks/useFollowedShows";
import { mapWithConcurrency } from "@/lib/mapWithConcurrency";
import { getMovieDetails, getTVDetails, getTVSeasonDetails } from "@/services/tmdb";

/**
 * The single definition of watch time, shared by Profile, Stats and Year in Review.
 * - Movies: their runtime.
 * - Shows with logged episodes: only those episodes, dated when each was logged.
 * - Completed shows with nothing logged: all aired episodes, dated when marked watched.
 * - Other shows with nothing logged: zero.
 */
export interface WatchTimeEntry {
  key: string; // "movie-123" or "tv-456"
  mediaType: "movie" | "tv";
  date: string | null;
  minutes: number;
  episodes: number;
}

const FALLBACK_EPISODE_MINUTES = 45;

type ShowDetails = {
  status?: string;
  number_of_episodes?: number;
  episode_run_time?: number[];
  last_episode_to_air?: { season_number: number; episode_number: number; runtime?: number | null } | null;
  seasons?: Array<{ season_number: number; episode_count?: number }>;
};

function episodeMinutes(show: ShowDetails | null): number {
  return show?.episode_run_time?.[0] || show?.last_episode_to_air?.runtime || FALLBACK_EPISODE_MINUTES;
}

function airedEpisodeCount(show: ShowDetails): number {
  const total = show.number_of_episodes ?? 0;
  const last = show.last_episode_to_air;
  if (!last || show.status === "Ended" || show.status === "Canceled") return total;
  const earlier = (show.seasons ?? [])
    .filter((season) => season.season_number > 0 && season.season_number < last.season_number)
    .reduce((sum, season) => sum + (season.episode_count ?? 0), 0);
  const aired = earlier + last.episode_number;
  // Some shows number episodes across seasons, so never exceed the total.
  return total > 0 ? Math.min(aired, total) : aired;
}

export function useWatchTime() {
  const { watched, loading: listsLoading } = useUserLists();
  const { watchedEpisodes, isLoading: episodesLoading } = useWatchedEpisodes();

  const query = useQuery({
    queryKey: [
      "watch-time",
      watched.map((item) => `${item.mediaType}-${item.mediaId}-${item.status}-${item.watchedAt || item.addedAt}`),
      watchedEpisodes.map((ep) => `${ep.show_id}-${ep.season_number}-${ep.episode_number}-${ep.watched_at}`),
    ],
    enabled: !listsLoading && !episodesLoading && (watched.length > 0 || watchedEpisodes.length > 0),
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<WatchTimeEntry[]> => {
      const logged = new Map<number, typeof watchedEpisodes>();
      for (const episode of watchedEpisodes) {
        const list = logged.get(episode.show_id);
        if (list) list.push(episode);
        else logged.set(episode.show_id, [episode]);
      }

      const titles = new Map(watched.map((item) => [`${item.mediaType}-${item.mediaId}`, item]));

      const movies = Array.from(titles.values()).filter(
        (item) => item.mediaType === "movie" && item.status !== "plan_to_watch" && item.status !== "dropped",
      );
      const movieEntries = await mapWithConcurrency(movies, 5, async (item): Promise<WatchTimeEntry> => {
        const movie = await getMovieDetails(item.mediaId).catch(() => null);
        return {
          key: `movie-${item.mediaId}`,
          mediaType: "movie",
          date: item.watchedAt || item.addedAt || null,
          minutes: movie?.runtime || 0,
          episodes: 0,
        };
      });

      const showIds = new Set<number>(logged.keys());
      for (const item of titles.values()) {
        if (item.mediaType === "tv") showIds.add(item.mediaId);
      }

      const showEntries = await mapWithConcurrency(Array.from(showIds), 5, async (showId): Promise<WatchTimeEntry[]> => {
        const key = `tv-${showId}`;
        const item = titles.get(key);
        const episodes = logged.get(showId) ?? [];
        const completed = item && !["watching", "dropped", "plan_to_watch"].includes(item.status ?? "");
        if (episodes.length === 0 && !completed) return [];

        const show = (await getTVDetails(showId).catch(() => null)) as ShowDetails | null;

        if (episodes.length === 0) {
          if (!show) return [];
          const count = airedEpisodeCount(show);
          return [{
            key,
            mediaType: "tv",
            date: item?.watchedAt || item?.addedAt || null,
            minutes: count * episodeMinutes(show),
            episodes: count,
          }];
        }

        const runtimes = new Map<string, number>();
        // One season at a time, to keep the number of parallel requests low.
        for (const seasonNumber of new Set(episodes.map((ep) => ep.season_number))) {
          const season = await getTVSeasonDetails(showId, seasonNumber).catch(() => null);
          for (const ep of season?.episodes ?? []) {
            if (ep.runtime) runtimes.set(`${seasonNumber}-${ep.episode_number}`, ep.runtime);
          }
        }

        return episodes.map((ep) => ({
          key,
          mediaType: "tv",
          date: ep.watched_at,
          minutes: runtimes.get(`${ep.season_number}-${ep.episode_number}`) || episodeMinutes(show),
          episodes: 1,
        }));
      });

      return [...movieEntries, ...showEntries.flat()];
    },
  });

  return {
    entries: query.data ?? [],
    isLoading: listsLoading || episodesLoading || query.isLoading,
  };
}
