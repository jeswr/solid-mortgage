// AUTHORED-BY Claude Opus 5.6
/**
 * How each reusable-KYC step is done without its page (`../steps.ts`). The journey module is
 * loaded on first use: it carries the credential kit.
 *
 * No entry: `not-shared` shows Pennant's file. `used-up` has one for the refusal the last page
 * counts, and asking twice is only refused twice.
 */

import type { World } from "../mortgage/world.js";
import { type DemoSteps, oneTimeGrantAs, stillWaiting, watchAs } from "../steps.js";
import { DAY, DEMO } from "./facts.js";

const journey = () => import("./journey.js");
const card = () => import("./card.js");
const grants = () => import("./grants.js");

/** Pennant asks and Alex's wallet approves, as the page does by way of the wallet. */
async function consent(world: World): Promise<void> {
  const { applyWithVerifiedIdentity, approveOneTimeRead } = await journey();
  const request = await applyWithVerifiedIdentity(world);
  await approveOneTimeRead(world, request, oneTimeGrantAs(world, "alex"));
}

/** Pennant reads and checks. A statement that does not pass is not filed, and is a failed step. */
async function check(world: World): Promise<void> {
  const { checkVerifiedIdentity } = await journey();
  const { result } = await checkVerifiedIdentity(world, undefined, watchAs(world, "card-issuer"));
  if (!result.verified)
    throw new Error(result.errors[0]?.message ?? "Pennant could not accept the statement");
}

/** Has Pennant heard of the withdrawal, if it holds a statement to check? */
async function heard(world: World): Promise<boolean> {
  const { readIdentityFile } = await card();
  const { claims, recheck } = await readIdentityFile(world);
  return claims === undefined || recheck?.statusChecked === false;
}

const issued = async (world: World) =>
  (await (await import("./attestation.js")).issuedVersions(world)).length;

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: async (world) => (await journey()).prepareReusableKyc(world),
  steps: {
    attestation: {
      day: DAY.apply,
      // Signs nothing when there is a statement already.
      run: async (world) => (await journey()).getAttestation(world),
    },
    "card-consent": {
      day: DAY.apply,
      // Open: waiting for Pennant's read. Used: Pennant has read, and Alex allowed only that once.
      done: async (world) => ["open", "used"].includes(await (await grants()).oneTimeState(world)),
      run: consent,
    },
    "card-verify": {
      day: DAY.apply,
      done: async (world) => (await (await card()).readIdentityFile(world)).claims !== undefined,
      run: check,
    },
    "used-up": {
      day: DAY.apply,
      run: async (world) => {
        if ((await (await journey()).askAgain(world)) !== 403)
          throw new Error("the vault did not refuse Pennant's second read");
      },
    },
    reissue: {
      day: DAY.lost,
      done: async (world) => (await issued(world)) > 1 && heard(world),
      run: async (world) => {
        await (await journey()).reportDocumentLost(world);
        const { recheckStatement } = await card();
        for (const _ of await stillWaiting(["card-issuer"], () => heard(world)))
          await recheckStatement(world, "09:35");
      },
    },
  },
};
