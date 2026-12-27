export type SharedCollection = {
  name: string; description: string; items: { mediaId: number; mediaType: "movie" | "tv" }[];
};
export const MAX_SHARED_ITEMS = 50;

export function makeSharedCollection(input: SharedCollection): SharedCollection {
  const seen = new Set<string>();
  const items: SharedCollection["items"] = [];
  for (const item of input.items) {
    if (!Number.isSafeInteger(item.mediaId) || item.mediaId <= 0 || !["movie", "tv"].includes(item.mediaType)) continue;
    const key = `${item.mediaType}-${item.mediaId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ mediaId: item.mediaId, mediaType: item.mediaType });
    if (items.length === MAX_SHARED_ITEMS) break;
  }
  return { name: input.name.trim().slice(0, 100), description: input.description.trim().slice(0, 500), items };
}

export function encodeSharedCollection(input: SharedCollection) {
  return encodeURIComponent(JSON.stringify(makeSharedCollection(input)));
}

export function decodeSharedCollection(hash: string): SharedCollection | null {
  if (hash.length > 8000) return null;
  try {
    const value = JSON.parse(decodeURIComponent(hash.replace(/^#/, "")));
    if (!value || typeof value.name !== "string" || typeof value.description !== "string" || !Array.isArray(value.items)) return null;
    if (value.items.some((item: unknown) => !item || typeof item !== "object" ||
      typeof (item as { mediaId?: unknown }).mediaId !== "number")) return null;
    const result = makeSharedCollection(value);
    return result.name ? result : null;
  } catch { return null; }
}
