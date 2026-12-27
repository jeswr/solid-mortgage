// AUTHORED-BY Claude Fable 5.2
/**
 * The 24 tour steps of the mortgage journey (design.md section b.5). This file holds the copy
 * and what each step must show; `journey.ts` holds what each step does to the pods.
 *
 * - `action.target` and `done.target` are `data-tour` names. The app lanes put them on the
 *   elements; the full list is in README.md.
 * - `expect` lists pod requests and app notes the step must produce. A pod entry is matched on
 *   pod, path, method, status and kind. `actor` is left out: who may act is already fixed by the
 *   access rules the pod enforces. A `done` event that several organisations could produce names
 *   its actor's organisation (`actedBy`); the tour matches patterns as deep partials.
 * - Complete on the final handoff. Earlier writes can leave an unfinished file if Next
 *   navigates away when the settling timer expires.
 * - Paths are relative to the pod, with a leading slash. `/inbox/` is a POST to the container.
 * - Steps 7 and 21 start in another app and finish in the wallet. The starting app calls the
 *   request half (`requestApplicationAccess`, `requestServicerAccess`), the wallet approves, and
 *   the completion half (`completeApplicationAccess`, `completeServicerConnection`) runs after
 *   the approval, inside the same step, so its writes count towards the step's `expect` list.
 * - `realWorld.rule` states the rule as it applies in the United States. A rule that could not be
 *   re-checked against its primary source is listed in README.md.
 */

import type { AppNote, PodEvent, TourStep } from "@mortgage/demo-kit/contracts";
import type { OrgSlug } from "@mortgage/demo-kit/registry";
import { CONFIRMATIONS, CREDIT, DAY, EMPLOYMENT, LOAN, PREQUALIFICATION } from "./facts.js";
import type { GrantCode } from "./grants.js";

const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`;

type Pod = PodEvent["pod"];

/**
 * An actor pattern naming only the organisation. `Partial<PodEvent>` types a whole actor, but the
 * tour's matcher compares nested objects key by key, so `{ org }` alone is the pattern meant.
 */
const actedBy = (org: Pod): PodEvent["actor"] => ({ org }) as PodEvent["actor"];

const read = (pod: Pod, path: string): Partial<PodEvent> => ({
  kind: "read",
  method: "GET",
  path,
  pod,
  status: 200,
});
const put = (pod: Pod, path: string, status: 201 | 204 = 201): Partial<PodEvent> => ({
  kind: "write",
  method: "PUT",
  path,
  pod,
  status,
});
/** A message or request POSTed to an inbox container. */
const post = (pod: Pod): Partial<PodEvent> => ({
  kind: "write",
  method: "POST",
  path: "/inbox/",
  pod,
  status: 201,
});
/** An access-control document written with at least one new permission. */
const grant = (path: string, status: 201 | 204 = 201): Partial<PodEvent> => ({
  kind: "grant",
  method: "PUT",
  path: `${path}.acl`,
  pod: "alex",
  status,
});
/** An access-control document written with permissions removed and none added. */
const revoke = (path: string): Partial<PodEvent> => ({
  kind: "revoke",
  method: "PUT",
  path: `${path}.acl`,
  pod: "alex",
  status: 204,
});
const note = (kind: AppNote["kind"], org: OrgSlug): Partial<AppNote> => ({ kind, org });

/** The tour's demo id (`TourStep` tags and `?tour=<demo>`). */
export const DEMO = "mortgage";

/** Review comes first on every action that grants access to Alex's data vault. */
export const REQUESTS: Readonly<Record<string, readonly GrantCode[]>> = {
  "payroll-share": ["G1"],
  "bank-share": ["G2"],
  "bureau-share": ["G3"],
  "apply-consent": ["G4"],
  "order-services": ["G5", "G6"],
  "insurance-bind": ["G7"],
  "servicer-connect": ["G8"],
};

export const permissionsFor = (step: string): readonly GrantCode[] => REQUESTS[step] ?? [];
const REVIEW = "Show me the request";

export const CHAPTERS = Object.freeze([
  "Welcome",
  "1 Get ready",
  "2 Shop",
  "3 Apply",
  "4 Processing",
  "5 Closing",
  "6 After closing",
  "Summary",
] as const);

export const TOUR: readonly TourStep[] = Object.freeze([
  {
    action: { label: "Start", target: "tour-start" },
    app: "welcome",
    body: `Help Alex Rivera buy a ${usd(LOAN.purchasePriceUsd)} home. With Alex’s permission, a lender and investor can check the same signed records in Alex’s data vault. Press Start.`,
    chapter: "Welcome",
    clock: { day: DAY.credentials },
    done: { event: read("alex", "/") },
    expect: [read("alex", "/")],
    id: "welcome",
    lens: {
      chips: [{ kind: "pod read", label: "Alex opens the data vault" }],
      headline: "Alex decides who can open records in the data vault.",
    },
    mode: "interactive",
    path: "/",
    realWorld: {
      stage: "Before the mortgage",
      rule: "Lenders need evidence for their decisions. Other companies may hold copies or check directly with an approved provider.",
    },
    title: "Buying a home? Meet Alex",
  },
  {
    action: { label: REVIEW, target: "payroll-sign-send" },
    app: "payroll",
    body: "Ledgerly handles payroll for Alex’s employer. “Sign and send” or “Do it for me” lets Ledgerly send signed proof of Alex’s job and pay to the data vault.",
    chapter: "1 Get ready",
    clock: { day: DAY.credentials },
    done: { event: put("payroll", "/issued/employment-income-anchor") },
    expect: [
      post("alex"),
      grant("/credentials/employment-income"),
      put("alex", "/credentials/employment-income"),
      put("alex", "/credentials/employment-income-anchor"),
      put("payroll", "/issued/employment-income"),
      put("payroll", "/issued/employment-income-anchor"),
    ],
    id: "payroll-share",
    lens: {
      chips: [
        { kind: "grant", label: "Payroll may deliver" },
        { kind: "credential", label: "Employment and income" },
        { kind: "pod write" },
      ],
      headline: "Ledgerly signed Alex’s pay record. Pay stubs stayed with payroll.",
      notShared: [
        "Pay stubs and pay history stay with Ledgerly",
        "Ledgerly can send the pay record but cannot open anything in the data vault",
      ],
    },
    mode: "interactive",
    path: "/share",
    realWorld: {
      rule: "Lenders can check pay with the employer or a verification vendor. This investor guide generally limits income documents to four months at the note date.",
      source: "C6",
      stage: "Getting documents together",
    },
    title: "Get a signed pay record",
  },
  {
    action: { label: REVIEW, target: "bank-send" },
    app: "bank",
    body: "Alder Bank offers this service voluntarily. Alex asks for a signed summary of two account balances. Transactions stay at the bank. “Do it for me” approves.",
    chapter: "1 Get ready",
    clock: { day: DAY.credentials },
    done: { event: put("bank", "/issued/assets") },
    expect: [
      post("alex"),
      grant("/credentials/assets"),
      put("alex", "/credentials/assets"),
      put("bank", "/issued/assets"),
    ],
    id: "bank-share",
    lens: {
      chips: [
        { kind: "grant", label: "Bank may deliver" },
        { kind: "credential", label: "Assets" },
        { kind: "pod write" },
      ],
      headline: "Alder shared account balances. The transactions stayed at the bank.",
      notShared: [
        "Transactions stay with the bank",
        "All but the last four digits of each account number",
      ],
    },
    mode: "interactive",
    path: "/share",
    realWorld: {
      rule: "A participating bank can provide data with permission. Lenders can also accept statements. The investor guide used here generally limits asset documents to four months at the note date.",
      source: "C6",
      stage: "Getting documents together",
    },
    title: "Get a bank balance summary",
  },
  {
    action: { label: REVIEW, target: "bureau-send" },
    app: "bureau",
    body: "Quillon asks to send a credit score and total monthly debt. Juniper orders a separate report for underwriting. “Do it for me” approves.",
    chapter: "1 Get ready",
    clock: { day: DAY.credentials },
    done: { event: put("bureau", "/issued/credit-summary-anchor") },
    expect: [
      post("alex"),
      grant("/credentials/credit-summary"),
      put("alex", "/credentials/credit-summary"),
      put("alex", "/credentials/credit-summary-anchor"),
      put("bureau", "/issued/credit-summary"),
      put("bureau", "/issued/credit-summary-anchor"),
    ],
    id: "bureau-share",
    lens: {
      chips: [
        { kind: "grant", label: "Credit bureau may deliver" },
        { kind: "credential", label: "Credit summary" },
        { kind: "pod write" },
      ],
      headline: "Alex can shop for a loan without sharing the full credit report.",
      notShared: ["The full credit file stays with the bureau"],
    },
    mode: "interactive",
    path: "/summary",
    realWorld: {
      rule: "A valid credit report for the loan can be reissued for underwriting. Alex’s shopping summary alone does not meet Juniper’s requirements.",
      source: "C24",
      stage: "Getting documents together",
    },
    title: "Get a credit summary",
  },
  {
    action: { label: "Prove to two lenders", target: "wallet-prove" },
    app: "wallet",
    body: `Is Alex earning at least ${usd(PREQUALIFICATION.minimumMonthlyIncomeUsd)} a month? Is the credit score at least ${PREQUALIFICATION.minimumCreditScore}? The wallet proves both answers on this device. Press Prove to two lenders.`,
    chapter: "2 Shop",
    clock: { day: DAY.credentials },
    done: { note: note("proof-verified", "lender") },
    expect: [
      read("lender-b", "/prequalification/challenge"),
      read("lender", "/prequalification/challenge"),
      post("lender-b"),
      post("lender"),
      note("proof-verified", "lender-b"),
      note("proof-verified", "lender"),
    ],
    id: "wallet-prove",
    lens: {
      chips: [{ kind: "proof", label: "Income and credit score thresholds" }],
      headline: "Both lenders can check the answers. Neither sees the exact figures.",
      notShared: [
        `Monthly income of ${usd(EMPLOYMENT.monthlyGrossIncomeUsd)}`,
        `Credit score of ${CREDIT.consumerSummaryScore}`,
        "Employer, accounts and address",
        "Neither lender has access to the data vault",
      ],
    },
    mode: "interactive",
    path: "/prove",
    realWorld: {
      rule: "Pre-qualification is an estimate from unverified or lightly checked information. It is not a commitment to lend.",
      source: "C23",
      stage: "Pre-qualification",
    },
    title: "Compare lenders without showing exact figures",
  },
  {
    app: "lender-b",
    body: "Copperfield Mortgage received two yes answers. It can check who signed the records behind them. Look at what the lender received.",
    chapter: "2 Shop",
    clock: { day: DAY.credentials },
    done: { event: read("lender-b", "/quotes/prequalification"), target: "lender-b-received" },
    expect: [read("lender-b", "/quotes/prequalification")],
    id: "lender-b-received",
    lens: {
      chips: [{ kind: "proof", label: "Checked by Copperfield" }],
      headline: "Copperfield never received Alex’s income or credit score.",
      notShared: ["Income", "Credit score", "Any document from the data vault"],
    },
    mode: "summary",
    path: "/received",
    realWorld: {
      rule: "Lenders use these terms differently. Here both offers are preliminary estimates. Juniper checks the actual records after Alex applies.",
      source: "C23",
      stage: "Pre-qualification",
    },
    title: "What did Copperfield learn?",
  },
  {
    action: { label: REVIEW, target: "wallet-approve-g4" },
    app: "wallet",
    body: "Juniper asks to read your records and run a credit check. You can decline. “Do it for me” approves.",
    chapter: "3 Apply",
    clock: { day: DAY.application },
    done: { event: put("alex", "/consents/g4-credit-report-authorisation") },
    expect: [
      post("alex"),
      put("alex", "/policies/g4"),
      put("alex", "/consents/g4-given"),
      grant("/credentials/", 204),
      grant("/identity/"),
      grant("/property/"),
      grant("/mortgage/juniper/"),
      put("alex", "/consents/g4-credit-report-authorisation"),
    ],
    id: "apply-consent",
    lens: {
      chips: [
        { kind: "grant", label: "Juniper may read" },
        { kind: "pod write", label: "Policy and consent record" },
      ],
      headline: "You decide what Juniper and its partners can read",
      notShared: ["Bank transactions", "Pay stubs", "The full credit file"],
    },
    mode: "interactive",
    path: "/requests",
    realWorld: {
      rule: "A lender needs a permissible purpose to obtain a credit report. A credit transaction the consumer starts is one (Fair Credit Reporting Act, section 604).",
      stage: "Application",
    },
    title: "Share with Juniper?",
  },
  {
    action: { label: "Submit application", target: "lender-submit-application" },
    app: "lender",
    body: "Juniper checks the signed records and fills in the application. The data vault holds only the last four digits of Alex’s Social Security number. The demo prefilled the rest. Press Submit application.",
    chapter: "3 Apply",
    clock: { day: DAY.application },
    done: { event: put("alex", "/mortgage/juniper/application") },
    expect: [
      read("alex", "/profile/card"),
      read("alex", "/identity/identity-credential"),
      read("alex", "/credentials/employment-income"),
      read("alex", "/credentials/assets"),
      read("alex", "/credentials/credit-summary"),
      read("alex", "/property/subject-property"),
      read("alex", "/property/purchase-agreement"),
      put("lender", "/loans/JHL-1001/application"),
      put("alex", "/mortgage/juniper/application"),
      note("verified", "lender"),
      note("clock", "lender"),
    ],
    id: "apply-submit",
    lens: {
      chips: [
        { kind: "pod read", label: "Juniper" },
        { kind: "credential", label: "Four checked at source" },
        { kind: "pod write", label: "Alex's copy of the application" },
      ],
      headline: "Juniper has all six items it needs to prepare a Loan Estimate.",
      notShared: [
        "Pay stubs and bank statements",
        "The data vault holds only the last four digits of the Social Security number",
      ],
    },
    mode: "interactive",
    path: "/application",
    realWorld: {
      rule: "The Loan Estimate clock starts with six items here. They are name, income, Social Security number, property address, estimated property value and loan amount sought. Juniper cannot require verifying documents first.",
      source: "C1",
      stage: "Application",
    },
    title: "Review Alex’s application",
  },
  {
    action: { label: "Pull credit and run underwriting", target: "desk-credit-aus" },
    app: "lender-desk",
    body: "Quillon checks Alex’s credit authorization and sends the report directly to Juniper. Juniper sends Alex a score notice and asks Castellan to check the loan. Press Pull credit and run underwriting.",
    chapter: "3 Apply",
    clock: { day: DAY.application },
    done: { event: put("lender", "/loans/JHL-1001/records/underwriting-findings") },
    expect: [
      post("bureau"),
      read("alex", "/consents/g4-credit-report-authorisation"),
      put("bureau", "/orders/JHL-1001/report"),
      put("alex", "/mortgage/juniper/score-notice"),
      post("aus"),
      read("alex", "/credentials/employment-income"),
      put("aus", "/casefiles/JHL-1001/findings"),
      put("lender", "/loans/JHL-1001/records/underwriting-findings"),
      note("org-to-org", "bureau"),
      note("org-to-org", "aus"),
    ],
    id: "desk-credit-aus",
    lens: {
      chips: [
        { kind: "pod read", label: "Credit authorization" },
        { kind: "pod write", label: "Score notice" },
        { kind: "pod read", label: "Underwriting service, by reference" },
      ],
      headline:
        "Alex’s data vault holds the authorization and score notice. Juniper gets the report directly.",
      notShared: [
        "Quillon shares the full report with Juniper and Castellan. It stays out of Alex’s data vault.",
      ],
    },
    mode: "interactive",
    path: "/loans/JHL-1001/credit",
    realWorld: {
      rule: "A mortgage lender that uses a credit score must give the applicant the score, its key factors and the Notice to the Home Loan Applicant.",
      source: "C8",
      stage: "Credit report and automated underwriting",
    },
    title: "Juniper orders its own credit report",
  },
  {
    app: "aus",
    body: "With Alex’s permission, Castellan checked the signed pay and bank records in the data vault. It recommends a decision. A person at Juniper makes it. Look at the checks.",
    chapter: "3 Apply",
    clock: { day: DAY.application },
    done: {
      event: read("aus", "/casefiles/JHL-1001/findings"),
      target: "aus-source-checks",
    },
    expect: [
      read("aus", "/casefiles/JHL-1001/source-checks/"),
      read("aus", "/casefiles/JHL-1001/findings"),
    ],
    id: "aus-source-checks",
    lens: {
      chips: [{ kind: "credential", label: "Two checked at source" }],
      headline: "Castellan checked the same two records Alex shared with Juniper.",
      notShared: ["Identity, property and contact details"],
    },
    mode: "summary",
    path: "/casefiles/JHL-1001/source-checks",
    realWorld: {
      rule: "The lender submits the casefile to an automated underwriting system. With a validation service, the system gets the verification report from the vendor itself.",
      source: "C9",
      stage: "Credit report and automated underwriting",
    },
    title: "How Castellan checked the loan",
  },
  {
    action: { label: "I intend to proceed", target: "lender-intent-to-proceed" },
    app: "lender",
    body: "Compare the loan terms, monthly payment and cash to close in the Loan Estimate. To tell Juniper that Alex wants to move forward, press I intend to proceed.",
    chapter: "3 Apply",
    clock: { day: DAY.loanEstimate },
    done: { event: put("lender", `/${CONFIRMATIONS["loan-estimate"]}`) },
    expect: [
      put("alex", "/mortgage/juniper/loan-estimate"),
      put("alex", "/mortgage/juniper/loan-estimate", 204),
      put("lender", `/${CONFIRMATIONS["loan-estimate"]}`),
      note("clock", "lender"),
    ],
    id: "intent-to-proceed",
    lens: {
      chips: [{ kind: "pod write", label: "Loan Estimate" }],
      headline: "Juniper sent Alex the Loan Estimate the day after the application.",
    },
    mode: "interactive",
    path: "/disclosures",
    realWorld: {
      rule: "Deliver or mail the Loan Estimate within three business days of application and at least seven business days before closing. Until Alex receives the estimate and indicates intent to proceed, only a bona fide, reasonable fee for the credit report is allowed.",
      source: "C2",
      stage: "Loan Estimate",
    },
    title: "Read the Loan Estimate",
  },
  {
    action: { label: REVIEW, target: "desk-order-services" },
    app: "lender-desk",
    body: "Juniper orders an appraisal, title work, a flood check and tax transcripts. “Do it for me” grants access to the appraiser and title agent.",
    chapter: "4 Processing",
    clock: { day: DAY.orders },
    // mortgageProgress also requires every appraiser and title rule.
    done: { event: grant("/mortgage/closing/") },
    expect: [
      post("appraisal"),
      post("title"),
      post("alex"),
      put("alex", "/consents/g5-given"),
      put("alex", "/consents/g6-given"),
      grant("/property/subject-property"),
      grant("/profile/card"),
      grant("/mortgage/closing/"),
      note("org-to-org", "lender"),
      note("no-solid", "lender-desk"),
    ],
    id: "order-services",
    lens: {
      chips: [
        { kind: "grant", label: "Appraiser may read" },
        { kind: "grant", label: "Title agent may read" },
        { kind: "no Solid in this step", label: "Flood determination and tax transcripts" },
      ],
      headline: "Each company gets permission to open only the records it needs.",
      notShared: [
        "Appraiser: no income, assets, credit or identity",
        "Title agent: no income, assets or credit",
      ],
    },
    mode: "interactive",
    path: "/loans/JHL-1001/verifications",
    realWorld: {
      rule: "The lender orders the appraisal. Loan production staff may not choose or influence the appraiser.",
      source: "C11",
      stage: "Processing",
    },
    title: "Juniper orders four checks",
  },
  {
    action: { label: "Submit the report", target: "appraisal-submit-report" },
    app: "appraisal",
    body: "After inspecting the house, Plumbline checks the property record and purchase contract. The appraiser signs the report and Juniper sends Alex a copy. Press Submit the report.",
    chapter: "4 Processing",
    clock: { day: DAY.appraisal },
    done: { event: put("alex", "/consents/g5-expired") },
    expect: [
      read("alex", "/property/subject-property"),
      read("alex", "/property/purchase-agreement"),
      put("appraisal", "/orders/PV-7731/appraisal"),
      post("lender"),
      put("alex", "/mortgage/juniper/appraisal"),
      revoke("/property/subject-property"),
      put("alex", "/consents/g5-expired"),
      note("org-to-org", "appraisal"),
      note("verified", "lender-desk"),
    ],
    id: "appraisal-report",
    lens: {
      chips: [
        { kind: "pod read", label: "Appraiser" },
        { kind: "credential", label: "Appraisal" },
        { kind: "pod write", label: "Alex's copy" },
      ],
      headline: "Plumbline saw the property and the contract. Alex’s finances stayed private.",
      notShared: [
        "Income",
        "Assets",
        "Credit",
        "The appraiser's access ended when the report was delivered",
      ],
    },
    mode: "interactive",
    path: "/orders/PV-7731/field",
    realWorld: {
      rule: "The creditor gives the applicant a copy of the appraisal promptly on completion, or three business days before closing, whichever is earlier.",
      source: "C13",
      stage: "Appraisal",
    },
    title: "The appraiser checks the property",
  },
  {
    action: { label: "Issue commitment", target: "title-issue-commitment" },
    app: "title",
    body: "Sextant checked public records, Alex’s name and the purchase contract. Its title commitment explains what the policy will cover and what needs to happen first. Press Issue commitment.",
    chapter: "4 Processing",
    clock: { day: DAY.titleCommitment },
    done: { event: put("lender", "/loans/JHL-1001/orders/title", 204) },
    expect: [
      read("alex", "/profile/card"),
      read("alex", "/property/purchase-agreement"),
      put("alex", "/mortgage/closing/title-commitment"),
      put("title", "/files/STE-2026-0417/commitment"),
      post("lender"),
      put("lender", "/loans/JHL-1001/orders/title", 204),
      note("org-to-org", "title"),
    ],
    id: "title-commitment",
    lens: {
      chips: [
        { kind: "pod read", label: "Title agent" },
        { kind: "credential", label: "Title commitment" },
        { kind: "pod write" },
      ],
      headline: "Sextant sent the terms of title insurance to Alex’s data vault.",
      notShared: ["Income", "Assets", "Credit", "Contact details"],
    },
    mode: "interactive",
    path: "/files/STE-2026-0417/commitment",
    realWorld: {
      rule: "A title commitment has Schedule A (what will be insured), Schedule B-I (requirements) and Schedule B-II (exceptions). The policy follows after closing.",
      source: "C14",
      stage: "Title search and commitment",
    },
    title: "See what title insurance covers",
  },
  {
    action: { label: REVIEW, target: "insurer-bind" },
    app: "insurer",
    body: "Wrenfield uses the property record and appraisal to insure the home starting at closing. “Do it for me” shares both and binds coverage.",
    chapter: "4 Processing",
    clock: { day: DAY.insurance },
    done: { event: put("lender", "/loans/JHL-1001/pointers/evidence-of-insurance") },
    expect: [
      post("alex"),
      put("alex", "/consents/g7-given"),
      read("alex", "/property/subject-property"),
      read("alex", "/mortgage/juniper/appraisal"),
      put("alex", "/insurance/evidence-of-insurance"),
      read("alex", "/insurance/evidence-of-insurance"),
      put("lender", "/loans/JHL-1001/pointers/evidence-of-insurance"),
      note("verified", "lender"),
    ],
    id: "insurance-bind",
    lens: {
      chips: [
        { kind: "grant", label: "Insurer may deliver" },
        { kind: "pod read", label: "Property facts" },
        { kind: "credential", label: "Evidence of insurance" },
        { kind: "pod write" },
      ],
      headline: "Wrenfield reuses the appraisal and Juniper checks the signed evidence",
      notShared: ["Income", "Assets", "Credit", "The loan application"],
    },
    mode: "interactive",
    path: "/quote",
    realWorld: {
      rule: "Lenders require homeowner's insurance on the property, with the lender named as mortgagee, before closing.",
      source: "C16",
      stage: "Homeowner's insurance",
    },
    title: "Set up homeowners insurance",
  },
  {
    action: { label: "Refresh employment and clear to close", target: "desk-refresh-clear" },
    app: "lender-desk",
    body: "Ledgerly replaces the pay record with a freshly signed one. Juniper checks it, then an underwriter clears the loan for closing. Press Refresh employment and clear to close.",
    chapter: "4 Processing",
    clock: { day: DAY.clearToClose },
    done: { event: put("lender", "/loans/JHL-1001/decision") },
    expect: [
      post("payroll"),
      put("alex", "/credentials/employment-income", 204),
      post("lender"),
      read("alex", "/credentials/employment-income"),
      put("lender", "/loans/JHL-1001/decision"),
      note("verified", "lender"),
      note("clock", "lender-desk"),
    ],
    id: "refresh-clear",
    lens: {
      chips: [
        { kind: "credential", label: "Employment, re-issued" },
        { kind: "pod write", label: "Ledgerly" },
        { kind: "pod read", label: "Juniper" },
      ],
      headline: "Juniper confirmed Alex’s job without asking for another pay stub.",
    },
    mode: "interactive",
    path: "/loans/JHL-1001/conditions",
    realWorld: {
      rule: "For this salaried borrower, the investor guide calls for an employment check within 10 business days of the note date. The underwriter decides whether to clear the loan.",
      source: "C4",
      stage: "Underwriting and clear to close",
    },
    title: "Check employment again before closing",
  },
  {
    action: { label: "I have received this", target: "lender-cd-received" },
    app: "lender",
    body: "Compare the final loan terms and costs with the Loan Estimate. Alex needs at least three business days to review them before closing. Press I have received this.",
    chapter: "5 Closing",
    clock: { day: DAY.closingDisclosure },
    done: { event: put("lender", `/${CONFIRMATIONS["closing-disclosure"]}`) },
    expect: [
      put("alex", "/mortgage/juniper/closing-disclosure"),
      put("alex", "/mortgage/juniper/closing-disclosure", 204),
      put("lender", `/${CONFIRMATIONS["closing-disclosure"]}`),
      note("clock", "lender"),
    ],
    id: "cd-received",
    lens: {
      chips: [{ kind: "pod write", label: "Closing Disclosure" }],
      headline: "Alex’s receipt sets the earliest date for closing.",
    },
    mode: "interactive",
    path: "/disclosures",
    realWorld: {
      rule: "The consumer must receive the Closing Disclosure at least three business days before closing. Here a business day is every day except Sundays and federal holidays.",
      source: "C2",
      stage: "Closing Disclosure",
    },
    title: "Review the Closing Disclosure",
  },
  {
    action: { label: "Sign as Alex (simulated)", target: "title-sign" },
    app: "title",
    body: "Check your loan amount, monthly payment and cash to close. You sign as Alex. The seller signs the deed separately.",
    chapter: "5 Closing",
    clock: { day: DAY.closing },
    // A prior withdrawal also ends payroll access. Both cases require escrow delivery.
    done: { event: put("alex", "/consents/g1-expired") },
    expect: [
      post("title"),
      put("alex", "/mortgage/closing/signed/promissory-note"),
      put("alex", "/mortgage/closing/signed/mortgage"),
      put("alex", "/mortgage/closing/signed/warranty-deed"),
      put("alex", "/mortgage/closing/settlement-statement"),
      put("alex", "/mortgage/juniper/initial-escrow-statement"),
      revoke("/credentials/employment-income"),
      put("alex", "/consents/g1-expired"),
      note("no-solid", "title"),
    ],
    id: "closing-sign",
    lens: {
      chips: [
        { kind: "pod write", label: "Signed copies and settlement statement" },
        { kind: "no Solid in this step", label: "Funding and disbursement" },
      ],
      headline: "Sextant sends signed copies to your data vault",
      notShared: [
        "The registered original of the note is held for the lender",
        "The deed and the mortgage go to the county",
        "Ledgerly can no longer update the employment record",
      ],
    },
    mode: "interactive",
    path: "/files/STE-2026-0417/closing",
    realWorld: {
      rule: "The right to rescind within three business days does not apply to a loan to buy the home.",
      source: "C18",
      stage: "Closing",
    },
    title: "Signing at the closing table",
  },
  {
    action: { label: "Record", target: "county-record" },
    app: "county",
    body: "Sextant sends both documents to Marlow County for the public record. The county doesn’t need access to Alex’s data vault. Press Record.",
    chapter: "5 Closing",
    clock: { day: DAY.closing },
    done: { event: { ...post("lender"), actor: actedBy("title") } },
    expect: [
      post("county"),
      put("county", "/records/2026-0048113"),
      put("county", "/records/2026-0048114"),
      put("alex", "/mortgage/closing/recording-receipt"),
      { ...post("lender"), actor: actedBy("title") },
      note("org-to-org", "county"),
    ],
    id: "county-record",
    lens: {
      chips: [{ kind: "pod write", label: "Recording receipt" }],
      headline: "The land records are public. Sextant sends Alex a private receipt.",
      notShared: ["The county reads nothing from Alex’s data vault."],
    },
    mode: "interactive",
    path: "/intake",
    realWorld: {
      rule: "The settlement agent records the deed and the security instrument with the county. Recorded documents are public. State law sets the details.",
      stage: "Recording",
    },
    title: "Record the deed and mortgage",
  },
  {
    action: { label: "Deliver the loan", target: "desk-deliver-loan" },
    app: "lender-desk",
    body: "Juniper sells the loan to Castellan and sends Alex notices about ownership and servicing. The electronic note’s registry number is a reference. Transfer of control is separate. Press Deliver the loan.",
    chapter: "6 After closing",
    clock: { day: DAY.sale, endDay: DAY.transferNotice },
    done: { event: put("insurer", "/issued/evidence-of-insurance", 204) },
    expect: [
      put("lender", "/loans/JHL-1001/closing-record"),
      post("aus"),
      post("lender"),
      put("alex", "/mortgage/juniper/sale-notice"),
      put("alex", "/mortgage/closing/owners-policy"),
      revoke("/mortgage/closing/"),
      put("alex", "/mortgage/juniper/servicing-transfer-notice"),
      put("insurer", "/issued/evidence-of-insurance", 204),
      note("org-to-org", "lender"),
      note("org-to-org", "aus"),
    ],
    id: "deliver-loan",
    lens: {
      chips: [
        { kind: "no Solid in this step", label: "The sale" },
        { kind: "pod write", label: "Two notices and the owner's title policy" },
      ],
      headline: "Castellan owns the loan. Marigold will collect Alex’s payments.",
      notShared: [
        "Juniper transfers the loan directly to Castellan",
        "The title agent's access ended when the title policy was issued",
      ],
    },
    mode: "interactive",
    path: "/loans/JHL-1001/post-closing",
    realWorld: {
      rule: "For this sale, Castellan has 30 calendar days to send Alex written notice of the change in ownership. Servicing transfers separately.",
      source: "C19",
      stage: "Sale to an investor",
    },
    title: "Meet the new loan owner",
  },
  {
    action: { label: REVIEW, target: "wallet-approve-g8" },
    app: "wallet",
    body: "Marigold now collects payments. “Do it for me” shares contact details and proof of insurance. Autopay needs a separate yes.",
    chapter: "6 After closing",
    clock: { day: DAY.servicingTransfer },
    done: { event: put("alex", "/mortgage/servicing/escrow-statement") },
    expect: [
      post("servicer"),
      post("alex"),
      put("alex", "/consents/g8-given"),
      read("alex", "/profile/contact"),
      read("alex", "/insurance/evidence-of-insurance"),
      put("alex", "/mortgage/servicing/transfer-notice"),
      put("alex", "/mortgage/servicing/escrow-statement"),
      note("org-to-org", "lender"),
    ],
    id: "servicer-connect",
    lens: {
      chips: [
        { kind: "grant", label: "Marigold may read" },
        { kind: "pod read", label: "Contact details and insurance" },
        { kind: "pod write", label: "Transfer notice and escrow statement" },
      ],
      headline: "Marigold can deliver notices. Only Alex can turn on autopay.",
      notShared: ["Income", "Assets", "Credit", "Identity", "The loan application"],
    },
    mode: "interactive",
    path: "/requests",
    realWorld: {
      rule: "Here the old servicer gives notice at least 15 days before transfer and the new one no later than 15 days after. For 60 days starting on transfer day, payments the old servicer receives on time cannot count as late.",
      source: "C20",
      stage: "Servicing transfer",
    },
    title: "Share records with Marigold",
  },
  {
    action: { label: "Revoke", target: "wallet-revoke-juniper" },
    app: "wallet",
    body: "Choose “Review Juniper’s access” to see what Juniper, Castellan and Quillon can still read. Ending access leaves the loan in place. Press Revoke.",
    chapter: "6 After closing",
    clock: { day: DAY.revoke },
    done: { event: put("alex", "/consents/g4-withdrawn") },
    expect: [
      put("alex", "/consents/g4-withdrawn"),
      revoke("/credentials/"),
      revoke("/identity/"),
      revoke("/property/"),
      revoke("/mortgage/juniper/"),
    ],
    id: "revoke-juniper",
    lens: {
      chips: [
        { kind: "grant", label: "Juniper's access withdrawn" },
        { kind: "pod write", label: "Access rules rewritten" },
      ],
      headline: "Juniper and its partners can no longer use this permission.",
    },
    mode: "interactive",
    path: "/sharing",
    realWorld: {
      rule: "Withdrawing access leaves the lender’s filed copies in place. How long a lender must keep each record depends on the record and the rules that apply.",
      stage: "After the loan is sold",
    },
    title: "End Juniper’s access",
  },
  {
    action: { label: "Read bank data again", target: "desk-read-again" },
    app: "lender-desk",
    body: "Juniper keeps the loan file, including Alder’s dated balance summary. What it can no longer do is reopen that summary in Alex’s data vault. Press Read bank data again.",
    chapter: "6 After closing",
    clock: { day: DAY.revoke },
    done: {
      // Juniper's refusal only: Castellan's own refused read of the same slot must not count.
      event: {
        actor: actedBy("lender"),
        kind: "denied",
        method: "GET",
        path: "/credentials/assets",
        pod: "alex",
        status: 403,
      },
    },
    expect: [
      { kind: "denied", method: "GET", path: "/credentials/assets", pod: "alex", status: 403 },
      read("lender", "/loans/JHL-1001/application"),
    ],
    id: "denied-read",
    lens: {
      chips: [{ kind: "denied", label: "403, refused" }],
      headline: "Alex’s data vault blocked Juniper’s new request for bank data.",
    },
    mode: "interactive",
    path: "/loans/JHL-1001/verifications",
    realWorld: {
      rule: "Ending a permission blocks future reads through it. Lenders may already hold copies and have duties to keep them.",
      stage: "After the loan is sold",
    },
    title: "See what happens after withdrawal",
  },
  {
    app: "welcome",
    body: "Alex bought a home without uploading documents. Compare Juniper’s first and last requests in the log. The loan file stays with Juniper after access ends. Finish to see five lender questions.",
    chapter: "Summary",
    clock: { day: DAY.revoke },
    done: { event: read("alex", "/policies/"), target: "journey-ledger" },
    expect: [read("alex", "/policies/"), read("alex", "/consents/")],
    id: "ledger",
    lens: {
      chips: [{ kind: "pod read", label: "Policies and consent records" }],
      headline: "Alex can check who read each record and which requests the data vault refused.",
    },
    mode: "summary",
    path: "/journey",
    realWorld: {
      rule: "A reviewer needs to check the evidence and dates in the lender’s file. The access log shows which requests this vault received.",
      stage: "Looking back",
    },
    title: "Who saw Alex’s records?",
  },
] satisfies TourStep[]);

/**
 * The short version: get a record signed, prove without showing, approve, apply, re-verify,
 * withdraw, be refused, look back. The steps between are run for the visitor.
 */
export const SHORT_TOUR: readonly string[] = Object.freeze([
  "welcome",
  "payroll-share",
  "wallet-prove",
  "apply-consent",
  "apply-submit",
  "aus-source-checks",
  "refresh-clear",
  "revoke-juniper",
  "denied-read",
  "ledger",
]);

/** The source ids of design.md section a. A step may cite only these. */
export const SOURCE_IDS: readonly string[] = Object.freeze(
  Array.from({ length: 24 }, (_, index) => `C${index + 1}`),
);
