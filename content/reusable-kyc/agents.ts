// AUTHORED-BY Claude Opus 5.6
/**
 * Pennant's back office in this demo: it asked to be told when Alder Bank's status list changes
 * (`verifyIdentity`), and when it is told, it checks the statement in its own file again. That is
 * how the card issuer learns that the bank has withdrawn what it said: from the bank, without
 * another look at Alex's vault.
 */

import { type AgentContextLike, agentWorld } from "../mortgage/browser.js";
import { statusListUrl } from "../mortgage/issuers.js";
import type { World } from "../mortgage/world.js";
import { recheckStatement } from "./card.js";

/** The world the agent acts in. Overridable for headless runs (shared keys, fixed calendar). */
export type WorldFor = (ctx: AgentContextLike) => World;

/** A resource Pennant watches changed. Returns whether it was Alder's status list. */
export async function reusableKycChanged(
  message: { url: string },
  ctx: AgentContextLike,
  worldFor: WorldFor = (context) => agentWorld(context),
): Promise<boolean> {
  const world = worldFor(ctx);
  if (message.url !== statusListUrl(world, "bank")) return false;
  await recheckStatement(world, "09:35");
  return true;
}
