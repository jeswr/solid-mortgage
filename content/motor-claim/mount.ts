// AUTHORED-BY Claude Opus 5.5
/**
 * What an app passes to `mountDemo()` on a motor-claim page, mirroring `../moving-house/mount.ts`:
 * Alex's drawers, the grant handles (P1, C1, C2), the bookkeeping drawers, the caveat under a
 * refusal after a claim permission ends, and the tour. `isMotorClaimPage` tells an app which demo a page
 * belongs to.
 *
 *   const motor = isMotorClaimPage(location.pathname, "repairer", location.search);
 *   mountDemo({ app, registry: ORGS, holder: MOTOR_CLAIM_HOLDER, runtime,
 *     ...(motor ? { tour: motorClaimTour(), lens: motorClaimLens() } : other) });
 */

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, grantPaths, type TourEnd, tourEnd } from "../lens-kit.js";
import { type StepRuntime, type TourSteps, tourSteps } from "../steps.js";
import { DEMO } from "./facts.js";
import { MOTOR_CODES, MOTOR_GRANTS, type MotorCode } from "./grants.js";
import { MOTOR_CLAIM_LABELS } from "./labels.js";
import { TOUR } from "./tour.js";

/** The steps `steps.ts` can do for the visitor: its table is loaded only when they ask. */
const DOABLE = [
  "new-claim",
  "report",
  "claims-desk",
  "repairer-consent",
  "job-card",
  "approve-estimate",
  "complete",
  "refused",
];

/** The motor claim's holder, from the holder registry: Alex. */
export const MOTOR_CLAIM_HOLDER: Readonly<{ id: HolderId; name: string }> = Object.freeze({
  id: HOLDERS.alex.id,
  name: HOLDERS.alex.short,
});

export const MOTOR_CLAIM_DRAWERS: readonly { path: string; label: string }[] = Object.freeze([
  { label: "Identity", path: "/identity/" },
  { label: "Insurance", path: "/insurance/" },
  { label: "Claims", path: "/claims/" },
  { label: "Inbox", path: "/inbox/" },
  { label: "Sharing agreements", path: "/policies/" },
  { label: "Consent records", path: "/consents/" },
]);

/** The caveat under a refused read after a grant ended (`{org}` and `{holder}` are filled in). */
export const MOTOR_CLAIM_REVOKE_CAVEAT =
  "{org} keeps the records it is required to keep about the job. What has ended is its access to {holder}'s claim file.";

/** What the Lens calls each grant. Wrenfield holds two, so the name says which. */
export const GRANT_NAMES: Readonly<Record<MotorCode, string>> = Object.freeze({
  C1: "the claim permission to Wrenfield",
  C2: "the repair permission to Anvil",
  P1: "the policy permission to Wrenfield",
});

export interface MotorClaimLensOptions {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
  recordDrawers: string[];
  revokeCaveat: string;
  grantsHref: string;
  ledgerHref: string;
}

export function motorClaimLens(): MotorClaimLensOptions {
  const grants: MotorClaimLensOptions["grants"] = {};
  for (const code of MOTOR_CODES) {
    const spec = MOTOR_GRANTS[code];
    grants[`/policies/${code.toLowerCase()}`] = {
      label: GRANT_NAMES[code],
      paths: grantPaths(spec.permissions, spec.to),
      purpose: spec.description,
      to: spec.to,
      until: spec.endLabel,
    };
  }
  return {
    drawers: MOTOR_CLAIM_DRAWERS.map((drawer) => ({ ...drawer })),
    grants,
    labels: { ...MOTOR_CLAIM_LABELS },
    grantsHref: appUrl("wallet", "claim/sharing"),
    ledgerHref: appUrl("wallet", "claim/sharing"),
    recordDrawers: ["/inbox/", "/policies/", "/consents/"],
    revokeCaveat: MOTOR_CLAIM_REVOKE_CAVEAT,
  };
}

/** What the Lens says once the tour is over. */
const END: TourEnd = tourEnd(
  "motor-claim",
  "wallet",
  "The repair is approved for payment",
  "Wrenfield worked from Alex's claim file, and now recovers the money from Pellmore on its own record. Anvil saw only what the repair needed, and lost access when the job ended.",
);

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. Given the page's
 * runtime, the step card can do the steps a visitor missed (`steps.ts`).
 */
export function motorClaimTour(runtime?: StepRuntime): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  end: TourEnd;
} & TourSteps {
  return {
    demo: DEMO,
    end: END,
    holder: MOTOR_CLAIM_HOLDER.id,
    steps: [...TOUR],
    ...tourSteps(DOABLE, () => import("./steps.js"), runtime),
  };
}

// Which pages belong to this demo lives in pages.ts, which an app can import without the tour.
export { isMotorClaimPage, MOTOR_CLAIM_PAGES } from "./pages.js";

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}
