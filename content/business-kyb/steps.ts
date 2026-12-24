// AUTHORED-BY Claude Opus 5.6
/** How each step of this demo is done without its page (`../steps.ts`). */

import type { DemoSteps } from "../steps.js";
import { DEMO } from "./facts.js";
import { prepareBusinessKyb } from "./register.js";

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareBusinessKyb,
  steps: {},
};
