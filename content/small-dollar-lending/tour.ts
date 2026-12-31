// AUTHORED-BY Claude Opus 5.5
/**
 * The twelve tour steps of the small-dollar lending demo (flows.md section 4). Step ids follow
 * the video narration (`video/small-dollar-lending/narration.md`). This file holds the copy and
 * what each step must show; `journey.ts` holds what each step does to the pods.
 *
 * `action.target` names are `data-tour` attributes on the lending sections of the wallet, the
 * payroll, bank and bureau apps, and on the Trueline, Finchly and Swiftline pages. Steps that only
 * show something (1 and 9) are summary steps; the pages they open still read and write the pods
 * for real. Each `done` event is the last request its step makes, so nothing a step does is
 * tagged with the next one.
 */

import type { AppNote, PodEvent, TourStep } from "@mortgage/demo-kit/contracts";
import { DAY } from "./facts.js";

export { DEMO } from "./facts.js";

type Pod = PodEvent["pod"];
type Org = PodEvent["actor"]["org"];

const actedBy = (org: Org): PodEvent["actor"] => ({ org }) as PodEvent["actor"];

const read = (pod: Pod, path: string, org?: Org): Partial<PodEvent> => ({
  kind: "read",
  method: "GET",
  path,
  pod,
  status: 200,
  ...(org === undefined ? {} : { actor: actedBy(org) }),
});
const write = (pod: Pod, path: string, org?: Org): Partial<PodEvent> => ({
  kind: "write",
  method: "PUT",
  path,
  pod,
  ...(org === undefined ? {} : { actor: actedBy(org) }),
});
/** A message, request or presentation appended to an inbox (the server names it). */
const post = (pod: Pod, org?: Org): Partial<PodEvent> => ({
  kind: "write",
  method: "POST",
  pod,
  status: 201,
  ...(org === undefined ? {} : { actor: actedBy(org) }),
});
const grant = (path: string): Partial<PodEvent> => ({
  kind: "grant",
  method: "PUT",
  path: `${path}.acl`,
  pod: "maya",
});
const revoke = (path: string): Partial<PodEvent> => ({
  kind: "revoke",
  method: "PUT",
  path: `${path}.acl`,
  pod: "maya",
});
const note = (kind: AppNote["kind"], org: AppNote["org"]): Partial<AppNote> => ({ kind, org });

export const CHAPTERS = Object.freeze([
  "1 Filling the vault",
  "2 Two lenders ask",
  "3 One decision",
  "4 Paid out",
  "5 Repaying, and leaving",
] as const);

export const TOUR: readonly TourStep[] = Object.freeze([
  {
    app: "wallet",
    body: "Maya Torres needs $2,000 this week to repair her car, and her credit history is only 14 months long. This is her data vault, still empty. The Lens shows every use of it.",
    chapter: "1 Filling the vault",
    clock: { day: DAY.apply },
    // Done when the page has listed the pod (a summary step opened by a deep link is never
    // "gone to", so it cannot complete on arrival).
    done: { event: read("maya", "/", "maya") },
    expect: [read("maya", "/", "maya"), read("maya", "/credentials/", "maya")],
    id: "vault",
    lens: {
      chips: [{ kind: "pod read", label: "Maya's vault" }],
      headline: "An empty data vault",
    },
    mode: "summary",
    path: "lending",
    realWorld: {
      rule: "A short credit history can lower a score even when every reported payment was on time. This demo uses a simplified score.",
      stage: "Before applying",
    },
    title: "Maya's data vault, empty",
  },
  {
    action: { label: "Verify identity", target: "idv-verify" },
    app: "idv",
    body: "Trueline checks Maya's ID and saves the result in her vault. Maya can show it to lenders that accept it. Trueline has no permission to read her records. Press Verify identity.",
    chapter: "1 Filling the vault",
    clock: { day: DAY.apply },
    done: { event: write("idv", "/issued/maya-identity", "idv") },
    expect: [
      post("maya", "idv"),
      write("maya", "/policies/s1"),
      write("maya", "/consents/s1-given"),
      grant("/credentials/identity"),
      write("maya", "/credentials/identity", "idv"),
    ],
    id: "identity",
    lens: {
      chips: [
        { kind: "grant", label: "Trueline: add one record" },
        { kind: "credential", label: "Identity" },
      ],
      headline: "Verified once, strongly, and reusable",
    },
    mode: "interactive",
    path: "check",
    realWorld: {
      rule: "US banks must have a procedure for verifying who a new customer is (31 CFR 1020.220). The bank stays answerable for the check.",
      stage: "Before applying",
    },
    title: "Verify identity, once",
  },
  {
    action: { label: "Send to my data vault", target: "payroll-lending-send" },
    app: "payroll",
    body: "Ledgerly runs payroll for Brightline Staffing and pays Maya's weekend delivery work. It signs a statement of both: $2,860 a month before tax. Press Send to my data vault.",
    chapter: "1 Filling the vault",
    clock: { day: DAY.apply },
    done: { event: write("payroll", "/issued/maya-employment-income-anchor", "payroll") },
    expect: [
      write("maya", "/consents/s2-given"),
      write("maya", "/credentials/employment-income", "payroll"),
      write("maya", "/credentials/employment-income-anchor", "payroll"),
    ],
    id: "income",
    lens: {
      chips: [
        { kind: "grant", label: "Ledgerly: add one record" },
        { kind: "credential", label: "Income" },
      ],
      headline: "Payroll signs her income once; she reuses it",
    },
    mode: "interactive",
    path: "lending",
    realWorld: {
      rule: "A lender may not discount income because it comes from part-time work, though it may ask how likely it is to continue (Regulation B, 12 CFR 1002.6(b)(5)).",
      stage: "Before applying",
    },
    title: "Ledgerly states her income",
  },
  {
    action: { label: "Send to my data vault", target: "bank-lending-send" },
    app: "bank",
    body: "Maya's account at Alder Bank shows 13 paydays on time and no returned payments in 90 days. Quillon's score leaves that out. Maya can share a signed summary with Finchly. Press Send to my data vault.",
    chapter: "1 Filling the vault",
    clock: { day: DAY.apply },
    done: { event: write("bank", "/issued/maya-returned-payments-anchor", "bank") },
    expect: [
      write("maya", "/consents/s3-given"),
      write("maya", "/credentials/cash-flow", "bank"),
      write("maya", "/credentials/cash-flow-score-anchor", "bank"),
      write("maya", "/credentials/returned-payments-anchor", "bank"),
    ],
    id: "cash-flow",
    lens: {
      chips: [
        { kind: "grant", label: "Alder: add one record" },
        { kind: "credential", label: "Cash flow" },
      ],
      headline: "Her bank record, signed, and hers to carry",
    },
    mode: "interactive",
    path: "lending/cash-flow",
    realWorld: {
      rule: "Alder Bank chooses to share this summary with Maya. A federal court has barred the CFPB from enforcing its Section 1033 rule during the agency’s review.",
      stage: "Before applying",
    },
    title: "Alder Bank summarizes cash flow",
  },
  {
    action: { label: "Send to my data vault", target: "bureau-lending-send" },
    app: "bureau",
    body: "Quillon sees 14 months of credit history and two accounts, both paid as agreed. That gives Maya a score of 612 in this example. Alder Bank requires 640 for this loan. Press Send to my data vault.",
    chapter: "1 Filling the vault",
    clock: { day: DAY.apply },
    done: { event: write("bureau", "/issued/maya-credit-summary", "bureau") },
    expect: [
      write("maya", "/consents/s4-given"),
      write("maya", "/credentials/credit-summary", "bureau"),
    ],
    id: "credit-summary",
    lens: {
      chips: [
        { kind: "grant", label: "Quillon: add one record" },
        { kind: "credential", label: "Credit summary" },
      ],
      headline: "Both views of Maya now sit side by side",
    },
    mode: "interactive",
    path: "lending",
    realWorld: {
      rule: "Consumers have a right to see their own credit file (FCRA, section 609).",
      stage: "Before applying",
    },
    title: "Quillon adds the credit summary",
  },
  {
    action: { label: "Prove to two lenders", target: "wallet-lending-prove" },
    app: "wallet",
    body: "With the yes or no proofs, Maya also lets Alder run a credit check and send its decision to her vault. Press Prove to two lenders. Finchly can quote without seeing her figures. Quillon can read Maya's permission for Alder's check.",
    chapter: "2 Two lenders ask",
    clock: { day: DAY.apply },
    done: { event: grant("/loans/alder/") },
    expect: [
      post("fintech-lender", "maya"),
      post("bank", "maya"),
      note("proof-verified", "fintech-lender"),
      note("proof-verified", "bank"),
      write("fintech-lender", "/quotes/maya", "fintech-lender"),
      write("bank", "/quotes/maya", "bank"),
      write("maya", "/consents/a1-credit-report-authorisation"),
    ],
    id: "prove",
    lens: {
      chips: [
        { kind: "proof", label: "Four yes answers" },
        { kind: "grant", label: "Alder: credit check, deliver a decision" },
      ],
      headline: "Two lenders got a yes, and neither has seen a figure",
      notShared: ["Income", "Cash-flow score", "Credit summary", "Transactions"],
    },
    mode: "interactive",
    path: "lending/prove",
    realWorld: {
      rule: "Finchly's quote is an estimate. Whether a prequalification counts as an application depends on how the lender responds (Regulation B, comment 2(f)-3).",
      stage: "Shopping",
    },
    title: "Proofs and permission for a credit check",
  },
  {
    action: { label: "Apply and share", target: "fintech-apply" },
    app: "fintech-lender",
    body: "Maya picks Finchly. To decide, it asks to read three records for 30 days: identity, income and bank summary. It also asks to run a credit check. She can end that sooner. Press Apply and share.",
    chapter: "3 One decision",
    clock: { day: DAY.apply },
    done: { event: grant("/credentials/identity") },
    expect: [
      post("maya", "fintech-lender"),
      write("maya", "/policies/l1"),
      write("maya", "/consents/l1-given"),
      write("maya", "/consents/l1-credit-report-authorisation"),
      grant("/credentials/cash-flow"),
    ],
    id: "apply",
    lens: {
      chips: [
        { kind: "grant", label: "Finchly: read three records, 30 days" },
        { kind: "pod write", label: "Agreement and consent record" },
      ],
      headline: "Consent is on record before Finchly reads anything",
      notShared: ["Credit summary", "Transactions"],
    },
    mode: "interactive",
    path: "apply",
    realWorld: {
      rule: "A lender needs a permissible purpose to obtain a credit report. A credit transaction the consumer starts is one (FCRA, section 604).",
      stage: "Application",
    },
    title: "Apply to Finchly",
  },
  {
    action: { label: "Accept the loan", target: "fintech-accept" },
    app: "fintech-lender",
    body: "On the score alone, Finchly would decline Maya. Its policy also counts the signed pay and bank records she brought, so it approves. As Maya, press Accept the loan. Finchly may then keep the loan papers in her vault for 12 months.",
    chapter: "3 One decision",
    clock: { day: DAY.apply },
    done: { event: write("maya", "/loans/finchly/disclosure", "fintech-lender") },
    expect: [
      read("maya", "/credentials/identity", "fintech-lender"),
      read("maya", "/credentials/employment-income", "fintech-lender"),
      read("maya", "/credentials/cash-flow", "fintech-lender"),
      read("maya", "/consents/l1-credit-report-authorisation", "bureau"),
      note("org-to-org", "bureau"),
      write("maya", "/consents/l3-given"),
      grant("/loans/finchly/"),
      write("maya", "/loans/finchly/disclosure", "fintech-lender"),
    ],
    id: "decision",
    lens: {
      chips: [
        { kind: "pod read", label: "Three records" },
        { kind: "grant", label: "Finchly: loan papers, 12 months" },
        { kind: "pod write", label: "Loan disclosure" },
      ],
      headline:
        "Score alone: declined. With cash flow: approved. The loan disclosure is Maya's to keep",
    },
    mode: "interactive",
    path: "decision",
    realWorld: {
      rule: "For a consumer loan like this, lenders generally disclose the APR, finance charge, amount financed and total of payments before the borrower commits (Regulation Z, 12 CFR 1026.17–18).",
      stage: "Decision",
    },
    title: "Score alone declines. With cash flow, approved",
  },
  {
    app: "bank",
    body: "Alder uses Maya's credit score alone for this decision. Her 612 falls below its 640 minimum. Watch Alder send a notice with reasons to Maya's vault, then see her wallet end both permissions.",
    chapter: "3 One decision",
    clock: { day: DAY.apply },
    // The wallet checks this receipt after delivery, even on a return visit.
    done: { event: read("maya", "/consents/a1-expired", "maya") },
    expect: [
      read("maya", "/consents/a1-credit-report-authorisation", "bureau"),
      write("maya", "/loans/alder/adverse-action", "bank"),
      revoke("/loans/alder/"),
      write("maya", "/consents/a1-expired", "maya"),
    ],
    id: "decline-notice",
    lens: {
      chips: [
        { kind: "pod write", label: "Decline notice" },
        { kind: "grant", label: "Alder's permission ended" },
      ],
      headline: "The decline arrives with its reasons, in the vault",
    },
    mode: "summary",
    path: "lending/loans",
    realWorld: {
      rule: "Alder must notify Maya within 30 days of receiving her completed application. It gives the reasons now. It could instead explain how to request them within 60 days and provide them within 30 days of her request.",
      source: "reg-b-adverse-action",
      stage: "Decision",
    },
    title: "Alder Bank's decline, with reasons",
  },
  {
    action: { label: "Approve in my wallet", target: "payout-authorise" },
    app: "payout",
    body: "Swiftline Payouts sends the $2,000 to Maya's debit card. She lets it open one record, once: how much, and which card. Afterwards, try to open it again. Press Approve in my wallet.",
    chapter: "4 Paid out",
    clock: { day: DAY.apply },
    done: { event: write("maya", "/consents/l2-used", "maya") },
    expect: [
      write("maya", "/banking/payout-instruction", "maya"),
      write("maya", "/consents/l2-given"),
      grant("/banking/payout-instruction"),
      read("maya", "/banking/payout-instruction", "payout"),
      note("grant-used", "wallet"),
      revoke("/banking/payout-instruction"),
      write("payout", "/payouts/fl-2048", "payout"),
      note("org-to-org", "payout"),
    ],
    id: "payout",
    lens: {
      chips: [
        { kind: "grant", label: "Swiftline: look once" },
        { kind: "pod read", label: "Payout instruction" },
      ],
      headline: "The payment service saw the instruction and nothing else",
      notShared: ["Identity", "Income", "Cash flow", "Credit summary"],
    },
    mode: "interactive",
    path: "status",
    realWorld: {
      stage: "Funding",
    },
    title: "Paid out to her card",
  },
  {
    action: { label: "Make the payments", target: "fintech-pay" },
    app: "fintech-lender",
    body: "Press Make the payments to see a year of payments. Maya pays $90.75 every other Monday, 26 times. Finchly reports the loan to Quillon and adds a signed repayment record to Maya's vault if she still allows it.",
    chapter: "5 Repaying, and leaving",
    clock: { day: DAY.payoff },
    // Written last, also when Maya has ended Finchly's access and her vault takes no record.
    done: { event: write("fintech-lender", "/loans/fl-2048-closed", "fintech-lender") },
    expect: [
      read("maya", "/loans/finchly/disclosure", "fintech-lender"),
      write("maya", "/credentials/repayment-history", "fintech-lender"),
      post("bureau", "fintech-lender"),
      write("bureau", "/reports/maya-after-fl-2048", "bureau"),
      note("org-to-org", "fintech-lender"),
    ],
    id: "repayments",
    lens: {
      chips: [{ kind: "credential", label: "Repayment history" }],
      headline: "On-time payments build her file, and she holds the proof",
    },
    mode: "interactive",
    path: "servicing",
    realWorld: {
      rule: "A lender that reports to a credit bureau must report accurately (FCRA, section 623).",
      stage: "Repayment",
    },
    title: "Repayments build her file",
  },
  {
    action: { label: "Withdraw Finchly's access", target: "wallet-lending-revoke-finchly" },
    app: "wallet",
    body: "With the loan paid off, press Withdraw Finchly's access. If Maya already ended it, let Finchly try the loan papers again. Her vault refuses the request. Access to her income and bank summary lasted at most 30 days.",
    chapter: "5 Repaying, and leaving",
    clock: { day: DAY.payoff },
    done: {
      event: {
        actor: actedBy("fintech-lender"),
        kind: "denied",
        path: "/loans/finchly/disclosure",
        pod: "maya",
      },
    },
    expect: [
      write("maya", "/consents/l3-withdrawn"),
      revoke("/loans/finchly/"),
      post("fintech-lender", "maya"),
      {
        actor: actedBy("fintech-lender"),
        kind: "denied",
        path: "/loans/finchly/disclosure",
        pod: "maya",
        status: 403,
      },
    ],
    id: "revoke",
    lens: {
      chips: [
        { kind: "grant", label: "Finchly's access withdrawn" },
        { kind: "denied", label: "Finchly's next request" },
      ],
      headline: "Paid off, access ended: Finchly is refused",
    },
    mode: "interactive",
    path: "lending/sharing",
    realWorld: {
      rule: "Withdrawing permission stops further access under it. Finchly keeps its own loan file. Federal rules require lenders to keep certain records for specific periods.",
      stage: "After repayment",
    },
    title: "End access after payoff",
  },
]);

/** Every `data-tour` action target, for the apps' tests. */
export const ACTION_TARGETS: readonly string[] = Object.freeze(
  TOUR.flatMap((step) => (step.action === undefined ? [] : [step.action.target])),
);
