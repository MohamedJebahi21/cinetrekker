export const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

export const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" as const },
  },
};

export type LocalProfileDraft = {
  dob: string;
  displayName: string;
  bio: string;
  favoriteGenres: number[];
};

export type ProfileMediaPreview = {
  mediaId: number;
  mediaType: "movie" | "tv";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  runtimeMinutes: number;
  genreIds: number[];
};

export type PinnedFavoriteRef = {
  mediaId: number;
  mediaType: "movie" | "tv";
};

export type PendingFavoriteRemoval = PinnedFavoriteRef & {
  title: string;
};

export type CarouselState = {
  canScrollLeft: boolean;
  canScrollRight: boolean;
  activePage: number;
  pageCount: number;
};

export const DEFAULT_CAROUSEL_STATE: CarouselState = {
  canScrollLeft: false,
  canScrollRight: true,
  activePage: 0,
  pageCount: 1,
};

export function getCarouselState(
  container: HTMLDivElement | null,
): CarouselState {
  if (!container) {
    return DEFAULT_CAROUSEL_STATE;
  }

  const cards = Array.from(container.children) as HTMLElement[];
  const hasScroll = container.scrollWidth > container.clientWidth;
  const pageCount = hasScroll
    ? Math.max(1, Math.ceil(container.scrollWidth / container.clientWidth))
    : 1;
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  cards.forEach((card, index) => {
    const distance = Math.abs(card.offsetLeft - container.scrollLeft);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });

  const activePage = hasScroll && cards.length > 1
    ? Math.min(
        pageCount - 1,
        Math.round((nearestIndex / (cards.length - 1)) * (pageCount - 1)),
      )
    : 0;

  return {
    canScrollLeft: hasScroll && container.scrollLeft > 10,
    canScrollRight:
      hasScroll &&
      container.scrollLeft < container.scrollWidth - container.clientWidth - 10,
    activePage,
    pageCount,
  };
}
