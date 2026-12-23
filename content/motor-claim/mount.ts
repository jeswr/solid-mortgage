// AUTHORED-BY Claude Opus 5.5
/**
 * What an app passes to `mountDemo()` on a motor-claim page, mirroring `../moving-house/mount.ts`:
 * Alex's drawers, the grant handles (P1, C1, C2), the bookkeeping drawers, the caveat under a
 * refusal after the claim closes, and the tour. `isMotorClaimPage` tells an app which demo a page
 * belongs to.
 *
 *   const motor = isMotorClaimPage(location.pathname, "repairer", location.search);
 *   mountDemo({ app, registry: ORGS, holder: MOTOR_CLAIM_HOLDER, runtime,
 *     ...(motor ? { tour: motorClaimTour(), lens: motorClaimLens() } : other) });
 */

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import type { AppSlug } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, grantPaths, type TourEnd, tourEnd } from "../lens-kit.js";
import { DEMO } from "./facts.js";
import { MOTOR_CODES, MOTOR_GRANTS, type MotorCode } from "./grants.js";
import { MOTOR_CLAIM_LABELS } from "./labels.js";
import { TOUR } from "./tour.js";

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
  "The claim is paid and closed",
  "Wrenfield worked from the policy and claim file in one place, and keeps its own claim record. Anvil saw only what the repair needed, and lost access when the job ended.",
);

/** The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. */
export function motorClaimTour(): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  end: TourEnd;
} {
  return { demo: DEMO, holder: MOTOR_CLAIM_HOLDER.id, steps: [...TOUR], end: END };
}

/** The apps with pages in this demo, and the path prefix those pages live under. */
export const MOTOR_CLAIM_PAGES: Readonly<Partial<Record<AppSlug, string>>> = Object.freeze({
  insurer: "claims",
  repairer: "",
  wallet: "claim",
});

/**
 * Does this page belong to the motor-claim demo? `pathname` is the full path (`/insurer/claims/…`).
 * Every page of the repairer app does; in the wallet and the insurer, the pages under their
 * prefix. A `?tour=` parameter naming this demo also counts.
 */
export function isMotorClaimPage(pathname: string, app: AppSlug, search = ""): boolean {
  const tour = new URLSearchParams(search).get("tour");
  if (tour === DEMO) return true;
  if (tour !== null && tour !== "off") return false;
  const prefix = MOTOR_CLAIM_PAGES[app];
  if (prefix === undefined) return false;
  if (prefix === "") return true;
  const inApp = pathname.replace(/^\/[^/]+\/?/, "");
  return inApp === prefix || inApp.startsWith(`${prefix}/`);
}

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}
