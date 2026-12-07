import type { ReactNode, RefObject } from "react";
import { motion, type Variants } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Image } from "@/components/ui/Image";
import { PaginationDotButton, PaginationDots } from "@/components/ui/pagination-dots";
import { getImageUrl } from "@/services/tmdb";
import type { CarouselState } from "./profileCarousel";
import type { ProfileFavoriteEntry } from "./profileTypes";

// Classe commune des cartes du carrousel (largeur responsive et accroche du défilement).
const FAVORITE_CARD_CLASS =
  "w-[calc(50vw-1rem)] min-w-[calc(50vw-1rem)] flex-shrink-0 snap-start sm:w-[180px] sm:min-w-[180px] md:w-[200px] md:min-w-[200px] lg:w-[220px] lg:min-w-[220px] xl:w-[240px] xl:min-w-[240px]";

export interface ProfileFavoritesCarouselProps {
  itemVariants: Variants;
  sectionId?: string;
  icon: ReactNode;
  title: string;
  pinnedLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  addLabel: string;
  browseLabel: string;
  addTileLabel: string;
  // Le carrousel des séries utilise historiquement une largeur différente pour la tuile d'ajout.
  addTileClassName?: string;
  previousLabel: string;
  nextLabel: string;
  getPageLabel: (pageNumber: number) => string;
  itemKeyPrefix: string;
  pageKeyPrefix: string;
  entries: ProfileFavoriteEntry[];
  carouselRef: RefObject<HTMLDivElement | null>;
  carouselState: CarouselState;
  onScroll: (ref: RefObject<HTMLDivElement | null>, direction: "left" | "right") => void;
  onOpenPicker: () => void;
  onRequestRemoval: (mediaId: number, mediaType: "movie" | "tv", title: string) => void;
}

// Rangée de favoris épinglés (films ou séries) : état vide, flèches, cartes et pagination.
export function ProfileFavoritesCarousel({
  itemVariants,
  sectionId,
  icon,
  title,
  pinnedLabel,
  emptyTitle,
  emptyDescription,
  addLabel,
  browseLabel,
  addTileLabel,
  addTileClassName = FAVORITE_CARD_CLASS,
  previousLabel,
  nextLabel,
  getPageLabel,
  itemKeyPrefix,
  pageKeyPrefix,
  entries,
  carouselRef,
  carouselState,
  onScroll,
  onOpenPicker,
  onRequestRemoval,
}: ProfileFavoritesCarouselProps) {
  const { t } = useTranslation();

  // Fait défiler jusqu'à la carte correspondant à la page demandée.
  const scrollToPage = (index: number) => {
    const container = carouselRef.current;
    if (!container) return;
    const cards = Array.from(container.children) as HTMLElement[];
    const targetChildIndex =
      carouselState.pageCount <= 1 || cards.length <= 1
        ? 0
        : Math.round(
            (index * (cards.length - 1)) /
              (carouselState.pageCount - 1),
          );
    cards[targetChildIndex]?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  };

  return (
    <motion.section variants={itemVariants} id={sectionId} className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          {icon}
          {title}
        </h3>
      </div>
      <p className="text-xs text-muted-foreground">{pinnedLabel}</p>
      {entries.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
              <p className="text-sm text-muted-foreground">{emptyDescription}</p>
            </div>
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={onOpenPicker}>
                {addLabel}
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/search">{browseLabel}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {entries.length > 0 ? (
        <div className="group/scroll relative pb-8">
          <button
            onClick={() => onScroll(carouselRef, "left")}
            disabled={!carouselState.canScrollLeft}
            type="button"
            className="absolute left-2 top-[40%] z-10 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/90 shadow-lg backdrop-blur-sm transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 md:left-3 md:opacity-0 md:group-hover/scroll:opacity-100"
            aria-label={previousLabel}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => onScroll(carouselRef, "right")}
            disabled={!carouselState.canScrollRight}
            type="button"
            className="absolute right-2 top-[40%] z-10 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/90 shadow-lg backdrop-blur-sm transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 md:right-3 md:opacity-0 md:group-hover/scroll:opacity-100"
            aria-label={nextLabel}
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div
            ref={carouselRef}
            className="hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] pb-2 scroll-smooth overscroll-x-contain"
          >
            {entries.map(({ item, preview }) => (
              <div
                key={`${itemKeyPrefix}${item.mediaType}-${item.mediaId}`}
                className={FAVORITE_CARD_CLASS}
              >
                <motion.div
                  layout
                  className="group relative w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-colors duration-150"
                >
                  <div className="absolute right-2 top-2 z-20 opacity-100 transition-all duration-150 md:opacity-0 md:group-hover:opacity-100">
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background/95 text-foreground/75 shadow-sm transition-all hover:bg-destructive hover:text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() =>
                        onRequestRemoval(item.mediaId, item.mediaType, preview.title)
                      }
                      aria-label={t("profile.removeFromFavorites", "Remove {{title}} from favorites", { title: preview.title })}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="relative aspect-[2/3] overflow-hidden">
                    <Image
                      src={getImageUrl(preview.posterPath, "w342")}
                      srcSet={`${getImageUrl(preview.posterPath, "w154")} 154w, ${getImageUrl(preview.posterPath, "w342")} 342w, ${getImageUrl(preview.posterPath, "w500")} 500w`}
                      sizes="(max-width: 640px) 132px, (max-width: 768px) 180px, (max-width: 1024px) 200px, (max-width: 1280px) 220px, 240px"
                      alt={preview.title}
                      width={342}
                      height={513}
                      loading="lazy"
                      className="h-full w-full object-cover"
                      showSkeleton
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="line-clamp-2 text-xs font-semibold tracking-tight text-white">
                      {preview.title}
                    </p>
                  </div>
                </motion.div>
              </div>
            ))}

            <div className={addTileClassName}>
              <button
                type="button"
                className="group flex aspect-[2/3] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card/40 text-muted-foreground transition-colors hover:border-border-hover hover:bg-accent"
                onClick={onOpenPicker}
              >
                <div className="rounded-full border border-border bg-background p-3 shadow-sm group-hover:bg-accent">
                  <Plus className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider opacity-60 group-hover:opacity-100">
                  {addTileLabel}
                </span>
              </button>
            </div>
          </div>

          {carouselState.pageCount > 1 ? (
            <PaginationDots>
              {Array.from({ length: carouselState.pageCount }).map((_, index) => (
                <PaginationDotButton
                  key={`${pageKeyPrefix}${index}`}
                  onClick={() => scrollToPage(index)}
                  active={index === carouselState.activePage}
                  aria-label={getPageLabel(index + 1)}
                  aria-pressed={index === carouselState.activePage}
                />
              ))}
            </PaginationDots>
          ) : null}
        </div>
      ) : null}
    </motion.section>
  );
}
