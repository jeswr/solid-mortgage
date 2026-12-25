// AUTHORED-BY Claude Opus 5.6
/**
 * How each moving-house step is done without its page (`../steps.ts`).
 *
 * No entry: `address` and `readers` show what is there, and nothing relies on `ledger`. The two
 * steps whose page reads the address as it opens (`treasurer`, `insurer`) have one: the readers
 * and the totals count those reads, and the correction reaches the organisations that made them.
 */

import { DataFactory } from "n3";
import { membersOf } from "../mortgage/grants.js";
import { podUrl, readDataset, type World } from "../mortgage/world.js";
import { type DemoSteps, isWatching, stillWaiting, watchAs } from "../steps.js";
import { AddressRecord } from "./address.js";
import { type AddressValue, DAY, DEMO, NEW_ADDRESS, sameAddress, samePremises } from "./facts.js";
import {
  addressUrl,
  codeOf,
  HOLDER_CODES,
  HOLDERS,
  type Holder,
  holderGrants,
  isGrantNotice,
  tellHolder,
} from "./grants.js";
import {
  fromVault,
  licenceIsCurrent,
  READ_ON_GRANT,
  readCopy,
  takeChange,
  takeGrantNotice,
} from "./holders.js";
import {
  approveWhoShouldKnow,
  correctUnit,
  holderLooks,
  productIsCurrent,
  revokeBank,
  saveNewAddress,
  stateUpdatesLicence,
} from "./journey.js";
import { prepareMovingHouse } from "./prepare.js";

/** Has `holder`'s back office taken up Alex's permission? It asks to be told, and some read at once. */
async function tookUp(world: World, holder: Holder): Promise<boolean> {
  return (
    (await isWatching(world, holder, addressUrl(world))) &&
    (!READ_ON_GRANT.includes(holder) || fromVault(await readCopy(world, holder)))
  );
}

/** The notice of its permission in `holder`'s inbox. */
async function noticeTo(world: World, holder: Holder): Promise<string | undefined> {
  const inbox = await membersOf(world.fetchAs(holder), podUrl(world, holder, "inbox/"));
  return inbox.findLast((url) => isGrantNotice(new URL(url).pathname));
}

/** Alex's approval, and each back office taking it up. One that was cut off is done here. */
async function approve(world: World): Promise<void> {
  const told = await approveWhoShouldKnow(world);
  for (const holder of HOLDERS)
    if (!told.includes(codeOf(holder)) && (await noticeTo(world, holder)) === undefined)
      await tellHolder(world, holder);
  for (const holder of await stillWaiting(HOLDERS, (each) => tookUp(world, each))) {
    const notice = await noticeTo(world, holder);
    if (notice === undefined) throw new Error(`${holder} was never told of its permission`);
    await takeGrantNotice(world, holder, notice, watchAs(world, holder));
  }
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

/** The address in Alex's vault, read as Alex. */
async function addressNow(world: World): Promise<AddressValue> {
  const url = addressUrl(world);
  return new AddressRecord(url, await readDataset(world.fetchAs("alex"), url), DataFactory).address;
}

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareMovingHouse,
  steps: {
    change: {
      day: DAY.moved,
      // Also true once the address was corrected: saving again would bring the old flat back.
      done: async (world) => samePremises(await addressNow(world), NEW_ADDRESS),
      run: (world) => saveNewAddress(world),
    },
    who: {
      day: DAY.moved,
      gives: HOLDER_CODES,
      done: async (world) =>
        (await holderGrants(world)).length === HOLDERS.length &&
        (await productIsCurrent(world)) &&
        all((holder) => tookUp(world, holder)),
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
      done: async (world) =>
        sameAddress(await addressNow(world), NEW_ADDRESS) &&
        all((holder) => tookCorrection(world, holder)),
      run: correct,
    },
  },
};
