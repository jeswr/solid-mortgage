// AUTHORED-BY Claude Opus 5.6
/**
 * The plain-word names of what is in Alex's data vault, by pod-relative path (leading slash), as
 * the Lens and the ledger show them (the pattern of `../mortgage/labels.ts`).
 */
export const MOTOR_CLAIM_LABELS: Readonly<Record<string, string>> = Object.freeze({
  "/claims/": "The Claims drawer",
  "/claims/CLM-1/": "The car claim file",
  "/claims/CLM-1/damage-report": "Damage report",
  "/claims/CLM-1/estimate": "Repair estimate",
  "/claims/CLM-1/incident": "Incident report",
  "/claims/CLM-1/invoice": "Repair invoice",
  "/claims/CLM-1/other-party": "Other driver's details",
  "/claims/CLM-1/photos/": "Photos",
  "/claims/CLM-1/photos/rear-bumper.svg": "Photo: rear of the car",
  "/claims/CLM-1/photos/tail-light.svg": "Photo: left tail light",
  "/claims/CLM-1/settlement": "Settlement letter",
  "/consents/c1-given": "Consent record: Wrenfield, claim",
  "/consents/c1-withdrawn": "Withdrawal record: Wrenfield, claim",
  "/consents/c2-expired": "Expiry record: Anvil, repair",
  "/consents/c2-given": "Consent record: Anvil, repair",
  "/consents/p1-given": "Consent record: Wrenfield, policy",
  "/consents/": "Consent records",
  "/inbox/": "The inbox",
  "/policies/": "Sharing agreements",
  "/identity/": "The Identity drawer",
  "/identity/driver-licence": "Driving licence",
  "/insurance/": "The Insurance drawer",
  "/insurance/motor-policy": "Motor policy",
  "/policies/c1": "Sharing agreement: Wrenfield, claim",
  "/policies/c2": "Sharing agreement: Anvil, repair",
  "/policies/p1": "Sharing agreement: Wrenfield, policy",
});
