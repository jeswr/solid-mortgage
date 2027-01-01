// AUTHORED-BY Claude Opus 5.5
// AUTHORED-BY Codex GPT-6
/**
 * What each of the ten steps of flows.md section 2 does to the pods, as plain functions over a
 * `World`. The pages call them (the wallet as Alex, the state, county and insurer pages as
 * themselves); organisation back offices react through `agents.ts`; the headless test runs them
 * in order against the real wasm. Copy lives in `tour.ts`.
 */

import { RecordingReceipt } from "@mortgage/data-model";
import { DataFactory } from "n3";
import { ACL } from "../mortgage/acl.js";
import { locked } from "../mortgage/grant-lock.js";
import { type GrantRecord, membersOf, readAcl } from "../mortgage/grants.js";
import { at, podUrl, putResource, readDataset, type World } from "../mortgage/world.js";
import { isWatching, stillWaiting, watchAs } from "../steps.js";
import { AddressRecord, buildAddressRecord, DataProduct } from "./address.js";
import {
  type AddressValue,
  fullAddress,
  NEW_ADDRESS,
  NEW_ADDRESS_AS_SAVED,
  sameAddress,
} from "./facts.js";
import {
  ADDRESS_PRODUCT_PATH,
  addressUrl,
  approveHolders,
  codeOf,
  following,
  HOLDERS,
  type Holder,
  holderGrants,
  isGrantNotice,
  RECEIPT_PATH,
  readNotice,
  tellHolder,
  withdrawHolder,
} from "./grants.js";
import {
  firstLook,
  fromVault,
  licenceIsCurrent,
  READ_ON_GRANT,
  readCopy,
  readEvidence,
  receiptMatches,
  takeChange,
  takeGrantNotice,
  updateLicence,
} from "./holders.js";
import { prepareMovingHouse, writeAddressProduct } from "./prepare.js";

export interface AddressView {
  readonly record: AddressRecord;
  readonly product: DataProduct;
}

async function readProduct(world: World): Promise<DataProduct> {
  const url = podUrl(world, "alex", ADDRESS_PRODUCT_PATH);
  return new DataProduct(url, await readDataset(world.fetchAs("alex"), url), DataFactory);
}

/** Step 1. Alex opens the address and the list of organizations that can read it. */
export const openAddress = locked(async (world: World): Promise<AddressView> => {
  const { product, records } = await addressSharing(world);
  const record = await currentAddress(world);
  if (!record.correctOnMovingDay && sameAddress(record.address, NEW_ADDRESS)) {
    // Closing the page can stop a recipient between its GET and the write to its file.
    // Only replay the change for recipients of this version, including a refused reader.
    const recipients = HOLDERS.filter((holder) =>
      records.some(
        (grant) => grant.code === codeOf(holder) && grant.agreement.issued < record.modified,
      ),
    );
    const changed = { ...world, day: world.calendar.dayOf(record.modified) };
    for (const holder of await stillWaiting(
      recipients,
      (each) => tookCorrection(changed, each),
      3000,
    ))
      await takeChange(changed, holder);
  }
  return { product, record };
});

/**
 * The card is written last. A recorded yes missing from it is an interrupted approval.
 * A listed reader whose rules have already been removed is an interrupted withdrawal.
 * Wait for any other tab's action before deciding which work is left.
 */
export const addressSharing = locked(async (world: World) => {
  await prepareMovingHouse(world);
  const product = await readProduct(world);
  const records = await holderGrants(world);
  const listed = product.policies;
  const pending: Holder[] = [];
  const active = records.filter((record) => record.state === "active");
  let changed = listed.size !== active.length;
  const rules = new Map<string, Awaited<ReturnType<typeof readAcl>>>();
  for (const record of active) {
    const holder = HOLDERS.find((candidate) => codeOf(candidate) === record.code);
    if (!holder) continue;
    if (!listed.has(record.policy)) {
      pending.push(holder);
    } else if (!(await stillInForce(world, record, rules))) {
      await withdrawHolder(world, holder);
      changed = true;
    }
  }
  if (pending.length > 0) {
    // Reapply only recorded approvals. Never assume the visitor selected the other readers.
    await approveHolders(world, pending);
    await finishNotices(world, pending, []);
    changed = true;
  }
  if (!changed) return { product, records };
  const after = following(world, "16:41", 1, ...records.map((record) => record.since));
  await refreshProduct(after.world, after.time);
  return { product: await readProduct(world), records: await holderGrants(world) };
});

/** All six use the same address rule set. The state also needs the receipt and license. */
async function stillInForce(
  world: World,
  record: GrantRecord,
  rules: Map<string, Awaited<ReturnType<typeof readAcl>>>,
): Promise<boolean> {
  for (const permission of record.agreement.permissions) {
    for (const target of permission.targetIris) {
      let doc = rules.get(target);
      if (!doc) {
        doc = await readAcl(world.fetchAs("alex"), `${target}.acl`);
        rules.set(target, doc);
      }
      if (
        !doc.some(
          (rule) =>
            rule.accessTo === target &&
            rule.agent.has(permission.assigneeIri) &&
            permission.modes.every((mode) => rule.mode.has(`${ACL}${mode}`)),
        )
      )
        return false;
    }
  }
  return true;
}

/** Has `holder`'s back office taken up Alex's permission? It asks to be told, and some read at once. */
export async function tookUp(world: World, holder: Holder): Promise<boolean> {
  if (!(await isWatching(world, holder, addressUrl(world)))) return false;
  const copy = await readCopy(world, holder);
  return copy?.invalidatedAt === undefined && (!READ_ON_GRANT.includes(holder) || fromVault(copy));
}

/** An old notice can still be in the inbox after the address is shared again. */
async function noticeTo(world: World, holder: Holder, issued: Date): Promise<string | undefined> {
  const inbox = await membersOf(world.fetchAs(holder), podUrl(world, holder, "inbox/"));
  for (const url of inbox) {
    if (!isGrantNotice(new URL(url).pathname)) continue;
    const notice = await readNotice(world, holder, url);
    if (notice.issued.getTime() === issued.getTime()) return url;
  }
  return undefined;
}

/** Deliver any missing notices and finish a back office's interrupted first read. */
export async function finishNotices(
  world: World,
  holders: readonly Holder[],
  told: readonly string[],
): Promise<void> {
  const records = await holderGrants(world);
  const notice = async (holder: Holder) => {
    const record = records.find(({ code }) => code === codeOf(holder));
    if (record?.state !== "active") throw new Error(`No active address permission for ${holder}`);
    return noticeTo(world, holder, record.agreement.issued);
  };
  for (const holder of holders)
    if (!told.includes(codeOf(holder)) && (await notice(holder)) === undefined)
      await tellHolder(world, holder);
  for (const holder of await stillWaiting(holders, (each) => tookUp(world, each))) {
    const url = await notice(holder);
    if (url === undefined) throw new Error(`${holder} was never told of its permission`);
    await takeGrantNotice(world, holder, url, watchAs(world, holder));
  }
}

/** The evidence: the recording receipt from closing, and the premises it names. */
export async function readReceipt(world: World): Promise<RecordingReceipt> {
  const url = podUrl(world, "alex", RECEIPT_PATH);
  return new RecordingReceipt(url, await readDataset(world.fetchAs("alex"), url), DataFactory);
}

/** The address in Alex's vault, read as Alex. */
export async function currentAddress(world: World): Promise<AddressRecord> {
  const url = addressUrl(world);
  return new AddressRecord(url, await readDataset(world.fetchAs("alex"), url), DataFactory);
}

/** Write Alex's address, effective `validFrom`, with the recording receipt as its evidence. */
async function writeAddress(
  world: World,
  address: AddressValue,
  validFrom: string,
  time: string,
): Promise<string> {
  if (!/^\d{5}(-\d{4})?$/.test(address.postalCode)) {
    throw new Error("Enter a five-digit ZIP code. For ZIP+4, add a hyphen and four more digits.");
  }
  const receipt = await readReceipt(world);
  if (!receiptMatches(receipt, address)) {
    throw new Error(
      `Check the address against your recording receipt. It shows ${fullAddress(NEW_ADDRESS)}.`,
    );
  }
  return putResource(
    world.fetchAs("alex"),
    buildAddressRecord({
      address,
      derivedFrom: [receipt.value],
      iri: addressUrl(world),
      modified: world.calendar.clock(world.day, time),
      validFrom,
    }),
  );
}

/** Step 2. Alex changes the address once, effective today, evidenced by the recorded deed. */
export function saveNewAddress(
  world: World,
  address: AddressValue = NEW_ADDRESS_AS_SAVED,
): Promise<string> {
  return writeAddress(world, address, world.calendar.date(world.day), "10:05");
}

/**
 * Step 3. Alex approves the organisations that should know. The data product description is
 * written last, listing the consumers' agreements, once `taken` says that the organisations told
 * have done what they do at once.
 */
export async function approveWhoShouldKnow(
  world: World,
  holders: readonly Holder[] = HOLDERS,
  taken?: () => Promise<unknown>,
): Promise<string[]> {
  // Even a first approval can follow a correction. Dating it earlier would make openAddress
  // replay that correction for a new reader. Allow ten minutes for a prior refusal to finish.
  const codes = holders.map((holder) => codeOf(holder) as string);
  const withdrawn = (await holderGrants(world)).filter(
    ({ code, state }) => state !== "active" && codes.includes(code),
  );
  const changed = (await currentAddress(world)).modified;
  const since = withdrawn.map((record) => record.since);
  const now = following(world, "10:20", 10, changed, ...since);
  const { approvals } = await approveHolders(now.world, holders, now.time);
  await taken?.();
  const after = following(now.world, "10:22", 2, at(now.world, now.time));
  await refreshProduct(after.world, after.time);
  return approvals.map((approval) => approval.code);
}

async function refreshProduct(world: World, time: string): Promise<void> {
  const active = (await holderGrants(world)).filter((record) => record.state === "active");
  await writeAddressProduct(
    world,
    active.map((record) => record.policy),
    time,
  );
}

/**
 * Step 4, on opening the state's page: Driver Services reads the address and checks it against the recorded deed (once).
 * Returns the state's copy. Without a grant the pod refuses, and the refusal is thrown.
 */
export function stateLooks(world: World): Promise<AddressRecord | undefined> {
  return firstLook(world, "state", "10:40", (address) => readEvidence(world, address));
}

/** Step 4, "Update licence": the state issues a licence at the address it read, revoking the old. */
export async function stateUpdatesLicence(world: World): Promise<number | undefined> {
  const kept = await readCopy(world, "state");
  const copy = fromVault(kept) ? kept : await stateLooks(world);
  if (copy === undefined) throw new Error("Driver Services holds no address for Alex");
  return updateLicence(world, copy.address, "state", "10:45");
}

/** Steps 5 and 6, on opening the county's and the insurer's pages. */
export function holderLooks(
  world: World,
  holder: Exclude<Holder, "state">,
): Promise<AddressRecord | undefined> {
  return firstLook(world, holder, holder === "county" ? "10:50" : "10:55");
}

/** Does the data product description list the agreements in force, and no other? */
export async function productIsCurrent(world: World): Promise<boolean> {
  const product = await readProduct(world);
  const active = (await holderGrants(world)).filter((record) => record.state === "active");
  return (
    active.length === product.policies.size &&
    active.every((record) => product.policies.has(record.policy))
  );
}

/**
 * Alex withdraws one organisation's standing grant; the data product description follows. Pressed
 * again after a reload between the two, it only brings the description up to date.
 */
export async function withdrawAddressGrant(world: World, holder: Holder): Promise<string[]> {
  const record = (await holderGrants(world)).find(({ code }) => code === codeOf(holder));
  const acls = record?.state === "revoked" ? [] : await withdrawHolder(world, holder, "16:40");
  const ended = (await holderGrants(world)).find(({ code }) => code === codeOf(holder))?.since;
  const after = following(world, "16:41", 1, ended);
  await refreshProduct(after.world, after.time);
  return acls;
}

/** Step 8. Alex withdraws Alder Bank's grant (closing the old account). */
export function revokeBank(world: World): Promise<string[]> {
  return withdrawAddressGrant(world, "bank");
}

/**
 * Has step 8 nothing left to press? The bank never got access although others did, or it was
 * withdrawn; a withdrawal cut off before the address card followed is finished here.
 */
export const bankHasNoAccess = locked(async (world: World): Promise<boolean> => {
  const grants = await holderGrants(world);
  const bank = grants.find(({ code }) => code === codeOf("bank"));
  if (bank === undefined) return grants.length > 0;
  if (bank.state !== "revoked") return false;
  if (!(await productIsCurrent(world))) await revokeBank(world);
  return true;
});

/** Step 9. A week later Alex corrects the unit: 14 Larch Lane has none. */
export const correctUnit = locked(async (world: World): Promise<string> => {
  const current = await currentAddress(world);
  if (sameAddress(current.address, NEW_ADDRESS)) return addressUrl(world);
  const { unit: _unit, ...address } = current.address;
  return writeAddress(world, address, current.validFrom, "11:00");
});

/** Has the organisation saved the new address, or marked its earlier copy out of date? */
export async function tookCorrection(world: World, holder: Holder): Promise<boolean> {
  const copy = await readCopy(world, holder);
  if (copy === undefined || copy.invalidatedAt !== undefined) return true;
  return (
    sameAddress(copy.address, NEW_ADDRESS) &&
    (holder !== "state" || (await licenceIsCurrent(world, "11:05")))
  );
}
