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

test("the credit button starts above the projector panel, and the shortcut brings it back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 576 });
  await page.goto(first);
  await step(page, "welcome");
  await page.evaluate(
    (ids) => window.__demo?.run(ids),
    [...preparation, "apply-consent", "apply-submit"],
  );
  const url = appUrl("lender-desk", "loans/JHL-1001/credit", {
    tour: "mortgage",
    step: "desk-credit-aus",
  });
  await page.goto(url);
  await step(page, "desk-credit-aus");
  const credit = page.locator('[data-tour="desk-credit-aus"]');
  await expect(credit).toBeEnabled();
  await page.evaluate(() => document.fonts.ready);
  const whole = () =>
    credit.evaluate((el) => {
      const bottom = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--solid-lens-inset-bottom"),
      );
      const rect = el.getBoundingClientRect();
      return bottom > 0 && rect.top >= 0 && rect.bottom <= innerHeight - bottom;
    });
  // The button comes before the results, so nobody needs the shortcut on arrival.
  await expect.poll(whole).toBe(true);
  const shortcut = page.locator("[data-tour-hint] button");
  await expect(shortcut).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(shortcut).toBeVisible();
  await expect(shortcut).toHaveText(/above/);
  await shortcut.click();
  await expect(credit).toBeFocused();
  await expect.poll(whole).toBe(true);
  await expect(shortcut).toBeHidden();
});

test("Finish survives a ledger reload while preserving the reader's position", async ({ page }) => {
  await page.goto(first);
  await step(page, "welcome");
  await page.evaluate((ids) => window.__demo?.run(ids), preparation);
  await page.goto("./journey?tour=mortgage&step=ledger&view=examiner#lender-questions");
  await step(page, "ledger");
  await expect(next(page)).toHaveText(/Finish/);
  await next(page).click();
  await expect.poll(async () => (await state(page))?.mode).toBe("free");
  const done = (await state(page))?.done;
  await page.reload();
  await step(page, "ledger");
  expect((await state(page))?.mode).toBe("free");
  expect((await state(page))?.done).toEqual(done);
  expect(new URL(page.url()).hash).toBe("#lender-questions");
  expect(new URL(page.url()).searchParams.get("view")).toBe("examiner");
  await expect(next(page)).toHaveCount(0);
  await page.getByRole("link", { name: "Start the mortgage demo again" }).click();
  await step(page, "welcome");
  expect((await state(page))?.done).toEqual([]);
});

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

test("Restart accepts new results in a tab that remembers the previous isolated page", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(first);
  await step(page, "welcome");
  await page.evaluate(
    (ids) => window.__demo?.run(ids),
    [...preparation, "apply-consent", "apply-submit", "desk-credit-aus"],
  );
  await page.goto("./journey?tour=mortgage&step=ledger");
  await step(page, "ledger");
  await next(page).click();
  await expect.poll(async () => (await state(page))?.mode).toBe("free");
  const key = "solid-lens:last-seen";
  const previous = await page.evaluate((k) => sessionStorage.getItem(k), key);
  if (!previous) throw new Error("The first run did not record any events");
  await page.locator('solid-lens [data-lens="restart"]:visible').click();
  await page.waitForURL(first);
  await step(page, "welcome");
  expect((await state(page))?.done).toEqual([]);
  await page.evaluate((ids) => window.__demo?.run(ids), preparation);
  // Chromium can restore an isolated renderer's old sessionStorage when returning to
  // /prove. Replay that condition without depending on which renderer the browser reuses.
  await page.addInitScript(({ key, previous }) => sessionStorage.setItem(key, previous), {
    key,
    previous,
  });
  await page.goto(appUrl("wallet", "/prove", { tour: "mortgage", step: "wallet-prove" }));
  await step(page, "wallet-prove");
  await page.locator('solid-lens [data-lens="act"]:visible').click();
  await expect(page.getByText(/Each lender got two proofs/)).toBeVisible({ timeout: 60_000 });
  await expect(next(page)).toHaveText(/Next/);
  expect((await state(page))?.done).toContain("wallet-prove");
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
