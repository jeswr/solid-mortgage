// AUTHORED-BY GPT-6.3 Astra
import type { AccessRule, LensEntry } from "@mortgage/demo-kit/contracts";
import { webidPath } from "@mortgage/demo-kit/registry";
import { GRANTS } from "./grants.js";
import { decisionAt } from "./history.js";

// Count the actual rules reported by the pods. The two orders share the
// purchase agreement, so seeing its path once cannot stand for both readers.
const needed = [GRANTS.G5, GRANTS.G6].flatMap((grant) =>
  grant.permissions.flatMap((permission) =>
    permission.paths.flatMap((path) =>
      permission.modes.map(
        (mode) => (rule: AccessRule) =>
          rule.resource === `/${path}` &&
          rule.agent.endsWith(webidPath(permission.to ?? grant.to)) &&
          rule.inherited === path.endsWith("/") &&
          rule.modes.includes(mode),
      ),
    ),
  ),
);

type Changes = Readonly<Record<string, boolean>> | undefined;

/** One fold per subscriber, fed the same history on a new page or a reload.
 * These are the steps where one event alone cannot say whether to offer Next. */
export function mortgageProgress(): (entry: LensEntry) => Changes {
  const missing = new Set(needed);
  let escrow = false;
  let payrollEnded = false;
  return (entry): Changes => {
    if (entry.source !== "pod" || entry.pod !== "alex" || entry.status < 200 || entry.status >= 300)
      return;
    // After delivery these permissions expire normally. Only a partial order
    // needs to track a withdrawal and wait for a fresh approval.
    if (entry.acl && missing.size) {
      const before = missing.size;
      for (const matches of needed) {
        if (entry.acl.revoked.some(matches)) missing.add(matches);
        if (entry.acl.granted.some(matches)) missing.delete(matches);
      }
      if (before !== missing.size) return { "order-services": missing.size === 0 };
    }
    if (entry.kind !== "write") return;
    const lender = decisionAt(entry.path, "G4");
    if (lender) return { "revoke-juniper": lender !== "active" };
    const payroll = decisionAt(entry.path, "G1");
    if (payroll) payrollEnded = payroll !== "active";
    else if (entry.path === "/mortgage/juniper/initial-escrow-statement") escrow = true;
    else return;
    return { "closing-sign": escrow && payrollEnded };
  };
}
