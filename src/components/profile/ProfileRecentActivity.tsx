import { motion, type Variants } from "framer-motion";
import { Clock, Film } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/Image";
import { Skeleton } from "@/components/ui/skeleton";
import { getImageUrl } from "@/services/tmdb";
import type { UserMediaItem } from "@/types/media";
import type {
  ProfileMediaPreview,
  ProfileTextFn,
  ProfileWatchedInsight,
} from "./profileTypes";

export interface ProfileRecentActivityProps {
  text: ProfileTextFn;
  itemVariants: Variants;
  recentlyWatched: UserMediaItem[];
  previewMap: Record<string, ProfileMediaPreview>;
  watchedInsights: ProfileWatchedInsight[];
  isLoadingPreviews: boolean;
  watchedThisMonth: number;
}

// Section « Activité récente » : les six derniers titres journalisés, avec squelettes pendant le chargement.
export function ProfileRecentActivity({
  text,
  itemVariants,
  recentlyWatched,
  previewMap,
  watchedInsights,
  isLoadingPreviews,
  watchedThisMonth,
}: ProfileRecentActivityProps) {
  const { t } = useTranslation();

  return (
    <motion.section variants={itemVariants} id="recently-watched" className="profile-activity-section space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Clock className="h-4 w-4 text-muted-foreground" />
            {text("profile.recentActivity", "Recent activity")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {watchedThisMonth > 0
              ? `${watchedThisMonth} ${text(
                  "profile.activityThisMonth",
                  watchedThisMonth === 1 ? "title logged this month" : "titles logged this month",
                )}`
              : text("profile.recentlyWatchedSubtitle", "Your latest additions to the watch log.")}
          </p>
        </div>
        <Button asChild size="sm" variant="outline" className="shrink-0 text-xs">
          <Link to="/watched">{text("profile.viewAll", "View all")}</Link>
        </Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {recentlyWatched.slice(0, 6).map((item) => {
          const itemKey = `${item.mediaType}-${item.mediaId}`;
          const preview = previewMap[itemKey];
          const insight = watchedInsights.find((wi) => wi.key === itemKey);
          const mediaTitle = preview?.title || insight?.title;
          const posterPath = preview?.posterPath ?? insight?.posterPath;
          const isLoadingMedia = isLoadingPreviews && !mediaTitle;
          const daysAgo = Math.floor(
            (Date.now() - new Date(item.watchedAt || item.addedAt || 0).getTime()) /
              (24 * 60 * 60 * 1000),
          );
          const timeLabel =
            daysAgo === 0
              ? text("common.today", "Today")
              : daysAgo === 1
              ? text("common.yesterday", "Yesterday")
              : t("profile.daysAgo", "{{n}}d ago", { n: daysAgo });
          const activityLabel =
            item.status === "watching"
              ? text("profile.startedWatching", "Started watching")
              : item.status === "dropped"
              ? text("profile.pausedWatching", "Paused watching")
              : text("profile.loggedWatch", "Logged a watch");

          if (isLoadingMedia) {
            return (
              <div
                key={itemKey}
                className="flex min-h-[124px] gap-3 rounded-xl border border-border bg-card p-3"
                aria-busy="true"
              >
                <Skeleton className="h-[98px] w-[66px] shrink-0 rounded-md" />
                <div className="min-w-0 flex-1 py-0.5 space-y-2">
                  <Skeleton className="h-4 w-3/4 rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                  <Skeleton className="mt-4 h-2.5 w-1/3 rounded" />
                </div>
              </div>
            );
          }

          return (
            <Link
              key={itemKey}
              to={`/${item.mediaType === "movie" ? "movie" : "tv"}/${item.mediaId}`}
              className="group flex min-h-[124px] gap-3 rounded-xl border border-border bg-card p-3 transition-colors duration-150 hover:bg-accent/35"
            >
              <div className="relative h-[98px] w-[66px] shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                {posterPath ? (
                  <Image
                    src={getImageUrl(posterPath, "w185")}
                    alt={mediaTitle || ""}
                    width={185}
                    height={278}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    showSkeleton
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-card">
                    <Film className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 py-0.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 text-sm font-semibold leading-tight text-foreground">
                    {mediaTitle || (item.mediaType === "movie" ? text("common.movie", "Movie") : text("profile.series", "Series"))}
                  </p>
                  {typeof item.rating === "number" ? (
                    <span className="shrink-0 rounded bg-primary/12 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      ★ {item.rating}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {activityLabel} · {item.mediaType === "movie" ? text("common.movie", "Movie") : text("profile.series", "Series")}
                </p>
                {item.note ? (
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {item.note}
                  </p>
                ) : null}
                <p className="mt-2 text-[10px] text-muted-foreground">{timeLabel}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </motion.section>  );
}
