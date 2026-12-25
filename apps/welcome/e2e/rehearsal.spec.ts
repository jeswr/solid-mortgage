// AUTHORED-BY GPT-6.3 Astra
/** Regressions at the welcome page's two entrances to a guided mortgage. */
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, type Page, test } from "@playwright/test";

const first = "./?tour=mortgage&step=welcome";
const state = (page: Page) => page.evaluate(() => window.__demo?.state());
const step = (page: Page, id: string) =>
  page.waitForFunction((stepId) => window.__demo?.state()?.step === stepId, id);
const next = (page: Page) => page.locator('solid-lens [data-lens="next"]:visible');
const preparation = ["welcome", "payroll-share", "bank-share", "bureau-share"];

test("starting again on the ledger accepts new events even after a long first run", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const failures: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().startsWith("welcome:"))
      failures.push(message.text());
  });
  await page.goto(first);
  await step(page, "welcome");
  // Reproduce a previous session with both pod events and app notes.
  await page.evaluate(
    (ids) => window.__demo?.run(ids),
    [...preparation, "apply-consent", "apply-submit", "desk-credit-aus"],
  );
  await page.goto("./journey?tour=mortgage&step=ledger");
  await step(page, "ledger");
  await page.getByRole("link", { name: "Start the mortgage demo again" }).click();
  await step(page, "welcome");
  expect((await state(page))?.done).toEqual([]);
  expect(failures).toEqual([]);
  await page.evaluate((ids) => window.__demo?.run(ids), preparation);
  expect((await state(page))?.done).toEqual(preparation);
  await page.goto(appUrl("wallet", "/prove", { tour: "mortgage", step: "wallet-prove" }));
  await step(page, "wallet-prove");
  await page.locator('[data-tour="wallet-prove"]').click();
  await expect
    .poll(async () => (await state(page))?.done, { timeout: 45_000 })
    .toContain("wallet-prove");
  await expect(next(page)).toHaveText(/Next/);
});

test("a second ordinary tab shares completed work but keeps instructions for its own page", async ({
  page,
  context,
}) => {
  const second = await context.newPage();
  for (const tab of [page, second]) {
    await tab.goto(first);
    await step(tab, "welcome");
  }
  await page.locator('solid-lens [data-lens="act"]:visible').click();
  await expect.poll(async () => (await state(second))?.done).toContain("welcome");
  await next(page).click();
  await step(page, "payroll-share");
  expect((await state(second))?.step).toBe("welcome");
  await page.locator('[data-tour="payroll-sign-send"]').click();
  await expect.poll(async () => (await state(second))?.done).toContain("payroll-share");
  expect((await state(second))?.step).toBe("welcome");
  await second.reload();
  await step(second, "welcome");
  expect((await state(page))?.step).toBe("payroll-share");
});

test("the pop-out follows the active page and a fresh start clears the other tab", async ({
  page,
  context,
}) => {
  await page.goto(first);
  await step(page, "welcome");
  const [popout] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("button", { name: "Open the Lens in its own window" }).click(),
  ]);
  await step(popout, "welcome");
  await page.locator('solid-lens [data-lens="act"]:visible').click();
  await expect(next(page)).toHaveText(/Next/);
  await next(page).click();
  await step(page, "payroll-share");
  await step(popout, "payroll-share");
  expect((await state(popout))?.done).toContain("welcome");
  await popout.close();

  const other = await context.newPage();
  await other.goto("./journey?tour=mortgage&step=ledger");
  await step(other, "ledger");
  const reloaded = page.waitForEvent("load");
  await other.getByRole("link", { name: "Start the mortgage demo again" }).click();
  await reloaded;
  await step(other, "welcome");
  await step(page, "payroll-share");
  expect((await state(page))?.done).toEqual([]);
  expect((await state(other))?.done).toEqual([]);
});
