// AUTHORED-BY Claude Opus 5.6
/**
 * How each reusable-KYC step is done without its page (`../steps.ts`).
 *
 * No entry: `not-shared` shows Pennant's file. `used-up` has one for the refusal the last page
 * counts, and asking twice is only refused twice.
 */

import type { World } from "../mortgage/world.js";
import { type DemoSteps, oneTimeGrantAs, stillWaiting, watchAs } from "../steps.js";
import { issuedVersions, stillStanding } from "./attestation.js";
import { readIdentityFile, recheckStatement } from "./card.js";
import { DAY, DEMO } from "./facts.js";
import { oneTimeState } from "./grants.js";
import {
  applyWithVerifiedIdentity,
  approveOneTimeRead,
  askAgain,
  checkVerifiedIdentity,
  getAttestation,
  prepareReusableKyc,
  reportDocumentLost,
} from "./journey.js";

/** Pennant asks and Alex's wallet approves, as the page does by way of the wallet. */
async function consent(world: World): Promise<void> {
  const request = await applyWithVerifiedIdentity(world);
  await approveOneTimeRead(world, request, oneTimeGrantAs(world, "alex"));
}

/** Pennant reads and checks. A statement that does not pass is not filed, and is a failed step. */
async function check(world: World): Promise<void> {
  const { result } = await checkVerifiedIdentity(world, undefined, watchAs(world, "card-issuer"));
  if (!result.verified)
    throw new Error(result.errors[0]?.message ?? "Pennant could not accept the statement");
}

/** Has Pennant heard of the withdrawal, if it holds a statement to check? */
async function heard(world: World): Promise<boolean> {
  const { claims, recheck } = await readIdentityFile(world);
  return claims === undefined || recheck?.statusChecked === false;
}

/** Is there a new statement, with none of those before it left standing by a reload? */
const replaced = async (world: World) =>
  (await issuedVersions(world)).length > 1 && (await stillStanding(world, "09:30")).length === 0;

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: (world) => prepareReusableKyc(world),
  steps: {
    attestation: {
      day: DAY.apply,
      // Signs nothing when there is a statement already.
      run: (world) => getAttestation(world),
    },
    "card-consent": {
      day: DAY.apply,
      // Open: waiting for Pennant's read. Used: Pennant has read, and Alex allowed only that once.
      done: async (world) => ["open", "used"].includes(await oneTimeState(world)),
      run: consent,
    },
    "card-verify": {
      day: DAY.apply,
      done: async (world) => (await readIdentityFile(world)).claims !== undefined,
      run: check,
    },
    "used-up": {
      day: DAY.apply,
      run: async (world) => {
        if ((await askAgain(world)) !== 403)
          throw new Error("the vault did not refuse Pennant's second read");
      },
    },
    reissue: {
      day: DAY.lost,
      done: async (world) => (await replaced(world)) && heard(world),
      run: async (world) => {
        // Cut off after the withdrawal, only Pennant's check is left to do.
        if (!(await replaced(world))) await reportDocumentLost(world);
        for (const _ of await stillWaiting(["card-issuer"], () => heard(world)))
          await recheckStatement(world, "09:35");
      },
    },
  },
};
