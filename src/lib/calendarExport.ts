import type { CalendarItem } from "../components/calendar/calendarTypes";
import { isDiaryDate } from "./viewingDiary.ts";

function escapeCalendarText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

// RFC 5545 limits physical lines to 75 octets, including the continuation space.
function foldCalendarLine(value: string) {
  const encoder = new TextEncoder();
  let line = "", length = 0;
  for (const character of value) {
    const size = encoder.encode(character).length;
    if (length + size > 75) { line += "\r\n "; length = 1; }
    line += character;
    length += size;
  }
  return line;
}

/** Export date-only releases without inventing a broadcast time. */
export function buildReleaseCalendar(items: CalendarItem[], now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const seen = new Set<string>();
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CineTrekker//Release Calendar//EN", "CALSCALE:GREGORIAN"];
  for (const item of items) {
    const date = item.date.slice(0, 10);
    if (!item.isFollowed || !isDiaryDate(date)) continue;
    const key = [item.type, item.id, date, item.seasonNumber ?? "", item.episodeNumber ?? ""].join("-");
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push("BEGIN:VEVENT", `UID:${key}@cinetrekker`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`,
      `SUMMARY:${escapeCalendarText(item.title)}`, "END:VEVENT");
  }
  return { content: [...lines.map(foldCalendarLine), "END:VCALENDAR", ""].join("\r\n"), count: seen.size };
}
