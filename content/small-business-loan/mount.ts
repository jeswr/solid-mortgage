// AUTHORED-BY Claude Opus 5.5
/**
 * What an app passes to `mountDemo()` on a small business loan page, mirroring
 * `../business-kyb/mount.ts`: Northwind's drawers, the grant labels, the bookkeeping drawers,
 * the caveat under a refusal after the withdrawal, the tour, and the obligations the examiner view
 * checks against the log.
 *
 *   const loan = isSmallBusinessLoanPage(location.pathname, "bank", location.search);
 *   mountDemo({ app, registry: ORGS, holder: SMALL_BUSINESS_LOAN_HOLDER, runtime,
 *     ...(loan ? { tour: smallBusinessLoanTour(), lens: smallBusinessLoanLens(),
 *       ledger: { compliance: [...LOAN_COMPLIANCE] } } : other) });
 *
 * Check it BEFORE `isBusinessKybPage`: demo 3 claims every page of the business-lender app.
 */

import type { AccessRule, LensEntry, TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import { webidPath } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, grantPaths, type TourEnd, tourEnd } from "../lens-kit.js";
import { type StepRuntime, type TourSteps, tourSteps } from "../steps.js";
import { DEMO, LENDER_PATHS, PATHS } from "./facts.js";
import { LOAN_GRANT_CODES, LOAN_GRANTS } from "./grants.js";
import { SMALL_BUSINESS_LOAN_LABELS } from "./labels.js";
import { TOUR } from "./tour.js";

/** The steps `steps.ts` can do for the visitor: its table is loaded only when they ask. */
const DOABLE: readonly string[] = [
  "publish-cash-flow",
  "tax-compliance",
  "apply",
  "assessment",
  "decision",
  "monitoring",
  "quarter",
  "revoke",
];

/** The demo's holder, from the holder registry: Northwind Logistics LLC. */
export const SMALL_BUSINESS_LOAN_HOLDER: Readonly<{ id: HolderId; name: string }> = Object.freeze({
  id: HOLDERS.northwind.id,
  name: HOLDERS.northwind.short,
});

export const SMALL_BUSINESS_LOAN_DRAWERS: readonly { path: string; label: string }[] =
  Object.freeze([
    { label: "Profile", path: "/profile/" },
    { label: "Credentials", path: `/${PATHS.credentials}` },
    { label: "Finance", path: `/${PATHS.finance}` },
    { label: "Loans", path: `/${PATHS.loans}` },
    { label: "Inbox", path: `/${PATHS.inbox}` },
    { label: "Sharing agreements", path: "/policies/" },
    { label: "Consent records", path: "/consents/" },
  ]);

/** The caveat under a refused read after a withdrawal (`{org}` and `{holder}` are filled in). */
export const SMALL_BUSINESS_LOAN_REVOKE_CAVEAT =
  "{org} keeps its own credit file. Its access to {holder}'s cash flow record has ended.";

export interface SmallBusinessLoanLensOptions {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
  recordDrawers: string[];
  revokeCaveat: string;
  grantsHref: string;
  ledgerHref: string;
}

export function smallBusinessLoanLens(): SmallBusinessLoanLensOptions {
  const grants: SmallBusinessLoanLensOptions["grants"] = {};
  for (const code of LOAN_GRANT_CODES) {
    const spec = LOAN_GRANTS[code];
    grants[`/policies/${code.toLowerCase()}`] = {
      label: spec.handle,
      paths: grantPaths(spec.permissions, spec.to),
      purpose: spec.purposeText,
      to: spec.to,
      until: spec.untilLabel,
    };
  }
  return {
    drawers: SMALL_BUSINESS_LOAN_DRAWERS.map((drawer) => ({ ...drawer })),
    grants,
    grantsHref: appUrl("wallet", "loan/sharing"),
    labels: { ...SMALL_BUSINESS_LOAN_LABELS },
    ledgerHref: appUrl("wallet", "loan/ledger"),
    recordDrawers: [`/${PATHS.inbox}`, "/policies/", "/consents/"],
    revokeCaveat: SMALL_BUSINESS_LOAN_REVOKE_CAVEAT,
  };
}

/** What the Lens says once the tour is over. */
const END: TourEnd = tourEnd(
  "small-business-loan",
  "wallet",
  "A business loan, decided on records from the source",
  "Brackenridge used signed records to decide on the loan. It checked the latest quarter of cash flow, then Northwind ended its access after repayment.",
);

/** Replaying a failed approval can rewrite unchanged rules as a grant. Count that
 * event only if the lender can read, either already under the application or now. */
function monitoringProgress() {
  const lenderRead = (rule: AccessRule) =>
    rule.agent.endsWith(webidPath("business-lender")) && rule.modes.includes("Read");
  let canRead = false;
  let approval: "none" | "pending" | "complete" = "none";
  return (entry: LensEntry) => {
    if (entry.source !== "pod" || entry.pod !== "northwind") return;
    if (entry.kind === "write" && entry.path === "/consents/s3-given") {
      approval = "pending";
      return { monitoring: false };
    }
    if (entry.kind === "write" && entry.path === "/consents/s3-withdrawn") {
      // Undo a partial approval, but keep a completed step after repayment.
      if (approval === "pending" || entry.tour?.step === "monitoring") {
        approval = "none";
        return { monitoring: false };
      }
    }
    if (entry.path !== `/${PATHS.cashFlow}.acl`) return;
    if (entry.acl?.revoked.some(lenderRead)) canRead = false;
    if (entry.acl?.granted.some(lenderRead)) canRead = true;
    if (entry.kind !== "grant") return;
    if (approval === "pending") approval = canRead ? "complete" : "none";
    // An unrelated grant would otherwise satisfy the guide's path matcher.
    return { monitoring: approval === "complete" };
  };
}

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. Given the page's
 * runtime, the step card can do the steps a visitor missed (`steps.ts`).
 */
export function smallBusinessLoanTour(runtime?: StepRuntime): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  progress: ReturnType<typeof monitoringProgress>;
  end: TourEnd;
} & TourSteps {
  return {
    demo: DEMO,
    end: END,
    holder: SMALL_BUSINESS_LOAN_HOLDER.id,
    steps: [...TOUR],
    progress: monitoringProgress(),
    ...tourSteps(DOABLE, () => import("./steps.js"), runtime),
  };
}

const REG_B = "https://www.ecfr.gov/current/title-12/chapter-X/part-1002/section-1002.9";
const REG_B_RECORDS = "https://www.ecfr.gov/current/title-12/chapter-X/part-1002/section-1002.12";

/** An obligation the examiner view checks against the log (see `../business-kyb/mount.ts`). */
export interface LoanComplianceItem {
  id: string;
  obligation: string;
  rule: string;
  source?: string;
  evidence: Record<string, unknown>[];
}

export const LOAN_COMPLIANCE: readonly LoanComplianceItem[] = Object.freeze([
  {
    evidence: [
      // By the lender: Northwind's wallet creates both empty when it grants the write.
      {
        actor: { org: "business-lender" },
        kind: "write",
        path: `/${PATHS.decision}`,
        pod: "northwind",
      },
      {
        actor: { org: "business-lender" },
        kind: "write",
        path: `/${PATHS.notice}`,
        pod: "northwind",
      },
    ],
    id: "notice-of-action",
    obligation: "Deliver the decision and notice to Northwind's vault",
    rule: "12 CFR 1002.9(a)(1)(i)",
    source: REG_B,
  },
  {
    evidence: [
      { kind: "write", path: `/${LENDER_PATHS.assessment}`, pod: "business-lender" },
      { kind: "write", path: `/${LENDER_PATHS.notice}`, pod: "business-lender" },
    ],
    id: "retain-records",
    obligation: "Save the assessment and a copy of the notice in the lender's file",
    rule: "12 CFR 1002.12(b)",
    source: REG_B_RECORDS,
  },
  {
    evidence: [
      { actor: { org: "business-lender" }, kind: "read", path: `/${PATHS.cashFlow}`, status: 200 },
      { kind: "write", path: "/credit/northwind/covenant-test-q1", pod: "business-lender" },
    ],
    id: "covenant-monitoring",
    obligation: "Test the loan's financial covenants (first quarter shown)",
    rule: "Loan agreement, covenants",
  },
  {
    evidence: [
      { kind: "write", path: "/consents/s3-withdrawn", pod: "northwind" },
      { actor: { org: "business-lender" }, kind: "denied", path: `/${PATHS.cashFlow}` },
    ],
    id: "access-ends",
    obligation: "Record the withdrawal and a refused cash flow read",
    rule: "Sharing agreement, quarterly access",
  },
]);

export { isSmallBusinessLoanPage, SMALL_BUSINESS_LOAN_PAGES } from "./pages.js";

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}

export { DEMO };
