// AUTHORED-BY GPT-6.3 Astra
import { expect, test } from "vitest";
import { kybGrantInForce } from "../../business-kyb/grants.js";
import { endAccess } from "../../business-kyb/journey.js";
import { STEPS as kyb } from "../../business-kyb/steps.js";
import { DAY } from "../../small-business-loan/facts.js";
import { loanGrant, loanGrantInForce } from "../../small-business-loan/grants.js";
import { quarterArrives, withdrawMonitoring } from "../../small-business-loan/journey.js";
import { STEPS as loan } from "../../small-business-loan/steps.js";
import { type DemoSteps, playStep } from "../../steps.js";
import { createHarness } from "./harness.js";

async function through(table: DemoSteps, step: string) {
  const h = await createHarness();
  await table.prepare(h.world());
  for (const [id, item] of Object.entries(table.steps)) {
    h.day = item.day;
    await playStep(table, id, h.world(), "guide");
    if (id === step) return h;
  }
  throw new Error(`Missing step ${step}`);
}

for (const [step, code] of [
  ["onboarding-consent", "K1"],
  ["disclosed-grant", "K2"],
] as const) {
  test(`after withdrawal only Northwind can restore ${code}`, async () => {
    const h = await through(kyb, step);
    const world = h.world();
    await endAccess(world, code);
    expect(await kybGrantInForce(world, code)).toBe(false);
    await expect(playStep(kyb, step, world, "guide")).rejects.toThrow(/approve/);
    expect(await kybGrantInForce(world, code)).toBe(false);
    await playStep(kyb, step, world, "visitor");
    expect(await kybGrantInForce(world, code)).toBe(true);
  }, 90_000);
}

test("only Northwind may restore a withdrawn quarterly read", async () => {
  const h = await through(loan, "monitoring");
  const world = h.world();
  await withdrawMonitoring(world);
  await expect(playStep(loan, "monitoring", world, "guide")).rejects.toThrow(/approve/);
  expect(await loanGrantInForce(world, "S3")).toBe(false);
  await playStep(loan, "monitoring", world, "visitor");
  expect(await loanGrantInForce(world, "S3")).toBe(true);
}, 90_000);

test("the application closes on its own end date even when the clock jumps a quarter", async () => {
  const h = await through(loan, "monitoring");
  const later = h.world(DAY.quarter);
  await quarterArrives(later);
  expect((await loanGrant(later, "S2"))?.since).toEqual(h.calendar.clock(DAY.apply + 30, "00:00"));
  expect(await loanGrantInForce(later, "S2")).toBe(false);
  expect(await loanGrantInForce(later, "S3")).toBe(true);
}, 90_000);

test("catch-up dates the expiry in the pod log, then returns to the quarter for Alder", async () => {
  const h = await through(loan, "monitoring");
  h.day = DAY.quarter;
  const clock = {
    ...h.world(),
    setDay: async (day: number) => {
      h.day = day;
    },
  };
  await playStep(loan, "quarter", clock, "guide");
  const writes = h.log
    .filter((entry) => entry.source === "pod")
    .filter((entry) => entry.kind === "write");
  const expired = writes.find((entry) => entry.path === "/consents/s2-expired");
  expect(expired && h.calendar.dayOf(expired.at)).toBe(DAY.apply + 30);
  const update = writes.filter((entry) => entry.path === "/finance/cash-flow").at(-1);
  expect(update && h.calendar.dayOf(update.at)).toBe(DAY.quarter);
  expect(h.day).toBe(DAY.quarter);
}, 90_000);
