// AUTHORED-BY Claude Opus 5.6
/**
 * No dead ends (design.md §d.6, "Earlier steps that have not happened"): someone who opens a link
 * into the middle of a demo, or skips a step, used to meet pages with nothing to press, because
 * what the page works on had never happened. The step card now offers the earlier steps, does them
 * against the same pods, and the visitor carries on to the end.
 *
 * Every demo whose table (`content/<demo>/steps.ts`) has entries is tested, and the mortgage, whose
 * runner is its own (`content/mortgage/browser.ts`, over `content/mortgage/steps.ts`).
 */
import { expect, type Page, test } from "@playwright/test";
import { STEPS as BUSINESS_KYB } from "../content/business-kyb/steps.ts";
import { STEPS as MEDICATION_HANDOVER } from "../content/medication-handover/steps.ts";
import { TOUR as MORTGAGE_TOUR } from "../content/mortgage/tour.ts";
import { STEPS as MOTOR_CLAIM } from "../content/motor-claim/steps.ts";
import { STEPS as MOVING_HOUSE } from "../content/moving-house/steps.ts";
import { STEPS as REUSABLE_KYC } from "../content/reusable-kyc/steps.ts";
import { STEPS as SMALL_BUSINESS_LOAN } from "../content/small-business-loan/steps.ts";
import { STEPS as SMALL_DOLLAR_LENDING } from "../content/small-dollar-lending/steps.ts";
import { isPodEntry, podLogSoon } from "./support/pod.ts";
import { openApp, waitForRuntime } from "./support/site.ts";
import { loadDemoTour, type MortgageTour, type TourStep } from "./support/tour-content.ts";
import { doItForMe, tourState, walkTour } from "./support/walk.ts";

/** Steps of the mortgage that nothing relies on, or that only the visitor can do (the proof). */
const NOT_OFFERED = new Set([
  "welcome",
  "wallet-prove",
  "lender-b-received",
  "aus-source-checks",
  "denied-read",
  "ledger",
]);
const MORTGAGE = {
  demo: "mortgage",
  steps: Object.fromEntries(
    MORTGAGE_TOUR.flatMap(({ id }) => (NOT_OFFERED.has(id) ? [] : [[id, true]])),
  ) as Record<string, unknown>,
};

const TABLES: { demo: string; steps: Record<string, unknown> }[] = [
  MORTGAGE,
  MOVING_HOUSE,
  REUSABLE_KYC,
  SMALL_DOLLAR_LENDING,
  BUSINESS_KYB,
  MEDICATION_HANDOVER,
  SMALL_BUSINESS_LOAN,
  MOTOR_CLAIM,
].filter((table) => Object.keys(table.steps).length > 0);

const card = (page: Page) => page.locator("solid-lens");
const doThem = (page: Page) => card(page).getByRole("button", { name: "Do them for me" });
const doneSteps = async (page: Page) => (await tourState(page))?.done ?? [];

/** What went wrong on any page. A refused request is part of most stories, and is not an error. */
function problems(page: Page): string[] {
  const seen: string[] = [];
  page.on("pageerror", (error) => seen.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource"))
      seen.push(message.text());
  });
  return seen;
}

const open = (page: Page, tour: MortgageTour, step: TourStep) =>
  openApp(page, step.app, step.path, {
    params: { step: step.id, tour: tour.demo },
    tour: true,
  });

/** The steps a visitor at `index` relies on, in order. */
const neededBefore = (tour: MortgageTour, table: (typeof TABLES)[number], index: number) =>
  tour.steps.slice(0, index).flatMap(({ id }) => (table.steps[id] ? [id] : []));

/** Press "Do them for me", and wait for the page to come back with `ids` done. */
async function catchUp(page: Page, ids: readonly string[]): Promise<void> {
  await doThem(page).click();
  await expect
    .poll(() => doneSteps(page), { timeout: 120_000 })
    .toEqual(expect.arrayContaining([...ids]));
  await expect(card(page).getByText(/^Done for you: \d+ earlier steps?\./)).toBeVisible({
    timeout: 60_000,
  });
  await waitForRuntime(page, { tour: true });
  await expect(doThem(page)).toHaveCount(0);
}

for (const table of TABLES) {
  test(`${table.demo}: a link to a late step can be followed to the end`, async ({ page }) => {
    test.setTimeout(6 * 60_000);
    const errors = problems(page);
    const tour = await loadDemoTour(table.demo);
    const index = tour.steps.findLastIndex((step) => step.action !== undefined);
    const step = tour.steps[index] as TourStep;
    const needed = neededBefore(tour, table, index);

    await open(page, tour, step);
    await expect(doThem(page)).toBeVisible();
    expect(await doneSteps(page), "nothing happens before the press").toEqual([]);
    await catchUp(page, needed);
    expect((await tourState(page))?.step).toBe(step.id);

    const walked = await walkTour(page, tour, { from: index, open: false });
    expect(walked.error).toBeUndefined();
    expect(walked.windows.flatMap((window) => window.missing)).toEqual([]);
    await card(page).locator('[data-lens="next"]').click();
    await expect.poll(async () => (await tourState(page))?.mode).toBe("free");
    expect(errors).toEqual([]);
  });

  test(`${table.demo}: a skipped step can be made up for`, async ({ page }) => {
    test.setTimeout(4 * 60_000);
    const errors = problems(page);
    const tour = await loadDemoTour(table.demo);
    const skipped = tour.steps.findIndex((step) => table.steps[step.id]);
    // The next step that asks for something.
    const index = tour.steps.findIndex((step, i) => i > skipped && step.action !== undefined);
    const step = tour.steps[index] as TourStep;

    await open(page, tour, tour.steps[0] as TourStep);
    for (const next of tour.steps.slice(1, index + 1)) {
      await card(page).locator('[data-lens="next"]').click();
      await expect
        .poll(async () => (await tourState(page))?.step, { timeout: 30_000 })
        .toBe(next.id);
      await waitForRuntime(page, { tour: true });
    }
    expect(await doneSteps(page)).not.toContain(tour.steps[skipped]?.id);
    await expect(card(page).getByText(/^This step follows on from/)).toBeVisible();
    await catchUp(page, neededBefore(tour, table, index));

    await doItForMe(page);
    await expect.poll(() => doneSteps(page), { timeout: 60_000 }).toContain(step.id);
    expect(errors).toEqual([]);
  });
}

test.describe("mortgage", () => {
  // Skip the pay records, and the proof's button did nothing. Skip the approval, and the
  // application's page met refusals.
  for (const { skip, at } of [
    { at: "wallet-prove", skip: "payroll-share" },
    { at: "apply-submit", skip: "apply-consent" },
  ]) {
    test(`${skip} skipped: ${at} works once the missed step is done`, async ({ page }) => {
      test.setTimeout(6 * 60_000);
      const errors = problems(page);
      const tour = await loadDemoTour("mortgage");
      const index = tour.steps.findIndex((step) => step.id === at);
      const missed = tour.steps.findIndex((step) => step.id === skip);
      const walked = await walkTour(page, tour, { to: missed });
      expect(walked.error).toBeUndefined();
      for (const step of tour.steps.slice(missed, index + 1)) {
        await card(page).locator('[data-lens="next"]').click();
        await expect
          .poll(async () => (await tourState(page))?.step, { timeout: 30_000 })
          .not.toBe(tour.steps[tour.steps.indexOf(step) - 1]?.id);
        await waitForRuntime(page, { tour: true });
        if ((await tourState(page))?.step === at) break;
      }
      expect((await tourState(page))?.step).toBe(at);
      await catchUp(page, [skip]);
      await doItForMe(page);
      await expect.poll(() => doneSteps(page), { timeout: 90_000 }).toContain(at);
      expect(errors).toEqual([]);
    });
  }
});

test.describe("moving-house", () => {
  const LATE = "correction";
  const late = async () => {
    const tour = await loadDemoTour("moving-house");
    const index = tour.steps.findIndex((step) => step.id === LATE);
    return { index, step: tour.steps[index] as TourStep, tour };
  };

  // The agents doing a step stop with the page, and what they had begun is never finished.
  test("a reload while the earlier steps are being done loses nothing", async ({ page }) => {
    test.setTimeout(4 * 60_000);
    const errors = problems(page);
    const { index, step, tour } = await late();
    await open(page, tour, step);
    await doThem(page).click();
    await expect(card(page).getByText(/^Doing the earlier steps for you/)).toBeVisible();
    await expect
      .poll(
        async () =>
          (await podLogSoon(page, 5_000)).some(
            (entry) => isPodEntry(entry) && entry.tour?.step === "who",
          ),
        {
          intervals: [50],
          timeout: 60_000,
        },
      )
      .toBe(true);
    await page.reload();
    await waitForRuntime(page, { tour: true });
    expect(await doneSteps(page)).toContain("change");
    expect(await doneSteps(page)).not.toContain("insurer");

    await catchUp(page, neededBefore(tour, MOVING_HOUSE, index));
    const walked = await walkTour(page, tour, { from: index, open: false });
    expect(walked.error).toBeUndefined();
    expect(errors).toEqual([]);
  });

  test("the presenting view offers and does nothing by itself", async ({ page }) => {
    const { step, tour } = await late();
    await openApp(page, step.app, step.path, {
      params: { present: "1", step: step.id, tour: tour.demo },
      tour: true,
    });
    await page.waitForTimeout(3_000);
    await expect(doThem(page)).toHaveCount(0);
    expect(await doneSteps(page)).toEqual([]);
    const steps = (await podLogSoon(page, 5_000))
      .filter(isPodEntry)
      .map((entry) => entry.tour?.step);
    expect(steps.filter((id) => id !== undefined && MOVING_HOUSE.steps[id] && id !== LATE)).toEqual(
      [],
    );
  });

  test("the recorder can have named steps done", async ({ page }) => {
    const { step, tour } = await late();
    await openApp(page, step.app, step.path, {
      params: { present: "1", step: step.id, tour: tour.demo },
      tour: true,
    });
    await page.evaluate(() =>
      (window as unknown as { __demo: { run(ids: string[]): Promise<void> } }).__demo.run([
        "change",
        "who",
      ]),
    );
    expect(await doneSteps(page)).toEqual(["change", "who"]);
  });
});

// Pressing "Do them for me" used to say yes to everyone Rosa had just said no to.
test("a request the visitor declined is not approved for them", async ({ page }) => {
  test.setTimeout(3 * 60_000);
  const tour = await loadDemoTour("medication-handover");
  const at = (id: string) => tour.steps.find((step) => step.id === id) as TourStep;
  await open(page, tour, at("grants"));
  // The hospital has not discharged Rosa yet: that much may be done for her.
  await catchUp(page, ["discharge"]);
  await waitForRuntime(page, { tour: true });
  const declines = page.getByRole("button", { name: /^Decline / });
  await expect(declines).toHaveCount(3, { timeout: 60_000 });
  for (let left = 3; left > 0; left--) await declines.first().click();
  await expect(page.getByTestId("med-declined")).toBeVisible();

  await open(page, tour, at("dispense"));
  await doThem(page).click();
  await page.waitForURL(/step=grants/, { timeout: 60_000 });
  await expect(page.getByTestId("med-declined")).toBeVisible({ timeout: 60_000 });
  expect(await doneSteps(page)).not.toContain("grants");
  const log = await podLogSoon(page, 5_000);
  expect(log.some((entry) => entry.source === "pod" && entry.path === "/policies/m2")).toBe(false);
});
