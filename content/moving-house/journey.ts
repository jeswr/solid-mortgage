// AUTHORED-BY Claude Opus 5.5
/**
 * What each of the ten steps of flows.md section 2 does to the pods, as plain functions over a
 * `World`. The pages call them (the wallet as Alex, the state, county and insurer pages as
 * themselves); organisation back offices react through `agents.ts`; the headless test runs them
 * in order against the real wasm. Copy lives in `tour.ts`.
 */

import { RecordingReceipt } from "@mortgage/data-model";
import { DataFactory } from "n3";
import { locked } from "../mortgage/grant-lock.js";
import { at, podUrl, putResource, readDataset, type World } from "../mortgage/world.js";
import { AddressRecord, buildAddressRecord, DataProduct } from "./address.js";
import { type AddressValue, fullAddress, NEW_ADDRESS, NEW_ADDRESS_AS_SAVED } from "./facts.js";
import {
  ADDRESS_PRODUCT_PATH,
  addressUrl,
  approveHolders,
  codeOf,
  following,
  HOLDERS,
  type Holder,
  holderGrants,
  RECEIPT_PATH,
  withdrawHolder,
} from "./grants.js";
import {
  firstLook,
  fromVault,
  readCopy,
  readEvidence,
  receiptMatches,
  updateLicence,
} from "./holders.js";
import { prepareMovingHouse, writeAddressProduct } from "./prepare.js";

export interface AddressView {
  readonly record: AddressRecord;
  readonly product: DataProduct;
}

/** Step 1. Alex opens "Your address": the record and its data product description. */
export async function openAddress(world: World): Promise<AddressView> {
  await prepareMovingHouse(world);
  const alex = world.fetchAs("alex");
  const productUrl = podUrl(world, "alex", ADDRESS_PRODUCT_PATH);
  return {
    product: new DataProduct(productUrl, await readDataset(alex, productUrl), DataFactory),
    record: await currentAddress(world),
  };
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
  // Sharing again comes after the withdrawal, and after the last change of the address: ten minutes,
  // so that an organisation refused that change has been refused by then.
  const codes = holders.map((holder) => codeOf(holder) as string);
  const withdrawn = (await holderGrants(world)).filter(
    ({ code, state }) => state !== "active" && codes.includes(code),
  );
  const changed = withdrawn.length === 0 ? undefined : (await currentAddress(world)).modified;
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
  const url = podUrl(world, "alex", ADDRESS_PRODUCT_PATH);
  const product = new DataProduct(url, await readDataset(world.fetchAs("alex"), url), DataFactory);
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
export async function correctUnit(world: World): Promise<string> {
  const current = await currentAddress(world);
  if (current.correctOnMovingDay) return addressUrl(world);
  return writeAddress(world, NEW_ADDRESS, current.validFrom, "11:00");
}
