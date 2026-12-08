// Shared Calendar types and helpers.
import type React from 'react';

export interface CalendarItem {
  id: number;
  title: string;
  date: string;
  type: 'movie' | 'tv';
  posterPath: string | null;
  backdropPath: string | null;
  overview?: string;
  isFollowed: boolean;
  voteAverage?: number;
  seasonNumber?: number;
  episodeNumber?: number;
  network?: string;
  popularity?: number;
}

// Keyboard activation for clickable (non-button) card elements: Enter or Space
// fires the same action as a click, matching native button behavior. Space is
// prevented from scrolling the page.
export const activateOnKey =
  (activate: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate();
    }
  };
