// AUTHORED-BY Claude Opus 5.5
/**
 * The back-office handler Finchly's `src/agent.ts` calls: when Maya's wallet tells Finchly that
 * one of its grants was withdrawn, Finchly's system asks once more for what that grant covered (the
 * loan papers, or her cash-flow summary), the pod refuses (403), and Finchly records that its
 * access ended. Returns `undefined` when the message
 * is not this demo's.
 *
 *   export const handlers = defineAgent({
 *     inbox: (message, ctx) => lendingInbox(message, ctx),
 *   });
 *
 * Contexts are typed structurally: content does not depend on the pod runtime.
 */

import { type AgentContextLike, agentWorld } from "../mortgage/browser.js";
import type { World } from "../mortgage/world.js";
import { withdrawnGrant } from "./grants.js";
import { finchlyReadsAgain } from "./journey.js";

/** The world an agent acts in (on the day of the event). Overridable for headless runs. */
export type LendingWorldFor = (ctx: AgentContextLike) => World;

const defaultWorld: LendingWorldFor = (ctx) => agentWorld(ctx);

export interface WithdrawalOutcome {
  /** The status Maya's pod gave Finchly's read after the withdrawal. */
  readonly status: number;
}

/** A message landed in Finchly's inbox. Only a grant withdrawal is this demo's to handle. */
export async function lendingInbox(
  message: { path: string; url: string },
  ctx: AgentContextLike,
  worldFor: LendingWorldFor = defaultWorld,
): Promise<WithdrawalOutcome | undefined> {
  const code = ctx.owner === "fintech-lender" ? withdrawnGrant(message.path) : undefined;
  if (code === undefined) return undefined;
  return { status: await finchlyReadsAgain(worldFor(ctx), code) };
}
