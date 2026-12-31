// AUTHORED-BY Claude Opus 5.5
/**
 * The nine tour steps of the small business loan demo (flows.md section 6). Step ids are the
 * normative ids of `docs/rebuild/video-scripts.md` ("Small business loan"). This file holds the
 * copy and what each step must show; `journey.ts` holds what each step does to the pods.
 *
 * `action.target` names are `data-tour` attributes on the bank's business banking page, the
 * state's Department of Revenue page, Brackenridge's loan pages and the wallet's loan screens.
 * Step 9 is a summary step; its page still reads the log the pods produced.
 */

import type { PodEvent, TourStep } from "@mortgage/demo-kit/contracts";
import { DAY } from "./facts.js";

export { DEMO } from "./facts.js";

type Pod = PodEvent["pod"];
type Org = PodEvent["actor"]["org"];

const by = (org: Org): PodEvent["actor"] => ({ org }) as PodEvent["actor"];
const read = (pod: Pod, path: string, org?: Org): Partial<PodEvent> => ({
  kind: "read",
  method: "GET",
  path,
  pod,
  status: 200,
  ...(org === undefined ? {} : { actor: by(org) }),
});
const write = (pod: Pod, path: string, org?: Org): Partial<PodEvent> => ({
  kind: "write",
  path,
  pod,
  ...(org === undefined ? {} : { actor: by(org) }),
});
const acl = (kind: "grant" | "revoke", path: string): Partial<PodEvent> => ({
  kind,
  method: "PUT",
  path: `${path}.acl`,
  pod: "northwind",
});

export const CHAPTERS = Object.freeze([
  "1 Data from the source",
  "2 The application",
  "3 While the loan runs",
  "Summary",
] as const);

export const TOUR: readonly TourStep[] = Object.freeze([
  {
    action: { label: "Keep my data vault up to date", target: "bank-business-publish-cash-flow" },
    app: "bank",
    body: "Northwind needs a loan for two trucks. As Jordan Blake, ask Alder Bank to add a signed cash flow record to Northwind's data vault, a Solid pod. It covers the past year. Press Keep my data vault up to date.",
    chapter: "1 Data from the source",
    clock: { day: DAY.cashFlow },
    done: { event: write("northwind", "/finance/cash-flow", "bank") },
    expect: [
      write("northwind", "/policies/s1"),
      acl("grant", "/finance/cash-flow"),
      write("northwind", "/finance/cash-flow", "bank"),
    ],
    id: "publish-cash-flow",
    lens: {
      chips: [
        { kind: "grant", label: "Alder Bank: may write one record" },
        { kind: "pod write", label: "Cash flow, 12 months" },
      ],
      headline: "The bank gives the company its own figures, signed",
    },
    mode: "interactive",
    path: "business",
    realWorld: {
      rule: "A lender may ask for bank statements to see how much cash a business has available for payments.",
      stage: "Preparing to borrow",
    },
    title: "The bank fills in Northwind's cash flow",
  },
  {
    action: { label: "Request tax clearance", target: "state-revenue-issue-tax" },
    app: "state",
    body: "As Jordan, ask the state for proof of Northwind's tax filings. Press Request tax clearance. In this example, the state signs a clearance with an annual revenue range. Northwind's wallet saves it in the vault.",
    chapter: "1 Data from the source",
    clock: { day: DAY.tax },
    done: { event: write("northwind", "/credentials/tax-compliance") },
    expect: [
      write("state", "/issued/tax-compliance-northwind-v1", "state"),
      write("northwind", "/credentials/tax-compliance"),
    ],
    id: "tax-compliance",
    lens: {
      chips: [{ kind: "credential", label: "Tax clearance" }],
      headline: "Returns filed, signed by the revenue department",
    },
    mode: "interactive",
    path: "revenue",
    realWorld: {
      rule: "What a tax clearance covers and how to request one vary by state.",
      stage: "Preparing to borrow",
    },
    title: "The state confirms tax filings",
  },
  {
    action: { label: "Approve", target: "wallet-loan-approve-s2" },
    app: "wallet",
    body: "Northwind wants to borrow $150,000 for two trucks. Press Approve. For 30 days, Brackenridge Bank can read identity, ownership, tax clearance and cash flow to decide on the loan. It can also write and read back three documents.",
    chapter: "2 The application",
    clock: { day: DAY.apply },
    // S2's documents are written in path order: the loan terms come last.
    done: { event: acl("grant", "/loans/brackenridge/terms") },
    expect: [
      write("northwind", "/policies/s2"),
      write("northwind", "/consents/s2-given"),
      acl("grant", "/credentials/tax-compliance"),
      acl("grant", "/finance/cash-flow"),
      acl("grant", "/loans/brackenridge/terms"),
    ],
    id: "apply",
    lens: {
      chips: [
        { kind: "grant", label: "Brackenridge: four records, 30 days" },
        { kind: "grant", label: "Credit decision" },
      ],
      headline: "Four records to review, three documents to deliver",
      notShared: ["Signing authority", "Bank statements and transactions"],
    },
    mode: "interactive",
    path: "loan/requests",
    realWorld: {
      rule: "Banks generally obtain certified beneficial ownership details when a covered business opens its first account. Some equipment loans paid directly to a vendor are exempt (31 CFR 1010.230).",
      stage: "Loan application",
    },
    title: "Northwind applies to Brackenridge",
  },
  {
    action: { label: "Run the assessment", target: "lender-loan-assess" },
    app: "business-lender",
    body: "As Tomas Whitfield, the lender's credit officer, check the loan application. Press Run the assessment. Brackenridge reads the four records, checks each signature with its issuer, and works out whether twelve months of cash flow cover the new payment.",
    chapter: "2 The application",
    clock: { day: DAY.apply },
    done: { event: write("business-lender", "/credit/northwind/assessment", "business-lender") },
    expect: [
      read("northwind", "/credentials/org-identity", "business-lender"),
      read("northwind", "/credentials/beneficial-ownership", "business-lender"),
      read("northwind", "/credentials/tax-compliance", "business-lender"),
      read("northwind", "/finance/cash-flow", "business-lender"),
      { kind: "verified", org: "business-lender" },
    ],
    id: "assessment",
    lens: {
      chips: [
        { kind: "pod read", label: "Four records read" },
        { kind: "credential", label: "Four signatures checked" },
      ],
      headline: "Read from the vault: nothing exported, nothing retyped",
    },
    mode: "interactive",
    path: "loan",
    realWorld: {
      rule: "A lender can compare cash available for debt payments with the payments due. This loan calls for at least $1.25 for each $1 due.",
      stage: "Underwriting",
    },
    title: "Brackenridge assesses the loan",
  },
  {
    action: { label: "Approve and send", target: "lender-loan-decide" },
    app: "business-lender",
    body: "Cash flow covers the payments 1.76 times, above the required 1.25. Press Approve and send. Brackenridge writes its decision, the loan terms and the notice of the decision into Northwind's vault.",
    chapter: "2 The application",
    clock: { day: DAY.decision },
    done: { event: write("northwind", "/loans/brackenridge/notice-of-action", "business-lender") },
    expect: [
      write("northwind", "/loans/brackenridge/decision", "business-lender"),
      write("northwind", "/loans/brackenridge/terms", "business-lender"),
      write("northwind", "/loans/brackenridge/notice-of-action", "business-lender"),
    ],
    id: "decision",
    lens: {
      chips: [
        { kind: "pod write", label: "Decision and terms" },
        { kind: "pod write", label: "Notice of the decision" },
      ],
      headline: "The decision and its reasons, written back to the borrower",
    },
    mode: "interactive",
    path: "loan/decision",
    realWorld: {
      rule: "Assume ordinary business credit and gross revenue of $1 million or less last fiscal year. Regulation B generally gives the lender 30 days after receiving a complete application to notify the applicant (12 CFR 1002.9).",
      stage: "Credit decision",
    },
    title: "The decision, written back",
  },
  {
    action: { label: "Approve", target: "wallet-loan-approve-s3" },
    app: "wallet",
    body: "As Jordan, let the lender check cash flow each quarter. Press Approve. The bank can read the full record. It agrees to check coverage and average month-end balance once a quarter. You can end access early or at repayment.",
    chapter: "3 While the loan runs",
    clock: { day: DAY.decision },
    // Leaving at the agreement can cut off the write that gives the bank its quarterly read.
    done: { event: acl("grant", "/finance/cash-flow") },
    expect: [
      write("northwind", "/policies/s3"),
      write("northwind", "/consents/s3-given"),
      acl("grant", "/finance/cash-flow"),
    ],
    id: "monitoring",
    lens: {
      chips: [{ kind: "grant", label: "Brackenridge: until the loan is repaid" }],
      headline: "Access for one purpose, while the loan is open",
    },
    mode: "interactive",
    path: "loan/requests",
    realWorld: {
      rule: "This loan agreement gives Northwind a choice. It can allow a quarterly cash flow check or send a signed compliance certificate each quarter.",
      stage: "Loan servicing",
    },
    title: "A quarterly check, while the loan runs",
  },
  {
    action: { label: "Run the quarter's test", target: "lender-loan-quarter" },
    app: "business-lender",
    body: "Three months later, check the loan conditions as Tomas. Press Run the quarter's test. The 30-day access has ended and Alder has signed the new figures. Brackenridge reads the record, checks the signature and tests both conditions.",
    chapter: "3 While the loan runs",
    clock: { day: DAY.quarter },
    done: {
      event: write("business-lender", "/credit/northwind/covenant-test-q1", "business-lender"),
    },
    expect: [
      write("northwind", "/consents/s2-expired"),
      write("northwind", "/finance/cash-flow", "bank"),
      read("northwind", "/finance/cash-flow", "business-lender"),
      write("business-lender", "/credit/northwind/covenant-test-q1", "business-lender"),
    ],
    id: "quarter",
    lens: {
      chips: [
        { kind: "pod read", label: "Quarterly read" },
        { kind: "grant", label: "30-day access ended" },
      ],
      headline: "The lender checks coverage and balance from the bank record",
    },
    mode: "interactive",
    path: "loan/covenants",
    realWorld: {
      rule: "The quarterly check covers cash flow and account balance. The loan agreement sets the reporting terms and what happens if a report is late.",
      stage: "Loan servicing",
    },
    title: "One quarter on: the covenant check",
  },
  {
    action: { label: "Loan repaid: withdraw", target: "wallet-loan-withdraw-s3" },
    app: "wallet",
    body: "Two years later, Northwind repays early. As Jordan, end the bank's access. Press Loan repaid: withdraw. We skip the intervening tests. The vault refuses Brackenridge's next read. The bank keeps its own credit file.",
    chapter: "3 While the loan runs",
    clock: { day: DAY.repaid },
    done: {
      event: {
        actor: by("business-lender"),
        kind: "denied",
        path: "/finance/cash-flow",
        pod: "northwind",
      },
    },
    expect: [
      write("northwind", "/consents/s3-withdrawn"),
      acl("revoke", "/finance/cash-flow"),
      {
        actor: by("business-lender"),
        kind: "denied",
        path: "/finance/cash-flow",
        pod: "northwind",
        status: 403,
      },
    ],
    id: "revoke",
    lens: {
      chips: [
        { kind: "grant", label: "Brackenridge: withdrawn" },
        { kind: "denied", label: "Brackenridge Bank" },
      ],
      headline: "Repaid, withdrawn, refused",
    },
    mode: "interactive",
    path: "loan/sharing",
    realWorld: {
      rule: "Ending access leaves the lender's existing copies in place. Retention periods depend on the records and the rules that apply.",
      stage: "Repayment",
    },
    title: "Repaid: the access ends",
  },
  {
    app: "wallet",
    body: "The log shows who read and wrote each record. Check the entries for the decision, the quarterly test and the refused read. The log alone cannot prove the lender met all its legal duties.",
    chapter: "Summary",
    clock: { day: DAY.repaid },
    done: {},
    expect: [],
    id: "ledger",
    lens: {
      chips: [{ kind: "pod read", label: "The access log" }],
      headline: "Two issuers, one lender, one decision written back",
    },
    mode: "summary",
    path: "loan/ledger",
    realWorld: {
      rule: "For a business application like this one, Regulation B generally calls for 12 months of record retention (12 CFR 1002.12). The log shows when files were saved.",
      stage: "Summary",
    },
    title: "Who used Northwind's data",
  },
]);

/** Every `data-tour` action target, for the apps' tests. */
export const ACTION_TARGETS: readonly string[] = Object.freeze(
  TOUR.flatMap((step) => (step.action === undefined ? [] : [step.action.target])),
);
