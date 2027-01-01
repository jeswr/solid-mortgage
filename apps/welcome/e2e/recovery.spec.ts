// AUTHORED-BY GPT-6.3 Astra
import { TOUR } from "@mortgage/content/mortgage/tour";
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, type Page, test } from "@playwright/test";

// First visit from a shared tour link. The servicing step ends on a different site.
const sites = [...TOUR, { app: "servicer", path: "connect", id: "servicer-connect" } as const];
for (const entry of sites.filter(
  (s, i) => s.app !== "welcome" && sites.findIndex((p) => p.app === s.app) === i,
)) {
  test(`${entry.app} shows a way back when the vault could not open`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        throw new DOMException("Access to storage is denied for this document.", "SecurityError");
      };
    });
    await page.goto(appUrl(entry.app, entry.path, { tour: "mortgage", step: entry.id }));
    await expect(page.getByRole("button", { name: "Reload the page" })).toBeInViewport();
    await expect(page.locator("[data-demo-trust]")).toBeVisible();
    const main = page.getByRole("main");
    await expect(main).toContainText(/reload/i);
    await expect(page.getByText(/Access to storage is denied/)).toBeHidden();
    await expect(
      page.getByText(/Connecting to the data vaults|Reading .*from your data vault/),
    ).toBeHidden();
    await expect(page.getByRole("button", { name: /run the earlier steps/i })).toHaveCount(0);
  });
}

function blockNextPage(page: Page) {
  return page.addInitScript(() => {
    if (sessionStorage.getItem("blocked")) return;
    sessionStorage.setItem("blocked", "1");
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new DOMException("Storage is disabled", "SecurityError");
      },
    });
  });
}

for (const storage of ["blocked", "full"] as const) {
  test(`Welcome explains ${storage} storage and Reload recovers after it is available`, async ({
    page,
    baseURL,
  }) => {
    const devtools = await page.context().newCDPSession(page);
    const origin = new URL(baseURL as string).origin;
    if (storage === "full") {
      await devtools.send("Storage.overrideQuotaForOrigin", { origin, quotaSize: 1 });
    } else {
      await blockNextPage(page);
    }
    await page.goto("./");
    const notice = page.getByRole("alert").filter({ hasText: "This demo could not start." });
    await expect(notice).toBeVisible({ timeout: 20_000 });
    await expect(notice).toContainText(storage === "full" ? /free space/i : /allow.*save data/i);
    if (storage === "full") await devtools.send("Storage.overrideQuotaForOrigin", { origin });
    await notice.getByRole("button", { name: "Reload the page" }).click();
    await expect(page.locator("solid-lens")).toBeVisible({ timeout: 15_000 });
    await expect(notice).toHaveCount(0);
    await page.getByRole("link", { name: "Try the mortgage demo", exact: true }).click();
    await expect(page.locator('solid-lens [data-lens="act"]:visible')).toBeEnabled();
  });
}

test("if storage is refused after startup, the next app still explains how to recover", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto("./?tour=mortgage&step=welcome");
  await page.locator('solid-lens [data-lens="act"]:visible').click();
  const next = page.locator('solid-lens [data-lens="next"]:visible');
  await expect(next).toHaveText(/Next/);
  // The worker has already opened the vaults. Now the page itself loses storage.
  await blockNextPage(page);
  await next.click();
  await page.waitForURL(/step=payroll-share/);
  const notice = page.getByRole("alert").filter({ hasText: /allow.*save data/i });
  await expect(notice).toBeVisible();
  await expect(page.locator("[data-demo-trust]")).toBeVisible();
  expect(errors).toEqual([]);
  await notice.getByRole("button", { name: "Reload the page" }).click();
  await expect(page.locator('[data-tour="payroll-sign-send"]')).toBeEnabled();
  await expect.poll(() => page.evaluate(() => window.__demo?.state()?.done)).toEqual(["welcome"]);
});

test("a failed progress store on Welcome does not send the visitor into a tour it cannot save", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name, ...args) {
      if (name === "solid-demo-tour") throw new DOMException("No access", "SecurityError");
      return open.call(this, name, ...args);
    };
  });
  await page.goto("./");
  await page.getByRole("link", { name: "Try the mortgage demo", exact: true }).click();
  const notice = page.locator("[data-restart-error]");
  await expect(notice).toBeVisible();
  await expect(notice).toContainText(/save data/i);
  await expect(page).toHaveURL(/\/welcome\/$/);
});

/** Fail one page's progress store, leaving the vault and the next reload alone. */
function interruptProgress(page: Page, operation: "open" | "save", afterStep?: string) {
  return page.addInitScript(
    ({ operation, afterStep }) => {
      if (sessionStorage.getItem("interrupted")) return;
      sessionStorage.setItem("interrupted", "1");
      if (operation === "open") {
        const open = IDBFactory.prototype.open;
        IDBFactory.prototype.open = function (name, ...args) {
          if (name === "solid-demo-tour") throw new DOMException("No access", "SecurityError");
          return open.call(this, name, ...args);
        };
      } else {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (value, ...args) {
          if (
            this.transaction.db.name === "solid-demo-tour" &&
            (!afterStep || value.done.includes(afterStep))
          )
            throw new DOMException("No space", "QuotaExceededError");
          return put.call(this, value, ...args);
        };
      }
    },
    { operation, afterStep },
  );
}

for (const operation of ["open", "save"] as const) {
  test(`Start waits for a failed progress ${operation} on a shared tour link`, async ({ page }) => {
    await interruptProgress(page, operation);
    await page.goto("./?guided=1");
    const start = page.getByRole("link", { name: "Start", exact: true });
    await start.click();
    await expect(page.locator("[data-restart-error]")).toContainText(/save data/i);
    await expect(start).not.toHaveAttribute("aria-busy");
    await expect(page).toHaveURL(/\/welcome\/\?guided=1$/);
    await page.reload();
    await start.click();
    await page.waitForURL(appUrl("wallet"));
    await expect(page.locator('solid-lens [data-lens="next"]:visible')).toHaveText(/Next/);
    expect(await page.evaluate(() => window.__demo?.state()?.done)).toEqual(["welcome"]);
  });

  test(`the tour reports a failed progress ${operation} before going on`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const act = page.locator('solid-lens [data-bar="act"]:visible');
    const next = page.locator('solid-lens [data-bar="next"]:visible');
    await page.goto("./?tour=mortgage&step=welcome");
    await act.click();
    await expect(next).toHaveText(/Next/);
    await interruptProgress(page, operation, "payroll-share");
    const deliveries: number[] = [];
    page.on("response", (res) => {
      if (
        res.request().method() === "PUT" &&
        res.url().endsWith("/alex/credentials/employment-income")
      )
        deliveries.push(res.status());
    });
    await next.click();
    await page.waitForURL(/step=payroll-share/);
    if (operation === "save") await act.click();
    const notice = page.getByRole("alert").filter({ hasText: /save your place/i });
    await expect(notice).toBeInViewport();
    await expect(notice).toContainText(/reload/i);
    await expect(next).toHaveCount(0);
    await page.reload();
    await expect(notice).toHaveCount(0);
    if (operation === "open") await act.click();
    await expect(next).toHaveText(/Next/);
    await next.click();
    await page.waitForURL(/step=bank-share/);
    await expect
      .poll(() => page.evaluate(() => window.__demo?.state()?.done))
      .toEqual(["welcome", "payroll-share"]);
    expect(deliveries).toEqual([201]);
  });
}

/** Fail just one vault operation. The next request can succeed without a page reload. */
async function failOnce(page: Page, operation: "hello" | "seed" | "reset") {
  await page.addInitScript((operation) => {
    if (sessionStorage.getItem("failed-once")) return;
    const send = ServiceWorker.prototype.postMessage;
    ServiceWorker.prototype.postMessage = function (message, options) {
      const port = Array.isArray(options) ? options[0] : options?.transfer?.[0];
      if (message?.type === operation && port instanceof MessagePort) {
        sessionStorage.setItem("failed-once", operation);
        ServiceWorker.prototype.postMessage = send;
        port.postMessage({ ok: false, error: "Temporary storage failure" });
        return;
      }
      Reflect.apply(send, this, [message, options]);
    };
  }, operation);
}

for (const operation of ["hello", "seed"] as const) {
  test(`Start retries a failed ${operation} on a shared link`, async ({ page }) => {
    await failOnce(page, operation);
    await page.goto("./?guided=1");
    const notice = page.getByRole("alert").filter({ hasText: "This demo could not start." });
    await expect(notice).toBeVisible({ timeout: 20_000 });
    await page.getByRole("link", { name: "Start", exact: true }).click();
    await expect(page).toHaveURL(/\/wallet\/$/, { timeout: 10_000 });
    await expect(page.locator('solid-lens [data-lens="next"]:visible')).toHaveText(/Next/);
    await expect(notice).toHaveCount(0);
  });

  test(`Try the mortgage demo retries a failed ${operation} on Welcome`, async ({ page }) => {
    await failOnce(page, operation);
    await page.goto("./");
    const notice = page.getByRole("alert").filter({ hasText: "This demo could not start." });
    await expect(notice).toBeVisible({ timeout: 20_000 });
    await page.getByRole("link", { name: "Try the mortgage demo", exact: true }).click();
    await expect(page).toHaveURL(/tour=mortgage&step=welcome/, { timeout: 15_000 });
    await expect(page.locator('solid-lens [data-lens="act"]:visible')).toBeEnabled();
    await expect(notice).toHaveCount(0);
  });
}

for (const phone of [false, true]) {
  test(`Restart explains a failed reset and can be retried on ${phone ? "phone" : "laptop"}`, async ({
    page,
  }) => {
    if (phone) await page.setViewportSize({ width: 375, height: 667 });
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await failOnce(page, "reset");
    await page.goto("./?tour=mortgage&step=welcome");
    const key = phone ? "bar" : "lens";
    await page.locator(`solid-lens [data-${key}="act"]:visible`).click();
    const next = page.locator(`solid-lens [data-${key}="next"]:visible`);
    await expect(next).toHaveText(/Next/);
    await next.click();
    await page.waitForURL(/step=payroll-share/);
    if (phone) await page.getByRole("button", { name: /Expand the Solid Lens/ }).click();
    const restart = page.locator('solid-lens [data-lens="restart"]:visible');
    await restart.click();
    const warning = page.getByRole("alert").filter({ hasText: /could not restart/i });
    await expect(warning).toBeInViewport();
    await expect(warning).toContainText(/try again/i);
    await expect(restart).toBeEnabled();
    expect(errors).toEqual([]);
    await restart.click();
    await page.waitForURL(/step=welcome/);
    await expect.poll(() => page.evaluate(() => window.__demo?.state()?.done)).toEqual([]);
    await expect(warning).toHaveCount(0);
  });
}
