// AUTHORED-BY Claude Opus 5.6
/**
 * How each step of this demo is done without its page (`../steps.ts`).
 *
 * No entry: `not-shared` shows what is there, and nothing relies on `close`. `refused` has one: the
 * last page counts that refusal.
 */

import { statusOf, type World } from "../mortgage/world.js";
import type { DemoSteps } from "../steps.js";
import { entryOf, parseCaseLog } from "./case-log.js";
import { alexUrl, hasClaimFile } from "./claim.js";
import { DAY, DEMO, PATHS } from "./facts.js";
import { motorGrant } from "./grants.js";
import {
  approveEstimate,
  approveRepairer,
  checkClaim,
  completeJob,
  openPhotosAgain,
  readInsurerCase,
  readJob,
  reportClaim,
  sendEstimate,
  startClaimFile,
} from "./journey.js";
import { prepareMotorClaim } from "./prepare.js";

/** Is this line in Wrenfield's claim log? */
const deskLogged = async (world: World, code: string): Promise<boolean> =>
  entryOf(parseCaseLog((await readInsurerCase(world))?.description), code) !== undefined;

const stateOf = async (world: World, code: "C1" | "C2") => (await motorGrant(world, code))?.state;

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareMotorClaim,
  steps: {
    "new-claim": { day: DAY.incident, done: hasClaimFile, run: (world) => startClaimFile(world) },
    report: {
      day: DAY.incident,
      // Once the payment is approved, access that has ended stays ended.
      done: async (world) =>
        (await deskLogged(world, "paid")) ||
        ((await deskLogged(world, "reported")) && (await stateOf(world, "C1")) === "active"),
      run: reportClaim,
    },
    "claims-desk": {
      day: DAY.desk,
      // The case is written last, once Anvil has asked Alex for access.
      done: (world) => deskLogged(world, "referred"),
      run: checkClaim,
    },
    "repairer-consent": {
      gives: ["C2"],
      day: DAY.desk,
      done: async (world) => (await readJob(world)) !== undefined,
      run: approveRepairer,
    },
    "job-card": {
      day: DAY.estimate,
      done: async (world) =>
        (await statusOf(world.fetchAs("alex"), alexUrl(world, PATHS.estimate))) === 200,
      run: sendEstimate,
    },
    "approve-estimate": {
      day: DAY.estimate,
      done: (world) => deskLogged(world, "approved"),
      run: approveEstimate,
    },
    complete: {
      day: DAY.complete,
      done: async (world) =>
        (await deskLogged(world, "paid")) &&
        (await readJob(world))?.completed === true &&
        (await stateOf(world, "C2")) === "expired",
      run: completeJob,
    },
    // Asking again is refused again: the count goes up, nothing else changes.
    refused: { day: DAY.complete, run: openPhotosAgain },
  },
};
