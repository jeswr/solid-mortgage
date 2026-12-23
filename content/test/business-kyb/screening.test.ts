// AUTHORED-BY Claude Opus 5.6
import { describe, expect, test } from "vitest";
import {
  type ListEntry,
  type Party,
  rateRisk,
  SCREENING_LIST,
  screenParties,
} from "../../business-kyb/screening.js";

const list: ListEntry[] = [
  { kind: "company", lei: "LEI-A", name: "Northwind Maritime Trading" },
  { kind: "company", name: "Calder Reach Shipping" },
  { kind: "person", name: "Marek Dravic" },
];
const outcome = (party: Party) => screenParties([party], list)[0];

describe("Alder's simulated name screening", () => {
  test("clears a similar company only when both identifiers are known and differ", () => {
    const similar = { kind: "company", name: "Northwind Logistics LLC" } as const;
    expect(outcome({ ...similar, lei: "LEI-B" })).toMatchObject({
      entry: "Northwind Maritime Trading",
      outcome: "cleared",
    });
    expect(outcome({ ...similar, lei: "LEI-A" })?.outcome).toBe("match");
    expect(outcome(similar)?.outcome).toBe("match");
    expect(outcome({ kind: "company", lei: "LEI-B", name: "Calder Haulage" })?.outcome).toBe(
      "match",
    );
  });

  test("a person on the list stays a match; other names are clear", () => {
    expect(outcome({ kind: "person", name: "Marek Dravic" })?.outcome).toBe("match");
    expect(outcome({ kind: "person", name: "Jordan Blake" })).toEqual({
      kind: "person",
      name: "Jordan Blake",
      outcome: "clear",
    });
  });

  test("the list's size is the number the screens quote", () => {
    expect(SCREENING_LIST).toHaveLength(8);
  });
});

describe("Alder's fictional risk rating", () => {
  const base = {
    business: "Regional refrigerated freight",
    on: new Date("2026-12-03T00:00:00Z"),
    owners: [{ bps: 6000 }, { bps: 4000 }],
    region: "Kansas City, MO, United States",
    screened: screenParties([{ kind: "person", name: "Jordan Blake" }], list),
  };

  test("everything accounted for and no match: low, reviewed in three years", () => {
    const rating = rateRisk(base);
    expect(rating.rating).toBe("low");
    expect(rating.nextReview.toISOString()).toBe("2029-12-03T00:00:00.000Z");
  });

  test("an open match, or ownership that does not add up, rates high: reviewed in a year", () => {
    const matched = rateRisk({
      ...base,
      screened: screenParties([{ kind: "person", name: "Marek Dravic" }], list),
    });
    expect(matched).toMatchObject({ rating: "high", reviewYears: 1 });
    expect(rateRisk({ ...base, owners: [{ bps: 6000 }] }).rating).toBe("high");
  });
});
