// AUTHORED-BY GPT-6.3 Astra
import type { PodLog } from "@mortgage/demo-kit/react";
import type { GrantCode, GrantState } from "./grants.js";

/** Only a decision changes sharing. In particular, G4's credit authorization does not.
 * The log retains the order of the last successful write to each path, including
 * renewals from sessions that used the original name again. */
export function latestDecision(log: PodLog, code: GrantCode): GrantState | undefined {
  const prefix = `alex:/consents/${code.toLowerCase()}-`;
  let state: GrantState | undefined;
  for (const key of log.written) {
    if (!key.startsWith(prefix)) continue;
    const answer = key.slice(prefix.length).replace(/-\d+$/, "");
    if (answer === "given") state = "active";
    if (answer === "withdrawn") state = "revoked";
    if (answer === "expired") state = "expired";
  }
  return state;
}
