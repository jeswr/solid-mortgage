// AUTHORED-BY Claude Opus 5.6
/** How each step of this demo is done without its page (`../steps.ts`). */

import type { DemoSteps } from "../steps.js";
import { DEMO } from "./facts.js";

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: async (world) => (await import("./prepare.js")).prepareSmallDollarLending(world),
  steps: {},
};
