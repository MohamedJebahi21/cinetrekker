export const GUEST_DIARY_KEY = "cinetrekker_guest_viewing_diary_v1";
export type DiaryEntry = {
  id: string; media_id: number; media_type: "movie" | "tv"; title: string; watched_on: string;
};

export function isDiaryDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseGuestDiary(raw: string | null): DiaryEntry[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((entry): entry is DiaryEntry => entry && typeof entry.id === "string" &&
      Number.isSafeInteger(entry.media_id) && entry.media_id > 0 &&
      (entry.media_type === "movie" || entry.media_type === "tv") &&
      typeof entry.title === "string" && entry.title.length > 0 && entry.title.length <= 200 &&
      typeof entry.watched_on === "string" && isDiaryDate(entry.watched_on));
  } catch { return []; }
}
