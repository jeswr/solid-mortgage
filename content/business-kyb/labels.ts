// AUTHORED-BY Claude Opus 5.6
import { STORE_LABELS } from "../lens-kit.js";

/**
 * The plain-word names of what is in Northwind's data vault in the business KYB demo, by
 * pod-relative path (leading slash). The Lens and the ledger use these, and no grant code
 * (`../mortgage/labels.ts` is the pattern).
 */
export const BUSINESS_KYB_LABELS: Readonly<Record<string, string>> = Object.freeze({
  ...STORE_LABELS,
  "/consents/": "The Consent records drawer",
  "/consents/k1-given": "Consent record: Alder Bank",
  "/consents/k1-withdrawn": "Withdrawal record: Alder Bank",
  "/consents/k2-given": "Consent record: Brackenridge",
  "/consents/k2-withdrawn": "Withdrawal record: Brackenridge",
  "/credentials/": "The Credentials drawer",
  "/credentials/anchors/": "Ownership (for proofs)",
  "/credentials/anchors/owner-1": "Largest owner's share (for proofs)",
  "/credentials/anchors/owner-2": "Second owner's share (for proofs)",
  "/credentials/anchors/owner-3": "Third owner's share (for proofs)",
  "/credentials/anchors/owner-4": "Fourth owner's share (for proofs)",
  "/credentials/anchors/owner-array": "Ownership table (for proofs)",
  "/credentials/beneficial-ownership": "Ownership record",
  "/credentials/officer-authorisation": "Who may sign",
  "/credentials/org-identity": "Company identity",
  "/inbox/": "The Inbox drawer",
  "/inbox/ownership-challenge-*": "Question about the owners: Brackenridge",
  "/inbox/request-k1-*": "Access request: Alder Bank",
  "/inbox/request-k2-*": "Access request: Brackenridge",
  "/policies/": "The Sharing agreements drawer",
  "/policies/k1": "Sharing agreement: Alder Bank",
  "/policies/k2": "Sharing agreement: Brackenridge",
  "/profile/": "The Profile drawer",
  "bank:/kyb/cdd/northwind": "Due diligence record: Northwind",
  "bank:/kyb/rating/northwind": "Risk rating: Northwind",
  "bank:/kyb/reviews/northwind-ownership": "Ownership review: Northwind",
  "business-lender:/inbox/ownership-proof-*": "Proof about the owners",
  "business-lender:/kyb/challenges/northwind": "Question put to Northwind",
  "business-lender:/kyb/deals/northwind-ownership": "Ownership on the deal file",
  "business-lender:/kyb/deals/northwind-access-ended": "Note: access ended",
  "business-lender:/kyb/deals/northwind-ownership-held": "Ownership record, kept on file",
  "business-lender:/kyb/deals/northwind-ownership-previous":
    "Earlier ownership record, kept on file",
  "business-lender:/kyb/pre-decisions/northwind": "Preliminary decision: Northwind",
  "business-lender:/kyb/reviews/northwind-ownership": "Ownership review: Northwind",
  "registry:/issued/beneficial-ownership-v*": "Ownership record, as issued",
  "registry:/issued/officer-authorisation-v*": "Who may sign, as issued",
  "registry:/issued/org-identity-v*": "Company identity, as issued",
});
