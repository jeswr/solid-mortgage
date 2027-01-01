// AUTHORED-BY Claude Opus 5.6
/**
 * What each organisation's own screen says about Alex's address: the old value, the new one, when
 * it changed and what follows from it in that organisation's system (the tax bill, the car's
 * rating, the W-2, the escrow mail). Everything is worked out from the records in the
 * organisation's own pod; the money figures are illustrative.
 *
 * `openFile` is what a page calls. The county and the insurer read Alex's address the first time
 * their page opens; the others' back offices read it when Alex approved them.
 */

import { PodRequestError } from "../mortgage/world.js";
import { MOTOR_POLICY } from "../motor-claim/facts.js";
import { type MovingHouseRuntime, movingHouseWorld } from "./browser.js";
import {
  type AddressValue,
  carRate,
  DAY,
  HALF_YEAR_TAX_USD,
  hasStrayUnit,
  NEW_ADDRESS,
  samePremises,
  streetLine,
} from "./facts.js";
import type { Holder } from "./grants.js";
import { type AddressFile, fromVault, READ_ON_VISIT, readCopy, readFile } from "./holders.js";

/** The organisations with a page of their own for this demo besides the state's. */
export type FileHolder = Exclude<Holder, "state">;

/** One thing the organisation's system holds or does, before and after the last change. */
export interface FileRow {
  readonly label: string;
  /** What it said before the last change, when there was one. */
  readonly was?: string;
  readonly now: string;
}

/** The organisation's own check of the address against what else it knows. */
export interface FileCheck {
  readonly ok: boolean;
  readonly title: string;
  readonly text: string;
}

export interface OrgFile {
  /** The address, on two lines. */
  readonly now: readonly [string, string];
  readonly was?: readonly [string, string];
  /** When the current address was recorded, and how it arrived. */
  readonly since: string;
  readonly how: string;
  readonly read: boolean;
  readonly rows: readonly FileRow[];
  readonly check?: FileCheck;
  /** Set when Alex changed the address and the vault refused this organisation's request. */
  readonly staleSince?: string;
  /** Every address on file, newest first. */
  readonly history: readonly { line: string; at: string; how: string }[];
}

const usd = (amount: number) => `$${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

/** "Aug 14, 2026, 10:25 AM": the simulated clock, as every page of the demo writes it. */
export function stamp(date: Date): string {
  return date.toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });
}

export function twoLines(address: AddressValue): [string, string] {
  return [streetLine(address), `${address.locality}, ${address.region} ${address.postalCode}`];
}

const town = (address: AddressValue) => `${address.locality}, ${address.region}`;

/** The rows: `value` read off the current address and the one before it. */
function row(
  label: string,
  file: { current: AddressValue; previous?: AddressValue },
  value: (address: AddressValue) => string,
): FileRow {
  return {
    label,
    now: value(file.current),
    ...(file.previous === undefined ? {} : { was: value(file.previous) }),
  };
}

/** Where the county posts a bill: for the taxed parcel, the address the parcel record has. */
const billAddress = (address: AddressValue) =>
  streetLine(hasStrayUnit(address) ? NEW_ADDRESS : address);

const RATE = (address: AddressValue) => {
  const rate = carRate(address);
  return rate === undefined ? "Outside our area" : `${usd(rate.annualPremiumUsd)} a year`;
};

function rowsFor(
  holder: FileHolder,
  file: { current: AddressValue; previous?: AddressValue },
  stale: boolean,
): FileRow[] {
  switch (holder) {
    case "county":
      return [
        row(`Next half-year bill, ${usd(HALF_YEAR_TAX_USD)}, goes to`, file, billAddress),
        { label: "Parcel taxed", now: `010-204417-00, ${streetLine(NEW_ADDRESS)}` },
      ];
    case "insurer":
      return [
        { label: "Policy", now: MOTOR_POLICY.policyNumber },
        row("Car is kept at", file, streetLine),
        row("Rating area, from the ZIP code", file, (a) => `${town(a)} ${a.postalCode}`),
        row("Premium", file, RATE),
      ];
    case "payroll":
      return [
        row("Form W-2 and pay stubs are mailed to", file, streetLine),
        row("Town for local income tax", file, town),
      ];
    case "servicer":
      return [
        row("Escrow statement is mailed to", file, streetLine),
        { label: "Property on the loan", now: streetLine(NEW_ADDRESS) },
      ];
    case "bank":
      return stale
        ? [{ label: "Statements and cards", now: "Held until you confirm your address" }]
        : [row("Statements and cards are mailed to", file, streetLine)];
  }
}

function checkFor(holder: FileHolder, address: AddressValue): FileCheck | undefined {
  const home = samePremises(address, NEW_ADDRESS);
  const unit = hasStrayUnit(address);
  if (holder === "county" && home) {
    return unit
      ? {
          ok: false,
          text: `The parcel record shows one house and no units. The bill goes to ${streetLine(NEW_ADDRESS)}; the unit is flagged for the owner to check.`,
          title: `Check the unit: ${address.unit}`,
        }
      : {
          ok: true,
          text: "One house, no units, as the parcel record shows.",
          title: "The address matches the parcel",
        };
  }
  if (holder === "servicer") {
    if (!home) {
      return {
        ok: false,
        text: "You have not told us that you live at the property. Mail goes to your earlier address.",
        title: "Your mail goes somewhere other than the property",
      };
    }
    return unit
      ? {
          ok: false,
          text: `Your mail says ${address.unit}. The mortgaged property has no unit.`,
          title: "Nearly the same as the property address",
        }
      : {
          ok: true,
          text: "Your mailing address and the mortgaged property are the same.",
          title: "Matches the property on your loan",
        };
  }
  return undefined;
}

/** The organisation's record of Alex's address, ready to show. */
export function describeFile(holder: FileHolder, file: AddressFile): OrgFile {
  const { current, previous } = file;
  const values = {
    current: current.address,
    ...(previous === undefined ? {} : { previous }),
  };
  const stale = current.invalidatedAt;
  const check = checkFor(holder, current.address);
  const latest = file.history.at(-1);
  return {
    history: [...file.history].reverse().map((change) => ({
      at: stamp(change.at),
      // The county's page is its clerk's; the others are Alex's own account.
      how:
        holder === "county"
          ? change.how
          : change.how.replace("Alex's data vault", "your data vault"),
      line: streetLine(change.address),
    })),
    how: latest?.how ?? "",
    now: twoLines(current.address),
    read: fromVault(current),
    rows: rowsFor(holder, values, stale !== undefined),
    since: stamp(latest?.at ?? current.modified),
    ...(check === undefined ? {} : { check }),
    ...(previous === undefined ? {} : { was: twoLines(previous) }),
    ...(stale === undefined ? {} : { staleSince: stamp(stale) }),
  };
}

export interface OpenedFile {
  /** `undefined` when the story has not started (the wallet has not been opened yet). */
  readonly file?: OrgFile;
  /** The organisation asked for the address on opening this page, and the vault refused. */
  readonly refused: boolean;
}

/** Open an organisation's page: read Alex's address if this is its first visit, then its file. */
export async function openFile(
  runtime: MovingHouseRuntime,
  holder: FileHolder,
): Promise<OpenedFile> {
  // Without a day, so that opening a record later never moves the demo clock back.
  const world = await movingHouseWorld(runtime, holder);
  let refused = false;
  const copy = await readCopy(world, holder);
  // A reset also refreshes the page that is about to leave. The new story has no file yet.
  if (copy === undefined) return { refused };
  if (READ_ON_VISIT.includes(holder) && !fromVault(copy)) {
    const { holderLooks } = await import("./journey.js");
    try {
      await holderLooks(await movingHouseWorld(runtime, holder, DAY.moved), holder);
    } catch (error) {
      if (!(error instanceof PodRequestError) || (error.status !== 401 && error.status !== 403)) {
        throw error;
      }
      refused = true;
    }
  }
  const file = await readFile(world, holder);
  return { refused, ...(file === undefined ? {} : { file: describeFile(holder, file) }) };
}
