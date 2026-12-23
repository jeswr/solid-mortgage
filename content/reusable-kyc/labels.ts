// AUTHORED-BY Claude Opus 5.6
/**
 * The plain-word names this demo's Lens and ledger use for what is in Alex's data vault, by
 * pod-relative path. The grant's code (Y1) stays in code and resource paths.
 */
export const REUSABLE_KYC_LABELS: Readonly<Record<string, string>> = Object.freeze({
  "/consents/y1-expired": "Record: one-time access ended",
  "/consents/y1-given": "Record: Alex approved one read",
  "/consents/y1-used": "Record: the one read was used",
  "/credentials/kyc-attestation": "Identity statement from Alder Bank",
  "/policies/y1": "Sharing agreement: Pennant, one read",
});

/** The one-time grant, in the words the Lens puts after "allowed by" or "withdrawn". */
export const ONE_TIME_LABEL = "the one-time permission for Pennant";
