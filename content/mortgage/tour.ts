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
import { DAY } from "./facts.js";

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
    body: "Alex Rivera is buying a $425,000 house. With Alex’s permission, the lender and investor can check the same signed records in a data vault (a Solid pod). Follow the reads in the Lens. Press Start.",
    chapter: "Welcome",
    clock: { day: DAY.credentials },
    done: { event: read("alex", "/") },
    expect: [read("alex", "/")],
    id: "welcome",
    lens: {
      chips: [{ kind: "pod read", label: "Alex reads the vault" }],
      headline: "Alex's data vault: one place, Alex decides who reads it",
    },
    mode: "interactive",
    path: "/",
    realWorld: {
      stage: "Before the mortgage",
      rule: "Lenders need evidence for their decisions. Other companies may hold copies or check directly with an approved provider.",
    },
    title: "Alex's data vault: Alex decides",
  },
  {
    action: { label: "Sign and send", target: "payroll-sign-send" },
    app: "payroll",
    body: "Ledgerly runs payroll for Alex's employer. Alex asks it for a signed statement of job and income. Ledgerly asks for one slot in the vault and writes the signed record. Here the demo approves for you; you decide the important ones. Press Sign and send.",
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
      headline:
        "A signed credential is written to the vault. The payroll provider keeps the source record",
      notShared: [
        "Pay stubs and pay history stay with Ledgerly",
        "Ledgerly can write its own credential. It cannot read anything in the vault",
      ],
    },
    mode: "interactive",
    path: "/share",
    realWorld: {
      rule: "Lenders can check pay with the employer or a verification vendor. This investor guide generally limits income documents to four months at the note date.",
      source: "C6",
      stage: "Getting documents together",
    },
    title: "Payroll signs Alex's employment record",
  },
  {
    action: { label: "Send", target: "bank-send" },
    app: "bank",
    body: "Alder Bank offers this service voluntarily. Alex asks for a signed summary of two accounts and approves delivery to the vault. Later, with permission, Juniper can check the balances without asking for uploads. Press Send.",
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
      headline: "Same pattern, different issuer",
      notShared: ["Transactions stay with the bank", "Full account numbers: last four digits only"],
    },
    mode: "interactive",
    path: "/share",
    realWorld: {
      rule: "A participating bank can provide data with permission. Lenders can also accept statements. The investor guide used here generally limits asset documents to four months at the note date.",
      source: "C6",
      stage: "Getting documents together",
    },
    title: "The bank signs an account summary",
  },
  {
    action: { label: "Send summary to my data vault", target: "bureau-send" },
    app: "bureau",
    body: "Quillon signs a summary of Alex’s credit file. One score and total monthly debt go to Alex’s vault for shopping around. Juniper orders a separate report for underwriting. Press Send.",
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
      headline: "Three issuers, one place, all verifiable later without calling them",
      notShared: ["The full credit file stays with the bureau"],
    },
    mode: "interactive",
    path: "/summary",
    realWorld: {
      rule: "A valid credit report for the loan can be reissued for underwriting. Alex’s shopping summary alone does not meet Juniper’s requirements.",
      source: "C24",
      stage: "Getting documents together",
    },
    title: "The bureau signs a credit summary",
  },
  {
    action: { label: "Prove to two lenders", target: "wallet-prove" },
    app: "wallet",
    body: "Two lenders ask the same two questions: is monthly income at least $7,000, and is the credit score at least 620? The wallet answers each with a proof made on this device. Neither lender sees the figures. Press Prove.",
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
      headline: "A proof, not the data: income ≥ $7,000 a month and score ≥ 620. No grant, no copy",
      notShared: [
        "Income: $8,500 a month",
        "Credit score: 742",
        "Employer, accounts and address",
        "Neither lender was given access to the vault",
      ],
    },
    mode: "interactive",
    path: "/prove",
    realWorld: {
      rule: "Pre-qualification is an estimate from unverified or lightly checked information. It is not a commitment to lend.",
      source: "C23",
      stage: "Pre-qualification",
    },
    title: "Prove two facts without showing them",
  },
  {
    app: "lender-b",
    body: "Copperfield Mortgage holds a yes to each question and the names of the issuers that vouch for the answers. It has no income figure, no score and no access to the vault. Look at what it received.",
    chapter: "2 Shop",
    clock: { day: DAY.credentials },
    done: { event: read("lender-b", "/quotes/prequalification"), target: "lender-b-received" },
    expect: [read("lender-b", "/quotes/prequalification")],
    id: "lender-b-received",
    lens: {
      chips: [{ kind: "proof", label: "Checked by Copperfield" }],
      headline: "What the lender holds: a yes, and who vouches for it",
      notShared: ["Income", "Credit score", "Any document from the vault"],
    },
    mode: "summary",
    path: "/received",
    realWorld: {
      rule: "Lenders use these terms differently. Here both offers are preliminary estimates. Juniper checks the actual records after Alex applies.",
      source: "C23",
      stage: "Pre-qualification",
    },
    title: "What the second lender holds",
  },
  {
    action: { label: "Approve", target: "wallet-approve-g4" },
    app: "wallet",
    body: "Alex chooses Juniper Home Loans, the cheaper of two quotes. Juniper asks to read identity, income, assets, credit summary and property, and names its underwriting service. Alex also authorises a credit report. Read the request, then press Approve.",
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
      headline:
        "A grant: which resources, why, until when, and who else (the underwriting service)",
      notShared: ["Bank transactions", "Pay stubs", "The full credit file"],
    },
    mode: "interactive",
    path: "/requests",
    realWorld: {
      rule: "A lender needs a permissible purpose to obtain a credit report. A credit transaction the consumer starts is one (Fair Credit Reporting Act, section 604).",
      stage: "Application",
    },
    title: "Juniper asks, Alex approves",
  },
  {
    action: { label: "Submit application", target: "lender-submit-application" },
    app: "lender",
    body: "Juniper fills the application from the vault. It checks each signature against the issuer's published key, and that nothing was revoked; no issuer has to answer a call. Alex types the Social Security number, because the vault holds only its last four digits. Press Submit.",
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
      headline:
        "The form is filled from the vault; each field shows its issuer. Six items complete: the clock starts",
      notShared: [
        "Pay stubs and bank statements",
        "The full Social Security number is stored in no vault",
      ],
    },
    mode: "interactive",
    path: "/application",
    realWorld: {
      rule: "The Loan Estimate clock starts with six items here. They are name, income, Social Security number, property address, estimated property value and loan amount sought. Juniper cannot require verifying documents first.",
      source: "C1",
      stage: "Application",
    },
    title: "Six items start the Loan Estimate clock",
  },
  {
    action: { label: "Pull credit and run underwriting", target: "desk-credit-aus" },
    app: "lender-desk",
    body: "Quillon checks Alex’s credit authorization in the vault and releases its three-bureau report directly to Juniper. The loan officer gives Alex the score notice and submits the file to Castellan for automated underwriting. Press the button.",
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
        "Alex’s vault holds the authorization and score notice. Juniper gets the report directly.",
      notShared: [
        "Quillon shares the full report with Juniper and Castellan. It stays out of Alex’s vault.",
      ],
    },
    mode: "interactive",
    path: "/loans/JHL-1001/credit",
    realWorld: {
      rule: "A mortgage lender that uses a credit score must give the applicant the score, its key factors and the Notice to the Home Loan Applicant.",
      source: "C8",
      stage: "Credit report and automated underwriting",
    },
    title: "The lender's own credit report",
  },
  {
    app: "aus",
    body: "Castellan did not take Juniper's word for the figures. It read income and assets in Alex's vault, as the grant allows, checked each signature, and took credit from the bureau's report. Its findings are a recommendation; a person at Juniper decides. Look at the checks.",
    chapter: "3 Apply",
    clock: { day: DAY.application },
    done: {
      event: read("aus", "/casefiles/JHL-1001/source-checks/"),
      target: "aus-source-checks",
    },
    expect: [
      read("aus", "/casefiles/JHL-1001/source-checks/"),
      read("aus", "/casefiles/JHL-1001/findings"),
    ],
    id: "aus-source-checks",
    lens: {
      chips: [{ kind: "credential", label: "Two checked at source" }],
      headline: "The underwriting service read income and assets at source, by reference",
      notShared: [
        "Identity, property and contact details: the grant gives Castellan two credentials only",
      ],
    },
    mode: "summary",
    path: "/casefiles/JHL-1001/source-checks",
    realWorld: {
      rule: "The lender submits the casefile to an automated underwriting system. With a validation service, the system gets the verification report from the vendor itself.",
      source: "C9",
      stage: "Credit report and automated underwriting",
    },
    title: "Underwriting checks the source itself",
  },
  {
    action: { label: "I intend to proceed", target: "lender-intent-to-proceed" },
    app: "lender",
    body: "Juniper delivers the Loan Estimate to Alex’s vault the next day. Once Alex has it, Juniper can record Alex’s decision in the same file. Compare the payment and cash to close, then press I intend to proceed.",
    chapter: "3 Apply",
    clock: { day: DAY.loanEstimate },
    done: { event: put("alex", "/mortgage/juniper/loan-estimate", 204) },
    expect: [
      put("alex", "/mortgage/juniper/loan-estimate"),
      put("alex", "/mortgage/juniper/loan-estimate", 204),
      note("clock", "lender"),
    ],
    id: "intent-to-proceed",
    lens: {
      chips: [{ kind: "pod write", label: "Loan Estimate" }],
      headline: "The Loan Estimate is delivered to the vault, inside the three-business-day limit",
    },
    mode: "interactive",
    path: "/disclosures",
    realWorld: {
      rule: "Deliver or mail the Loan Estimate within three business days of application and at least seven business days before closing. Until Alex receives the estimate and indicates intent to proceed, only a bona fide, reasonable fee for the credit report is allowed.",
      source: "C2",
      stage: "Loan Estimate",
    },
    title: "The Loan Estimate arrives on time",
  },
  {
    action: { label: "Order services", target: "desk-order-services" },
    app: "lender-desk",
    body: "The processor orders an appraisal, title work, a flood determination and tax transcripts. The appraiser and the title agent each ask Alex for the part they need. Here the demo approves both for Alex. Press Order services.",
    chapter: "4 Processing",
    clock: { day: DAY.orders },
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
      headline: "Four orders. Two need borrower data, and each asks for only its part",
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
    title: "Four orders, two requests to Alex",
  },
  {
    action: { label: "Submit the report", target: "appraisal-submit-report" },
    app: "appraisal",
    body: "A week later, Plumbline's appraiser has inspected the house. The appraiser reads the property record and the purchase contract from the vault, then signs the report for Juniper. Juniper puts Alex's copy in the vault. Press Submit.",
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
      headline: "The appraiser read the property and the contract. Not income, assets or credit",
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
    title: "The appraiser reads two documents",
  },
  {
    action: { label: "Issue commitment", target: "title-issue-commitment" },
    app: "title",
    body: "Sextant has searched the public records for 14 Larch Lane. It reads Alex's name and the purchase contract from the vault, then issues a title commitment: what it will insure, what must happen first, and what it will not cover. Press Issue commitment.",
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
      headline: "The title agent read the name and the contract. The commitment lands in the vault",
      notShared: ["Income", "Assets", "Credit", "Contact details"],
    },
    mode: "interactive",
    path: "/files/STE-2026-0417/commitment",
    realWorld: {
      rule: "A title commitment has Schedule A (what will be insured), Schedule B-I (requirements) and Schedule B-II (exceptions). The policy follows after closing.",
      source: "C14",
      stage: "Title search and commitment",
    },
    title: "A commitment, not a clean bill",
  },
  {
    action: { label: "Bind coverage", target: "insurer-bind" },
    app: "insurer",
    body: "Alex needs proof of insurance before closing. Wrenfield reuses the property record and appraisal to bind coverage starting at closing. Juniper reads the signed evidence in Alex’s vault. Press Bind coverage.",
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
    title: "Insurance without a form",
  },
  {
    action: { label: "Refresh employment and clear to close", target: "desk-refresh-clear" },
    app: "lender-desk",
    body: "Closing is a week away. Juniper must confirm Alex is still employed, so it asks Ledgerly. Ledgerly signs a new credential from today's payroll record and revokes the old one. The underwriter, a person, then clears the loan to close.",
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
      headline: "Re-verification is a re-issue, not a phone call. The old credential is revoked",
    },
    mode: "interactive",
    path: "/loans/JHL-1001/conditions",
    realWorld: {
      rule: "For this salaried borrower, the investor guide calls for an employment check within 10 business days of the note date. The underwriter decides whether to clear the loan.",
      source: "C4",
      stage: "Underwriting and clear to close",
    },
    title: "A fresh employment check before closing",
  },
  {
    action: { label: "I have received this", target: "lender-cd-received" },
    app: "lender",
    body: "Juniper delivers the Closing Disclosure into the vault: the final terms and costs. Alex must have it at least three business days before closing, so the date Alex receives it matters. Compare it with the Loan Estimate, then confirm receipt.",
    chapter: "5 Closing",
    clock: { day: DAY.closingDisclosure },
    done: { event: put("alex", "/mortgage/juniper/closing-disclosure", 204) },
    expect: [
      put("alex", "/mortgage/juniper/closing-disclosure"),
      put("alex", "/mortgage/juniper/closing-disclosure", 204),
      note("clock", "lender"),
    ],
    id: "cd-received",
    lens: {
      chips: [{ kind: "pod write", label: "Closing Disclosure" }],
      headline: "The Closing Disclosure is in the vault; three business days must pass",
    },
    mode: "interactive",
    path: "/disclosures",
    realWorld: {
      rule: "The consumer must receive the Closing Disclosure at least three business days before closing. Here a business day is every day except Sundays and federal holidays.",
      source: "C2",
      stage: "Closing Disclosure",
    },
    title: "Three business days before closing",
  },
  {
    action: { label: "Sign", target: "title-sign" },
    app: "title",
    body: "Closing day. Alex signs the note electronically with Sextant, the settlement agent, then the mortgage. The seller signs the deed. Alex's copies and the settlement statement go into the vault. The signing here is simulated. Press Sign.",
    chapter: "5 Closing",
    clock: { day: DAY.closing },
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
      headline: "Signed copies go to the vault. The originals follow their own rules",
      notShared: [
        "The registered original of the note is held for the lender",
        "The deed and the mortgage go to the county",
        "Ledgerly's access ended at closing",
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
    body: "Sextant sends the deed and the mortgage to the Marlow County recorder. Land records are public, so the county reads nothing from Alex's vault. Sextant then puts a receipt in the vault that links to the public record. Press Record.",
    chapter: "5 Closing",
    clock: { day: DAY.closing },
    done: { event: { ...post("lender"), actor: actedBy("title") } },
    expect: [
      post("county"),
      put("county", "/records/2026-0048113"),
      put("county", "/records/2026-0048114"),
      put("alex", "/mortgage/closing/recording-receipt"),
      { ...post("lender"), actor: actedBy("title") },
      note("no-solid", "county"),
    ],
    id: "county-record",
    lens: {
      chips: [
        { kind: "no Solid in this step", label: "The public land records" },
        { kind: "pod write", label: "Recording receipt" },
      ],
      headline: "No Solid here: land records are public. The receipt is linked from the vault",
    },
    mode: "interactive",
    path: "/intake",
    realWorld: {
      rule: "The settlement agent records the deed and the security instrument with the county. Recorded documents are public. State law sets the details.",
      stage: "Recording",
    },
    title: "The county records the deed",
  },
  {
    action: { label: "Deliver the loan", target: "desk-deliver-loan" },
    app: "lender-desk",
    body: "Castellan buys the loan. Juniper’s closing record includes the electronic note’s registry number. Transfer of control is a separate process outside this demo. Alex gets the sale notice, then the servicing notice and revised insurance evidence a week later.",
    chapter: "6 After closing",
    clock: { day: DAY.sale },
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
      headline: "The sale is between organisations. The notice to Alex lands in the vault",
      notShared: [
        "Castellan gets the closed loan from Juniper, not from the vault",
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
    title: "The loan is sold",
  },
  {
    action: { label: "Approve", target: "wallet-approve-g8" },
    app: "wallet",
    body: "Marigold now collects Alex's payments. The transfer needed no consent. Marigold reads three things: contact details, the insurance evidence and a payment instruction. It gets one drawer for its own notices. Alex approves and sets up the monthly payment. Press Approve.",
    chapter: "6 After closing",
    clock: { day: DAY.servicingTransfer },
    done: { event: put("alex", "/mortgage/servicing/escrow-statement") },
    expect: [
      post("servicer"),
      post("alex"),
      put("alex", "/consents/g8-given"),
      put("alex", "/banking/payment-mandate"),
      read("alex", "/profile/contact"),
      read("alex", "/insurance/evidence-of-insurance"),
      read("alex", "/banking/payment-mandate"),
      put("alex", "/mortgage/servicing/transfer-notice"),
      put("alex", "/mortgage/servicing/escrow-statement"),
      note("org-to-org", "lender"),
    ],
    id: "servicer-connect",
    lens: {
      chips: [
        { kind: "grant", label: "Marigold may read" },
        { kind: "pod read", label: "Three resources" },
        { kind: "pod write", label: "Transfer notice and escrow statement" },
      ],
      headline: "The new servicer reads three things, and has one drawer for its notices",
      notShared: ["Income", "Assets", "Credit", "Identity", "The loan application"],
    },
    mode: "interactive",
    path: "/requests",
    realWorld: {
      rule: "Here the old servicer gives notice at least 15 days before transfer and the new one no later than 15 days after. For 60 days starting on transfer day, payments the old servicer receives on time cannot count as late.",
      source: "C20",
      stage: "Servicing transfer",
    },
    title: "A new servicer, three things asked",
  },
  {
    action: { label: "Revoke", target: "wallet-revoke-juniper" },
    app: "wallet",
    body: "Juniper no longer owns or services the loan, but its permission would run for months more, for quality checks. Alex ends it now. That also ends the reads given through it, Castellan's and the credit bureau's. The records already checked stay on file. Press Revoke.",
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
      headline: "The permission is withdrawn, and the vault's access rule is removed",
    },
    mode: "interactive",
    path: "/sharing",
    realWorld: {
      rule: "Withdrawing access leaves the lender’s filed copies in place. How long a lender must keep each record depends on the record and the rules that apply.",
      stage: "After the loan is sold",
    },
    title: "Alex withdraws Juniper's access",
  },
  {
    action: { label: "Read bank data again", target: "desk-read-again" },
    app: "lender-desk",
    body: "Juniper keeps the loan file, including the dated balance summary Alder signed before application. What it can no longer do is reopen that summary in Alex’s vault. Press the button to compare the refusal with the filed copy.",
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
      headline: "403. The vault refused: Juniper's access has ended",
    },
    mode: "interactive",
    path: "/loans/JHL-1001/verifications",
    realWorld: {
      rule: "Ending a permission blocks future reads through it. Lenders may already hold copies and have duties to keep them.",
      stage: "After the loan is sold",
    },
    title: "Juniper asks again and is refused",
  },
  {
    app: "welcome",
    body: "Review Juniper’s last request in the log. Compare it with the successful read at application. The same record is on file, but the permission has ended. Open the five lender questions to discuss what happens if a check fails before closing.",
    chapter: "Summary",
    clock: { day: DAY.revoke },
    done: { event: read("alex", "/policies/"), target: "journey-ledger" },
    expect: [read("alex", "/policies/"), read("alex", "/consents/")],
    id: "ledger",
    lens: {
      chips: [{ kind: "pod read", label: "Policies and consent records" }],
      headline: "Who read what, which permissions ended and which requests the vault refused",
    },
    mode: "summary",
    path: "/journey",
    realWorld: {
      rule: "A reviewer needs to check the evidence and dates in the lender’s file. The access log shows which requests this vault received.",
      stage: "Looking back",
    },
    title: "Who read what, and under which grant",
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
