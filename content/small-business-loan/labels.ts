// AUTHORED-BY Claude Opus 5.6
/**
 * The plain-word names of what is in Northwind's data vault in the small business loan demo: the
 * business KYB demo's names (the same vault, one story later) and the loan's own.
 */
import { BUSINESS_KYB_LABELS } from "../business-kyb/labels.js";

export const SMALL_BUSINESS_LOAN_LABELS: Readonly<Record<string, string>> = Object.freeze({
  ...BUSINESS_KYB_LABELS,
  "/consents/s1-given": "Consent record: Alder Bank, cash flow",
  "/consents/s2-expired": "End record: Brackenridge, application",
  "/consents/s2-given": "Consent record: Brackenridge, application",
  "/consents/s3-given": "Consent record: Brackenridge, quarterly read",
  "/consents/s3-withdrawn": "Withdrawal record: Brackenridge, quarterly read",
  "/credentials/tax-compliance": "State tax clearance",
  "/finance/": "The Finance drawer",
  "/finance/cash-flow": "Cash flow record",
  "/inbox/request-s1-*": "Access request: Alder Bank, cash flow",
  "/inbox/request-s2-*": "Access request: Brackenridge, application",
  "/inbox/request-s3-*": "Access request: Brackenridge, quarterly read",
  "/loans/": "The Loans drawer",
  "/loans/brackenridge/": "Loan documents from Brackenridge",
  "/loans/brackenridge/decision": "Credit decision",
  "/loans/brackenridge/notice-of-action": "Notice of the decision",
  "/loans/brackenridge/terms": "Loan terms",
  "/policies/s1": "Sharing agreement: Alder Bank, cash flow",
  "/policies/s2": "Sharing agreement: Brackenridge, application",
  "/policies/s3": "Sharing agreement: Brackenridge, quarterly read",
  "bank:/issued/cash-flow-northwind-v*": "Cash flow record, as signed",
  "business-lender:/credit/": "Credit files",
  "business-lender:/credit/northwind/": "Credit file: Northwind",
  "business-lender:/credit/northwind/access-ended": "Note: quarterly read withdrawn",
  "business-lender:/credit/northwind/assessment": "Credit assessment: Northwind",
  "business-lender:/credit/northwind/covenant-test-q1": "First quarterly covenant test",
  "business-lender:/credit/northwind/decision": "Decision, the lender's copy",
  "business-lender:/credit/northwind/notice-of-action": "Notice, the lender's copy",
  "business-lender:/credit/northwind/terms": "Loan terms, the lender's copy",
  "state:/issued/tax-compliance-northwind-v*": "State tax clearance, as issued",
});
