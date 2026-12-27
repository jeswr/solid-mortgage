// AUTHORED-BY Claude Opus 5.5
/**
 * What every mortgage app passes to `mountDemo()` (`@mortgage/tour/mount`), so the Lens reads the
 * same in every app: Alex's drawers in order, the grant handles, the bookkeeping drawers, the
 * caveat under a refusal after the revoke, and the tour itself.
 *
 * The objects are typed structurally: content does not depend on the tour or Lens packages.
 *
 *   mountDemo({ app, registry: ORGS, holder: MORTGAGE_HOLDER, runtime, tour: mortgageTour(),
 *     lens: mortgageLens() });
 */

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import type { OrgSlug } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, grantPaths, type TourEnd, tourEnd } from "../lens-kit.js";
import { ORGS } from "../orgs.js";
import { GRANT_CODES, GRANTS } from "./grants.js";
import { MORTGAGE_LABELS } from "./labels.js";
import { SOURCE_LINKS } from "./outcomes.js";
import { mortgageProgress } from "./progress.js";
import { DEMO, REQUESTS, SHORT_TOUR, SOURCE_IDS, TOUR } from "./tour.js";

/** The mortgage demo's holder, from the holder registry: Alex. */
export const MORTGAGE_HOLDER: Readonly<{ id: HolderId; name: string }> = Object.freeze({
  id: HOLDERS.alex.id,
  name: HOLDERS.alex.short,
});

/** The top-level drawers of Alex's pod (design.md section b.4), in cabinet order. */
export const MORTGAGE_DRAWERS: readonly { path: string; label: string }[] = Object.freeze([
  { label: "Profile", path: "/profile/" },
  { label: "Identity", path: "/identity/" },
  { label: "Credentials", path: "/credentials/" },
  { label: "Property", path: "/property/" },
  { label: "Mortgage", path: "/mortgage/" },
  { label: "Insurance", path: "/insurance/" },
  { label: "Banking", path: "/banking/" },
  { label: "Inbox", path: "/inbox/" },
  { label: "Sharing agreements", path: "/policies/" },
  { label: "Consent records", path: "/consents/" },
]);

export interface MortgageLensOptions {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
  fullPhoneStory: true;
  recordDrawers: string[];
  revokeCaveat: string;
  grantsHref: string;
  ledgerHref: string;
}

/** The caveat under a refused read after a withdrawal, verbatim from design.md section c.4. */
export const REVOKE_CAVEAT =
  "Juniper still holds the loan file it is required to keep. What has ended is its access to Alex's data at source.";

/** The Lens options (`mountDemo({ lens })`). */
export function mortgageLens(): MortgageLensOptions {
  const grants: MortgageLensOptions["grants"] = {};
  for (const code of GRANT_CODES) {
    const spec = GRANTS[code];
    grants[`/policies/${code.toLowerCase()}`] = {
      label: `the grant to ${ORGS[spec.to as OrgSlug].short}`,
      paths: grantPaths(spec.permissions, spec.to),
      purpose: spec.description,
      to: spec.to,
      until: spec.endLabel,
    };
  }
  return {
    drawers: MORTGAGE_DRAWERS.map((drawer) => ({ ...drawer })),
    grants,
    fullPhoneStory: true,
    labels: { ...MORTGAGE_LABELS },
    // Access requests, agreements and consent records are bookkeeping, not documents. So is the
    // optional autopay mandate for Marigold (banking/payment-mandate): an instruction
    // she gives, like a consent, not a document she uploads. design.md c.5 counts uploads by the
    // borrower as zero, and the video says "No documents uploaded" over that total.
    recordDrawers: ["/inbox/", "/policies/", "/consents/", "/banking/"],
    // design.md c.4 fixes this sentence (the e2e suite asserts it). Only Juniper's grant (G4) is
    // ever withdrawn in this demo; every other grant expires, and expiry shows no caveat.
    revokeCaveat: REVOKE_CAVEAT,
    grantsHref: appUrl("wallet", "sharing"),
    ledgerHref: appUrl("welcome", "journey"),
  };
}

/** What the Lens says once the tour is over. */
const END: TourEnd = tourEnd(
  "mortgage",
  "welcome",
  "A mortgage with nothing to upload",
  "Juniper checked signed pay and bank records in Alex’s data vault and ordered its own credit report. After the sale, Alex ended Juniper’s access. Juniper keeps its loan file.",
);

/** Steps the runner can do that no later step or page relies on: never offered as missing. */
const NOT_RELIED_ON: ReadonlySet<string> = new Set(["welcome", "aus-source-checks", "denied-read"]);

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. `runStep` is how the
 * page runs a step the short version leaves out, or one that a visitor skipped (`stepRunner` in
 * browser.ts).
 */
export function mortgageTour(runStep?: (step: TourStep) => (() => Promise<void>) | undefined): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  sources: string[];
  sourceLinks: Record<string, { label: string; href: string }>;
  short: readonly string[];
  requests: typeof REQUESTS;
  progress: ReturnType<typeof mortgageProgress>;
  pausable: true;
  end: TourEnd;
  runStep?: (step: TourStep) => (() => Promise<void>) | undefined;
  offerEarlier?: (step: TourStep) => boolean;
} {
  return {
    demo: DEMO,
    holder: MORTGAGE_HOLDER.id,
    ...(runStep === undefined
      ? {}
      : { offerEarlier: (step: TourStep) => !NOT_RELIED_ON.has(step.id), runStep }),
    end: END,
    short: SHORT_TOUR,
    requests: REQUESTS,
    progress: mortgageProgress(),
    pausable: true,
    sourceLinks: { ...SOURCE_LINKS },
    sources: [...SOURCE_IDS],
    steps: [...TOUR],
  };
}
