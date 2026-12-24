// AUTHORED-BY Claude Opus 5.6
/**
 * How each moving-house step is done without its page (`../steps.ts`). The journey module is
 * loaded on first use: it carries the credential kit.
 *
 * No entry: `address` and `readers` show what is there, and nothing relies on `ledger`. The two
 * steps whose page reads the address as it opens (`treasurer`, `insurer`) have one: the readers
 * and the totals count those reads, and the correction reaches the organisations that made them.
 */

import type { World } from "../mortgage/world.js";
import { type DemoSteps, isWatching, stillWaiting, watchAs } from "../steps.js";
import { type AddressValue, DAY, DEMO, NEW_ADDRESS, sameAddress, samePremises } from "./facts.js";
import type { Holder } from "./grants.js";

const journey = () => import("./journey.js");
const grants = () => import("./grants.js");
const holders = () => import("./holders.js");

/** Has `holder`'s back office taken up Alex's permission? It asks to be told, and some read at once. */
async function tookUp(world: World, holder: Holder): Promise<boolean> {
  const { addressUrl } = await grants();
  const { fromVault, READ_ON_GRANT, readCopy } = await holders();
  return (
    (await isWatching(world, holder, addressUrl(world))) &&
    (!READ_ON_GRANT.includes(holder) || fromVault(await readCopy(world, holder)))
  );
}

/** Alex's approval, and each back office taking it up. One that was cut off is done here. */
async function approve(world: World): Promise<void> {
  await (await journey()).approveWhoShouldKnow(world);
  const { HOLDERS, isGrantNotice } = await grants();
  const { takeGrantNotice } = await holders();
  const { membersOf } = await import("../mortgage/grants.js");
  const { podUrl } = await import("../mortgage/world.js");
  for (const holder of await stillWaiting(HOLDERS, (each) => tookUp(world, each))) {
    const inbox = await membersOf(world.fetchAs(holder), podUrl(world, holder, "inbox/"));
    const notice = inbox.findLast((url) => isGrantNotice(new URL(url).pathname));
    if (notice === undefined) throw new Error(`${holder} was never told of its permission`);
    await takeGrantNotice(world, holder, notice, watchAs(world, holder));
  }
}

/** Has `holder` taken in Alex's correction, or found that it no longer may? */
async function tookCorrection(world: World, holder: Holder): Promise<boolean> {
  const { readCopy } = await holders();
  const copy = await readCopy(world, holder);
  return (
    copy === undefined || copy.invalidatedAt !== undefined || sameAddress(copy.address, NEW_ADDRESS)
  );
}

async function correct(world: World): Promise<void> {
  await (await journey()).correctUnit(world);
  const { HOLDERS } = await grants();
  const { takeChange } = await holders();
  for (const holder of await stillWaiting(HOLDERS, (each) => tookCorrection(world, each)))
    await takeChange(world, holder);
}

/** Are all of `HOLDERS` through `check`? */
async function all(check: (holder: Holder) => Promise<boolean>): Promise<boolean> {
  const { HOLDERS } = await grants();
  for (const holder of HOLDERS) if (!(await check(holder))) return false;
  return true;
}

/** The address in Alex's vault, read as Alex. */
async function addressNow(world: World): Promise<AddressValue> {
  const { addressUrl } = await grants();
  const { AddressRecord } = await import("./address.js");
  const { readDataset } = await import("../mortgage/world.js");
  const { DataFactory } = await import("n3");
  const url = addressUrl(world);
  return new AddressRecord(url, await readDataset(world.fetchAs("alex"), url), DataFactory).address;
}

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: async (world) => (await import("./prepare.js")).prepareMovingHouse(world),
  steps: {
    change: {
      day: DAY.moved,
      // Also true once the address was corrected: saving again would bring the old flat back.
      done: async (world) => samePremises(await addressNow(world), NEW_ADDRESS),
      run: async (world) => (await journey()).saveNewAddress(world),
    },
    who: {
      day: DAY.moved,
      done: async (world) => {
        const { HOLDERS, holderGrants } = await grants();
        return (
          (await holderGrants(world)).length === HOLDERS.length &&
          all((holder) => tookUp(world, holder))
        );
      },
      run: approve,
    },
    "driver-services": {
      day: DAY.moved,
      // Does nothing when the latest licence already carries the address the state read.
      run: async (world) => (await journey()).stateUpdatesLicence(world),
    },
    treasurer: {
      day: DAY.moved,
      // The first look only: an address already read is not read again.
      run: async (world) => (await journey()).holderLooks(world, "county"),
    },
    insurer: {
      day: DAY.moved,
      run: async (world) => (await journey()).holderLooks(world, "insurer"),
    },
    "revoke-bank": {
      day: DAY.moved,
      done: async (world) => {
        const { codeOf, holderGrants } = await grants();
        const bank = (await holderGrants(world)).find((record) => record.code === codeOf("bank"));
        return bank?.state === "revoked";
      },
      run: async (world) => (await journey()).revokeBank(world),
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
