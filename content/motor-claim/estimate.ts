// AUTHORED-BY Claude Opus 5.6
/**
 * The arithmetic of the repair estimate, on both sides of the counter. Anvil's lines are worked
 * out from its work sheet (`facts.ts`); Wrenfield checks the estimate it read, line by line,
 * against the agreed rates and its own damage report, and splits the bill at the deductible.
 * All in whole cents. No access to any pod happens here.
 */
import type { RepairEstimate, RepairInvoice } from "@mortgage/data-model";
import { AGREED_RATES, ESTIMATE, MOTOR_POLICY, type Operation } from "./facts.js";

const cents = (usd: number) => Math.round(usd * 100);
const round = (usd: number) => cents(usd) / 100;

export const usd = (amount: number): string =>
  amount.toLocaleString("en-US", { currency: "USD", style: "currency" });

type HourKind = "bodyHours" | "refinishHours" | "mechanicalHours";

const operations: readonly Operation[] = ESTIMATE.operations;
const hours = (kind: HourKind) =>
  Math.round(operations.reduce((sum, row) => sum + (row[kind] ?? 0), 0) * 10) / 10;

/** The lines of the estimate and of the invoice, as they are written into the vault. */
export function estimateLines(): { name: string; amountUsd: number }[] {
  const { rates, taxRate } = ESTIMATE;
  const parts = operations.flatMap((row) =>
    row.partUsd === undefined
      ? []
      : [
          {
            amountUsd: row.partUsd,
            name: `Parts: ${row.op === "Replace" ? `${row.item}, new OEM` : "Clips and fasteners"}`,
          },
        ],
  );
  const labour = (label: string, kind: HourKind, rate: number) => ({
    amountUsd: round(hours(kind) * rate),
    name: `Labor: ${label}, ${hours(kind).toFixed(1)} h at ${usd(rate)} (${operations
      .flatMap((row) => (row[kind] === undefined ? [] : [`${row.short} ${row[kind].toFixed(1)}`]))
      .join(", ")})`,
  });
  const materials = {
    amountUsd: round(hours("refinishHours") * rates.materials),
    name: `Paint: Paint materials, ${hours("refinishHours").toFixed(1)} h at ${usd(rates.materials)}`,
  };
  const taxable = parts.reduce((sum, line) => sum + line.amountUsd, materials.amountUsd);
  return [
    ...parts,
    labour("Body", "bodyHours", rates.body),
    labour("Refinish", "refinishHours", rates.refinish),
    labour("Mechanical", "mechanicalHours", rates.mechanical),
    materials,
    {
      amountUsd: round(taxable * taxRate),
      name: `Tax: Sales tax, ${Math.round(taxRate * 100)}% on parts and materials`,
    },
  ];
}

export interface EstimateGroup {
  readonly group: string;
  readonly lines: readonly { readonly name: string; readonly amountUsd: number }[];
  readonly subtotalUsd: number;
}

const GROUPS = ["Parts", "Labor", "Paint", "Tax"];

/** An estimate's (or invoice's) lines under their headings, with a subtotal each. */
export function groupLines(
  items: readonly { readonly name: string; readonly amountUsd: number }[],
): EstimateGroup[] {
  const byGroup = new Map<string, { name: string; amountUsd: number }[]>();
  for (const item of items) {
    const [heading, ...rest] = item.name.split(": ");
    // Estimates saved before the spelling change keep their original line names.
    const head = heading === "Labour" ? "Labor" : heading;
    const known = rest.length > 0 && GROUPS.includes(head as string);
    const group = known ? (head as string) : "Other";
    const lines = byGroup.get(group) ?? [];
    lines.push({ amountUsd: item.amountUsd, name: known ? rest.join(": ") : item.name });
    byGroup.set(group, lines);
  }
  return [...GROUPS, "Other"].flatMap((group) => {
    const lines = byGroup.get(group);
    if (lines === undefined) return [];
    return [{ group, lines, subtotalUsd: lines.reduce((s, l) => s + cents(l.amountUsd), 0) / 100 }];
  });
}

/** A line's text without its breakdown in brackets, and the breakdown. */
export function splitDetail(name: string): { text: string; detail?: string } {
  const match = /^(.+) \((.+)\)$/.exec(name);
  return match === null ? { text: name } : { detail: match[2] as string, text: match[1] as string };
}

export interface EstimateCheck {
  readonly label: string;
  readonly ok: boolean;
}

const HOURS = /^(.+), ([0-9.]+) h at \$([0-9.]+)(?: \(.+\))?$/;

/** The checks Wrenfield's desk runs on the estimate it read from the vault. */
export function checkEstimate(
  estimate: Pick<RepairEstimate, "aboutIri" | "lineItems" | "totalUsd">,
  damageReport: string,
): EstimateCheck[] {
  const lines = groupLines(estimate.lineItems).flatMap((group) => group.lines);
  const timed = lines.flatMap((line) => {
    const match = HOURS.exec(line.name);
    if (match === null) return [];
    return [
      {
        amount: cents(line.amountUsd),
        hours: Number(match[2]),
        kind: match[1] as string,
        rate: Number(match[3]),
      },
    ];
  });
  const hoursOf = (kind: string) => timed.find((line) => line.kind === kind)?.hours;
  return [
    { label: "It prices our own damage report", ok: estimate.aboutIri === damageReport },
    {
      label: "The lines add up to the total",
      ok: lines.reduce((sum, line) => sum + cents(line.amountUsd), 0) === cents(estimate.totalUsd),
    },
    {
      label: "Hours times rate is right on every labor and paint line",
      ok: timed.length > 0 && timed.every((line) => cents(line.hours * line.rate) === line.amount),
    },
    {
      label: "No rate is above the rates agreed with Anvil",
      ok: timed.length > 0 && timed.every((line) => line.rate <= (AGREED_RATES[line.kind] ?? 0)),
    },
    {
      label: "Paint materials match the paint hours",
      ok: hoursOf("Refinish") !== undefined && hoursOf("Refinish") === hoursOf("Paint materials"),
    },
  ];
}

/** Who pays the shop what: the deductible first, the insurer the rest. */
export function splitBill(
  bill: Pick<RepairEstimate | RepairInvoice, "totalUsd">,
  deductibleUsd: number = MOTOR_POLICY.deductibleUsd,
): { totalUsd: number; customerUsd: number; insurerUsd: number } {
  const total = cents(bill.totalUsd);
  const customer = Math.min(total, cents(deductibleUsd));
  return {
    customerUsd: customer / 100,
    insurerUsd: (total - customer) / 100,
    totalUsd: total / 100,
  };
}
