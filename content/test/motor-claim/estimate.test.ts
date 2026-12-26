// AUTHORED-BY Claude Opus 5.6
/** The estimate's arithmetic, the insurer's checks on it, the split at the deductible, the log. */
import { describe, expect, test } from "vitest";
import { addToCaseLog, parseCaseLog } from "../../motor-claim/case-log.js";
import {
  checkEstimate,
  estimateLines,
  groupLines,
  splitBill,
  splitDetail,
} from "../../motor-claim/estimate.js";
import { photoFiles } from "../../motor-claim/photos.js";

const REPORT = "https://pods.test/damage-report";
const total = (lines: { amountUsd: number }[]) =>
  lines.reduce((sum, line) => sum + Math.round(line.amountUsd * 100), 0) / 100;
type Estimate = Parameters<typeof checkEstimate>[0];
const estimate = (lines = estimateLines(), totalUsd = total(lines), aboutIri = REPORT) =>
  ({ aboutIri, lineItems: lines, totalUsd }) as unknown as Estimate;
const failed = (e: Estimate) =>
  checkEstimate(e, REPORT)
    .filter((check) => !check.ok)
    .map((check) => check.label);

describe("the repair estimate", () => {
  test("its lines are the work sheet's hours, rates and parts, and add up", () => {
    const groups = groupLines(estimateLines());
    expect(groups.map((g) => [g.group, g.subtotalUsd])).toEqual([
      ["Parts", 718.9],
      ["Labor", 727],
      ["Paint", 205.8],
      ["Tax", 64.73],
    ]);
    expect(total(estimateLines())).toBe(1716.43);
  });

  test("an estimate saved with the previous labor heading still checks out", () => {
    const saved = estimateLines().map((line) => ({
      ...line,
      name: line.name.replace(/^Labor: /, "Labour: "),
    }));
    expect(groupLines(saved)).toEqual(groupLines(estimateLines()));
    expect(failed(estimate(saved))).toEqual([]);
  });

  test("each labour line's hours are the sum of the hours per item in its brackets", () => {
    const labour = estimateLines().filter((line) => line.name.startsWith("Labor: "));
    expect(labour).toHaveLength(3);
    for (const line of labour) {
      const { detail, text } = splitDetail(line.name);
      const items = (detail ?? "").split(", ").map((item) => Number(item.split(" ").at(-1)));
      const sum = items.reduce((a, b) => a + b, 0);
      expect(sum, line.name).toBeCloseTo(Number(/([0-9.]+) h at/.exec(text)?.[1]), 5);
    }
    expect(splitDetail("Rear bumper cover, new OEM")).toEqual({
      text: "Rear bumper cover, new OEM",
    });
    // The estimate says what kind of parts it prices.
    const replaced = estimateLines().filter((line) => /bumper cover|tail light a/i.test(line.name));
    expect(replaced.map((line) => line.name)).toEqual([
      "Parts: Rear bumper cover, new OEM",
      "Parts: Left tail light assembly, new OEM",
    ]);
  });

  test("passes the insurer's checks; a wrong sum, rate, hour count or subject fails one", () => {
    expect(failed(estimate())).toEqual([]);
    expect(failed(estimate(estimateLines(), 1700))).toEqual(["The lines add up to the total"]);
    expect(failed(estimate(estimateLines(), 1716.43, "https://pods.test/other"))).toEqual([
      "It prices our own damage report",
    ]);
    const edit = (from: RegExp, name: string, amountUsd: number) =>
      estimateLines().map((line) => (from.test(line.name) ? { amountUsd, name } : line));
    expect(failed(estimate(edit(/Body/, "Labor: Body, 5.6 h at $80.00", 448)))).toEqual([
      "No rate is above the rates agreed with Anvil",
    ]);
    expect(failed(estimate(edit(/Body/, "Labor: Body, 5.6 h at $64.00", 400)))).toEqual([
      "Hours times rate is right on every labor and paint line",
    ]);
    expect(
      failed(estimate(edit(/materials, /, "Paint: Paint materials, 6.0 h at $42.00", 252))),
    ).toEqual(["Paint materials match the paint hours"]);
  });

  test("splits at the deductible, and never charges the customer more than the bill", () => {
    expect(splitBill({ totalUsd: 1716.43 }, 500)).toEqual({
      customerUsd: 500,
      insurerUsd: 1216.43,
      totalUsd: 1716.43,
    });
    expect(splitBill({ totalUsd: 320 }, 500)).toMatchObject({ customerUsd: 320, insurerUsd: 0 });
  });
});

test("the case log keeps its order and writes an event once", () => {
  const at = new Date("2026-12-02T09:33:00Z");
  const one = addToCaseLog(undefined, [{ at, code: "reported", text: "Reported: by [Alex]" }]);
  const two = addToCaseLog(one, [
    { at, code: "reported", text: "again" },
    { at, code: "paid", text: "Paid" },
  ]);
  expect(parseCaseLog(two).map((entry) => entry.text)).toEqual(["Reported: by [Alex]", "Paid"]);
  expect(parseCaseLog("free text from elsewhere")).toEqual([]);
});

test("each photo is small, carries its time and says it is an illustration", () => {
  for (const photo of photoFiles("Dec 2, 2026")) {
    expect(photo.svg.length).toBeLessThan(8_000);
    expect(photo.svg).toContain(
      `Dec 2, 2026 · ${photo.file === "tail-light.svg" ? "8:47" : "8:46"} AM`,
    );
    expect(photo.svg).toContain("Illustration, not a real photo");
  }
});
