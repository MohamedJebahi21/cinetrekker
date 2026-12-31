/**
 * ContinueWatching — pure presentational component.
 *
 * No business logic, no TMDB calls, no episode resolution logic.
 * Receives precomputed ContinueWatchingVM[] from the orchestrator hook.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useContinueWatchingViewModel } from "@/hooks/useContinueWatchingViewModel";
import { useContinueWatchingCardEnrichment } from "@/hooks/useContinueWatchingCardEnrichment";
import { useWatchedEpisodes, type WatchedEpisode } from "@/hooks/useFollowedShows";
import type { ContinueWatchingVM } from "@/types/continueWatching";
import { useAuth } from "@/contexts/AuthContext";
import { Image } from "@/components/ui/Image";
import { safeT } from "@/lib/i18n";
import { PaginationDotButton, PaginationDots } from "@/components/ui/pagination-dots";

function formatEpisodeCode(seasonNumber: number, episodeNumber: number) {
  return `S${seasonNumber}E${episodeNumber}`;
}

function ContinueWatchingSkeleton() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm backdrop-blur-sm md:p-6">
      <div className="mb-5 space-y-2">
        <div className="h-6 w-44 rounded-lg skeleton-shimmer" />
        <div className="h-3.5 w-64 rounded-md skeleton-shimmer" />
      </div>
      <div className="hide-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-[280px] w-[78vw] shrink-0 rounded-2xl border border-border/60 bg-background/40 skeleton-shimmer sm:w-[260px]"
          />
        ))}
      </div>
      <PaginationDots className="justify-center">
        {Array.from({ length: 3 }).map((_, index) => (
          <PaginationDotButton
            key={`skeleton-dot-${index}`}
            onClick={() => {}}
            active={index === 0}
            aria-hidden="true"
          />
        ))}
      </PaginationDots>
    </section>
  );
}

function ContinueWatchingCard({
  item,
  watchedEpisodes,
  markingEpisodeTarget,
  isRefreshing,
  onMarkEpisode,
}: {
  item: ContinueWatchingVM;
  watchedEpisodes: WatchedEpisode[];
  markingEpisodeTarget: {
    showId: number;
    seasonNumber: number;
    episodeNumber: number;
  } | null;
  /** The retained card is awaiting a fresh canonical progress snapshot. */
  isRefreshing: boolean;
  onMarkEpisode: (input: {
    showId: number;
    seasonNumber: number;
    episodeNumber: number;
    episodeName?: string;
    airDate?: string;
    showName?: string;
    posterPath?: string | null;
  }) => void;
}) {
  const { t, i18n } = useTranslation();
  const cardRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = cardRef.current;
    if (!element || !item.needsSeasonEnrichment) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { rootMargin: "120px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [item.needsSeasonEnrichment]);

  const enrichment = useContinueWatchingCardEnrichment(item, watchedEpisodes, inView);
  const display = enrichment.data ?? item;

  const nextEpisodeLabel = display.nextEpisodeLabel ?? null;
  const hasNextEpisode =
    !isRefreshing &&
    display.nextEpisodeSeasonNumber != null &&
    display.nextEpisodeNumber != null &&
    !display.nextEpisodeIsUpcoming;
  const nextEpisodeCode = hasNextEpisode
    ? formatEpisodeCode(display.nextEpisodeSeasonNumber!, display.nextEpisodeNumber!)
    : nextEpisodeLabel;

  const imagePath = display.backdropPath ?? display.posterPath;
  const airDate = display.nextEpisodeAirDate;
  // « Nouveau » : épisode diffusé depuis moins de 14 jours.
  const isNew =
    hasNextEpisode && airDate != null && Date.now() - Date.parse(airDate) < 14 * 86_400_000;

  const isMarkingThisEpisode =
    markingEpisodeTarget?.showId === display.showId &&
    markingEpisodeTarget.seasonNumber === display.nextEpisodeSeasonNumber &&
    markingEpisodeTarget.episodeNumber === display.nextEpisodeNumber;

  return (
    <Card
      ref={cardRef}
      className="group relative flex w-[78vw] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/80 transition-colors hover:border-primary/40 sm:w-[260px]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-muted/30">
        <Image
          src={imagePath ? `https://image.tmdb.org/t/p/w780${imagePath}` : ""}
          alt=""
          width={780}
          height={439}
          className="h-full w-full object-cover object-top"
          loading="lazy"
          showSkeleton
        />
        {isNew ? (
          <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
            {t("episodes.new", "New")}
          </span>
        ) : null}
      </div>

      <CardContent className="flex flex-1 flex-col p-3">
        <h3 className="truncate text-sm font-bold text-foreground">
          {/* Le lien couvre toute la carte ; le bouton reste au-dessus. */}
          <Link to={display.href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary">
            <bdi dir="auto">{display.title}</bdi>
          </Link>
        </h3>
        <p className="mt-1 truncate text-xs text-muted-foreground" aria-live="polite">
          {isRefreshing
            ? t("home.syncingEpisodeProgress", "Syncing your episode progress...")
            : enrichment.isFetching && item.needsSeasonEnrichment
              ? t("home.loadingNextEpisode", "Loading next episode...")
              : nextEpisodeCode
                ? [nextEpisodeCode, display.nextEpisodeName].filter(Boolean).join(" · ")
                : t("home.upNext", "Up next")}
        </p>
        {display.nextEpisodeIsUpcoming && airDate ? (
          <p className="mt-1 flex items-center gap-1 text-xs text-primary">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {new Date(airDate).toLocaleDateString(i18n.language, { dateStyle: "medium", timeZone: "UTC" })}
          </p>
        ) : null}

        <div className="mt-auto pt-3">
          {display.progressPercent != null ? (
            <div className="flex items-center gap-2">
              <Progress value={display.progressPercent} aria-label={t("home.seriesProgress", "Series progress")} className="h-1.5 flex-1 bg-muted/70 [&>div]:bg-primary" />
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {display.watchedEpisodeCount} / {display.releasedEpisodeCount}
              </span>
            </div>
          ) : null}
          {hasNextEpisode ? (
            <Button
              type="button"
              size="sm"
              className="relative z-10 mt-3 min-h-10 w-full gap-1.5 rounded-xl text-xs font-semibold"
              disabled={isMarkingThisEpisode}
              aria-label={`${t("episodes.markWatched", "Mark Watched")}: ${display.title} ${nextEpisodeCode}`}
              onClick={() => {
                onMarkEpisode({
                  showId: display.showId,
                  seasonNumber: display.nextEpisodeSeasonNumber!,
                  episodeNumber: display.nextEpisodeNumber!,
                  episodeName: display.nextEpisodeName ?? undefined,
                  airDate: display.nextEpisodeAirDate ?? undefined,
                  showName: display.title,
                  posterPath: display.posterPath,
                });
              }}
            >
              {isMarkingThisEpisode ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {t("episodes.markWatched", "Mark Watched")}
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function ContinueWatching() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, isLoading, isRefreshing, error, refetch } = useContinueWatchingViewModel();
  const { markEpisodeWatched, markingEpisodeTarget, watchedEpisodes } = useWatchedEpisodes();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const [activePage, setActivePage] = useState(0);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [pageCount, setPageCount] = useState(1);

  const updateActiveIndex = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const cards = Array.from(container.children) as HTMLElement[];
    if (cards.length === 0) return;

    const nextHasOverflow = container.scrollWidth > container.clientWidth + 4;
    const nextPageCount = nextHasOverflow
      ? Math.max(1, Math.ceil(container.scrollWidth / container.clientWidth))
      : 1;
    let nearestCardIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;

    cards.forEach((card, index) => {
      const distance = Math.abs(card.offsetLeft - container.scrollLeft);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestCardIndex = index;
      }
    });

    setHasOverflow(nextHasOverflow);
    setPageCount(nextPageCount);
    setActivePage(
      nextHasOverflow && cards.length > 1
        ? Math.min(
            nextPageCount - 1,
            Math.round((nearestCardIndex / (cards.length - 1)) * (nextPageCount - 1)),
          )
        : 0,
    );
  }, []);

  const scheduleActiveIndexUpdate = useCallback(() => {
    if (scrollFrameRef.current !== null) return;
    scrollFrameRef.current = window.requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      updateActiveIndex();
    });
  }, [updateActiveIndex]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !data?.length) return;

    scheduleActiveIndexUpdate();

    const handleScroll = () => scheduleActiveIndexUpdate();
    const resizeObserver = new ResizeObserver(() => scheduleActiveIndexUpdate());

    container.addEventListener("scroll", handleScroll, { passive: true });
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener("scroll", handleScroll);
      resizeObserver.disconnect();
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
    };
  }, [data?.length, scheduleActiveIndexUpdate]);

  const scrollToCard = (index: number) => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const cards = Array.from(container.children) as HTMLElement[];
    if (cards.length === 0) return;

    const nextPageCount = Math.max(1, Math.ceil(container.scrollWidth / container.clientWidth));
    const targetChildIndex =
      nextPageCount <= 1 || cards.length <= 1
        ? 0
        : Math.round((index * (cards.length - 1)) / (nextPageCount - 1));

    cards[targetChildIndex]?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  };

  if (!user) return null;

  if (isLoading) {
    return <ContinueWatchingSkeleton />;
  }

  if (error instanceof Error) {
    return (
      <section className="relative overflow-hidden rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center shadow-sm">
        <h2 className="text-lg font-bold text-foreground">{safeT(t, "home.continueWatching", "Continue Watching")}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {safeT(
            t,
            "home.continueWatchingLoadError",
            "We couldn't load your episode progress right now.",
          )}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm" className="mt-4 gap-2 rounded-xl border-border/60 bg-background/50 text-xs"
          onClick={() => refetch()}
        >
          <RefreshCw className="h-4 w-4" />
          {t("common.retry", "Retry")}
        </Button>
      </section>
    );
  }

  if (!data || data.length === 0) {
    return (
      <section className="relative min-h-[280px] overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm backdrop-blur-sm md:min-h-[320px] md:p-6">
        <h2 className="heading-cinematic mb-5 text-xl font-semibold leading-tight md:text-2xl">{safeT(t, "home.continueWatching", "Continue Watching")}</h2>

        <div className="flex h-[220px] items-center justify-center rounded-2xl border border-border/60 bg-background/45 p-6 text-center">
          <div className="max-w-md space-y-3">
            <h3 className="text-lg font-semibold text-foreground">
              {t("home.continueWatchingEmptyTitle", "Nothing to continue yet")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t(
                "home.continueWatchingEmptyDesc",
                "Once you start a series, the next episode will appear here for fast access.",
              )}
            </p>
            <Button asChild className="mt-2">
              <Link to="/search">{t("home.findShowToStart", "Find a show to start")}</Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const readyToResumeCount = data.filter((item) =>
    // Les cartes pas encore chargées comptent si un épisode diffusé reste à voir.
    item.needsSeasonEnrichment
      ? item.releasedEpisodeCount != null
      : item.nextEpisodeSeasonNumber != null && item.nextEpisodeNumber != null && !item.nextEpisodeIsUpcoming,
  ).length;
  const upcomingEpisodeCount = data.filter(
    (item) => !item.needsSeasonEnrichment && item.nextEpisodeIsUpcoming,
  ).length;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm backdrop-blur-sm md:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="heading-cinematic text-xl font-semibold leading-tight md:text-2xl">{safeT(t, "home.continueWatching", "Continue Watching")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {[
              readyToResumeCount > 0
                ? t("home.readyToResume", { count: readyToResumeCount, defaultValue: "Ready to resume: {{count}}" })
                : null,
              upcomingEpisodeCount > 0
                ? t("home.upcomingEpisodeCount", { count: upcomingEpisodeCount, defaultValue: "Upcoming: {{count}}" })
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="relative min-h-9 rounded-xl border-border/60 bg-background/50 text-xs hover:border-primary/40 hover:bg-background/80 hover:text-primary">
          <Link to="/watched">{t("home.viewWatchingList", "View Watching List")}</Link>
        </Button>
      </div>

      <div
        ref={scrollContainerRef}
        className="hide-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-4 overscroll-x-contain [scrollbar-width:none]"
      >
        {data.map((item) => (
          <ContinueWatchingCard
            key={item.showId}
            item={item}
            watchedEpisodes={watchedEpisodes}
            markingEpisodeTarget={markingEpisodeTarget}
            isRefreshing={isRefreshing}
            onMarkEpisode={markEpisodeWatched}
          />
        ))}
      </div>

      {hasOverflow && pageCount > 1 ? (
        pageCount > 7 ? (
          <p className="mt-2 text-center text-xs font-medium text-muted-foreground" aria-live="polite">
            {activePage + 1} / {pageCount}
          </p>
        ) : (
          <PaginationDots className="mt-2 justify-center gap-1">
            {Array.from({ length: pageCount }).map((_, index) => (
              <PaginationDotButton
                key={`continue-watching-page-${index}`}
                onClick={() => scrollToCard(index)}
                active={index === activePage}
                aria-label={t("home.goToContinueWatchingItem", {
                  index: index + 1,
                  defaultValue: "Go to continue watching item {{index}}",
                })}
              />
            ))}
          </PaginationDots>
        )
      ) : null}
    </section>
  );
}
