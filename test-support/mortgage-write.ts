// AUTHORED-BY GPT-6.3 Astra
import { expect, type Page } from "@playwright/test";

/** Pause a single outbound PUT before the real pod service worker receives it.
 * The test can reload the tab, or let another tab answer before continuing. */
export async function pauseMortgageWrite(page: Page, path: string, onLoad = false) {
  const install = (target: string) => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, options) => {
      const url = input instanceof Request ? input.url : String(input);
      const method = options?.method ?? (input instanceof Request ? input.method : "GET");
      if (method === "PUT" && new URL(url, location.href).pathname === target) {
        window.fetch = original;
        document.documentElement.dataset.pausedPut = target;
        await new Promise<void>((resolve) =>
          document.addEventListener("resume-put", () => resolve(), { once: true }),
        );
      }
      return original(input, options);
    };
  };
  const script = onLoad
    ? await page.addInitScript(install, path)
    : await page.evaluate(install, path);
  return {
    async paused() {
      await expect(page.locator("html")).toHaveAttribute("data-paused-put", path, {
        timeout: 30_000,
      });
      await script?.dispose();
    },
    async resume() {
      await page.evaluate(() => document.dispatchEvent(new Event("resume-put")));
    },
  };
}
