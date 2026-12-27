// AUTHORED-BY GPT-6.3 Astra
import { expect, type Locator, type Page } from "@playwright/test";

/** Reload in the middle of a handoff. Pod traffic goes through the page's real
 * service worker, so pause the outgoing write before it reaches that worker. */
export async function interruptWrite(page: Page, button: Locator, path: string) {
  await page.evaluate((target) => {
    const original = window.fetch.bind(window);
    window.fetch = (input, options) => {
      if (
        input instanceof Request &&
        input.method === "PUT" &&
        new URL(input.url).pathname === target
      ) {
        document.documentElement.dataset.waitingForWrite = target;
        return new Promise<Response>(() => {});
      }
      return original(input, options);
    };
  }, path);
  await button.click();
  await expect(page.locator("html")).toHaveAttribute("data-waiting-for-write", path);
  await page.reload();
}
