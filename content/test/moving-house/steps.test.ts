// AUTHORED-BY Claude Opus 5.6
/**
 * Steps done for a visitor when something went wrong on the way: a back office cut off by a page
 * reload, a step skipped and asked for after a later one.
 */
import { afterEach, expect, test, vi } from "vitest";
import { DAY, NEW_ADDRESS } from "../../moving-house/facts.js";
import { addressUrl, HOLDERS, withdrawHolder } from "../../moving-house/grants.js";
import { fromVault, readCopy } from "../../moving-house/holders.js";
import {
  approveWhoShouldKnow,
  bankHasNoAccess,
  openAddress,
  productIsCurrent,
  saveNewAddress,
} from "../../moving-house/journey.js";
import { STEPS } from "../../moving-house/steps.js";
import { isWatching, playStep } from "../../steps.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness | undefined;
afterEach(() => {
  vi.restoreAllMocks();
  h?.stop();
});

/** Make waiting for a back office run out at once: every look at the clock is ten seconds on. */
function hurry(): void {
  const now = Date.now.bind(Date);
  let ahead = 0;
  vi.spyOn(Date, "now").mockImplementation(() => {
    ahead += 10_000;
    return now() + ahead;
  });
}

// Reloading the page stops the agents running in it, and what they had begun is never finished.
test("does the part of a back office that was cut off, so the story can go on", async () => {
  h = await createHarness();
  const { runner } = h;
  await openAddress(h.world());
  await playStep(STEPS, "change", h.world());
  runner.stop();
  hurry();
  await playStep(STEPS, "who", h.world());
  for (const holder of HOLDERS)
    expect(await isWatching(h.world(), holder, addressUrl(h.world())), holder).toBe(true);
  for (const holder of ["bank", "payroll", "servicer"] as const)
    expect(fromVault(await readCopy(h.world(), holder)), holder).toBe(true);

  for (const id of ["treasurer", "insurer", "revoke-bank"]) await playStep(STEPS, id, h.world());
  h.day = DAY.correction;
  await playStep(STEPS, "correction", h.world());
  expect((await readCopy(h.world(), "county"))?.address).toEqual(NEW_ADDRESS);
  expect((await readCopy(h.world(), "bank"))?.invalidatedAt).toBeDefined();
}, 60_000);

test("an early step asked for after a later one does not undo it", async () => {
  h = await createHarness();
  await openAddress(h.world());
  await saveNewAddress(h.world(), NEW_ADDRESS);
  await playStep(STEPS, "change", h.world());
  expect((await openAddress(h.world())).record.address).toEqual(NEW_ADDRESS);
}, 60_000);

// The Withdraw button is gone once the bank's access has ended, so nothing on the page could
// finish the step, and the guide held the visitor there.
test("finishes a withdrawal that a reload cut off before the address card followed", async () => {
  h = await createHarness();
  await openAddress(h.world());
  await playStep(STEPS, "change", h.world());
  await playStep(STEPS, "who", h.world());
  expect(await bankHasNoAccess(h.world())).toBe(false);
  await withdrawHolder(h.world(), "bank", "16:40");
  expect(await productIsCurrent(h.world())).toBe(false);
  expect(await bankHasNoAccess(h.world())).toBe(true);
  expect(await productIsCurrent(h.world())).toBe(true);
}, 60_000);

// With no access to withdraw there is no button either.
test("the bank's step asks for nothing when Alex never gave the bank access", async () => {
  h = await createHarness();
  await openAddress(h.world());
  await playStep(STEPS, "change", h.world());
  expect(await bankHasNoAccess(h.world())).toBe(false);
  await approveWhoShouldKnow(h.world(), ["county", "insurer"]);
  expect(await bankHasNoAccess(h.world())).toBe(true);
}, 60_000);
