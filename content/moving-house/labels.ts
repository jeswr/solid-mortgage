// AUTHORED-BY Claude Opus 5.6
/**
 * The plain-word names this demo's screens, Lens and ledger use: what is in Alex's data vault (by
 * pod-relative path, leading slash), and who may do what. Grant codes (H1 to H6) stay in code and
 * resource paths; a visitor never sees one.
 */
import { STORE_LABELS } from "../lens-kit.js";
import { ORGS } from "../orgs.js";
import { HOLDER_CODES, HOLDER_GRANTS } from "./grants.js";

const records: Record<string, string> = {};
for (const code of HOLDER_CODES) {
  const short = ORGS[HOLDER_GRANTS[code].to].short;
  const slug = code.toLowerCase();
  records[`/policies/${slug}`] = `Sharing agreement: ${short}`;
  records[`/consents/${slug}-given`] = `Consent record: ${short}`;
  records[`/consents/${slug}-withdrawn`] = `Withdrawal record: ${short}`;
}

/** Where each organisation keeps its own copy of the address. */
const FILES: Readonly<Record<string, string>> = {
  bank: "customers",
  county: "treasurer",
  insurer: "policyholders",
  payroll: "employees",
  servicer: "accounts",
  state: "licensing",
};
for (const [pod, drawer] of Object.entries(FILES)) {
  records[`${pod}:/${drawer}/`] = "Address file";
  records[`${pod}:/${drawer}/alex-address`] = "Address on file for Alex";
  records[`${pod}:/${drawer}/alex-address-v*`] = "Address history for Alex";
}

export const MOVING_HOUSE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  ...STORE_LABELS,
  "*:/inbox/address-grant-*": "Copy of the sharing agreement",
  "/consents/": "The Consent records drawer",
  "/identity/driver-licence": "Driver's licence",
  "/mortgage/closing/recording-receipt": "Deed recording receipt",
  "/policies/": "The Sharing agreements drawer",
  "/profile/address": "Your address",
  "/profile/address.dprod": "Who your address is for",
  "county:/records/2026-0048113": "Recorded deed",
  "county:/records/2026-0048114": "Recorded mortgage",
  "state:/issued/driver-licence-v*": "Driver's licence, as issued",
  ...records,
});
