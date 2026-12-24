// AUTHORED-BY Claude Opus 5.5
/**
 * Northwind's cash flow at Alder Bank (flows.md section 6, steps 1, 4 and 7). Alder writes the
 * record into Northwind's `finance/cash-flow` under S1, a write-only grant: the bank publishes
 * the business's own data to the business, and cannot read it back. Brackenridge reads it at
 * source under S2 (the application) and S3 (each quarterly covenant test).
 *
 * Alder signs every version. The vocabulary's cash flow record is a plain record, so the document
 * also holds Alder's statement about the account (an asset credential: the bank, the account's last
 * four digits, the latest closing balance), and vc-kit's signature covers the whole document,
 * months included: one changed figure and it no longer verifies. Each update withdraws the version
 * before it, so an old one cannot be put back.
 *
 * The figures are fictional and fixed, so every run computes the same measures. The months are
 * the calendar months before the step's simulated day, so the record always ends last month.
 */

import { parseRdf } from "@jeswr/fetch-rdf";
import {
  buildAssetCredential,
  buildCashFlowRecord,
  CashFlowRecord,
  type CovenantInit,
  CredentialPointer,
  type MonthlyCashFlowInit,
  validate,
} from "@mortgage/data-model";
import type { IssuedCredential } from "@mortgage/vc-kit";
import type { Quad } from "@rdfjs/types";
import { DataFactory, Store } from "n3";
import { membersOf } from "../mortgage/grants.js";
import {
  checkAtSource,
  recordIssuance,
  type SourceCheck,
  statusListOf,
} from "../mortgage/issuers.js";
import { vcKit } from "../mortgage/vc.js";
import { at, dateOf, podUrl, put, readDataset, type World, webid } from "../mortgage/world.js";
import { ORGS } from "../orgs.js";
import {
  ACCOUNT_LAST4,
  CASH_FLOW_VALID_DAYS,
  COVENANTS,
  HOLDER,
  LOAN_PAYMENT,
  PATHS,
} from "./facts.js";

/** Monthly inflows (deposits) of a regional freight business: January 2026 to March 2027. */
const INFLOWS = [
  71_200, 74_800, 69_900, 77_300, 80_100, 76_400, 82_500, 79_800, 75_600, 81_900, 84_200, 78_400,
  72_600, 76_900, 74_300,
] as const;
/** Monthly operating outflows (payroll, fuel, rent, repairs): everything but debt service. */
const OPERATING = [
  60_100, 62_300, 61_000, 64_200, 66_400, 63_800, 68_200, 66_000, 64_100, 67_700, 69_300, 65_900,
  61_300, 63_700, 62_400,
] as const;
/** Existing debt service each month (the lease on the current fleet). */
export const EXISTING_DEBT_SERVICE = 4_200;
/** The operating account's balance before the first month of the record. */
const OPENING_BALANCE = 24_600;

export function cashFlowUrl(world: Pick<World, "podOrigin">): string {
  return podUrl(world, HOLDER, PATHS.cashFlow);
}

/** The first day of the month `offset` months from the month of `date` (UTC). */
function monthStart(date: Date, offset: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));
}

/** The month of the loan's first payment: the one after the loan is made on `fundedDay`. */
export function firstPaymentMonth(world: Pick<World, "calendar">, fundedDay: number): Date {
  return monthStart(dateOf(world, fundedDay), 1);
}

/**
 * The months up to the end of the month before `day`, starting twelve months before `fromDay`
 * (the record's first publication). The loan's payment joins the debt service from the month
 * after `fundedDay`, when there is one.
 */
export function monthsUpTo(
  world: Pick<World, "calendar">,
  fromDay: number,
  day: number,
  fundedDay?: number,
): MonthlyCashFlowInit[] {
  const first = monthStart(dateOf(world, fromDay), -12);
  const end = monthStart(dateOf(world, day), 0);
  const funded = fundedDay === undefined ? undefined : firstPaymentMonth(world, fundedDay);
  const months: MonthlyCashFlowInit[] = [];
  let balance = OPENING_BALANCE;
  for (let index = 0; ; index += 1) {
    const periodStart = monthStart(first, index);
    if (periodStart.getTime() >= end.getTime()) break;
    // Past the figures above, the same months of the first year repeat.
    const slot = index < INFLOWS.length ? index : index % 12;
    const inflowUsd = INFLOWS[slot] ?? 0;
    const debt =
      EXISTING_DEBT_SERVICE +
      (funded !== undefined && periodStart.getTime() >= funded.getTime() ? LOAN_PAYMENT : 0);
    const debtServiceUsd = Math.round(debt * 100) / 100;
    const outflowUsd = Math.round(((OPERATING[slot] ?? 0) + debtServiceUsd) * 100) / 100;
    balance = Math.round((balance + inflowUsd - outflowUsd) * 100) / 100;
    months.push({ closingBalanceUsd: balance, debtServiceUsd, inflowUsd, outflowUsd, periodStart });
  }
  return months;
}

/** The record Alder writes on `day`. */
export function buildRecord(world: World, months: readonly MonthlyCashFlowInit[], time: string) {
  return buildCashFlowRecord({
    accountLast4: ACCOUNT_LAST4,
    bank: webid(world, "bank"),
    holder: webid(world, HOLDER),
    iri: cashFlowUrl(world),
    issued: at(world, time),
    months,
    name: "Operating account cash flow, Alder Bank",
  });
}

/** The IRI of Alder's signed statement, inside the record's own document. */
export const signedUrl = (world: Pick<World, "podOrigin">) => `${cashFlowUrl(world)}#signed`;

const ISSUANCE = /cash-flow-northwind-v(\d+)$/;

/** The versions Alder has signed, from its own `issued/` drawer: their number and date. */
export async function cashFlowVersions(world: World): Promise<{ version: number; asOf: Date }[]> {
  const bank = world.fetchAs("bank");
  const urls = (await membersOf(bank, podUrl(world, "bank", "issued/"))).filter((url) =>
    ISSUANCE.test(url),
  );
  const versions = await Promise.all(
    urls.map(async (url) => ({
      asOf: new CredentialPointer(url, await readDataset(bank, url), DataFactory).asOf,
      version: Number(ISSUANCE.exec(url)?.[1]),
    })),
  );
  return versions.sort((a, b) => a.version - b.version);
}

/** Alder's signature over the whole document: its statement about the account, and every month. */
async function signRecord(
  world: World,
  months: readonly MonthlyCashFlowInit[],
  version: number,
  time: string,
): Promise<IssuedCredential> {
  const kit = await vcKit();
  const list = await statusListOf(world, "bank");
  const validity = kit.validityOn(world.calendar, world.day, {
    time,
    validDays: CASH_FLOW_VALID_DAYS,
  });
  const iri = signedUrl(world);
  const statement = buildAssetCredential({
    accounts: [
      {
        accountLast4: ACCOUNT_LAST4,
        balanceUsd: months.at(-1)?.closingBalanceUsd ?? 0,
        providerName: ORGS.bank.organisation,
      },
    ],
    credentialStatus: {
      statusListCredential: list.url,
      statusListIndex: await statusIndex(world, version),
      statusPurpose: list.statusPurpose,
    },
    credentialSubject: webid(world, HOLDER),
    iri,
    issuer: webid(world, "bank"),
    ...validity,
  });
  const record = buildRecord(world, months, time);
  const report = await validate(record.dataset, {
    expect: "cash-flow-record",
    focusNode: record.value,
  });
  if (!report.conforms) throw new Error("the cash flow record does not have the agreed shape");
  const document = new Store([...statement.dataset, ...record.dataset] as Quad[]);
  return kit.finishIssue(document, DataFactory.namedNode(iri), "asset-credential", {
    key: await world.keyFor("bank"),
    validity,
  });
}

async function statusIndex(world: Pick<World, "podOrigin">, version: number): Promise<number> {
  const { deriveStatusIndex } = await vcKit();
  return deriveStatusIndex(`${signedUrl(world)}-v${version}`);
}

/**
 * Alder signs the record, writes it into Northwind's pod (a PUT; the pod checks S1) and withdraws
 * the version it replaces. Alder's own note of the issue comes last: a page closed half-way
 * through leaves no such note, and the next run does all of it again.
 */
export async function publishCashFlow(
  world: World,
  months: readonly MonthlyCashFlowInit[],
  time: string,
): Promise<string> {
  const previous = (await cashFlowVersions(world)).at(-1)?.version ?? 0;
  const version = previous + 1;
  const signed = await signRecord(world, months, version, time);
  const url = cashFlowUrl(world);
  await put(world.fetchAs("bank"), url, signed.body, signed.contentType);
  if (previous > 0) {
    const list = await statusListOf(world, "bank");
    await list.revoke(await statusIndex(world, previous), { now: at(world, time) });
  }
  await recordIssuance(world, "bank", `cash-flow-northwind-v${version}`, signed, time);
  return url;
}

export interface CheckedCashFlow {
  readonly check: SourceCheck;
  readonly record: CashFlowRecord;
  /** Alder's signature, dates and status passed, over the record of Northwind's own account. */
  readonly verified: boolean;
  readonly errors: readonly string[];
}

/**
 * Read the record as `reader`, once, and check Alder's signature on it with Alder: the key in its
 * profile, the dates and its list of withdrawn versions. A refused read throws `PodRequestError`;
 * a check that fails is returned.
 */
export async function checkCashFlow(
  world: World,
  reader: Parameters<typeof checkAtSource>[1],
  time: string,
): Promise<CheckedCashFlow> {
  const url = cashFlowUrl(world);
  const check = await checkAtSource(world, reader, url, "asset-credential", ["bank"], time);
  const dataset = await parseRdf(check.body, "text/turtle", { baseIRI: url });
  const record = new CashFlowRecord(url, dataset, DataFactory);
  const errors = check.result.errors.map((error) => `${error.code}: ${error.message}`);
  if (check.result.verified) {
    const report = await validate(dataset, { expect: "cash-flow-record", focusNode: url });
    if (!report.conforms) errors.push("RECORD: the signed document is not a cash flow record");
    else if (record.bank !== webid(world, "bank") || record.holder !== webid(world, HOLDER)) {
      errors.push("RECORD: the record is not Alder Bank's about Northwind");
    }
  }
  return { check, errors, record, verified: errors.length === 0 };
}

/** Read the record as `reader`. A refused read throws `PodRequestError`. */
export async function readCashFlow(
  world: World,
  reader: Parameters<World["fetchAs"]>[0],
): Promise<CashFlowRecord> {
  const url = cashFlowUrl(world);
  const dataset = await readDataset(world.fetchAs(reader), url);
  return new CashFlowRecord(url, dataset, DataFactory);
}

/** Has anything been written there yet? (The wallet reserves the resource empty.) */
export function isEmptyRecord(record: CashFlowRecord): boolean {
  return record.dataset.size === 0;
}

export interface Measures {
  readonly months: number;
  readonly inflowUsd: number;
  /** Inflow less operating outflow (outflow less debt service). */
  readonly netOperatingUsd: number;
  /** Debt service in the months read, plus `extraMonthlyDebt` for those it is added to. */
  readonly debtServiceUsd: number;
  /** Net operating cash flow over debt service, to two decimals. */
  readonly dscr: number;
  /** The mean closing balance, to the cent. */
  readonly averageBalanceUsd: number;
  /** Annualised inflow (the turnover the months imply). */
  readonly annualisedInflowUsd: number;
}

/**
 * The measures a lender takes from the last `count` months: debt service coverage (with
 * `extraMonthlyDebt` added, e.g. the proposed loan's payment at origination) and the average
 * balance. With `before`, the extra debt is added only to months that start before it: those the
 * new loan's payment had not reached yet.
 */
export function measure(
  record: CashFlowRecord,
  count: number,
  extraMonthlyDebt = 0,
  before?: Date,
): Measures {
  const months = record.months.slice(-count);
  if (months.length === 0) throw new Error("the cash flow record has no months to measure");
  const sum = (pick: (month: (typeof months)[number]) => number) =>
    months.reduce((total, month) => total + pick(month), 0);
  const inflowUsd = sum((month) => month.inflowUsd);
  const netOperatingUsd = sum(
    (month) => month.inflowUsd - (month.outflowUsd - month.debtServiceUsd),
  );
  const debtServiceUsd = sum(
    (month) =>
      month.debtServiceUsd +
      (before === undefined || month.periodStart.getTime() < before.getTime()
        ? extraMonthlyDebt
        : 0),
  );
  return {
    annualisedInflowUsd: Math.round((inflowUsd / months.length) * 12),
    averageBalanceUsd:
      Math.round((sum((month) => month.closingBalanceUsd) / months.length) * 100) / 100,
    debtServiceUsd: Math.round(debtServiceUsd * 100) / 100,
    dscr: debtServiceUsd === 0 ? 0 : Math.round((netOperatingUsd / debtServiceUsd) * 100) / 100,
    inflowUsd,
    months: months.length,
    netOperatingUsd: Math.round(netOperatingUsd * 100) / 100,
  };
}

export interface CovenantResult {
  readonly covenant: CovenantInit;
  readonly value: number;
  readonly met: boolean;
}

/**
 * How much monthly cash flow could fall before coverage reaches the covenant's minimum, in whole
 * dollars (negative when it is already below).
 */
export function monthlyHeadroomUsd(measures: Measures, minimum: number): number {
  return Math.floor(
    (measures.netOperatingUsd - minimum * measures.debtServiceUsd) / measures.months,
  );
}

/** The state's turnover bands, in dollars: from (inclusive) to (exclusive). */
const BAND_USD: Readonly<Record<string, readonly [number, number]>> = {
  "1m-5m": [1_000_000, 5_000_000],
  "500k-1m": [500_000, 1_000_000],
  "over-5m": [5_000_000, Number.POSITIVE_INFINITY],
  "under-500k": [0, 500_000],
};

/** Do a year's deposits at the bank fall in the turnover band the state signed? */
export function inBand(annualUsd: number, band: string | undefined): boolean {
  const range = BAND_USD[band ?? ""];
  return range !== undefined && annualUsd >= range[0] && annualUsd < range[1];
}

/** Each covenant against the measures: coverage before rounding, so 1.246 does not pass as 1.25. */
export function testCovenants(
  measures: Measures,
  covenants: readonly CovenantInit[] = COVENANTS,
): CovenantResult[] {
  return covenants.map((covenant) => {
    const value = covenant.metric === "dscr" ? measures.dscr : measures.averageBalanceUsd;
    const met =
      covenant.metric === "dscr"
        ? measures.debtServiceUsd > 0 &&
          measures.netOperatingUsd >= covenant.threshold * measures.debtServiceUsd
        : value >= covenant.threshold;
    return { covenant, met, value };
  });
}
