// AUTHORED-BY Claude Opus 5.6
/**
 * What date a demo day falls on. The demo calendar moves with today's date (`demoDayOne()`), so a
 * test never writes a date out: it would pass for some weeks and then fail.
 */
import { createDemoCalendar } from "../packages/demo-kit/src/calendar.ts";

const calendar = createDemoCalendar();

/** Demo day `day`, as "Dec 3, 2027" or, with `month: "long"`, "December 3, 2027". */
export function dateOfDay(day: number, month: "long" | "short" = "short"): string {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month,
    timeZone: "UTC",
    year: "numeric",
  }).format(calendar.clock(day));
}
