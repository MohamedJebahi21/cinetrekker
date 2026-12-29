import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Film, type LucideIcon } from "lucide-react";
import { Media } from "@/types/media";
import { MediaCard, MediaCardSkeleton } from "@/components/MediaCard";
import { useMediaEngagement } from "@/hooks/useMediaEngagement";
import { Button } from "@/components/ui/button";
import { useLoadingTimeout } from "@/hooks/useLoadingTimeout";
import { AsyncSectionMessage } from "@/components/AsyncSectionMessage";
import {
  PaginationDotButton,
  PaginationDots,
} from "@/components/ui/pagination-dots";

type ScrollState = {
  canScrollLeft: boolean;
  canScrollRight: boolean;
  activePage: number;
  pageCount: number;
};

interface MediaCarouselProps {
  title: string;
  description?: string;
  items: Media[];
  loading?: boolean;
  showMoreLink?: string;
  showMoreLabel?: string;
  emptyMessage?: string;
  showManualNav?: boolean;
  error?: unknown;
  onRetry?: () => void;
  icon?: LucideIcon;
}

const DEFAULT_SCROLL_STATE: ScrollState = {
  canScrollLeft: false,
  canScrollRight: true,
  activePage: 0,
  pageCount: 1,
};

function toTitleCaseLabel(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function areScrollStatesEqual(a: ScrollState, b: ScrollState): boolean {
  return (
    a.canScrollLeft === b.canScrollLeft &&
    a.canScrollRight === b.canScrollRight &&
    a.activePage === b.activePage &&
    a.pageCount === b.pageCount
  );
}

function getScrollState(container: HTMLDivElement, itemCount: number): ScrollState {
  const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
  const hasScrollableWidth = maxScrollLeft > 0;
  const pageCount = hasScrollableWidth
    ? Math.max(1, Math.round(maxScrollLeft / container.clientWidth) + 1)
    : 1;

  const activePage = hasScrollableWidth && pageCount > 1
    ? Math.min(
        pageCount - 1,
        Math.max(
          0,
          Math.round((container.scrollLeft / maxScrollLeft) * (pageCount - 1)),
        ),
      )
    : 0;

  return {
    canScrollLeft: hasScrollableWidth && container.scrollLeft > 10,
    canScrollRight: hasScrollableWidth && container.scrollLeft < maxScrollLeft - 10,
    activePage,
    pageCount,
  };
}

function getPreferredScrollBehavior(): ScrollBehavior {
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return "auto";
  }

  return "smooth";
}

export function MediaCarouselEnhanced({
  title,
  description,
  items,
  loading = false,
  showMoreLink,
  showMoreLabel,
  emptyMessage,
  showManualNav = true,
  error = null,
  onRetry,
  icon: TitleIcon,
}: MediaCarouselProps) {
  const engagementQuery = useMediaEngagement(
    items.map((item) => ({
      id: item.id,
      media_type: item.media_type || "movie",
    }))
  );

  const engagementMap = new Map<string, { comment_count: number; tracking_count: number }>();
  if (engagementQuery.data) {
    engagementQuery.data.forEach((eng) => {
      engagementMap.set(`${eng.media_type}-${eng.media_id}`, {
        comment_count: eng.comment_count,
        tracking_count: eng.tracking_count,
      });
    });
  }
  const { t } = useTranslation();
  const descriptionId = useId();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollCheckFrameRef = useRef<number | null>(null);

  const [scrollState, setScrollState] = useState<ScrollState>(DEFAULT_SCROLL_STATE);
  const loadingTimedOut = useLoadingTimeout(loading, 12_000);

  const syncScrollState = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const nextState = getScrollState(container, items.length);
    setScrollState((prev) => (areScrollStatesEqual(prev, nextState) ? prev : nextState));
  }, [items.length]);

  const scheduleScrollSync = useCallback(() => {
    if (scrollCheckFrameRef.current !== null) return;

    scrollCheckFrameRef.current = window.requestAnimationFrame(() => {
      scrollCheckFrameRef.current = null;
      syncScrollState();
    });
  }, [syncScrollState]);

  useEffect(() => {
    syncScrollState();

    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => scheduleScrollSync();
    const handleResize = () => scheduleScrollSync();

    container.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);

    const resizeObserver = new ResizeObserver(() => scheduleScrollSync());
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();

      if (scrollCheckFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollCheckFrameRef.current);
        scrollCheckFrameRef.current = null;
      }
    };
  }, [scheduleScrollSync, syncScrollState]);

  const handleManualScroll = useCallback((direction: "left" | "right") => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const scrollDistance = Math.floor(container.clientWidth * 0.85);
    container.scrollBy({
      left: direction === "left" ? -scrollDistance : scrollDistance,
      behavior: getPreferredScrollBehavior(),
    });
  }, []);

  const scrollToPage = useCallback((index: number) => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
    if (maxScrollLeft <= 0) return;

    const pageCount = Math.max(1, Math.round(maxScrollLeft / container.clientWidth) + 1);
    const clampedIndex = Math.max(0, Math.min(pageCount - 1, index));
    const targetLeft =
      pageCount <= 1 ? 0 : (clampedIndex / (pageCount - 1)) * maxScrollLeft;

    container.scrollTo({
      left: targetLeft,
      behavior: getPreferredScrollBehavior(),
    });
  }, []);

  const headingText =
    typeof title === "string" ? toTitleCaseLabel(title) : title;
  const seeAllText = toTitleCaseLabel(showMoreLabel || t("common.seeAll"));
  const emptyText = emptyMessage || t("common.noResults", "No titles found right now.");
  const previousText = t("common.previous")
    ? toTitleCaseLabel(t("common.previous"))
    : "Previous";
  const nextText = t("common.next") ? toTitleCaseLabel(t("common.next")) : "Next";

  if (!loading && !error && !loadingTimedOut && items.length === 0) return null;

  return (
    <section
      className="animate-fade-in group/carousel"
      aria-label={headingText}
      aria-describedby={description ? descriptionId : undefined}
    >
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-xl font-bold text-foreground md:text-2xl">
            {TitleIcon ? <TitleIcon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" /> : null}
            {headingText}
          </h2>
          {description ? (
            <p id={descriptionId} className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>

        {showMoreLink ? (
          <Link to={showMoreLink}>
            <Button variant="ghost" size="sm" className="min-h-11 w-full gap-1 sm:min-h-0 sm:w-auto">
              {seeAllText}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        ) : null}
      </div>

      {(error || loadingTimedOut) && items.length === 0 ? (
        <AsyncSectionMessage
          title={t("common.error", "An error occurred")}
          description={t("search.loadError", "We couldn't load these titles. Try again.")}
          onRetry={onRetry}
        />
      ) : loading ? (
        <div aria-busy="true" aria-label={t("common.loadingSection", "Loading titles")} role="status">
          <div className="hide-scrollbar flex gap-3 overflow-hidden px-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))]">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="w-[calc(50vw-1.5rem)] flex-shrink-0 sm:min-w-[180px] md:min-w-[200px] lg:min-w-[220px] xl:min-w-[240px]"
              >
                <MediaCardSkeleton />
              </div>
            ))}
          </div>

        </div>
      ) : items.length > 0 ? (
        <div className="group/scroll relative pb-8">
          {showManualNav ? (
            <>
              <button
                type="button"
                onClick={() => handleManualScroll("left")}
                disabled={!scrollState.canScrollLeft}
                className="absolute left-2 top-[40%] z-10 inline-flex min-h-[48px] min-w-[48px] -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/90 backdrop-blur-sm transition-all duration-200 hover:bg-background disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:left-3 md:opacity-0 md:group-hover/scroll:opacity-100 md:focus-visible:opacity-100"
                aria-label={previousText}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => handleManualScroll("right")}
                disabled={!scrollState.canScrollRight}
                className="absolute right-2 top-[40%] z-10 inline-flex min-h-[48px] min-w-[48px] -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/90 backdrop-blur-sm transition-all duration-200 hover:bg-background disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:right-3 md:opacity-0 md:group-hover/scroll:opacity-100 md:focus-visible:opacity-100"
                aria-label={nextText}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          ) : null}

          <div
            ref={scrollContainerRef}
            className="hide-scrollbar flex snap-x snap-proximity gap-3 overflow-x-auto pb-2 overscroll-x-contain px-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] [scrollbar-width:none]"
          >
            {items.map((item) => (
              <div
                key={`${item.id}-${item.media_type || "unknown"}`}
                className="w-[calc(50vw-1.5rem)] flex-shrink-0 snap-start [content-visibility:auto] [contain-intrinsic-size:auto_220px_420px] sm:w-[180px] md:w-[200px] lg:w-[220px] xl:w-[240px]"
              >
                <MediaCard
                  media={item}
                  interactionMode="rail"
                  engagement={engagementMap.get(`${item.media_type || 'movie'}-${item.id}`)}
                />
              </div>
            ))}
          </div>

          {scrollState.canScrollRight ? (
            <div aria-hidden="true" className="pointer-events-none absolute bottom-8 right-3 flex items-center gap-0.5 rounded-full border border-border/60 bg-background/85 px-2 py-1 text-[10px] font-semibold text-muted-foreground shadow-sm backdrop-blur-sm md:hidden">
              <span>Swipe</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </div>
          ) : null}

          {scrollState.pageCount > 1 ? (
            <div className="mt-4 flex justify-center">
              <PaginationDots>
                {Array.from({ length: scrollState.pageCount }).map((_, index) => (
                  <PaginationDotButton
                    key={`${title}-page-${index}`}
                    onClick={() => scrollToPage(index)}
                    active={index === scrollState.activePage}
                    aria-label={`Go to carousel page ${index + 1}`}
                    aria-pressed={index === scrollState.activePage}
                  />
                ))}
              </PaginationDots>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center justify-center">
          <div className="mx-4 flex max-w-md flex-col items-center rounded-[2rem] border border-border/60 bg-card/45 px-6 py-10 text-center shadow-[0_18px_60px_hsl(var(--background)/0.22)] backdrop-blur-sm">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary">
              <Film className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              {t("common.noTitlesAvailable", "No titles available")}
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{emptyText}</p>
            {showMoreLink ? (
              <Button asChild variant="outline" size="sm" className="mt-5 rounded-xl">
                <Link to={showMoreLink}>{seeAllText}</Link>
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}

export default MediaCarouselEnhanced;
