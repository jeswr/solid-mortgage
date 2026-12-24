// AUTHORED-BY Claude Opus 5.5
/**
 * What an app passes to `mountDemo()` on a business KYB page, mirroring `../moving-house/mount.ts`:
 * Northwind's drawers, the grant labels, the bookkeeping drawers, the caveat under a refusal
 * after the withdrawal, the tour, and the obligations the examiner view checks against the log.
 *
 *   const kyb = isBusinessKybPage(location.pathname, "registry", location.search);
 *   mountDemo({ app, registry: ORGS, holder: BUSINESS_KYB_HOLDER, runtime,
 *     ...(kyb ? { tour: businessKybTour(), lens: businessKybLens(),
 *       ledger: { compliance: [...KYB_COMPLIANCE] } } : mortgage) });
 */

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, grantPaths, type TourEnd, tourEnd } from "../lens-kit.js";
import { ORGS } from "../orgs.js";
import { type StepRuntime, type TourSteps, tourSteps } from "../steps.js";
import { DEMO, PATHS } from "./facts.js";
import { KYB_GRANT_CODES, KYB_GRANTS } from "./grants.js";
import { BUSINESS_KYB_LABELS } from "./labels.js";
import { TOUR } from "./tour.js";

/** The business KYB demo's holder, from the holder registry: Northwind Logistics LLC. */
export const BUSINESS_KYB_HOLDER: Readonly<{ id: HolderId; name: string }> = Object.freeze({
  id: HOLDERS.northwind.id,
  name: HOLDERS.northwind.short,
});

export const BUSINESS_KYB_DRAWERS: readonly { path: string; label: string }[] = Object.freeze([
  { label: "Profile", path: "/profile/" },
  { label: "Credentials", path: `/${PATHS.credentials}` },
  { label: "Inbox", path: `/${PATHS.inbox}` },
  { label: "Sharing agreements", path: "/policies/" },
  { label: "Consent records", path: "/consents/" },
]);

/** The caveat under a refused read after a withdrawal (`{org}` and `{holder}` are filled in). */
export const BUSINESS_KYB_REVOKE_CAVEAT =
  "{org} keeps its own due diligence record, as the rules require. What has ended is its access to {holder}'s records.";

export interface BusinessKybLensOptions {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
  recordDrawers: string[];
  revokeCaveat: string;
  grantsHref: string;
  ledgerHref: string;
}

export function businessKybLens(): BusinessKybLensOptions {
  const grants: BusinessKybLensOptions["grants"] = {};
  for (const code of KYB_GRANT_CODES) {
    const spec = KYB_GRANTS[code];
    grants[`/policies/${code.toLowerCase()}`] = {
      label: `the grant to ${ORGS[spec.to].short}`,
      paths: grantPaths([spec], spec.to),
      purpose: spec.purposeText,
      to: spec.to,
      until: spec.untilLabel,
    };
  }
  return {
    drawers: BUSINESS_KYB_DRAWERS.map((drawer) => ({ ...drawer })),
    grants,
    grantsHref: appUrl("wallet", "kyb/sharing"),
    labels: { ...BUSINESS_KYB_LABELS },
    ledgerHref: appUrl("wallet", "kyb/ledger"),
    recordDrawers: [`/${PATHS.inbox}`, "/policies/", "/consents/"],
    revokeCaveat: BUSINESS_KYB_REVOKE_CAVEAT,
  };
}

/** What the Lens says once the tour is over. */
const END: TourEnd = tourEnd(
  "business-kyb",
  "wallet",
  "Due diligence from the source, kept current",
  "Alder Bank and Brackenridge worked from the registry's signed records. When an owner sold up, each saw the new ownership in the same place, and Alder keeps the file the rules require.",
);

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. Given the page's
 * runtime, the step card can do the steps a visitor missed (`steps.ts`).
 */
export function businessKybTour(runtime?: StepRuntime): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  end: TourEnd;
} & TourSteps {
  return {
    demo: DEMO,
    end: END,
    holder: BUSINESS_KYB_HOLDER.id,
    steps: [...TOUR],
    ...tourSteps(DOABLE, () => import("./steps.js"), runtime),
  };
}

const CDD_RULE =
  "https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1010/subpart-B/section-1010.230";
/** Who the customer is: a bank's customer identification program. (1010.230 is about its owners.) */
const CIP_RULE =
  "https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1020/subpart-B/section-1020.220";
const BSA_RULE =
  "https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1020/subpart-B/section-1020.210";

/**
 * The obligations the examiner view (step 12) checks against the log. Each is evidenced only by
 * entries the pods and the banks actually produced; one with no matching entry shows as not
 * evidenced. Patterns are `EvidencePattern`s from `@mortgage/lens` (typed structurally here so
 * content does not depend on the Lens package).
 */
export interface KybComplianceItem {
  id: string;
  obligation: string;
  rule: string;
  source?: string;
  evidence: Record<string, unknown>[];
}

export const KYB_COMPLIANCE: readonly KybComplianceItem[] = Object.freeze([
  {
    evidence: [
      {
        actor: { org: "bank" },
        kind: "read",
        path: `/${PATHS.identity}`,
        pod: "northwind",
        status: 200,
      },
      { kind: "verified", org: "bank" },
    ],
    id: "identify-customer",
    obligation: "Identify and verify the legal entity customer",
    rule: "31 CFR 1020.220(a)(2)",
    source: CIP_RULE,
  },
  {
    evidence: [
      {
        actor: { org: "bank" },
        kind: "read",
        path: `/${PATHS.ownership}`,
        pod: "northwind",
        status: 200,
      },
      { kind: "write", path: "/kyb/cdd/northwind", pod: "bank" },
    ],
    id: "ownership-prong",
    obligation: "Identify each individual owning 25% or more of the business",
    rule: "31 CFR 1010.230(d)(1)",
    source: CDD_RULE,
  },
  {
    evidence: [
      {
        actor: { org: "bank" },
        kind: "read",
        path: `/${PATHS.officers}`,
        pod: "northwind",
        status: 200,
      },
    ],
    id: "control-prong",
    obligation: "Identify one individual who controls the business",
    rule: "31 CFR 1010.230(d)(2)",
    source: CDD_RULE,
  },
  {
    evidence: [
      { kind: "write", path: "/kyb/reviews/northwind-ownership", pod: "bank" },
      {
        actor: { org: "business-lender" },
        kind: "read",
        path: `/${PATHS.ownership}`,
        pod: "northwind",
        status: 200,
      },
    ],
    id: "monitoring",
    obligation: "Keep beneficial ownership information current",
    rule: "31 CFR 1020.210(a)(2)(v)",
    source: BSA_RULE,
  },
  {
    evidence: [
      { kind: "write", path: "/kyb/cdd/northwind", pod: "bank" },
      { actor: { org: "bank" }, kind: "denied", pod: "northwind" },
    ],
    id: "retention",
    obligation: "Keep the due diligence record after the account closes",
    rule: "31 CFR 1010.230(i)",
    source: CDD_RULE,
  },
]);

export {
  BUSINESS_KYB_PAGES,
  BUSINESS_KYB_PROVE_PATH,
  isBusinessKybPage,
} from "./pages.js";

/** The steps `steps.ts` can do for the visitor: its table is loaded only when they ask. */
const DOABLE: readonly string[] = [];

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}
