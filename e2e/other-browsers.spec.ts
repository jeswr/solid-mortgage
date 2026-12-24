// AUTHORED-BY Claude Opus 5.6
/**
 * Every demo, start to finish, in the engines of Safari and Firefox: a visitor opens the site in
 * whatever browser their company gives them, and the pods run in a service worker with wasm, which
 * is where browsers differ. The rest of the suite runs in Chromium only.
 *
 * Runs only when E2E_BROWSERS=other (playwright.config.ts), as the `other browsers` CI job does.
 */
import { expect, test } from "@playwright/test";
import { DEMO_APPS } from "../content/orgs.ts";
import { requireApps } from "./support/site.ts";
import { loadDemoTour } from "./support/tour-content.ts";
import { walkTour } from "./support/walk.ts";

/**
 * How WebKit reports a request that was still open when the visitor moved to the next page. It is
 * the browser's own message, not a rejection the page left uncaught, and nothing was refused.
 */
const LEFT_BEHIND = /due to access control checks\.?$/;

for (const demo of Object.keys(DEMO_APPS) as Array<keyof typeof DEMO_APPS>) {
  test(`${demo}: the whole tour works`, async ({ page }) => {
    test.setTimeout(8 * 60_000);
    requireApps([...DEMO_APPS[demo]]);
    const crashes: string[] = [];
    page.on("pageerror", (error) => {
      if (!LEFT_BEHIND.test(String(error))) crashes.push(String(error));
    });
    const said: string[] = [];
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) said.push(message.text());
    });
    const tour = await loadDemoTour(demo);
    const walked = await walkTour(page, tour);
    expect(walked.error, `walking ${demo}; the console said:\n${said.slice(-20).join("\n")}`).toBe(
      undefined,
    );
    expect(crashes, "uncaught errors").toEqual([]);
  });
}
