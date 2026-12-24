// AUTHORED-BY Claude Opus 5.6
import { STORE_LABELS } from "../lens-kit.js";

/**
 * The plain-word names this demo's Lens and ledger use for what is in Alex's data vault, by
 * pod-relative path. The grant's code (Y1) stays in code and resource paths.
 */
export const REUSABLE_KYC_LABELS: Readonly<Record<string, string>> = Object.freeze({
  ...STORE_LABELS,
  "/consents/": "The Consent records drawer",
  "/consents/y1-expired": "Record: one-time access ended",
  "/consents/y1-given": "Record: Alex approved one read",
  "/consents/y1-used": "Record: the one read was used",
  "/credentials/kyc-attestation": "Identity statement from Alder Bank",
  "/inbox/": "The Inbox drawer",
  "/inbox/request-y1-*": "Access request: Pennant, one read",
  "/policies/": "The Sharing agreements drawer",
  "/policies/y1": "Sharing agreement: Pennant, one read",
  "bank:/issued/kyc-attestation-v*": "Identity statement, as issued",
  "card-issuer:/applications/alex-identity-check": "Identity check on Alex's application",
  "card-issuer:/applications/alex-identity-recheck": "Second identity check on Alex's application",
  "card-issuer:/applications/alex-signed-statement": "Alder Bank's statement, kept on file",
  "card-issuer:/scheme/trusted-issuers": "Banks Pennant may rely on",
});

/** The one-time grant, in the words the Lens puts after "allowed by" or "withdrawn". */
export const ONE_TIME_LABEL = "the one-time permission for Pennant";
