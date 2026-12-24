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

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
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
  "{org} keeps its own credit file, as lenders must. What has ended is its access to {holder}'s cash flow record.";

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
  "Brackenridge decided from cash flow the borrower's own bank signed, and records the register and the state signed. One covenant test read the same cash flow. Once the loan was repaid, its access ended.",
);

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. Given the page's
 * runtime, the step card can do the steps a visitor missed (`steps.ts`).
 */
export function smallBusinessLoanTour(runtime?: StepRuntime): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  end: TourEnd;
} & TourSteps {
  return {
    demo: DEMO,
    end: END,
    holder: SMALL_BUSINESS_LOAN_HOLDER.id,
    steps: [...TOUR],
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
    obligation: "Notify the applicant of the action taken on a completed application",
    rule: "12 CFR 1002.9(a)(1)(i)",
    source: REG_B,
  },
  {
    evidence: [
      { kind: "write", path: `/${LENDER_PATHS.assessment}`, pod: "business-lender" },
      { kind: "write", path: `/${LENDER_PATHS.notice}`, pod: "business-lender" },
    ],
    id: "retain-records",
    obligation: "Retain the application records and the notice for at least 12 months",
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
    obligation: "Stop reading the borrower's data once the loan is repaid",
    rule: "Sharing agreement, ends on repayment",
  },
]);

export { isSmallBusinessLoanPage, SMALL_BUSINESS_LOAN_PAGES } from "./pages.js";

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}

export { DEMO };
