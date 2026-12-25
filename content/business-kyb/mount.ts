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

import type { LensEntry, TourStep } from "@mortgage/demo-kit/contracts";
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
  "{org} keeps what is already on its own file, as its rules require. What has ended is its access to {holder}'s vault.";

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
  "Two banks worked from the register's signed records. When Dana's share grew to 30%, each saw that she must now be identified, and neither waited for a form or the next review.",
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
 * The obligations Alder Bank's examiner view (step 12) checks against Alder's own entries in the
 * log. Each is evidenced only by entries the pods and the bank actually produced; one with no matching entry shows as not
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

/**
 * Does a log entry belong on `bank`'s own examiner screen? Its requests, its store and its notes
 * do, and so does Northwind's permission to it: the agreement, the consent and the access rules
 * that name it alone. Another bank's activity never does.
 */
export function onBanksFile(entry: LensEntry, bank: "bank" | "business-lender"): boolean {
  if (entry.source === "app") return entry.org === bank;
  if (entry.actor.org === bank || entry.pod === bank) return true;
  if (entry.pod !== BUSINESS_KYB_HOLDER.id || entry.kind === "read") return false;
  const code = KYB_GRANT_CODES.find((each) => KYB_GRANTS[each].to === bank)?.toLowerCase();
  if (entry.path === `/policies/${code}` || entry.path.startsWith(`/consents/${code}-`))
    return true;
  const named = [...(entry.acl?.granted ?? []), ...(entry.acl?.revoked ?? [])]
    .map((rule) => /\/pods\/([^/]+)\/profile\/card#me$/.exec(rule.agent)?.[1])
    .filter((owner) => owner !== BUSINESS_KYB_HOLDER.id);
  return named.length > 0 && named.every((owner) => owner === bank);
}

/** The steps that happen at Alder Bank, for its examiner screen's timeline. */
export const ALDER_STEPS: readonly string[] = Object.freeze([
  "onboarding-consent",
  "due-diligence",
  "both-banks",
  "examiner",
]);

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
    // Nothing in this demo writes such a record, so the row says it is not evidenced: this is the
    // check the account still waits for.
    evidence: [{ kind: "write", path: "/kyb/identities/", pod: "bank" }],
    id: "verify-people",
    obligation:
      "Obtain the company's certification and verify each person's identity (neither shown)",
    rule: "31 CFR 1010.230(b)(1)–(2)",
    source: CDD_RULE,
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
      { kind: "write", path: "/kyb/reviews/northwind-ownership", pod: "bank" },
    ],
    id: "monitoring",
    obligation: "Keep beneficial ownership information current",
    rule: "31 CFR 1020.210(a)(2)(v)",
    source: BSA_RULE,
  },
  {
    evidence: [
      { kind: "write", path: "/kyb/cdd/northwind", pod: "bank" },
      {
        actor: { org: "bank" },
        kind: "read",
        path: "/kyb/cdd/northwind",
        pod: "bank",
        status: 200,
      },
    ],
    id: "retention",
    obligation: "Keep a due diligence record of our own, for five years after the account closes",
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
const DOABLE: readonly string[] = [
  "org-identity",
  "officer",
  "ownership",
  "onboarding-consent",
  "due-diligence",
  "disclosed-grant",
  "ownership-change",
  "both-banks",
  "revoke",
];

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}
