import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { HiddenRecommendation } from "@/types/media";
import { STORAGE_KEYS } from "@/contexts/userListsStorageKeys";

export function parseHiddenRecommendations(raw: string | null): HiddenRecommendation[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is HiddenRecommendation =>
      item !== null && typeof item === "object" &&
      typeof item.id === "string" && Number.isSafeInteger(item.mediaId) && item.mediaId > 0 &&
      (item.mediaType === "movie" || item.mediaType === "tv") &&
      typeof item.userId === "string" && typeof item.hiddenAt === "string"
    );
  } catch {
    return [];
  }
}

function readHidden(key: string) {
  try {
    return parseHiddenRecommendations(localStorage.getItem(key));
  } catch {
    return [];
  }
}

export function useHiddenRecommendations(userId?: string) {
  const key = userId ? `${STORAGE_KEYS.hidden}_${userId}` : STORAGE_KEYS.hidden;
  const [state, setState] = useState(() => ({ key, items: readHidden(key), dirty: false }));
  useEffect(() => {
    setState((previous) => previous.key === key ? previous : { key, items: readHidden(key), dirty: false });
  }, [key]);
  useEffect(() => {
    if (state.key !== key || !state.dirty) return;
    try {
      localStorage.setItem(key, JSON.stringify(state.items));
    } catch {
      // Storage may be unavailable.
    }
  }, [key, state]);
  const setHiddenRecommendations: Dispatch<SetStateAction<HiddenRecommendation[]>> = useCallback((update) => {
    setState((previous) => {
      const items = previous.key === key ? previous.items : readHidden(key);
      return { key, items: typeof update === "function" ? update(items) : update, dirty: true };
    });
  }, [key]);
  return { hiddenRecommendations: state.key === key ? state.items : [], setHiddenRecommendations };
}
