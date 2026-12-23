// AUTHORED-BY Claude Opus 5.6
/**
 * Plain words for what is in Maya's data vault (by pod-relative path, leading slash) and for each
 * permission she gives. The Lens and the ledger use these, so a visitor reads "Bank account
 * summary" and "Alder's permission to add it", never a path or a grant code.
 */
import type { LendingGrantCode } from "./grants.js";

/** Each permission, as a phrase that also reads after "allowed by". */
export const GRANT_LABELS: Readonly<Record<LendingGrantCode, string>> = Object.freeze({
  A1: "Alder's permission to deliver a decision",
  L1: "Finchly's permission for this loan",
  L2: "Swiftline's permission to look once",
  S1: "Trueline's permission to add one record",
  S2: "Ledgerly's permission to add one record",
  S3: "Alder's permission to add one record",
  S4: "Quillon's permission to add one record",
});

const WHO: Readonly<Record<LendingGrantCode, string>> = Object.freeze({
  A1: "Alder, loan decision",
  L1: "Finchly",
  L2: "Swiftline",
  S1: "Trueline",
  S2: "Ledgerly",
  S3: "Alder, bank summary",
  S4: "Quillon",
});

const bookkeeping = Object.fromEntries(
  (Object.keys(WHO) as LendingGrantCode[]).flatMap((code) => {
    const slug = code.toLowerCase();
    return [
      [`/policies/${slug}`, `Sharing agreement: ${WHO[code]}`],
      [`/consents/${slug}-given`, `Consent record: ${WHO[code]}`],
      [`/consents/${slug}-expired`, `End-of-permission record: ${WHO[code]}`],
      [`/consents/${slug}-withdrawn`, `Withdrawal record: ${WHO[code]}`],
      [`/consents/${slug}-used`, `Used-once record: ${WHO[code]}`],
    ];
  }),
);

export const SMALL_DOLLAR_LABELS: Readonly<Record<string, string>> = Object.freeze({
  ...bookkeeping,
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
