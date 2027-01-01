// AUTHORED-BY Claude Opus 5.5
/**
 * What an app passes to `mountDemo()` on a lending page, mirroring `../moving-house/mount.ts`:
 * Maya's drawers, the grant handles, the bookkeeping drawers, the caveat under a refusal after the
 * withdrawal, and the tour. `isSmallDollarPage` tells an app which demo a page belongs to.
 *
 *   const lending = isSmallDollarPage(location.pathname, "bank", location.search);
 *   mountDemo({ app, registry: ORGS, runtime,
 *     ...(lending ? { holder: SMALL_DOLLAR_HOLDER, tour: smallDollarTour(),
 *       lens: smallDollarLens() } : mortgage) });
 */

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, grantPaths, type TourEnd, tourEnd } from "../lens-kit.js";
import { type StepRuntime, type TourSteps, tourSteps } from "../steps.js";
import { DEMO } from "./facts.js";
import { LENDING_GRANT_CODES, LENDING_GRANTS } from "./grants.js";
import { GRANT_LABELS, SMALL_DOLLAR_LABELS } from "./labels.js";
import { TOUR } from "./tour.js";

/** The steps `steps.ts` can do for the visitor: its table is loaded only when they ask. */
const DOABLE = [
  "identity",
  "income",
  "cash-flow",
  "credit-summary",
  "prove",
  "apply",
  "decision",
  "decline-notice",
  "payout",
  "repayments",
];

/** The lending demo's holder, from the holder registry: Maya Torres. */
export const SMALL_DOLLAR_HOLDER: Readonly<{ id: HolderId; name: string }> = Object.freeze({
  id: HOLDERS.maya.id,
  name: HOLDERS.maya.short,
});

export const SMALL_DOLLAR_DRAWERS: readonly { path: string; label: string }[] = Object.freeze([
  { label: "Profile", path: "/profile/" },
  { label: "Credentials", path: "/credentials/" },
  { label: "Loans", path: "/loans/" },
  { label: "Banking", path: "/banking/" },
  { label: "Inbox", path: "/inbox/" },
  { label: "Sharing agreements", path: "/policies/" },
  { label: "Consent records", path: "/consents/" },
]);

/** The caveat under a refused read after the withdrawal (`{org}` and `{holder}` are filled in). */
export const SMALL_DOLLAR_REVOKE_CAVEAT =
  "{org} can no longer use this permission to access {holder}'s vault. Its own records are separate.";

export interface SmallDollarLensOptions {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
  recordDrawers: string[];
  revokeCaveat: string;
  grantsHref: string;
  ledgerHref: string;
}

export function smallDollarLens(): SmallDollarLensOptions {
  const grants: SmallDollarLensOptions["grants"] = {};
  for (const code of LENDING_GRANT_CODES) {
    const spec = LENDING_GRANTS[code];
    grants[`/policies/${code.toLowerCase()}`] = {
      label: GRANT_LABELS[code],
      paths: grantPaths(spec.permissions, spec.to),
      purpose: spec.description,
      to: spec.to,
      until: spec.endLabel,
    };
  }
  return {
    drawers: SMALL_DOLLAR_DRAWERS.map((drawer) => ({ ...drawer })),
    grants,
    grantsHref: appUrl("wallet", "lending/sharing"),
    labels: { ...SMALL_DOLLAR_LABELS },
    ledgerHref: appUrl("wallet", "lending/ledger"),
    recordDrawers: ["/inbox/", "/policies/", "/consents/", "/banking/"],
    revokeCaveat: SMALL_DOLLAR_REVOKE_CAVEAT,
  };
}

/** What the Lens says once the tour is over. */
const END: TourEnd = tourEnd(
  "small-dollar-lending",
  "wallet",
  "A small loan, decided on signed records",
  "Alder Bank had Maya's bank record, but its policy for this loan does not use it. She carried it, signed, to a lender whose policy does. Finchly's access has ended.",
);

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. Given the page's
 * runtime, the step card can do the steps a visitor missed (`steps.ts`).
 */
export function smallDollarTour(runtime?: StepRuntime): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  waitFor: readonly string[];
  sourceLinks: Record<string, { label: string; href: string }>;
  end: TourEnd;
} & TourSteps {
  return {
    demo: DEMO,
    end: END,
    holder: SMALL_DOLLAR_HOLDER.id,
    steps: [...TOUR],
    waitFor: ["decline-notice"],
    sourceLinks: {
      "reg-b-adverse-action": {
        label: "12 CFR 1002.9(a)",
        href: "https://www.ecfr.gov/current/title-12/chapter-X/part-1002/subpart-A/section-1002.9#p-1002.9(a)",
      },
    },
    ...tourSteps(DOABLE, () => import("./steps.js"), runtime),
  };
}

export { isSmallDollarPage, SMALL_DOLLAR_PAGES, smallDollarPersona } from "./pages.js";

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}
