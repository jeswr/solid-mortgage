// AUTHORED-BY Claude Opus 5.6
/**
 * The plain-word names this demo's screens, Lens and ledger use: what is in Alex's data vault (by
 * pod-relative path, leading slash), and who may do what. Grant codes (H1 to H6) stay in code and
 * resource paths; a visitor never sees one.
 */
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

export const MOVING_HOUSE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  "/identity/driver-licence": "Driver licence",
  "/mortgage/closing/recording-receipt": "Deed recording receipt",
  "/profile/address": "Your address",
  "/profile/address.dprod": "Who your address is for",
  ...records,
});
