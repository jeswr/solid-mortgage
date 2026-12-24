// AUTHORED-BY Claude Opus 5.5
/**
 * What an app passes to `mountDemo()` on a reusable-KYC page, mirroring `../moving-house/mount.ts`:
 * Alex's drawers, the one-time grant handle, plain names, the bookkeeping drawers, the caveat under a refusal, and the
 * tour. `isReusableKycPage` tells an app which demo a page belongs to.
 *
 *   const kyc = isReusableKycPage(location.pathname, "bank", location.search);
 *   mountDemo({ app, registry: ORGS, holder: REUSABLE_KYC_HOLDER, runtime,
 *     ...(kyc ? { tour: reusableKycTour(), lens: reusableKycLens() } : mortgage) });
 */

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, type TourEnd, tourEnd } from "../lens-kit.js";
import { type StepRuntime, type TourSteps, tourSteps } from "../steps.js";
import { DEMO } from "./facts.js";
import { POLICY_PATH, PURPOSE_TEXT, UNTIL_LABEL } from "./grants.js";
import { ONE_TIME_LABEL, REUSABLE_KYC_LABELS } from "./labels.js";
import { TOUR } from "./tour.js";

/** The steps `steps.ts` can do for the visitor: its table is loaded only when they ask. */
const DOABLE: readonly string[] = [
  "attestation",
  "card-consent",
  "card-verify",
  "used-up",
  "reissue",
];

/** The demo's holder, from the holder registry: Alex. */
export const REUSABLE_KYC_HOLDER: Readonly<{ id: HolderId; name: string }> = Object.freeze({
  id: HOLDERS.alex.id,
  name: HOLDERS.alex.short,
});

export const REUSABLE_KYC_DRAWERS: readonly { path: string; label: string }[] = Object.freeze([
  { label: "Credentials", path: "/credentials/" },
  { label: "Identity", path: "/identity/" },
  { label: "Profile", path: "/profile/" },
  { label: "Inbox", path: "/inbox/" },
  { label: "Sharing agreements", path: "/policies/" },
  { label: "Consent records", path: "/consents/" },
]);

/** The caveat under the refused read (`{org}` and `{holder}` are filled in). */
export const REUSABLE_KYC_REVOKE_CAVEAT =
  "{org} keeps the statement it checked, as a bank must. What has ended is its access to {holder}'s vault.";

export interface ReusableKycLensOptions {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
  recordDrawers: string[];
  revokeCaveat: string;
  grantsHref: string;
  ledgerHref: string;
}

export function reusableKycLens(): ReusableKycLensOptions {
  return {
    drawers: REUSABLE_KYC_DRAWERS.map((drawer) => ({ ...drawer })),
    grants: {
      [`/${POLICY_PATH}`]: {
        label: ONE_TIME_LABEL,
        paths: ["/credentials/kyc-attestation"],
        purpose: PURPOSE_TEXT,
        to: "card-issuer",
        until: UNTIL_LABEL,
      },
    },
    labels: { ...REUSABLE_KYC_LABELS },
    grantsHref: appUrl("wallet", "kyc"),
    ledgerHref: appUrl("wallet", "kyc/ledger"),
    recordDrawers: ["/inbox/", "/policies/", "/consents/"],
    revokeCaveat: REUSABLE_KYC_REVOKE_CAVEAT,
  };
}

/** What the Lens says once the tour is over. */
const END: TourEnd = tourEnd(
  "reusable-kyc",
  "wallet",
  "One bank's checks, relied on by another",
  "Pennant relied on Alder Bank's signed statement, read once, instead of repeating the checks. When Alder withdrew the statement, Pennant was told and checked its file again.",
);

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. Given the page's
 * runtime, the step card can do the steps a visitor missed (`steps.ts`).
 */
export function reusableKycTour(runtime?: StepRuntime): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  end: TourEnd;
} & TourSteps {
  return {
    demo: DEMO,
    end: END,
    holder: REUSABLE_KYC_HOLDER.id,
    steps: [...TOUR],
    ...tourSteps(DOABLE, () => import("./steps.js"), runtime),
  };
}

export { isReusableKycPage, REUSABLE_KYC_PAGES } from "./pages.js";

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}
