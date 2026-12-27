// AUTHORED-BY GPT-6.3 Astra
import type { PodLog } from "@mortgage/demo-kit/react";
import type { GrantCode, GrantState } from "./grants.js";

/** Only a decision changes sharing. In particular, G4's credit authorization does not. */
export function decisionAt(path: string, code: GrantCode): GrantState | undefined {
  const prefix = `/consents/${code.toLowerCase()}-`;
  if (!path.startsWith(prefix)) return;
  const answer = path.slice(prefix.length).replace(/-\d+$/, "");
  if (answer === "given") return "active";
  if (answer === "withdrawn") return "revoked";
  if (answer === "expired") return "expired";
}

/** The log retains the order of the last successful write to each path, including
 * renewals from sessions that used the original name again. */
export function latestDecision(log: PodLog, code: GrantCode): GrantState | undefined {
  let state: GrantState | undefined;
  for (const key of log.written) {
    if (key.startsWith("alex:")) state = decisionAt(key.slice("alex:".length), code) ?? state;
  }
  return state;
}

/** Ledgerly and Quillon each file two delivery records, in order. */
export function issuanceStage(
  receipts: readonly { name: string }[],
  name: "employment-income" | "credit-summary",
): "new" | "partial" | "complete" {
  const names = new Set(receipts.map((r) => r.name));
  const first = names.has(name);
  const second = names.has(`${name}-anchor`);
  return first && second ? "complete" : first || second ? "partial" : "new";
}

/** A failed read alone says nothing about current permission to write. */
export function writeOnlyRefusal(state: GrantState | "unknown", active: string): string {
  switch (state) {
    case "active":
      return active;
    case "expired":
      return "403 Forbidden. Permission to write has expired. Reading was never allowed.";
    case "revoked":
      return "403 Forbidden. Alex withdrew permission to write. Reading was never allowed.";
    case "unknown":
      return "403 Forbidden. The data vault refused this read.";
  }
}
