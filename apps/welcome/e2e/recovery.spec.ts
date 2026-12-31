// AUTHORED-BY GPT-6.3 Astra
import { expect, type Page, test } from "@playwright/test";

/** Fail just one vault operation. The next request can succeed without a page reload. */
async function failOnce(page: Page, operation: "hello" | "seed") {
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
