// AUTHORED-BY Claude Opus 5.6
/**
 * How each moving-house step is done without its page (`../steps.ts`).
 *
 * No entry: `address` and `readers` show what is there, and nothing relies on `ledger`. The two
 * steps whose page reads the address as it opens (`treasurer`, `insurer`) have one: the readers
 * and the totals count those reads, and the correction reaches the organisations that made them.
 */

import type { World } from "../mortgage/world.js";
import { type DemoSteps, stillWaiting } from "../steps.js";
import { DAY, DEMO, NEW_ADDRESS, sameAddress, samePremises } from "./facts.js";
import { codeOf, HOLDER_CODES, HOLDERS, type Holder, holderGrants } from "./grants.js";
import { licenceIsCurrent, readCopy, takeChange } from "./holders.js";
import {
  approveWhoShouldKnow,
  correctUnit,
  currentAddress,
  finishNotices,
  holderLooks,
  productIsCurrent,
  revokeBank,
  saveNewAddress,
  stateUpdatesLicence,
  tookUp,
} from "./journey.js";
import { prepareMovingHouse } from "./prepare.js";

/** Alex's approval, and each back office taking it up. One that was cut off is done here. */
async function approve(world: World): Promise<void> {
  const told = await approveWhoShouldKnow(world);
  await finishNotices(world, HOLDERS, told);
}

/** Has `holder` taken in Alex's correction, or found that it no longer may? */
async function tookCorrection(world: World, holder: Holder): Promise<boolean> {
  const copy = await readCopy(world, holder);
  if (copy === undefined || copy.invalidatedAt !== undefined) return true;
  return (
    sameAddress(copy.address, NEW_ADDRESS) &&
    (holder !== "state" || (await licenceIsCurrent(world, "11:05")))
  );
}

async function correct(world: World): Promise<void> {
  await correctUnit(world);
  for (const holder of await stillWaiting(HOLDERS, (each) => tookCorrection(world, each)))
    await takeChange(world, holder);
}

/** Are all of `HOLDERS` through `check`? */
async function all(check: (holder: Holder) => Promise<boolean>): Promise<boolean> {
  for (const holder of HOLDERS) if (!(await check(holder))) return false;
  return true;
}

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareMovingHouse,
  steps: {
    change: {
      day: DAY.moved,
      // Also true once the address was corrected: saving again would bring the old flat back.
      done: async (world) => samePremises((await currentAddress(world)).address, NEW_ADDRESS),
      run: (world) => saveNewAddress(world),
    },
    who: {
      day: DAY.moved,
      gives: HOLDER_CODES,
      done: async (world) => {
        const grants = await holderGrants(world);
        return (
          grants.length === HOLDERS.length &&
          (await productIsCurrent(world)) &&
          all(
            async (holder) =>
              grants.some(({ code, state }) => code === codeOf(holder) && state !== "active") ||
              tookUp(world, holder),
          )
        );
      },
      run: approve,
    },
    "driver-services": {
      day: DAY.moved,
      // Does nothing when the latest licence already carries the address the state read.
      run: (world) => stateUpdatesLicence(world),
    },
    treasurer: {
      day: DAY.moved,
      // The first look only: an address already read is not read again.
      run: (world) => holderLooks(world, "county"),
    },
    insurer: {
      day: DAY.moved,
      run: (world) => holderLooks(world, "insurer"),
    },
    "revoke-bank": {
      day: DAY.moved,
      done: async (world) => {
        const bank = (await holderGrants(world)).find((record) => record.code === codeOf("bank"));
        return bank?.state === "revoked" && productIsCurrent(world);
      },
      run: (world) => revokeBank(world),
    },
    correction: {
      day: DAY.correction,
      done: async (world) => {
        const saved = await currentAddress(world);
        return (
          saved.correctOnMovingDay ||
          (sameAddress(saved.address, NEW_ADDRESS) &&
            all((holder) => tookCorrection(world, holder)))
        );
      },
      run: correct,
    },
  },
};
