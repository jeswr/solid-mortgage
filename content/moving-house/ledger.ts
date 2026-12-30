// AUTHORED-BY Claude Opus 5.5
/**
 * Step 10 counts reads of the shared address. The state's supporting receipt is separate,
 * including when the state is the only reader.
 */

import type { LensEntry, PodEvent } from "@mortgage/demo-kit/contracts";
import { ADDRESS_PATH, HOLDERS, type Holder, isHolder, RECEIPT_PATH } from "./grants.js";

export interface MovingHouseTotals {
  /** The one shared record, once read. */
  readonly records: number;
  /** Organisations that read the address. */
  readonly organisations: number;
  /** Successful reads of the address by organisations. */
  readonly reads: number;
  /** Successful reads of the deed receipt by organisations (the state checks the address by it). */
  readonly deedReads: number;
  /** Refused reads of the address or its evidence. */
  readonly denied: number;
  /** Who read the address, and how often. */
  readonly readers: Readonly<Record<string, number>>;
}

const ADDRESS = `/${ADDRESS_PATH}`;
const DEED = `/${RECEIPT_PATH}`;

type Pod = Extract<LensEntry, { source: "pod" }>;

function isOrgRead(entry: LensEntry): entry is Pod {
  return (
    entry.source === "pod" &&
    entry.pod === "alex" &&
    entry.kind === "read" &&
    entry.method === "GET" &&
    entry.status >= 200 &&
    entry.status < 300 &&
    isHolder(entry.actor.org)
  );
}

const pathOf = (event: PodEvent) => event.path.split("?")[0] ?? event.path;

export function movingHouseTotals(entries: Iterable<LensEntry>): MovingHouseTotals {
  const readers: Record<string, number> = {};
  let reads = 0;
  let deedReads = 0;
  let denied = 0;
  for (const entry of entries) {
    if (entry.source !== "pod" || entry.pod !== "alex" || entry.method !== "GET") continue;
    const path = pathOf(entry);
    if (path !== ADDRESS && path !== DEED) continue;
    if (entry.kind === "denied" && isHolder(entry.actor.org)) denied += 1;
    if (!isOrgRead(entry)) continue;
    if (path === DEED) deedReads += 1;
    else {
      reads += 1;
      readers[entry.actor.org] = (readers[entry.actor.org] ?? 0) + 1;
    }
  }
  const organisations = Object.keys(readers).length;
  return { deedReads, denied, organisations, readers, reads, records: reads > 0 ? 1 : 0 };
}

/** What became of the latest change to the address, for one organisation. */
export type ChangeReach = "read" | "refused" | "waiting";

/**
 * Who has the address as Alex last saved it: for each organisation told about the address, whether
 * its request since that write was answered or refused. An organisation that has made none is
 * "waiting" if it read the address before, and left out if it never did.
 */
export function changeReach(
  entries: Iterable<LensEntry>,
): Readonly<Partial<Record<Holder, ChangeReach>>> {
  const reach: Partial<Record<Holder, ChangeReach>> = {};
  for (const entry of entries) {
    if (entry.source !== "pod" || entry.pod !== "alex" || pathOf(entry) !== ADDRESS) continue;
    const org = entry.actor.org;
    if (entry.kind === "write" && entry.status >= 200 && entry.status < 300) {
      for (const holder of HOLDERS) if (reach[holder] !== undefined) reach[holder] = "waiting";
    } else if (entry.method === "GET" && isHolder(org)) {
      if (entry.kind === "denied") reach[org] = "refused";
      else if (isOrgRead(entry)) reach[org] = "read";
    }
  }
  return reach;
}

/** The holders in display order, for a ledger table. */
export const LEDGER_ORDER = HOLDERS;
