// AUTHORED-BY Claude Opus 5.6
/**
 * Which pages belong to the medication handover demo, without the demo's tour or grants: an app that hosts
 * a few of its pages imports this on every page and loads `./mount.js` only on those pages, so
 * the demo adds nothing to the first load of its other screens (acceptance test 15).
 * `./mount.js` re-exports these names.
 */

import type { AppSlug } from "@mortgage/demo-kit/registry";
import { DEMO } from "./facts.js";

/** The apps with pages in this demo, and the path prefix those pages live under. */
export const MEDICATION_PAGES: Readonly<Partial<Record<AppSlug, string>>> = Object.freeze({
  clinic: "",
  hospital: "",
  pharmacy: "",
  wallet: "health",
});

/**
 * Does this page belong to the medication handover? `pathname` is the full path
 * (`/wallet/health/…`). Every page of the hospital, pharmacy and clinic apps does; in the wallet,
 * the pages under `health/`. A `?tour=` parameter naming this demo also counts.
 */
export function isMedicationPage(pathname: string, app: AppSlug, search = ""): boolean {
  const tour = new URLSearchParams(search).get("tour");
  if (tour === DEMO) return true;
  if (tour !== null && tour !== "off") return false;
  const prefix = MEDICATION_PAGES[app];
  if (prefix === undefined) return false;
  if (prefix === "") return true;
  const inApp = pathname.replace(/^\/[^/]+\/?/, "");
  return inApp === prefix || inApp.startsWith(`${prefix}/`);
}
