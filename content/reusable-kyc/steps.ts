// AUTHORED-BY Claude Opus 5.6
/**
 * How each reusable-KYC step is done without its page (`../steps.ts`).
 *
 * No entry: `not-shared` shows Pennant's file. `used-up` has one for the refusal the last page
 * counts, and asking twice is only refused twice.
 */

import { statusListUrl } from "../mortgage/issuers.js";
import type { World } from "../mortgage/world.js";
import {
  type DemoSteps,
  isWatching,
  leaveDeclined,
  oneTimeGrantAs,
  stillWaiting,
  watchAs,
} from "../steps.js";
import { issuedVersions, stillStanding } from "./attestation.js";
import { hasStatement, readIdentityFile, recheckStatement } from "./card.js";
import { DAY, DEMO } from "./facts.js";
import { ONE_TIME_READ, oneTimeState, openRequest } from "./grants.js";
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
  if ((await oneTimeState(world, "10:21")) === "ended")
    throw new Error("Alex needs to approve a new read in the wallet");
  // A request that a closed page left unanswered is answered, not sent a second time.
  const request = (await openRequest(world)) ?? (await applyWithVerifiedIdentity(world));
  await approveOneTimeRead(world, request, oneTimeGrantAs(world, "alex"));
}

/** Pennant reads and checks. A statement that does not pass is not filed, and is a failed step. */
async function check(world: World): Promise<void> {
  const watch = watchAs(world, "card-issuer");
  const { check: checked, claims } = await readIdentityFile(world);
  if (claims !== undefined) return watch(statusListUrl(world, "bank"));
  // A no may have reached storage before the wallet could close an earlier read.
  leaveDeclined([ONE_TIME_READ]);
  // Read, but the page closed before anything was filed: Pennant has to ask for another read.
  const nothingFiled = checked === undefined && !(await hasStatement(world));
  if (nothingFiled && (await oneTimeState(world)) === "used") await consent(world);
  const { result } = await checkVerifiedIdentity(world, undefined, watch);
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
      gives: [ONE_TIME_READ],
      day: DAY.apply,
      // Open: waiting for Pennant's read. Used: Pennant has read, and Alex allowed only that once.
      done: async (world) => ["open", "used"].includes(await oneTimeState(world, "10:21")),
      run: consent,
    },
    "card-verify": {
      day: DAY.apply,
      // Recovering a saved statement takes no new read. Losing the read itself takes a new yes.
      needsAnswer: async (world) =>
        !(await hasStatement(world)) && (await oneTimeState(world, "10:22")) === "used",
      // Pennant files its check, then asks to be told when Alder's list changes.
      done: async (world) =>
        (await readIdentityFile(world)).claims !== undefined &&
        (await isWatching(world, "card-issuer", statusListUrl(world, "bank"))),
      run: check,
    },
    "used-up": {
      day: DAY.apply,
      run: async (world) => {
        leaveDeclined([ONE_TIME_READ]);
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
