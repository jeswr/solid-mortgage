// AUTHORED-BY Claude Opus 5.6
/**
 * The plain-word names of what is in Alex's data vault, by pod-relative path (leading slash). The
 * Lens and the ledger use these, so a visitor reads "Employment and income" and not the last
 * segment of a URL.
 */
export const MORTGAGE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  "/banking/payment-mandate": "Autopay instruction",
  "/consents/g4-credit-report-authorisation": "Credit report authorisation",
  "/consents/g4-given": "Consent record: Juniper",
  "/consents/g4-withdrawn": "Withdrawal record: Juniper",
  "/credentials/assets": "Bank account summary",
  "/credentials/credit-summary": "Credit summary",
  "/credentials/credit-summary-anchor": "Credit summary (for proofs)",
  "/credentials/employment-income": "Employment and income",
  "/credentials/employment-income-anchor": "Employment and income (for proofs)",
  "/identity/identity-credential": "Identity credential",
  "/insurance/evidence-of-insurance": "Evidence of insurance",
  "/mortgage/closing/": "Closing documents",
  "/mortgage/closing/owners-policy": "Owner's title policy",
  "/mortgage/closing/recording-receipt": "Recording receipt",
  "/mortgage/closing/settlement-statement": "Settlement statement",
  "/mortgage/closing/signed/mortgage": "Signed mortgage",
  "/mortgage/closing/signed/promissory-note": "Signed promissory note",
  "/mortgage/closing/signed/warranty-deed": "Signed warranty deed",
  "/mortgage/closing/title-commitment": "Title commitment",
  "/mortgage/juniper/": "Loan documents from Juniper",
  "/mortgage/juniper/application": "Loan application",
  "/mortgage/juniper/appraisal": "Appraisal report",
  "/mortgage/juniper/closing-disclosure": "Closing Disclosure",
  "/mortgage/juniper/initial-escrow-statement": "Initial escrow statement",
  "/mortgage/juniper/loan-estimate": "Loan Estimate",
  "/mortgage/juniper/sale-notice": "Notice of the loan's sale",
  "/mortgage/juniper/score-notice": "Credit score notice",
  "/mortgage/juniper/servicing-transfer-notice": "Notice of servicing transfer (Juniper)",
  "/mortgage/servicing/": "Servicing documents",
  "/mortgage/servicing/escrow-statement": "Escrow statement",
  "/mortgage/servicing/transfer-notice": "Notice of servicing transfer (Marigold)",
  "/policies/g4": "Sharing agreement: Juniper",
  "/profile/card": "Name and public profile",
  "/profile/contact": "Contact details",
  "/property/purchase-agreement": "Purchase agreement",
  "/property/subject-property": "Property details",
});
