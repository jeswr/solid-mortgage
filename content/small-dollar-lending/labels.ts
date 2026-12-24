// AUTHORED-BY Claude Opus 5.6
/**
 * Plain words for what is in Maya's data vault (by pod-relative path, leading slash) and for each
 * permission she gives. The Lens and the ledger use these, so a visitor reads "Bank account
 * summary" and "Alder's permission to add it", never a path or a grant code.
 */
import { STORE_LABELS } from "../lens-kit.js";
import type { LendingGrantCode } from "./grants.js";

/** Each permission, as a phrase that also reads after "allowed by". */
export const GRANT_LABELS: Readonly<Record<LendingGrantCode, string>> = Object.freeze({
  A1: "Alder's permission to deliver a decision",
  L1: "Finchly's permission to decide",
  L2: "Swiftline's permission to look once",
  L3: "Finchly's permission to look after the loan",
  S1: "Trueline's permission to add one record",
  S2: "Ledgerly's permission to add one record",
  S3: "Alder's permission to add one record",
  S4: "Quillon's permission to add one record",
});

const WHO: Readonly<Record<LendingGrantCode, string>> = Object.freeze({
  A1: "Alder, loan decision",
  L1: "Finchly, to decide",
  L2: "Swiftline",
  L3: "Finchly, loan papers",
  S1: "Trueline",
  S2: "Ledgerly",
  S3: "Alder, bank summary",
  S4: "Quillon",
});

const bookkeeping = Object.fromEntries(
  (Object.keys(WHO) as LendingGrantCode[]).flatMap((code) => {
    const slug = code.toLowerCase();
    return [
      [`/inbox/request-${slug}-*`, `Access request: ${WHO[code]}`],
      [`/policies/${slug}`, `Sharing agreement: ${WHO[code]}`],
      [`/consents/${slug}-given`, `Consent record: ${WHO[code]}`],
      [`/consents/${slug}-expired`, `End-of-permission record: ${WHO[code]}`],
      [`/consents/${slug}-withdrawn`, `Withdrawal record: ${WHO[code]}`],
      [`/consents/${slug}-used`, `Used-once record: ${WHO[code]}`],
    ];
  }),
);

export const SMALL_DOLLAR_LABELS: Readonly<Record<string, string>> = Object.freeze({
  ...STORE_LABELS,
  ...bookkeeping,
  "*:/inbox/prequalification-*": "Maya's proofs",
  "*:/prequalification/maya": "Questions for Maya",
  "*:/quotes/maya": "Maya's quote",
  "bank:/quotes/maya": "Maya's income check",
  "bank:/decisions/": "Loan decisions",
  "bank:/decisions/maya": "Decision on Maya's application",
  "bank:/inbox/scoredelivery-*": "Notice that the credit report is ready",
  "bank:/issued/maya-cash-flow": "Bank account summary, as issued",
  "bank:/issued/maya-cash-flow-score-anchor": "Cash-flow score, as issued (for proofs)",
  "bank:/issued/maya-returned-payments-anchor": "Returned payments, as issued (for proofs)",
  "bureau:/inbox/repaymentfurnishing-*": "Notice of repayments reported",
  "bureau:/inbox/scoreinquiry-*": "Credit report order",
  "bureau:/issued/maya-credit-summary": "Credit summary, as issued",
  "bureau:/reports/maya-after-fl-2048": "Maya's credit report after the loan",
  "bureau:/reports/maya-bank": "Credit report for Alder",
  "bureau:/reports/maya-fintech-lender": "Credit report for Finchly",
  "fintech-lender:/inbox/grant-withdrawn-*": "Notice that access was withdrawn",
  "fintech-lender:/inbox/payoutconfirmation-*": "Confirmation of the payout",
  "fintech-lender:/inbox/scoredelivery-*": "Notice that the credit report is ready",
  "fintech-lender:/issued/maya-repayment-history": "Repayment history, as issued",
  "fintech-lender:/loans/": "Loan files",
  "fintech-lender:/loans/fl-2048-access-ended": "Note that access ended",
  "fintech-lender:/loans/fl-2048-closed": "Loan closed",
  "fintech-lender:/loans/fl-2048-decision-access-ended": "Note that access ended early",
  "fintech-lender:/loans/fl-2048-decision": "Loan decision",
  "fintech-lender:/loans/fl-2048-furnishing": "Repayments reported to the bureau",
  "idv:/checks/": "Identity checks",
  "idv:/issued/maya-identity": "Identity record, as issued",
  "payout:/payouts/": "Payouts",
  "payout:/payouts/fl-2048": "Payout record",
  "payroll:/issued/maya-employment-income": "Employment and income, as issued",
  "payroll:/issued/maya-employment-income-anchor": "Employment and income, as issued (for proofs)",
  "/consents/": "The Consent records drawer",
  "/inbox/": "The Inbox drawer",
  "/policies/": "The Sharing agreements drawer",
  "/banking/": "The Banking drawer",
  "/banking/payout-instruction": "Payout instruction",
  "/consents/a1-credit-report-authorisation": "Credit check authorisation: Alder",
  "/consents/l1-credit-report-authorisation": "Credit check authorisation: Finchly",
  "/credentials/": "The Credentials drawer",
  "/credentials/cash-flow": "Bank account summary",
  "/credentials/cash-flow-score-anchor": "Cash-flow score (for proofs)",
  "/credentials/credit-summary": "Credit summary",
  "/credentials/employment-income": "Employment and income",
  "/credentials/employment-income-anchor": "Employment and income (for proofs)",
  "/credentials/identity": "Identity record",
  "/credentials/repayment-history": "Repayment history",
  "/credentials/returned-payments-anchor": "Returned payments (for proofs)",
  "/loans/": "The Loans drawer",
  "/loans/alder/": "Letters from Alder",
  "/loans/alder/adverse-action": "Alder's decline notice",
  "/loans/finchly/": "Loan documents from Finchly",
  "/loans/finchly/disclosure": "Loan disclosure",
  "/profile/": "The Profile drawer",
  "/profile/card": "Name and public profile",
});
