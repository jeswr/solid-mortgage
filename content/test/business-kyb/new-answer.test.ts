// AUTHORED-BY GPT-6.3 Astra
import { expect, test } from "vitest";
import { kybGrantInForce } from "../../business-kyb/grants.js";
import { endAccess } from "../../business-kyb/journey.js";
import { STEPS as kyb } from "../../business-kyb/steps.js";
import { loanGrantInForce } from "../../small-business-loan/grants.js";
import { withdrawMonitoring } from "../../small-business-loan/journey.js";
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
