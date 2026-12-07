// État de défilement d'un carrousel horizontal de favoris (flèches et pastilles de pagination).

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
