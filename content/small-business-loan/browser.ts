// AUTHORED-BY Claude Opus 5.5
/**
 * The pages' side: a `World` for a small business loan page in the browser, on the day of its
 * tour step. Demo 3's `kybWorld` already does exactly this (the runtime typed structurally, the
 * demo clock moved first), so this module names it for this demo.
 *
 *   const world = await loanWorld(runtime, "business-lender", DAY.apply);
 */

import type { PodOwner } from "@mortgage/demo-kit/registry";
import { type KybRuntime, kybWorld } from "../business-kyb/browser.js";
import type { StepWorld } from "../steps.js";

export type LoanRuntime = KybRuntime;

export async function loanWorld(
  runtime: LoanRuntime,
  actsAs: PodOwner,
  day?: number,
): Promise<StepWorld> {
  return { ...(await kybWorld(runtime, actsAs, day)), setDay: runtime.setDay };
}
