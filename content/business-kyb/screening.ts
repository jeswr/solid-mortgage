// AUTHORED-BY Claude Opus 5.6
/**
 * Alder Bank's own steps after the credentials check out: name screening and a risk rating. Both
 * are the bank's work, not Solid's, and both are simulated here: the list is fictional and short,
 * and the rating is a made-up policy. They are still computed from what the bank read, so a name
 * on the list would stop the account opening.
 */

import { buildIllustrativeLei } from "@mortgage/data-model";

export interface ListEntry {
  readonly kind: "company" | "person";
  readonly name: string;
  readonly lei?: string;
}

/** A fictional screening list. No entry is a real person, company or sanctions listing. */
export const SCREENING_LIST: readonly ListEntry[] = Object.freeze([
  {
    kind: "company",
    lei: buildIllustrativeLei("NWMARITIME0001"),
    name: "Northwind Maritime Trading",
  },
  { kind: "company", lei: buildIllustrativeLei("VELTRANE000001"), name: "Veltrane Commodities" },
  { kind: "company", name: "Calder Reach Shipping" },
  { kind: "company", name: "Orsova Freight Partners" },
  { kind: "person", name: "Marek Dravic" },
  { kind: "person", name: "Ilya Sorrentin" },
  { kind: "person", name: "Tamsin Okonjo-Vale" },
  { kind: "person", name: "Corin Halvard" },
]);

export interface Party {
  readonly kind: "company" | "person";
  readonly name: string;
  readonly lei?: string;
}

export interface Screened extends Party {
  readonly outcome: "clear" | "cleared" | "match";
  /** The list entry it resembled, when there was one. */
  readonly entry?: string;
}

const words = (name: string) =>
  name
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter(Boolean);

/** Companies are compared on their first word, people on their family name. */
function resembles(party: Party, entry: ListEntry): boolean {
  if (party.kind !== entry.kind) return false;
  const [a, b] = [words(party.name), words(entry.name)];
  return party.kind === "company" ? a[0] === b[0] : a.at(-1) === b.at(-1);
}

/**
 * Compare each party with the list. A resemblance is cleared only when both sides have an LEI and
 * the LEIs differ (they are two different companies); any other resemblance stays a match.
 */
export function screenParties(
  parties: readonly Party[],
  list: readonly ListEntry[] = SCREENING_LIST,
): Screened[] {
  return parties.map((party) => {
    const hits = list.filter((entry) => resembles(party, entry));
    const open = hits.find(
      (entry) => entry.lei === undefined || party.lei === undefined || entry.lei === party.lei,
    );
    if (open !== undefined) return { ...party, entry: open.name, outcome: "match" };
    const cleared = hits[0];
    return cleared === undefined
      ? { ...party, outcome: "clear" }
      : { ...party, entry: cleared.name, outcome: "cleared" };
  });
}

export interface RiskFactor {
  readonly factor: string;
  readonly finding: string;
  readonly level: "low" | "medium" | "high";
}

export interface RiskRating {
  readonly rating: "low" | "medium" | "high";
  readonly factors: readonly RiskFactor[];
  readonly reviewYears: number;
  readonly nextReview: Date;
}

const REVIEW_YEARS = { high: 1, low: 3, medium: 2 } as const;

/** Alder's (fictional) rating policy over what it read and screened. */
export function rateRisk(input: {
  readonly on: Date;
  readonly business: string;
  readonly region: string;
  readonly owners: readonly { readonly bps: number }[];
  readonly screened: readonly Screened[];
}): RiskRating {
  const total = input.owners.reduce((sum, owner) => sum + owner.bps, 0);
  const matched = input.screened.some((party) => party.outcome === "match");
  const cleared = input.screened.filter((party) => party.outcome === "cleared").length;
  const factors: RiskFactor[] = [
    {
      factor: "Ownership",
      finding:
        total === 10_000
          ? `${input.owners.length} individuals hold 100% directly`
          : "Part of the ownership is not accounted for",
      level: total === 10_000 ? "low" : "high",
    },
    { factor: "Business", finding: input.business, level: "low" },
    { factor: "Location", finding: input.region, level: "low" },
    {
      factor: "Screening",
      finding: matched
        ? "A match is open"
        : cleared > 0
          ? `No match; ${cleared} similar name cleared`
          : "No match",
      level: matched ? "high" : "low",
    },
  ];
  const rating = factors.some((f) => f.level === "high")
    ? "high"
    : factors.some((f) => f.level === "medium")
      ? "medium"
      : "low";
  const nextReview = new Date(input.on);
  nextReview.setUTCFullYear(nextReview.getUTCFullYear() + REVIEW_YEARS[rating]);
  return { factors, nextReview, rating, reviewYears: REVIEW_YEARS[rating] };
}
