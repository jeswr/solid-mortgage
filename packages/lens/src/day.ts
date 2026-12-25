// AUTHORED-BY Claude Opus 5.6
/** A simulated day as a reader knows it: "Wed, Dec 2, 2026", not "Day 80". */
import type { LensCalendar } from "./types.js";

const DAY_MS = 86_400_000;
const EPOCH = new Date(0).toISOString().slice(0, 10);

const FORMAT = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  weekday: "short",
  year: "numeric",
});

/**
 * "Wed, Dec 2, 2026" for a `YYYY-MM-DD` date (or an instant that starts with one). A log
 * entry's date is the story's, but its time of day is the visitor's own clock: it is not shown.
 */
export function dateText(iso: string): string {
  const time = Date.parse(iso.slice(0, 10));
  return Number.isNaN(time) ? iso : FORMAT.format(time);
}

/** The date of demo day `day`; the calendar's own label when it does not count plain days. */
export function dayText(day: number, calendar: LensCalendar | undefined): string {
  if (calendar === undefined) return `Day ${day}`;
  if (calendar.date) return dateText(calendar.date(day));
  // Hosts with only dayOf can still supply a count of ordinary calendar days.
  const time = (day - calendar.dayOf(EPOCH)) * DAY_MS;
  if (!Number.isFinite(time)) return calendar.label(day);
  const iso = new Date(time).toISOString().slice(0, 10);
  return calendar.dayOf(iso) === day ? dateText(iso) : calendar.label(day);
}
