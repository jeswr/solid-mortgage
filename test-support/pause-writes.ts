// AUTHORED-BY GPT-6.3 Astra
import type { Page } from "@playwright/test";

/** Pause specific PUTs on subsequent pages until the test releases them. The request
 * then reaches the real service worker intact, as it would on a slow device. */
export async function pauseWrites(page: Page, ...paths: string[]) {
  await page.addInitScript(
    (paths) => {
      const fetch = window.fetch.bind(window);
      const gates = new Map(
        paths.map((path) => [
          path,
          new Promise<void>((resolve) => {
            window.addEventListener(path, () => resolve(), { once: true });
          }),
        ]),
      );
      window.fetch = async (input, options) => {
        if (input instanceof Request && input.method === "PUT") {
          const path = new URL(input.url).pathname;
          const gate = gates.get(path);
          if (gate) {
            document.documentElement.dataset.pending = path;
            await gate;
          }
        }
        return fetch(input, options);
      };
    },
    paths.map((path) => `/pods/${path}`),
  );
  return (path: string) =>
    page.evaluate((name) => window.dispatchEvent(new Event(name)), `/pods/${path}`);
}
