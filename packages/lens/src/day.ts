// AUTHORED-BY Claude Opus 5.6
/** A simulated day as a reader knows it: "Wed, Dec 2, 2026", not "Day 80". */
import type { LensCalendar } from "./types.js";

const DAY_MS = 86_400_000;
/** Any date will do: the calendar's own count says how far from it a demo day is. */
const ANCHOR = "2026-01-01";

const FORMAT = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  weekday: "short",
  year: "numeric",
});

/** "Wed, Dec 2, 2026" for a `YYYY-MM-DD` date (or an instant that starts with one). */
export function dateText(iso: string): string {
  const time = Date.parse(iso.slice(0, 10));
  return Number.isNaN(time) ? iso : FORMAT.format(time);
}

/** The date of demo day `day`; the calendar's own label when it does not count plain days. */
export function dayText(day: number, calendar: LensCalendar | undefined): string {
  if (calendar === undefined) return `Day ${day}`;
  const time = Date.parse(ANCHOR) + (day - calendar.dayOf(ANCHOR)) * DAY_MS;
  if (!Number.isFinite(time)) return calendar.label(day);
  const iso = new Date(time).toISOString().slice(0, 10);
  return calendar.dayOf(iso) === day ? dateText(iso) : calendar.label(day);
}

/** When an entry was logged: "Wed, Dec 2, 2026 09:30". */
export function whenText(at: string): string {
  return `${dateText(at)} ${at.slice(11, 16)}`.trim();
}
