// AUTHORED-BY Claude Opus 5.6
/**
 * The two ways in from the front door that a shared link or a busy visitor uses: `/?guided=1`,
 * and the five-minute version, which runs the steps it leaves out for the visitor against the
 * same pods (`SHORT_TOUR` in content/mortgage/tour.ts).
 */
import { expect, type Page, test } from "@playwright/test";
import { SHORT_TOUR, TOUR } from "../content/mortgage/tour.ts";

interface DemoState {
  step: string;
  done: string[];
  mode: string;
}
type DemoWindow = { __demo?: { state(): DemoState; act(): Promise<string> } };

const stateOf = (page: Page): Promise<DemoState | null> =>
  page
    .evaluate(() => (window as unknown as DemoWindow).__demo?.state() ?? null)
    // The page is navigating: ask again.
    .catch(() => null);

const onStep = (page: Page, step: string) =>
  expect.poll(async () => (await stateOf(page))?.step, { timeout: 60_000 }).toBe(step);

test("a shared /?guided=1 link opens the tour at its first step", async ({ page }) => {
  await page.goto("/?guided=1");
  await onStep(page, SHORT_TOUR[0] as string);
  await expect(page.locator("solid-lens").getByText("Step 1 of 24")).toBeVisible();
});

test("the five-minute version goes from the front door to the ledger", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/");
  await page.getByRole("link", { name: "Take the five-minute version" }).click();
  const lens = page.locator("solid-lens");
  for (const [i, step] of SHORT_TOUR.entries()) {
    await onStep(page, step);
    await expect(lens.getByText(`Step ${i + 1} of ${SHORT_TOUR.length}`)).toBeVisible();
    // The last step is looked at, not acted on: arriving at the ledger is all there is to it.
    if (i === SHORT_TOUR.length - 1) break;
    // An action that ends on another page takes its answer with it.
    await page
      .evaluate(() => (window as unknown as DemoWindow).__demo?.act())
      .catch(() => undefined);
    await expect
      .poll(async () => (await stateOf(page))?.done.includes(step), { timeout: 60_000 })
      .toBe(true);
    // Approving ends on another app's page: a press while that page loads is lost, so press again.
    await expect(async () => {
      const now = (await stateOf(page))?.step;
      // "Next", never "Skip": the click waits while the step finishes, and by the time it lands the
      // next step may be on screen, where the same button skips it.
      if (now === step) {
        await lens.locator('[data-lens="next"]', { hasText: "Next" }).click({ timeout: 2000 });
      }
      expect((await stateOf(page))?.step).toBe(SHORT_TOUR[i + 1]);
    }).toPass({ timeout: 60_000 });
  }

  // Every step a later one needs was really done; the two pre-qualification steps are not claimed.
  const done = new Set((await stateOf(page))?.done);
  const left = TOUR.map((step) => step.id).filter((id) => !done.has(id));
  expect(left.filter((id) => !["lender-b-received", "ledger"].includes(id))).toEqual([]);

  await lens.locator('[data-lens="next"]').click();
  await expect.poll(async () => (await stateOf(page))?.mode).toBe("free");
});
