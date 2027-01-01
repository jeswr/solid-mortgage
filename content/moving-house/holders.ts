// AUTHORED-BY Claude Opus 5.5
/**
 * The organisations' side: each keeps a copy of Alex's address in its own pod, says where it came
 * from (`prov:wasDerivedFrom`), under which agreement (`odrl:hasPolicy`) and when it was read
 * (`prov:generatedAtTime`). A copy is refreshed only by reading the source again, under the grant.
 *
 * Before the move each organisation already has the old address, from its own paperwork
 * (`seedFiles`). Replacing an address keeps the one before it (`…-v1`, `…-v2`), as any system of
 * record does, so an organisation's page can show the old value, the new one and when it changed.
 *
 * - On the wallet's grant notice, the back office subscribes to `profile/address` (runtime change
 *   notification). The bank, payroll and the servicer read it at once; the state, the county and
 *   the insurer read it when their page is opened (steps 4 to 6).
 * - On a change notice, every subscriber reads again. A subscriber whose grant was withdrawn is
 *   refused by the pod (403); it marks its copy stale (`prov:invalidatedAtTime`) and keeps it.
 */

import { RecordingReceipt } from "@mortgage/data-model";
import { DataFactory } from "n3";
import { DAY as MORTGAGE_DAY } from "../mortgage/facts.js";
import { membersOf } from "../mortgage/grants.js";
import {
  at,
  PodRequestError,
  podUrl,
  putResource,
  readDataset,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { AddressRecord, buildAddressRecord } from "./address.js";
import {
  type AddressValue,
  OLD_ADDRESS,
  OLD_ADDRESS_FROM,
  sameAddress,
  samePremises,
} from "./facts.js";
import {
  addressUrl,
  codeOf,
  following,
  HOLDERS,
  type Holder,
  holderPolicyUrl,
  isGrantNotice,
  RECEIPT_PATH,
  readNotice,
} from "./grants.js";
import {
  issuedVersions,
  issueLicence,
  readIssuance,
  revokeVersions,
  stillValid,
} from "./issuer.js";

/** Where each organisation keeps its copy, in its own pod. */
export const COPY_PATHS: Readonly<Record<Holder, string>> = Object.freeze({
  bank: "customers/alex-address",
  county: "treasurer/alex-address",
  insurer: "policyholders/alex-address",
  payroll: "employees/alex-address",
  servicer: "accounts/alex-address",
  state: "licensing/alex-address",
});

/** The holders whose back office reads as soon as the grant arrives. */
export const READ_ON_GRANT: readonly Holder[] = Object.freeze(["bank", "payroll", "servicer"]);

/** The holders whose page reads on its first visit (tour steps 4, 5 and 6). */
export const READ_ON_VISIT: readonly Holder[] = Object.freeze(["state", "county", "insurer"]);

export function copyUrl(world: Pick<World, "podOrigin">, holder: Holder): string {
  return podUrl(world, holder, COPY_PATHS[holder]);
}

/** The organisation's copy, or `undefined` when it has none yet. */
export async function readCopy(world: World, holder: Holder): Promise<AddressRecord | undefined> {
  const url = copyUrl(world, holder);
  const fetcher = world.fetchAs(holder);
  if ((await statusOf(fetcher, url)) !== 200) return undefined;
  return new AddressRecord(url, await readDataset(fetcher, url), DataFactory);
}

/** How each organisation came by the old address, in words, and when. */
export const FIRST_HEARD: Readonly<Record<Holder, { how: string; day?: number }>> = Object.freeze({
  bank: { how: "Change-of-address form" },
  county: { day: MORTGAGE_DAY.closing, how: "Deed transfer form, filled in at closing" },
  insurer: { how: "Car policy application" },
  payroll: { how: "Employee details form" },
  servicer: { day: MORTGAGE_DAY.application, how: "Loan application" },
  state: { how: "License application" },
});

function formDate(world: World, holder: Holder): Date {
  const { day } = FIRST_HEARD[holder];
  return day === undefined
    ? new Date(`${OLD_ADDRESS_FROM}T09:00:00Z`)
    : world.calendar.clock(day, "15:30");
}

/** Before the story: every organisation's own record of the old address, from its own paperwork. */
export async function seedFiles(world: World): Promise<void> {
  for (const holder of HOLDERS) {
    if ((await readCopy(world, holder)) !== undefined) continue;
    await putResource(
      world.fetchAs(holder),
      buildAddressRecord({
        address: OLD_ADDRESS,
        iri: copyUrl(world, holder),
        modified: formDate(world, holder),
        validFrom: OLD_ADDRESS_FROM,
      }),
    );
  }
}

/** Was this record read from Alex's vault (rather than keyed in from a form)? */
export function fromVault(record: AddressRecord | undefined): record is AddressRecord {
  return record?.generatedAt !== undefined;
}

/** The addresses `holder` had before the current one, oldest first. */
async function earlierCopies(world: World, holder: Holder): Promise<AddressRecord[]> {
  const url = copyUrl(world, holder);
  const fetcher = world.fetchAs(holder);
  const container = url.slice(0, url.lastIndexOf("/") + 1);
  if ((await statusOf(fetcher, container)) !== 200) return [];
  const versions = (await membersOf(fetcher, container))
    .filter((member) => member.startsWith(`${url}-v`))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  return Promise.all(
    versions.map(
      async (version) =>
        new AddressRecord(version, await readDataset(fetcher, version), DataFactory),
    ),
  );
}

/** One line of an organisation's change history. */
export interface AddressChange {
  readonly address: AddressValue;
  /** When the organisation recorded it. */
  readonly at: Date;
  /** How it heard: its own form, or a read of Alex's vault. */
  readonly how: string;
}

/** What an organisation has on file for Alex: the current record and every address before it. */
export interface AddressFile {
  readonly current: AddressRecord;
  /** The address before the current one, when there was one. */
  readonly previous?: AddressValue;
  /** Oldest first; the last is the current one. */
  readonly history: readonly AddressChange[];
}

export async function readFile(world: World, holder: Holder): Promise<AddressFile | undefined> {
  const current = await readCopy(world, holder);
  if (current === undefined) return undefined;
  const earlier = await earlierCopies(world, holder);
  const previous = earlier.at(-1)?.address;
  return {
    current,
    history: [...earlier, current].map((record) => ({
      address: record.address,
      // Marking a file stale changes its modification date, not the date of the original form.
      at: record.generatedAt ?? formDate(world, holder),
      how: fromVault(record) ? "Read from Alex's data vault" : FIRST_HEARD[holder].how,
    })),
    ...(previous === undefined ? {} : { previous }),
  };
}

/** Keep the record being replaced as the next numbered version, once. */
async function archive(world: World, holder: Holder, old: AddressRecord): Promise<void> {
  const earlier = await earlierCopies(world, holder);
  const last = earlier.at(-1);
  // Kept already, by a read that was cut off before the new copy replaced it.
  if (last?.modified.getTime() === old.modified.getTime() && sameAddress(last.address, old.address))
    return;
  const n = earlier.length + 1;
  await putResource(
    world.fetchAs(holder),
    buildAddressRecord({
      address: old.address,
      derivedFrom: [...old.derivedFrom],
      ...(old.generatedAt === undefined ? {} : { generatedAt: old.generatedAt }),
      iri: `${copyUrl(world, holder)}-v${n}`,
      modified: old.modified,
      ...(old.policy === undefined ? {} : { policy: old.policy }),
      validFrom: old.validFrom,
    }),
  );
}

/** Read Alex's address as `holder`. Throws {@link PodRequestError} when the pod refuses. */
export async function readSource(world: World, holder: Holder): Promise<AddressRecord> {
  const url = addressUrl(world);
  return new AddressRecord(url, await readDataset(world.fetchAs(holder), url), DataFactory);
}

/** `time` on the world's day, never before the records this change follows. */
function momentAfter(world: World, time: string, ...earlier: readonly (Date | undefined)[]): Date {
  const moment = following(world, time, 5, ...earlier);
  return at(moment.world, moment.time);
}

/** What supports an address an organisation just read: the resources it checked it against. */
export type Evidence = (address: AddressValue) => Promise<readonly string[]>;

/**
 * Read the source and write the copy, keeping the address it replaces. `evidence` returns what else
 * the organisation checked the address against; without it, earlier evidence for the same premises
 * still stands. Returns the address read.
 */
export async function readAndKeep(
  world: World,
  holder: Holder,
  time: string,
  evidence?: Evidence,
): Promise<AddressValue> {
  const source = await readSource(world, holder);
  const old = await readCopy(world, holder);
  if (old !== undefined && !sameAddress(old.address, source.address)) {
    await archive(world, holder, old);
  }
  const support =
    evidence !== undefined
      ? await evidence(source.address)
      : old !== undefined && samePremises(old.address, source.address)
        ? [...old.derivedFrom].filter((iri) => iri !== addressUrl(world))
        : [];
  const now = momentAfter(world, time, old?.modified, source.modified);
  await putResource(
    world.fetchAs(holder),
    buildAddressRecord({
      address: source.address,
      derivedFrom: [addressUrl(world), ...support],
      generatedAt: now,
      iri: copyUrl(world, holder),
      modified: now,
      policy: holderPolicyUrl(world, codeOf(holder)),
      validFrom: source.validFrom,
    }),
  );
  return source.address;
}

/** Mark the copy as no longer current: the source changed and could not be read. */
export async function markStale(world: World, holder: Holder, time: string): Promise<void> {
  const copy = await readCopy(world, holder);
  if (copy === undefined) return;
  const now = momentAfter(world, time, copy.modified);
  await putResource(
    world.fetchAs(holder),
    buildAddressRecord({
      address: copy.address,
      derivedFrom: [...copy.derivedFrom],
      ...(copy.generatedAt === undefined ? {} : { generatedAt: copy.generatedAt }),
      invalidatedAt: now,
      iri: copyUrl(world, holder),
      modified: now,
      ...(copy.policy === undefined ? {} : { policy: copy.policy }),
      validFrom: copy.validFrom,
    }),
  );
}

export interface NoticeOutcome {
  readonly holder: Holder;
  readonly subscribed: string;
  readonly read: boolean;
}

/**
 * The back office takes the wallet's notice: checks that it names this organisation and an H
 * agreement in Alex's pod, subscribes to the address, and (bank, payroll, servicer, and any whose copy is out of date) reads it.
 */
export async function takeGrantNotice(
  world: World,
  holder: Holder,
  noticeUrl: string,
  watch: (topic: string) => Promise<void>,
  time = "10:25",
): Promise<NoticeOutcome> {
  const notice = await readNotice(world, holder, noticeUrl);
  const expected = holderPolicyUrl(world, codeOf(holder));
  if (notice.sourceIri !== expected) {
    throw new Error(`${noticeUrl} does not point at ${holder}'s agreement`);
  }
  if (notice.assigneeIri !== webid(world, holder)) {
    throw new Error(`${noticeUrl} is not addressed to ${holder}`);
  }
  const topic = addressUrl(world);
  await watch(topic);
  // Given access back after a change it was refused: its copy is out of date, so it reads now.
  const stale = (await readCopy(world, holder))?.invalidatedAt !== undefined;
  const read = stale || READ_ON_GRANT.includes(holder);
  if (read) {
    const reading = following(world, time, 5, notice.issued);
    await readAndKeep(reading.world, holder, reading.time);
  }
  return { holder, read, subscribed: topic };
}

const visiting = new Map<string, Promise<AddressRecord | undefined>>();

/** Alex may share after a correction, or share again while older notices remain in the inbox. */
async function latestApproval(world: World, holder: Holder): Promise<Date | undefined> {
  const inbox = await membersOf(world.fetchAs(holder), podUrl(world, holder, "inbox/"));
  const policy = holderPolicyUrl(world, codeOf(holder));
  let latest: Date | undefined;
  for (const url of inbox) {
    if (!isGrantNotice(new URL(url).pathname)) continue;
    const notice = await readNotice(world, holder, url);
    if (notice.sourceIri !== policy || notice.assigneeIri !== webid(world, holder)) continue;
    if (latest === undefined || notice.issued > latest) latest = notice.issued;
  }
  return latest;
}

/**
 * The first visit to an organisation's page (steps 4 to 6): read the address once, if this
 * organisation has not read it before. `evidence` is what it checks the address against
 * (the state reads the recorded deed's receipt). Concurrent calls (React's double effect) share one read.
 * A refusal by the pod is thrown as the {@link PodRequestError} it is, so the page can show it.
 */
export function firstLook(
  world: World,
  holder: Holder,
  time: string,
  evidence?: Evidence,
): Promise<AddressRecord | undefined> {
  const key = `${world.podOrigin} ${holder}`;
  let pending = visiting.get(key);
  if (pending === undefined) {
    pending = (async () => {
      const existing = await readCopy(world, holder);
      if (fromVault(existing)) return existing;
      const reading = following(world, time, 5, await latestApproval(world, holder));
      await readAndKeep(reading.world, holder, reading.time, evidence);
      return readCopy(world, holder);
    })();
    visiting.set(key, pending);
    pending.then(
      () => visiting.delete(key),
      () => visiting.delete(key),
    );
  }
  return pending;
}

/**
 * The state also reads the evidence: the recorded deed's receipt from closing. Returns the receipt
 * when the property it names is the address in Alex's vault, and nothing when it is not.
 */
export async function readEvidence(world: World, address: AddressValue): Promise<string[]> {
  const url = podUrl(world, "alex", RECEIPT_PATH);
  const receipt = new RecordingReceipt(
    url,
    await readDataset(world.fetchAs("state"), url),
    DataFactory,
  );
  return receiptMatches(receipt, address) ? [url] : [];
}

/** Does the receipt's property match the address (same number, street, town, state and ZIP)? */
export function receiptMatches(receipt: RecordingReceipt, address: AddressValue): boolean {
  const property = receipt.subjectProperty?.address;
  if (property === undefined) return false;
  const [number, ...street] = property.streetAddress.split(" ");
  return samePremises(address, {
    country: address.country,
    locality: property.addressLocality,
    number: number ?? "",
    postalCode: property.postalCode,
    region: property.addressRegion,
    street: street.join(" "),
  });
}

export interface ChangeOutcome {
  readonly holder: Holder;
  /** 200 when the read succeeded, else the refusal status. */
  readonly status: number;
  readonly address?: AddressValue;
  /** The licence version the state issued, when it re-issued one. */
  readonly licence?: number;
}

/**
 * A change notice for the address: read it again and keep the new copy, or, when the pod refuses,
 * mark the copy stale. The state also re-issues the licence when the address on it is out of date.
 */
export async function takeChange(
  world: World,
  holder: Holder,
  time = "11:05",
): Promise<ChangeOutcome> {
  let address: AddressValue;
  try {
    address = await readAndKeep(world, holder, time);
  } catch (error) {
    if (error instanceof PodRequestError && (error.status === 401 || error.status === 403)) {
      await markStale(world, holder, time);
      return { holder, status: error.status };
    }
    throw error;
  }
  if (holder !== "state") return { address, holder, status: 200 };
  const licence = await updateLicence(world, address, "state", time);
  return { address, holder, status: 200, ...(licence === undefined ? {} : { licence }) };
}

/** Is Alex's licence as new as the state's copy of the address, with no version before it valid? */
export async function licenceIsCurrent(world: World, time: string): Promise<boolean> {
  const latest = (await issuedVersions(world)).at(-1);
  const copy = await readCopy(world, "state");
  if (latest === undefined || copy?.generatedAt === undefined) return false;
  const issued = await readIssuance(world, latest);
  return (
    issued.asOf.getTime() >= copy.generatedAt.getTime() &&
    (await stillValid(world, time)).length === 0
  );
}

/**
 * Re-issue Alex's licence for `address` unless the latest version was issued after the state last
 * read the address (then it already carries it, and only an earlier version left valid by an
 * issue that was cut off is revoked). Returns the new version, or `undefined`.
 */
export async function updateLicence(
  world: World,
  address: AddressValue,
  writer: "state" | "alex",
  time: string,
): Promise<number | undefined> {
  const latest = (await issuedVersions(world)).at(-1);
  const copy = await readCopy(world, "state");
  // Never dated before the read it follows, or the licence would look older than the address.
  const now = following(world, time, 0, copy?.generatedAt);
  if (latest !== undefined && copy?.generatedAt !== undefined) {
    const issued = await readIssuance(world, latest);
    if (issued.asOf.getTime() >= copy.generatedAt.getTime()) {
      await revokeVersions(now.world, await stillValid(now.world, now.time), now.time);
      return undefined;
    }
  }
  return (await issueLicence(now.world, address, { time: now.time, writer })).version;
}
