// AUTHORED-BY GPT-6.3 Astra
// AUTHORED-BY Codex GPT-6
/** Regressions at the welcome page's two entrances to a guided mortgage. */
import { SHORT_TOUR, TOUR } from "@mortgage/content/mortgage/tour";
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, type Page, test } from "@playwright/test";

const first = "./?tour=mortgage&step=welcome";
const state = (page: Page) => page.evaluate(() => window.__demo?.state());
const step = (page: Page, id: string) =>
  page.waitForFunction((stepId) => window.__demo?.state()?.step === stepId, id);
const next = (page: Page) => page.locator('solid-lens [data-lens="next"]:visible');
const preparation = ["welcome", "payroll-share", "bank-share", "bureau-share"];

for (const problem of ["full", "refused"] as const) {
  test(`the wallet-to-lender handoff keeps the tour with tab storage ${problem}`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.addInitScript((problem) => {
      if (problem === "refused") {
        Object.defineProperty(window, "sessionStorage", {
          get() {
            throw new DOMException("Storage is disabled", "SecurityError");
          },
        });
      } else {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (this === sessionStorage) throw new DOMException("No space", "QuotaExceededError");
          write.call(this, key, value);
        };
      }
    }, problem);
    await page.goto(first);
    await step(page, "welcome");
    await page.evaluate((ids) => window.__demo?.run(ids), preparation);
    const consent = appUrl("wallet", "requests", { tour: "mortgage", step: "apply-consent" });
    await page.goto(consent);
    await step(page, "apply-consent");
    await page.locator('solid-lens [data-lens="act"]:visible').click();
    await page.waitForURL(appUrl("lender", "application"));
    await expect(next(page)).toHaveText(/Next/, { timeout: 12_000 });
    await next(page).click();
    await step(page, "apply-submit");
    expect((await state(page))?.done).toContain("apply-consent");
  });
}

test("starting with Enter puts the first tour action one Tab away", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Try the mortgage demo", exact: true }).press("Enter");
  await page.waitForURL(first);
  await step(page, "welcome");
  await expect(page.locator('solid-lens [data-lens="title"]:visible')).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator('solid-lens [data-lens="act"]:visible')).toBeFocused();
});

test("Start stays guided after opening Apps in another tab", async ({ page, context }) => {
  await page.goto("./?guided=1");
  await step(page, "welcome");
  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    page.locator('[data-app="wallet"]').click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await tab.waitForFunction(() => window.__demo?.state()?.mode === "free");
  await page.getByRole("link", { name: "Start", exact: true }).click();
  await page.waitForURL(appUrl("wallet"));
  await step(page, "welcome");
  expect((await state(page))?.mode).toBe("guided");
  await expect(next(page)).toHaveText(/Next/);
});

test("Start keeps an explicit short route when replacing a part-finished tour", async ({
  page,
}) => {
  await page.goto(appUrl("payroll", "", { tour: "mortgage", step: "payroll-share" }));
  await step(page, "payroll-share");
  await page.goto("./?guided=1&route=short");
  await step(page, "payroll-share");
  await page.getByRole("link", { name: "Start", exact: true }).click();
  await page.waitForURL(/\/wallet\//);
  await expect(
    page.locator("solid-lens").getByText(`Step 1 of ${SHORT_TOUR.length}`),
  ).toBeVisible();
  await expect(next(page)).toHaveText(/Next/);
});

for (const largerText of [false, true]) {
  test(`the phone tour leaves Start visible and directly tappable${largerText ? " with larger text" : ""}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(first);
    await step(page, "welcome");
    if (largerText) await page.addStyleTag({ content: "html { font-size: 17px; }" });
    await page.evaluate(() => document.fonts.ready);
    const start = page.getByRole("link", { name: "Start", exact: true });
    await expect(page.locator('solid-lens [data-bar="act"]')).toBeVisible();
    await expect(page.locator("[data-tour-hint] button")).toBeHidden();
    expect(
      await start.evaluate((el) => {
        const { top, bottom, left, width, height } = el.getBoundingClientRect();
        return [top + 1, top + height / 2, bottom - 1].every((y) =>
          el.contains(document.elementFromPoint(left + width / 2, y)),
        );
      }),
    ).toBe(true);
    await start.click();
    await expect(page.locator('solid-lens [data-bar="next"]:visible')).toHaveText(/Next/);
    expect((await state(page))?.done).toEqual(["welcome"]);
  });
}

test("opening an app from Apps keeps a first visit out of the tour", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Apps", exact: true }).first().click();
  await page.locator('[data-app="wallet"]').click();
  await page.waitForFunction(() => window.__demo?.state());
  expect((await state(page))?.mode).toBe("free");
  await expect(next(page)).toHaveCount(0);
  await page.getByRole("link", { name: "Open Prove", exact: true }).click();
  await page.waitForURL(/\/prove/);
  await page.waitForFunction(() => window.__demo?.state());
  expect((await state(page))?.mode).toBe("free");
});

test("an explicit empty tour overrides the guided shortcut when opening Apps", async ({ page }) => {
  await page.goto("./?tour=&guided=1");
  await step(page, "welcome");
  await expect(page.getByRole("link", { name: "Start", exact: true })).toHaveCount(0);
  await page.locator('[data-app="wallet"]').click();
  await page.waitForURL(appUrl("wallet"));
  await page.waitForFunction(() => window.__demo?.state());
  expect((await state(page))?.mode).toBe("free");
  await expect(next(page)).toHaveCount(0);
});

test("an Apps link opens the app's home address in a fresh tab without starting a tour", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await step(page, "welcome");
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole("link", { name: "Apps", exact: true }).first().click();
  // The tile already has an href while the page is still scrolling to the Apps section.
  await expect
    .poll(() =>
      page.locator("#apps").evaluate((section) => Math.abs(section.getBoundingClientRect().top)),
    )
    .toBeLessThan(1);
  const desk = page.locator('[data-app="lender-desk"]');
  await expect(desk).toHaveAttribute("href", appUrl("lender-desk"));
  await desk.hover();
  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    desk.click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await expect(tab).toHaveURL(appUrl("lender-desk"));
  await tab.waitForFunction(() => window.__demo?.state());
  expect((await state(tab))?.mode).toBe("free");
  await tab.reload();
  await tab.waitForFunction(() => window.__demo?.state());
  expect((await state(tab))?.mode).toBe("free");
});

test("returning later keeps each app on the calendar of the existing loan", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("./journey?tour=off");
  const log = page.getByRole("region", { name: "Timeline" });
  await expect(log.locator("[data-step=welcome]")).toContainText("(simulated)");
  const dates = await log
    .locator("[data-step]")
    .evaluateAll((rows) =>
      Object.fromEntries(
        rows.map((row) => [
          row.getAttribute("data-step"),
          row.querySelector(".day")?.textContent?.replace(/^ · /, ""),
        ]),
      ),
    );
  // A new visit would use a different Monday. The worker still has this loan's original calendar.
  await page.clock.setFixedTime(new Date(Date.now() + 90 * 86_400_000));
  const seen = new Set<string>(["welcome"]);
  // The step starts in the wallet and hands off to a second app without advancing.
  const handoff = { app: "servicer", path: "connect", id: "servicer-connect" } as const;
  for (const entry of [...TOUR, handoff]) {
    if (seen.has(entry.app)) continue;
    seen.add(entry.app);
    await page.goto(appUrl(entry.app, entry.path, { tour: "mortgage", step: entry.id }));
    await step(page, entry.id);
    const card = page.locator("solid-lens").getByRole("heading", { name: /^Step / });
    const date = dates[entry.id];
    if (!date) throw new Error(`No calendar date for ${entry.id}`);
    expect.soft(await card.innerText(), entry.app).toContain(date);
  }
});

for (const input of ["double-click", "held Enter"]) {
  test(`one Next step on a ${input} during the first handoff`, async ({ page }) => {
    await page.goto(first);
    await page.locator('solid-lens [data-lens="act"]:visible').click();
    await expect(next(page)).toHaveText(/Next/);
    if (input === "double-click") await next(page).dblclick();
    else {
      await next(page).focus();
      await page.keyboard.down("Enter");
      await page.keyboard.down("Enter");
      await page.keyboard.up("Enter");
    }
    await page.waitForURL(/step=(?:payroll|bank)-share/);
    await page.waitForFunction(() => window.__demo?.state()?.step);
    expect((await state(page))?.step).toBe("payroll-share");
    await expect(page.locator('[data-tour="payroll-sign-send"]')).toBeEnabled();
  });
}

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

const readyToOrder = [
  ...preparation,
  "apply-consent",
  "apply-submit",
  "desk-credit-aus",
  "intent-to-proceed",
  "order-services",
];

test("an earlier title message cannot stand in for the county recording in a new tab", async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  await page.goto(first);
  await step(page, "welcome");
  await page.evaluate(
    (ids) => window.__demo?.run(ids),
    [
      ...readyToOrder,
      "appraisal-report",
      "title-commitment",
      "insurance-bind",
      "refresh-clear",
      "cd-received",
      "closing-sign",
    ],
  );
  // No seen-event numbers in a new tab. The title company already posted to
  // the lender at commitment and closing, but neither message confirms recording.
  const county = await context.newPage();
  await county.goto(appUrl("county", "intake", { tour: "mortgage", step: "county-record" }));
  await step(county, "county-record");
  const record = county.locator('[data-tour="county-record"]');
  await expect(record).toBeEnabled();
  expect((await state(county))?.done).not.toContain("county-record");
  const receipts: number[] = [];
  county.on("response", (res) => {
    if (
      res.request().method() === "PUT" &&
      res.url().endsWith("/mortgage/closing/recording-receipt")
    )
      receipts.push(res.status());
  });
  await county.locator('solid-lens [data-lens="act"]:visible').click({ timeout: 8_000 });
  await expect(record).toHaveText("Recorded", { timeout: 20_000 });
  await expect(next(county)).toHaveText(/Next/);
  expect(receipts).toEqual([201]);
});

for (const { app, path, current, button, earlier, peer } of [
  {
    app: "lender",
    path: "application",
    current: "apply-submit",
    button: "lender-submit-application",
    earlier: [...preparation, "apply-consent"],
    peer: false,
  },
  {
    app: "appraisal",
    path: "orders/PV-7731/field",
    current: "appraisal-report",
    button: "appraisal-submit-report",
    earlier: readyToOrder,
    peer: true,
  },
  {
    app: "title",
    path: "files/STE-2026-0417/commitment",
    current: "title-commitment",
    button: "title-issue-commitment",
    earlier: [...readyToOrder, "appraisal-report"],
    peer: false,
  },
] as const) {
  test(`Restart from ${app} leaves no requests from the old loan in the new log`, async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000);
    await page.goto(first);
    await step(page, "welcome");
    await page.evaluate((ids) => window.__demo?.run(ids), [...earlier]);
    const url = appUrl(app, path, { tour: "mortgage", step: current });
    const other = peer ? await context.newPage() : undefined;
    for (const tab of other ? [page, other] : [page]) {
      await tab.goto(url);
      await step(tab, current);
      await expect(tab.locator(`[data-tour="${button}"]`)).toBeEnabled({ timeout: 20_000 });
    }
    await page.bringToFront();
    const moved = other?.waitForEvent("load");
    await page.locator('solid-lens [data-lens="restart"]:visible').click();
    await page.waitForURL(first);
    await step(page, "welcome");
    await moved;
    expect((await state(page))?.done).toEqual([]);
    // Step 1 opens the wallet and replays the new log. No organization should have
    // asked for the previous borrower's records, even in a second open tab.
    await page.locator('solid-lens [data-lens="act"]:visible').click();
    await expect(next(page)).toHaveText(/Next/, { timeout: 15_000 });
    expect(await page.evaluate(() => window.__demo?.totals())).toMatchObject({
      denied: 0,
      organisations: 0,
    });
  });
}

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
