// AUTHORED-BY Claude Opus 5.6
/**
 * The plain-word names of what is in Northwind's data vault in the business KYB demo, by
 * pod-relative path (leading slash). The Lens and the ledger use these, and no grant code
 * (`../mortgage/labels.ts` is the pattern).
 */
export const BUSINESS_KYB_LABELS: Readonly<Record<string, string>> = Object.freeze({
  "/consents/": "The Consent records drawer",
  "/consents/k1-given": "Consent record: Alder Bank",
  "/consents/k1-withdrawn": "Withdrawal record: Alder Bank",
  "/consents/k2-given": "Consent record: Brackenridge",
  "/consents/k2-withdrawn": "Withdrawal record: Brackenridge",
  "/credentials/": "The Credentials drawer",
  "/credentials/anchors/": "Ownership (for proofs)",
  "/credentials/anchors/owner-1": "Largest owner's share (for proofs)",
  "/credentials/anchors/owner-2": "Second owner's share (for proofs)",
  "/credentials/anchors/owner-array": "Ownership table (for proofs)",
  "/credentials/beneficial-ownership": "Ownership record",
  "/credentials/officer-authorisation": "Who may sign",
  "/credentials/org-identity": "Company identity",
  "/inbox/": "The Inbox drawer",
  "/policies/": "The Sharing agreements drawer",
  "/policies/k1": "Sharing agreement: Alder Bank",
  "/policies/k2": "Sharing agreement: Brackenridge",
  "/profile/": "The Profile drawer",
});
