// AUTHORED-BY Claude Opus 5.5
/**
 * What an app passes to `mountDemo()` on a medication-handover page, mirroring
 * `../moving-house/mount.ts`: Rosa's drawers, the M grant handles, the bookkeeping drawers, the
 * caveat under a refusal after the revoke, and the tour. `isMedicationPage` tells an app which
 * demo a page belongs to.
 *
 * Flows.md puts Rosa's records under one `health/` container. The Lens groups a pod by its
 * first-level drawers, and its Not shared view (step 5) has to show the pharmacy reading
 * medicines and allergies but not the discharge summary, so each of the three is a drawer of its
 * own: `medications/`, `allergies/` and `discharge/`.
 */

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, grantPaths, type TourEnd, tourEnd } from "../lens-kit.js";
import { type StepRuntime, type TourSteps, tourSteps } from "../steps.js";
import { DEMO } from "./facts.js";
import { M1_UNTIL_LABEL, MED_CODES, MED_GRANTS, UNTIL_WITHDRAWN } from "./grants.js";
import { GRANT_LABELS, MEDICATION_LABELS } from "./labels.js";
import { TOUR } from "./tour.js";

/** The steps `steps.ts` can do for the visitor: its table is loaded only when they ask. */
const DOABLE: readonly string[] = [
  "discharge",
  "grants",
  "dispense",
  "consultation",
  "pharmacy-refresh",
  "carer",
  "revoke",
];

/** The demo's holder, from the holder registry: Rosa. */
export const MEDICATION_HOLDER: Readonly<{ id: HolderId; name: string }> = Object.freeze({
  id: HOLDERS.rosa.id,
  name: HOLDERS.rosa.short,
});

export const MEDICATION_DRAWERS: readonly { path: string; label: string }[] = Object.freeze([
  { label: "Medicines", path: "/medications/" },
  { label: "Allergies", path: "/allergies/" },
  { label: "Discharge summary", path: "/discharge/" },
  { label: "Inbox", path: "/inbox/" },
  { label: "Sharing agreements", path: "/policies/" },
  { label: "Consent records", path: "/consents/" },
]);

/** The caveat under a refused read after a withdrawal (`{org}` and `{holder}` are filled in). */
export const MEDICATION_REVOKE_CAVEAT =
  "{org} keeps the dispensing records it is required to keep. What has ended is its access to {holder}'s live medication list.";

/** The same for the others, who keep something else, or nothing. */
export const MEDICATION_REVOKE_CAVEATS: Readonly<Record<string, string>> = Object.freeze({
  alex: "Alex could only read the list. He can no longer open it.",
  clinic: "Larch Lane keeps its own chart. It can no longer open her list.",
  hospital: "Riverbend keeps its own chart of the stay. It can no longer open her list.",
});

export interface MedicationLensOptions {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
  recordDrawers: string[];
  revokeCaveat: string;
  revokeCaveats: Record<string, string>;
  grantsHref: string;
  ledgerHref: string;
}

export function medicationLens(): MedicationLensOptions {
  const grants: MedicationLensOptions["grants"] = {};
  for (const code of MED_CODES) {
    grants[`/policies/${code.toLowerCase()}`] = {
      label: GRANT_LABELS[code],
      paths: grantPaths(MED_GRANTS[code].permissions, MED_GRANTS[code].to),
      purpose: MED_GRANTS[code].purpose,
      to: MED_GRANTS[code].to,
      until: code === "M1" ? M1_UNTIL_LABEL : UNTIL_WITHDRAWN,
    };
  }
  return {
    drawers: MEDICATION_DRAWERS.map((drawer) => ({ ...drawer })),
    grants,
    grantsHref: appUrl("wallet", "health/sharing"),
    labels: { ...MEDICATION_LABELS },
    ledgerHref: appUrl("wallet", "health/ledger"),
    recordDrawers: ["/inbox/", "/policies/", "/consents/"],
    revokeCaveat: MEDICATION_REVOKE_CAVEAT,
    revokeCaveats: { ...MEDICATION_REVOKE_CAVEATS },
  };
}

/** What the Lens says once the tour is over. */
const END: TourEnd = withHealthLinks(
  tourEnd(
    "medication-handover",
    "wallet",
    "One medicines list, every change explained",
    "Hospital, pharmacy and practice worked from the same list, and each change carries a name and a reason. The pharmacy Rosa left keeps its dispensing records and no longer sees her list.",
  ),
);

/** A mail with this demo's page in it. The address is whole: it is read in someone's inbox. */
function mailToColleague(): string {
  const origin = globalThis.location?.origin ?? "";
  const page = new URL(appUrl("welcome", `watch/${DEMO}`), origin || "https://localhost").href;
  const subject = "A demo: one medication list for hospital, pharmacy and practice";
  const body = `A short video, and a demo you can work through yourself. Everyone in it is fictional.\n\n${page}`;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Someone who works with medicines gains little from the next demo, a small loan: they are asked
 * to join in, or to send this one on. The next demo stays, further down.
 */
function withHealthLinks(end: TourEnd): TourEnd {
  const [next, video, all, feedback] = end.links;
  if (!next || !video || !all || !feedback) return end;
  return {
    ...end,
    links: [
      { href: appUrl("welcome", "#join"), label: "Help shape this" },
      { href: mailToColleague(), label: "Email it to a colleague" },
      video,
      feedback,
      all,
      next,
    ],
  };
}

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. Given the page's
 * runtime, the step card can do the steps a visitor missed (`steps.ts`).
 */
export function medicationTour(runtime?: StepRuntime): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  end: TourEnd;
} & TourSteps {
  return {
    demo: DEMO,
    end: END,
    holder: MEDICATION_HOLDER.id,
    steps: [...TOUR],
    ...tourSteps(DOABLE, () => import("./steps.js"), runtime),
  };
}

// Which pages belong to this demo lives in pages.ts, which an app can import without the tour.
export { isMedicationPage, MEDICATION_PAGES } from "./pages.js";

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}
