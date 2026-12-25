import { useEffect, useState } from "react";
import { Info, Compass, Flame, Layers, Sparkles, Trophy, Tv, Film, Star, ChevronRight, TrendingUp, Clock, Popcorn } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import SEO from "@/components/SEO";
import { MediaSection } from "@/components/MediaSection";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  buildCanonicalUrl,
  buildMediaPath,
  toBreadcrumbJsonLd,
} from "@/lib/seo";
import {
  getAiringTodayTV,
  getNowPlayingMovies,
  getPopularMovies,
  getPopularTV,
  getTopRatedMovies,
  getTopRatedTV,
  getTrending,
  getUpcomingMovies,
  getOnTheAirTV,
  getBackdropUrl,
  getImageUrl,
} from "@/services/tmdb";
import { useContentPolicy } from "@/contexts/content-policy-context";
import type { Media } from "@/types/media";

// ── Mood filter definitions with correct genre IDs ──────────────────────────
const MOODS = [
  { label: "Funny",        genre: 35,    sort: "popularity.desc" },
  { label: "Scary",        genre: 27,    sort: "vote_average.desc" },
  { label: "Mind-bending", genre: 878,   sort: "vote_average.desc" },
  { label: "Romantic",     genre: 10749, sort: "popularity.desc" },
  { label: "Action",       genre: 28,    sort: "popularity.desc" },
  { label: "Emotional",    genre: 18,    sort: "vote_average.desc" },
  { label: "Family",       genre: 10751, sort: "popularity.desc" },
  { label: "Mystery",      genre: 9648,  sort: "vote_average.desc" },
  { label: "Drama",        genre: 18,    sort: "popularity.desc" },
  { label: "Sci-Fi",       genre: 878,   sort: "popularity.desc" },
];

// ── Spotlight auto-cycle hero ────────────────────────────────────────────────
function SpotlightHeroSkeleton() {
  const { t } = useTranslation();
  return (
    <section
      aria-busy="true"
      aria-label={t("common.loading")}
      className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-card/45 shadow-2xl"
      style={{ minHeight: "clamp(370px, 52vh, 560px)" }}
    >
      <div className="absolute inset-0 skeleton-shimmer" />
      <div className="relative z-10 flex min-h-[clamp(370px,52vh,560px)] flex-col justify-end p-6 sm:p-8 lg:p-10">
        <div className="max-w-2xl space-y-4">
          <div className="h-6 w-32 rounded-full skeleton-shimmer" />
          <div className="h-10 w-3/4 rounded-md skeleton-shimmer sm:h-12" />
          <div className="h-4 w-full rounded-md skeleton-shimmer" />
          <div className="h-4 w-4/5 rounded-md skeleton-shimmer" />
          <div className="h-11 w-40 rounded-lg skeleton-shimmer" />
        </div>
      </div>
    </section>
  );
}

function SpotlightHero({ items, view }: { items: Media[]; view: string }) {
  const [active, setActive] = useState(0);
  const [fading, setFading] = useState(false);
  const { t } = useTranslation();

  const cycle = (next: number) => {
    setFading(true);
    setTimeout(() => { setActive(next); setFading(false); }, 350);
  };

  // Preserve the initial LCP candidate. Spotlight changes remain available through
  // the pagination controls and poster strip, without an automatic late repaint.

  if (!items.length) return null;
  const item = items[Math.min(active, items.length - 1)];
  const href = buildMediaPath(item.media_type === "tv" ? "tv" : "movie", item.id, item.title || item.name || "");
  const releaseYear = (item.release_date || item.first_air_date)?.slice(0, 4);

  return (
    <section
      aria-label={t("discover.featuredTitle")}
      className="discover-spotlight relative isolate overflow-hidden rounded-2xl border border-white/10 shadow-2xl"
      style={{ minHeight: "clamp(370px, 52vh, 560px)" }}
    >
      {/* Backdrop */}
      <div className={cn("absolute inset-0 transition-opacity duration-500", fading ? "opacity-0" : "opacity-100")}>
        {item.backdrop_path ? (
          <picture>
            <source media="(max-width: 767px)" srcSet={getBackdropUrl(item.backdrop_path, "w780") || ""} />
            <img
              src={getBackdropUrl(item.backdrop_path, "w1280") || ""}
              alt=""
              aria-hidden="true"
              loading="eager"
              fetchPriority="high"
              className="h-full w-full object-cover object-center scale-[1.015]"
              style={{ transitionDuration: "8000ms" }}
            />
          </picture>
        ) : (
          <div className="h-full w-full bg-[linear-gradient(135deg,hsl(var(--card)),hsl(var(--background)))]" />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,9,13,0.94)_0%,rgba(8,9,13,0.72)_44%,rgba(8,9,13,0.16)_78%,rgba(8,9,13,0.08)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(8,9,13,0.94)_0%,rgba(8,9,13,0.12)_58%,rgba(8,9,13,0.2)_100%)]" />
      </div>

      {/* Content */}
      <div className={cn("relative z-10 flex h-full flex-col justify-end p-6 sm:p-8 lg:p-10 transition-all duration-500", fading ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100")} style={{ minHeight: "clamp(370px, 52vh, 560px)" }}>
        <div className="max-w-2xl space-y-4">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border border-primary/25 bg-primary/90 px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-primary-foreground shadow-sm">
              {view === "week" ? t("discover.weekSpotlight") : view === "new" ? t("discover.newSpotlight") : t("discover.todaySpotlight")}
            </Badge>
            <Badge variant="outline" className="border-white/20 bg-black/35 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-white/80 backdrop-blur-sm">
              {item.media_type === "tv" ? t("common.tvShow") : t("common.movie")}
            </Badge>
          </div>

          {/* Title */}
          <p className="max-w-xl text-3xl font-semibold leading-[1.04] tracking-[-0.04em] text-white drop-shadow-lg sm:text-4xl lg:text-5xl">
            {item.title || item.name}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-white/75">
            {releaseYear && <span>{releaseYear}</span>}
            {releaseYear && item.vote_average > 0 && <span className="h-1 w-1 rounded-full bg-white/35" aria-hidden="true" />}
            {item.vote_average > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                {item.vote_average.toFixed(1)}
              </span>
            )}
          </div>

          {/* Overview */}
          {item.overview && (
            <p className="max-w-xl text-sm leading-6 text-white/70 line-clamp-2 md:text-base md:leading-7 md:line-clamp-3">
              {item.overview}
            </p>
          )}

          {/* CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg" className="gap-2 bg-white font-semibold text-black shadow-lg hover:bg-white/90">
              <Link to={href}><Info className="w-4 h-4" />{t("common.details")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="gap-2 border-white/20 bg-black/20 font-medium text-white hover:bg-white/15 backdrop-blur-sm">
              <Link to="/search">
                <Compass className="w-4 h-4" />{t("discover.exploreAll")}
              </Link>
            </Button>
          </div>
        </div>

        {/* Pagination dots */}
        {items.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-1.5 sm:mt-2 xl:hidden">
            {items.slice(0, 5).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => cycle(i)}
                className="flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label={t("discover.goToSlide", { number: i + 1 })}
              >
                <span
                  aria-hidden="true"
                  className={cn("h-1.5 rounded-full transition-all duration-300", i === active ? "w-6 bg-white" : "w-1.5 bg-white/35")}
                />
              </button>
            ))}
          </div>
        )}

        {/* Poster strip — thumbnails of other items */}
        <div className="absolute right-5 top-5 hidden flex-col gap-2 xl:flex">
          {items.slice(0, 5).map((it, i) => (
            <button
              key={it.id}
              onClick={() => cycle(i)}
              className={cn("h-16 w-11 shrink-0 overflow-hidden rounded-lg border transition-[border-color,opacity,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", i === active ? "border-white opacity-100 shadow-lg" : "border-white/20 opacity-55 hover:border-white/50 hover:opacity-90")}
              aria-pressed={i === active}
              aria-label={it.title || it.name}
            >
              {it.poster_path ? (
                <img src={getImageUrl(it.poster_path, "w185") || ""} alt={it.title || it.name || ""} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-muted" />
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Category quick-nav cards ─────────────────────────────────────────────────

const STREAMING_PROVIDERS = [
  { id: "8", label: "Netflix", border: "border-red-500/25 hover:border-red-500/50 hover:bg-red-500/10", text: "text-red-400" },
  { id: "9", label: "Amazon Prime", border: "border-blue-500/25 hover:border-blue-500/50 hover:bg-blue-500/10", text: "text-blue-400" },
  { id: "337", label: "Disney+", border: "border-sky-500/25 hover:border-sky-500/50 hover:bg-sky-500/10", text: "text-sky-300" },
  { id: "1899", label: "Max", border: "border-purple-500/25 hover:border-purple-500/50 hover:bg-purple-500/10", text: "text-purple-300" },
  { id: "350", label: "Apple TV+", border: "border-neutral-500/25 hover:border-neutral-400/50 hover:bg-neutral-500/10", text: "text-neutral-200" },
  { id: "15", label: "Hulu", border: "border-emerald-500/25 hover:border-emerald-500/50 hover:bg-emerald-500/10", text: "text-emerald-400" },
  { id: "531", label: "Paramount+", border: "border-indigo-500/25 hover:border-indigo-500/50 hover:bg-indigo-500/10", text: "text-indigo-400" },
  { id: "387", label: "Peacock", border: "border-amber-500/25 hover:border-amber-500/50 hover:bg-amber-500/10", text: "text-amber-400" },
];

const CATEGORIES = [
  { icon: Flame,     label: "Trending",     to: "/trending",              color: "text-orange-400", bg: "from-orange-500/15 to-orange-600/5",  border: "border-orange-500/20" },
  { icon: Film,      label: "Movies",       to: "/search?type=movie",     color: "text-blue-400",   bg: "from-blue-500/15 to-blue-600/5",      border: "border-blue-500/20" },
  { icon: Tv,        label: "TV Shows",     to: "/search?type=tv",        color: "text-violet-400", bg: "from-violet-500/15 to-violet-600/5",  border: "border-violet-500/20" },
  { icon: Trophy,    label: "Top Rated",    to: "/search?sort=vote_average.desc", color: "text-yellow-400", bg: "from-yellow-500/15 to-yellow-600/5", border: "border-yellow-500/20" },
  { icon: TrendingUp,label: "New Releases", to: "/search?sort=release_date.desc", color: "text-green-400",  bg: "from-green-500/15 to-green-600/5",  border: "border-green-500/20" },
  { icon: Layers,    label: "Genres",       to: "/genres",                color: "text-pink-400",   bg: "from-pink-500/15 to-pink-600/5",      border: "border-pink-500/20" },
  { icon: Sparkles,  label: "By Decade",    to: "/decades",               color: "text-cyan-400",   bg: "from-cyan-500/15 to-cyan-600/5",      border: "border-cyan-500/20" },
  { icon: Popcorn,   label: "Award Winners",to: "/awards",                color: "text-amber-400",  bg: "from-amber-500/15 to-amber-600/5",    border: "border-amber-500/20" },
];

// ─────────────────────────────────────────────────────────────────────────────
export default function Discover() {
  const { t, i18n } = useTranslation();
  const { strictFiltering, moderateFiltering } = useContentPolicy();
  const includeAdult = !(strictFiltering || moderateFiltering);
  const language = i18n.language;
  const [activeMood, setActiveMood] = useState<number | null>(null);
  const [moodPickerOpen, setMoodPickerOpen] = useState(false);
  const [deferredDiscoveryReady, setDeferredDiscoveryReady] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: "today" | "week" | "for-you" | "new" = 
    tabParam === "week" || tabParam === "for-you" || tabParam === "new" ? tabParam : "today";

  const handleTabChange = (nextTab: "today" | "week" | "for-you" | "new") => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextTab === "today") {
        next.delete("tab");
      } else {
        next.set("tab", nextTab);
      }
      return next;
    }, { replace: true });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setDeferredDiscoveryReady(true), 800);
    return () => window.clearTimeout(timer);
  }, []);

  const { data: trendingNow, isLoading: trendingNowLoading, error: trendingNowError, refetch: retryTrendingNow } = useQuery({
    queryKey: ["discover", "trending-day", language, includeAdult],
    queryFn: () => getTrending("all", "day", language, 1, includeAdult),
  });

  const { data: trendingWeek, isLoading: trendingWeekLoading, error: trendingWeekError, refetch: retryTrendingWeek } = useQuery({
    queryKey: ["discover", "trending-week", language, includeAdult],
    queryFn: () => getTrending("all", "week", language, 1, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const { data: popularMovies, isLoading: popularMoviesLoading, error: popularMoviesError, refetch: retryPopularMovies } = useQuery({
    queryKey: ["discover", "popular-movies", language, includeAdult],
    queryFn: () => getPopularMovies(1, language, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const { data: popularTV, isLoading: popularTVLoading, error: popularTVError, refetch: retryPopularTV } = useQuery({
    queryKey: ["discover", "popular-tv", language, includeAdult],
    queryFn: () => getPopularTV(1, language, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const { data: topRatedMovies, isLoading: topRatedMoviesLoading, error: topRatedMoviesError, refetch: retryTopRatedMovies } = useQuery({
    queryKey: ["discover", "top-rated-movies", language, includeAdult],
    queryFn: () => getTopRatedMovies(1, language, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const { data: topRatedTV, isLoading: topRatedTVLoading, error: topRatedTVError, refetch: retryTopRatedTV } = useQuery({
    queryKey: ["discover", "top-rated-tv", language, includeAdult],
    queryFn: () => getTopRatedTV(1, language, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const { data: nowPlayingMovies, isLoading: nowPlayingMoviesLoading, error: nowPlayingMoviesError, refetch: retryNowPlayingMovies } = useQuery({
    queryKey: ["discover", "now-playing", language, includeAdult],
    queryFn: () => getNowPlayingMovies(1, language, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const { data: upcomingMovies, isLoading: upcomingMoviesLoading, error: upcomingMoviesError, refetch: retryUpcomingMovies } = useQuery({
    queryKey: ["discover", "upcoming", language, includeAdult],
    queryFn: () => getUpcomingMovies(1, language, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const { data: airingTodayTV, isLoading: airingTodayTVLoading, error: airingTodayTVError, refetch: retryAiringTodayTV } = useQuery({
    queryKey: ["discover", "airing-today", language, includeAdult],
    queryFn: () => getAiringTodayTV(1, language, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const { data: onTheAirTV, isLoading: onTheAirTVLoading, error: onTheAirTVError, refetch: retryOnTheAirTV } = useQuery({
    queryKey: ["discover", "on-the-air", language, includeAdult],
    queryFn: () => getOnTheAirTV(1, language, includeAdult),
    enabled: deferredDiscoveryReady,
  });

  const spotlightItems = (activeTab === "week" ? trendingWeek?.results : activeTab === "new" ? nowPlayingMovies?.results : trendingNow?.results)?.slice(0, 5) ?? [];
  const spotlightLoading = activeTab === "week" ? trendingWeekLoading : activeTab === "new" ? nowPlayingMoviesLoading : trendingNowLoading;
  const spotlightError = activeTab === "week" ? trendingWeekError : activeTab === "new" ? nowPlayingMoviesError : trendingNowError;
  const retrySpotlight = activeTab === "week" ? retryTrendingWeek : activeTab === "new" ? retryNowPlayingMovies : retryTrendingNow;

  return (
    <div className="ct-page-shell min-h-screen">
      <SEO
        title={t("discover.seoTitle", "Discover Movies and TV | CineTrekker")}
        description={t("discover.seoDescription", "Discover trending movies, streaming-ready picks, and acclaimed titles in CineTrekker.")}
        canonical={buildCanonicalUrl("/discover")}
        jsonLd={[toBreadcrumbJsonLd([{ name: t("nav.home", "Home"), path: "/" }, { name: t("nav.discover", "Discover"), path: "/discover" }])]}
      />

      <div className="page-container space-y-9 pb-24 pt-20 md:pb-12">

        {/* ── Page header & Discovery tabs ── */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="ct-kicker mb-2">{t("discover.curated")}</p>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                <Compass className="h-5 w-5" />
              </span>
              {t("discover.heading")}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div role="tablist" aria-label={t("discover.views")} className="inline-flex rounded-xl border border-border/60 bg-card/60 p-1 backdrop-blur-sm shadow-sm">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "today"}
                onClick={() => handleTabChange("today")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                  activeTab === "today"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t("discover.today")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "week"}
                onClick={() => handleTabChange("week")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                  activeTab === "week"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t("discover.week")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "for-you"}
                onClick={() => handleTabChange("for-you")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                  activeTab === "for-you"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t("discover.forYou")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "new"}
                onClick={() => handleTabChange("new")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                  activeTab === "new"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t("discover.new")}
              </button>
            </div>
            <Button asChild variant="outline" className="hidden gap-2 sm:flex">
              <Link to="/search"><Sparkles className="w-4 h-4" />{t("common.search")}</Link>
            </Button>
          </div>
        </div>

        {/* ── Spotlight Hero ── */}
        <div
          aria-busy={spotlightLoading || undefined}
          style={{ minHeight: "clamp(370px, 52vh, 560px)" }}
        >
          {spotlightItems.length > 0 ? <SpotlightHero items={spotlightItems} view={activeTab} /> : spotlightLoading ? <SpotlightHeroSkeleton /> : (
            <div className="flex min-h-[370px] flex-col items-center justify-center gap-3 rounded-2xl border border-border/60 bg-card p-6 text-center">
              <p role="status" className="text-muted-foreground">{spotlightError ? t("common.loadFailed", "The spotlight could not be loaded.") : t("discover.spotlightEmpty", "No spotlight titles are available right now.")}</p>
              {spotlightError && <Button variant="outline" onClick={() => void retrySpotlight()}>{t("common.retry", "Retry")}</Button>}
            </div>
          )}
        </div>

        {/* ── Compact discovery controls ── */}
        <section className="ct-toolbar flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4" aria-label={t("discover.controls")}>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="shrink-0">
              <p className="ct-kicker">{t("discover.browse")}</p>
              <p className="hidden text-xs text-muted-foreground sm:block">{t("discover.startCategory")}</p>
            </div>
            <div className="hide-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0" aria-label={t("discover.categories")}>
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.to}
                    to={cat.to}
                    className={cn(
                      "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border bg-card/35 px-3 text-xs font-semibold text-foreground/75 transition-colors duration-200 hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
                      cat.border,
                    )}
                  >
                    <Icon className={cn("h-4 w-4", cat.color)} />
                    {t("discoverCategory." + cat.label, cat.label)}
                  </Link>
                );
              })}
            </div>
          </div>
          <Button
            type="button"
            variant={moodPickerOpen || activeMood !== null ? "secondary" : "outline"}
            size="sm"
            className="shrink-0 gap-2 sm:self-auto"
            aria-expanded={moodPickerOpen || activeMood !== null}
            aria-controls="discover-mood-picker"
            onClick={() => setMoodPickerOpen((current) => !current)}
          >
            <Sparkles className="h-4 w-4" />
            {t("discover.moodPicks")}
          </Button>
        </section>

        
        {/* ── Streaming Providers Rail ── */}
        <details className="rounded-lg border border-border/60 px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold">{t("discover.providers", "Streaming services")}</summary>
        <section className="mt-3" aria-label={t("discover.providers")}>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Tv className="h-4 w-4 text-primary" />
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("discover.streamOn", "Stream On Your Services")}
              </p>
            </div>
            <div className="hide-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0" aria-label={t("discover.providers")}>
              {STREAMING_PROVIDERS.map((provider) => (
                <Link
                  key={provider.id}
                  to={`/search?streaming=${provider.id}`}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border bg-card/40 px-3 text-xs font-medium transition-all duration-200",
                    provider.border,
                    provider.text
                  )}
                >
                  <Tv className="h-3 w-3" />
                  {provider.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
        </details>

        {/* ── Mood / Vibe filter ── */}
        {(moodPickerOpen || activeMood !== null) && (
          <section id="discover-mood-picker" className="ct-panel p-5 sm:p-6" aria-label={t("discover.moodPicks")}>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">{t("discover.moodQuestion")}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">{t("discover.moodDescription")}</p>
              </div>
              {activeMood !== null && (
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={() => setActiveMood(null)}>
                  Clear ×
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {MOODS.map((mood, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (activeMood === i) {
                      setActiveMood(null);
                      return;
                    }
                    setActiveMood(i);
                    setMoodPickerOpen(true);
                  }}
                  aria-pressed={activeMood === i}
                  className={cn(
                    "min-h-11 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors duration-150",
                    activeMood === i
                      ? "border-primary/40 bg-primary/10 text-primary shadow-sm"
                      : "border-border/60 bg-card/40 text-muted-foreground hover:border-border hover:bg-card hover:text-foreground",
                  )}
                >
                  {t("discoverMood." + mood.label, mood.label)}
                </button>
              ))}
            </div>

            {activeMood !== null && (
              <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-5">
                <p className="text-sm text-muted-foreground">
                  {t("discover.showingMood", { mood: t("discoverMood." + MOODS[activeMood].label, MOODS[activeMood].label) })}
                </p>
                <Button asChild size="sm" className="gap-1.5 rounded-xl">
                  <Link to={`/search?genre=${MOODS[activeMood].genre}&sort=${MOODS[activeMood].sort}`}>
                    {t("discover.allResults")} <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            )}
          </section>
        )}

        {/* ── For You Recommendations Highlight ── */}
        {activeTab === "for-you" && (
          <section className="ct-panel p-6 sm:p-7 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-card to-card motion-safe:animate-fade-in" aria-label={t("discover.personalized")}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-3">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t("discover.tasteEngine")}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  {t("discover.personalized")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                  {t("discover.personalizedDescription")}
                </p>
              </div>
              <Button asChild size="lg" className="rounded-xl font-semibold gap-2 shrink-0 shadow-sm">
                <Link to="/recommendations">
                  {t("discover.launchRecs")} <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </section>
        )}

        {/* ── Trending Today ── */}
        {(activeTab === "today" || activeTab === "for-you") && (
          <MediaSection
            title={t("discover.trendingToday")}
            icon={Flame}
            items={trendingNow?.results || []}
            loading={trendingNowLoading}
            error={trendingNowError}
            onRetry={() => void retryTrendingNow()}
            showMoreLink="/trending"
            emptyMessage={t("common.noTitlesAvailable")}
          />
        )}

        {deferredDiscoveryReady ? (
          <>
            {/* ── Trending This Week ── */}
            {activeTab === "week" && (
              <MediaSection
                title={t("discover.trendingWeek")}
                icon={TrendingUp}
                items={trendingWeek?.results || []}
                loading={trendingWeekLoading}
                error={trendingWeekError}
                onRetry={() => void retryTrendingWeek()}
                showMoreLink="/trending"
                emptyMessage={t("common.noTitlesAvailable")}
              />
            )}

            {/* ── Now Playing in Cinemas ── */}
            {activeTab === "new" && (
              <MediaSection
                title={t("discover.nowPlaying")}
                icon={Film}
                items={nowPlayingMovies?.results || []}
                loading={nowPlayingMoviesLoading}
                error={nowPlayingMoviesError}
                onRetry={() => void retryNowPlayingMovies()}
                showMoreLink="/search?type=movie&sort=release_date.desc"
                emptyMessage={t("common.noTitlesAvailable")}
              />
            )}

            {/* ── Upcoming Movies ── */}
            {activeTab === "new" && (
              <MediaSection
                title={t("discover.comingSoon")}
                icon={Clock}
                items={upcomingMovies?.results || []}
                loading={upcomingMoviesLoading}
                error={upcomingMoviesError}
                onRetry={() => void retryUpcomingMovies()}
                showMoreLink="/search?type=movie&sort=release_date.asc"
                emptyMessage={t("common.noTitlesAvailable")}
              />
            )}

            {/* ── Airing on TV Today ── */}
            {(activeTab === "today" || activeTab === "new") && (
              <MediaSection
                title={t("discover.airingToday")}
                icon={Tv}
                items={airingTodayTV?.results || []}
                loading={airingTodayTVLoading}
                error={airingTodayTVError}
                onRetry={() => void retryAiringTodayTV()}
                showMoreLink="/search?type=tv"
                emptyMessage={t("common.noTitlesAvailable")}
              />
            )}

            {/* ── Currently Airing TV ── */}
            {(activeTab === "week" || activeTab === "new") && (
              <MediaSection
                title={t("discover.currentlyAiring")}
                icon={Tv}
                items={onTheAirTV?.results || []}
                loading={onTheAirTVLoading}
                error={onTheAirTVError}
                onRetry={() => void retryOnTheAirTV()}
                showMoreLink="/search?type=tv"
                emptyMessage={t("common.noTitlesAvailable")}
              />
            )}

            {/* ── Top Rated Movies ── */}
            {(activeTab === "today" || activeTab === "week") && (
              <MediaSection
                title={t("discover.topMovies")}
                icon={Star}
                items={topRatedMovies?.results || []}
                loading={topRatedMoviesLoading}
                error={topRatedMoviesError}
                onRetry={() => void retryTopRatedMovies()}
                showMoreLink="/search?type=movie&sort=vote_average.desc"
                emptyMessage={t("common.noTitlesAvailable")}
              />
            )}

        {/* ── Top Rated TV ── */}
        <MediaSection
          title={t("discover.topTV")}
          icon={Star}
          items={topRatedTV?.results || []}
          loading={topRatedTVLoading}
          error={topRatedTVError}
          onRetry={() => void retryTopRatedTV()}
          showMoreLink="/search?type=tv&sort=vote_average.desc"
          emptyMessage={t("common.noTitlesAvailable")}
        />

        {/* ── Popular Movies ── */}
        <MediaSection
          title={t("discover.popularMovies")}
          icon={Film}
          items={popularMovies?.results || []}
          loading={popularMoviesLoading}
          error={popularMoviesError}
          onRetry={() => void retryPopularMovies()}
          showMoreLink="/search?type=movie"
          emptyMessage={t("common.noTitlesAvailable")}
        />

        {/* ── Popular TV ── */}
        <MediaSection
          title={t("discover.popularTV")}
          icon={Tv}
          items={popularTV?.results || []}
          loading={popularTVLoading}
          error={popularTVError}
          onRetry={() => void retryPopularTV()}
          showMoreLink="/search?type=tv"
          emptyMessage={t("common.noTitlesAvailable")}
        />
          </>
        ) : (
          <div className="flex min-h-24 items-center justify-center rounded-2xl border border-border/50 bg-card/35 px-4 text-sm text-muted-foreground" aria-live="polite">
            {t("discover.preparingPicks", "Preparing more fresh picks…")}
          </div>
        )}

      </div>
    </div>
  );
}
