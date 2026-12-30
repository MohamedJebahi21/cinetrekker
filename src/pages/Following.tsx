import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Heart, Search, Trash2, Share2 } from "lucide-react";
import { useTitleFollows } from "@/hooks/useTitleFollows";
import { getMediaTitle, getImageUrl } from "@/services/tmdb";
import { MediaDetails } from "@/types/media";
import SEO from "@/components/SEO";
import { EmptyState } from "@/components/EmptyStates";
import { useWatchedEpisodes } from "@/hooks/useFollowedShows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { enrichMediaItems } from "@/lib/mediaEnrichment";
import { createLogger } from "@/lib/logger";

type FollowedShowDetails = MediaDetails & { followedAt?: string };
const logger = createLogger("following");

function formatAirDate(isoDate: string, language: string): string {
  const date = new Date(isoDate);
  const diffDays = Math.round((date.getTime() - Date.now()) / 86_400_000);
  const formatted = date.toLocaleDateString(language, { month: "short", day: "numeric" });
  if (diffDays < 0) return formatted;
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return `${formatted} · Tomorrow`;
  if (diffDays <= 60) return `${formatted} · in ${diffDays}d`;
  return formatted;
}

function isUpcoming(item: MediaDetails): boolean {
  if (item.media_type === "movie") {
    return Boolean(item.status && item.status !== "Released" && item.status !== "Canceled");
  }
  return item.status === "Returning Series" || item.status === "In Production" || Boolean(item.next_episode_to_air);
}

function statusText(item: MediaDetails, language: string): string {
  if (item.media_type === "movie") {
    if (item.status === "Released" || item.status === "Canceled") return item.status;
    return "Upcoming";
  }
  const airDate = item.next_episode_to_air?.air_date;
  if (airDate) return `Next Ep: ${formatAirDate(airDate, language)}`;
  if (item.status === "Returning Series" || item.status === "In Production") return "Returning";
  return item.status || "TV Series";
}

export default function Following() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const navigate = useNavigate();
  const { followedTitles, isLoading: followsLoading, unfollowTitle } = useTitleFollows();
  const { watchedEpisodes } = useWatchedEpisodes();
  const [searchParams, setSearchParams] = useSearchParams();

  const searchQuery = searchParams.get("q") || "";
  const format = searchParams.get("format") || "all";
  const status = searchParams.get("status") || "all";
  const sortBy = searchParams.get("sort") || "followed_at";
  const isFiltered = searchQuery.trim() !== "" || format !== "all" || status !== "all" || sortBy !== "followed_at";

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== "all" && value !== "followed_at") next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const clearAllFilters = () => setSearchParams(new URLSearchParams(), { replace: true });

  const episodeCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const episode of watchedEpisodes) counts.set(episode.show_id, (counts.get(episode.show_id) || 0) + 1);
    return counts;
  }, [watchedEpisodes]);

  const { data: details, isLoading: detailsLoading } = useQuery({
    queryKey: ["followed-titles-details", followedTitles.map((item) => item.id), language],
    queryFn: async () =>
      enrichMediaItems(followedTitles, {
        language,
        getReference: (item) => ({ mediaId: item.mediaId, mediaType: item.mediaType }),
        mapExtras: (item) => ({ followedAt: item.followedAt }),
        logScope: "following",
      }) as Promise<FollowedShowDetails[]>,
    enabled: followedTitles.length > 0,
  });

  const isLoading = followsLoading || (detailsLoading && followedTitles.length > 0);

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return (details ?? [])
      .filter((item) => !query || getMediaTitle(item).toLowerCase().includes(query))
      .filter((item) => format === "all" || item.media_type === format)
      .filter((item) => status === "all" || isUpcoming(item) === (status === "upcoming"))
      .sort((a, b) => {
        if (sortBy === "title") return getMediaTitle(a).localeCompare(getMediaTitle(b));
        if (sortBy === "release_date") {
          return (b.release_date || b.first_air_date || "").localeCompare(a.release_date || a.first_air_date || "");
        }
        if (sortBy === "vote_average") return (b.vote_average || 0) - (a.vote_average || 0);
        return (b.followedAt || "").localeCompare(a.followedAt || "");
      });
  }, [details, searchQuery, format, status, sortBy]);

  const handleUnfollow = async (mediaId: number, mediaType: "movie" | "tv") => {
    try {
      await unfollowTitle({ mediaId, mediaType });
    } catch (err) {
      logger.error("Failed to unfollow", err);
    }
  };

  const handleShare = (item: MediaDetails) => {
    navigator.clipboard.writeText(`${window.location.origin}/${item.media_type}/${item.id}`);
    toast.success(t("following.linkCopied", "Link copied to clipboard!"));
  };

  const filters = [
    {
      key: "format",
      value: format,
      options: [
        ["all", t("following.formatAll", "All Formats")],
        ["movie", t("following.formatMovies", "Movies")],
        ["tv", t("following.formatTv", "TV Shows")],
      ],
    },
    {
      key: "status",
      value: status,
      options: [
        ["all", t("following.statusAll", "All Statuses")],
        ["upcoming", t("following.statusUpcoming", "Upcoming / Active")],
        ["released_ended", t("following.statusReleasedEnded", "Released / Ended")],
      ],
    },
    {
      key: "sort",
      value: sortBy,
      options: [
        ["followed_at", t("following.sortByDateAdded", "Date Added")],
        ["title", t("following.sortByTitle", "Title (A-Z)")],
        ["release_date", t("following.sortByReleaseDate", "Release Date")],
        ["vote_average", t("following.sortByRating", "Rating")],
      ],
    },
  ];

  return (
    <>
      <SEO
        title={t("following.seoTitle", "Following - CineTrekker")}
        description={t("following.seoDescription", "Titles you are currently following")}
        canonical="https://cinetrekker.vercel.app/following"
      />
      <div className="page-container min-h-screen pt-24 pb-24 md:pb-12">
        <header className="mb-6">
          <h1 className="section-title mb-1">{t("nav.following", "Tracked Shows")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("following.followedCount", "{{count}} titles you're tracking", { count: followedTitles.length })}
          </p>
        </header>

        {followedTitles.length > 0 && (
          <div className="ct-panel mb-6 flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
            <Input
              value={searchQuery}
              onChange={(e) => updateParam("q", e.target.value)}
              placeholder={t("following.searchPlaceholder", "Search tracked titles...")}
              aria-label={t("following.searchPlaceholder", "Search tracked titles...")}
              className="lg:flex-1"
            />
            {filters.map((filter) => (
              <Select key={filter.key} value={filter.value} onValueChange={(value) => updateParam(filter.key, value)}>
                <SelectTrigger className="lg:w-44" aria-label={filter.options[0][1]}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {filter.options.map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}
            {isFiltered && (
              <Button variant="ghost" onClick={clearAllFilters}>{t("following.clearFilters", "Clear")}</Button>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2" role="status" aria-busy="true">
            <span className="sr-only">{t("common.loadingPage", "Loading page...")}</span>
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-28 rounded-lg bg-muted skeleton-shimmer" />
            ))}
          </div>
        ) : visible.length > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {visible.map((item) => {
              const title = getMediaTitle(item);
              const type = item.media_type as "movie" | "tv";
              const total = type === "tv" ? item.number_of_episodes ?? 0 : 0;
              const watched = Math.min(episodeCounts.get(item.id) || 0, total);
              return (
                <li key={`${type}-${item.id}`} className="ct-panel flex gap-4 p-3">
                  <div className="aspect-[2/3] w-16 shrink-0 self-start overflow-hidden rounded-md bg-muted">
                    {item.poster_path && (
                      <img src={getImageUrl(item.poster_path, "w185") ?? undefined} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={type === "tv" ? `/tv/${item.id}#section-episodes` : `/movie/${item.id}`}
                      className="font-semibold text-foreground hover:text-primary"
                    >
                      <bdi dir="auto">{title}</bdi>
                    </Link>
                    <p className="mt-1 text-sm font-medium text-primary">{statusText(item, language)}</p>
                    {total > 0 && (
                      <div className="mt-3 max-w-xs">
                        <div
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={total}
                          aria-valuenow={watched}
                          aria-label={t("following.episodeProgress", "{{watched}} of {{total}} episodes watched", { watched, total })}
                          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                        >
                          <div className="h-full bg-primary" style={{ width: `${(watched / total) * 100}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t("following.episodeProgress", "{{watched}} of {{total}} episodes watched", { watched, total })}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => handleShare(item)}
                      aria-label={t("following.shareTitle", "Share {{title}}", { title })}><Share2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => handleUnfollow(item.id, type)}
                      aria-label={t("following.unfollowTitle", "Unfollow {{title}}", { title })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : followedTitles.length > 0 ? (
          <EmptyState
            icon={Search}
            title={t("following.noMatch", "No matching titles found")}
            description={t("following.noMatchDesc", "Try a broader search, switch the format, or clear filters to see your full tracking list.")}
            action={{ label: t("following.clearFilters", "Clear Filters"), onClick: clearAllFilters }}
            className="mt-12 min-h-[360px]"
          />
        ) : (
          <EmptyState
            icon={Heart}
            title={t("following.empty", "No titles being followed")}
            description={t("following.emptyDesc", "Follow movies and series to track releases, new episodes, cast updates, and seasonal changes from one calm dashboard.")}
            action={{ label: t("following.discoverShows", "Discover Titles"), onClick: () => navigate("/discover") }}
            className="mt-12 min-h-[380px]"
          />
        )}
      </div>
    </>
  );
}
