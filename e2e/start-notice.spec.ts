// AUTHORED-BY Claude Opus 5.6
/**
 * A first visit in a browser that makes starting hard: the demo starts anyway, or the page says in
 * plain words that it did not. Each fault is made in Chromium the way the other engines show it.
 */
import { expect, test } from "@playwright/test";
import { appPath, waitForRuntime } from "./support/site.ts";

const PAGE = appPath("bank", "business", {
  step: "publish-cash-flow",
  tour: "small-business-loan",
});

// WebKit on Linux refuses about one new signing key in a hundred. The page then said "Connecting
// to the data vaults in this browser…" for ever.
test("a demo starts although the browser refuses a signing key once", async ({ page }) => {
  await page.addInitScript(() => {
    const generateKey = crypto.subtle.generateKey.bind(crypto.subtle);
    let refused = false;
    crypto.subtle.generateKey = ((...args: Parameters<typeof generateKey>) => {
      if (refused) return generateKey(...args);
      refused = true;
      (window as { refusedAKey?: boolean }).refusedAKey = true;
      return Promise.reject(new DOMException("operation-specific reason", "OperationError"));
    }) as typeof crypto.subtle.generateKey;
  });
  await page.goto(PAGE);
  await waitForRuntime(page, { tour: true });
  expect(await page.evaluate(() => (window as { refusedAKey?: boolean }).refusedAKey)).toBe(true);
  await expect(page.locator("#pod-runtime-start-notice")).toHaveCount(0);
});

test("a demo that cannot start says so, and Reload starts it once the fault is gone", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("visited") !== null) return;
    sessionStorage.setItem("visited", "1");
    crypto.subtle.generateKey = (() =>
      Promise.reject(
        new DOMException("operation-specific reason", "OperationError"),
      )) as typeof crypto.subtle.generateKey;
  });
  await page.goto(PAGE);
  const notice = page.getByRole("alert").filter({ hasText: "This demo could not start." });
  await expect(notice).toBeVisible({ timeout: 30_000 });
  await notice.getByRole("button", { name: "Reload the page" }).click();
  await waitForRuntime(page, { tour: true });
  await expect(notice).toHaveCount(0);
});

test("without service workers the page says which part will not work", async ({ page }) => {
  await page.addInitScript(() => {
    delete (Navigator.prototype as { serviceWorker?: unknown }).serviceWorker;
  });
  await page.goto(PAGE);
  const notice = page
    .getByRole("alert")
    .filter({ hasText: "Some steps of this demo will not work in this window" });
  await expect(notice).toBeVisible({ timeout: 30_000 });
  await expect(notice).toContainText("ordinary (not private) window");
  await notice.getByRole("button", { name: "Close" }).click();
  await expect(notice).toHaveCount(0);
});
