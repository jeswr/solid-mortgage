// AUTHORED-BY Claude Opus 5.5
/**
 * Test-side access to the REAL pods in the page's service worker, for setting up the steps
 * before the ones this app owns and for reading results back as their owners.
 *
 * Each request runs as a plain `fetch` inside a helper page of the same browser context, so the
 * pod service worker answers it and the wasm server checks it against the ACLs in force. The
 * caller's identity is the path-mode `X-Demo-Agent` app slug (design.md §d.5), the same
 * self-declared identity every app page uses. Nothing is mocked: a 403 here is the pod's.
 *
 * Beats that sign (an issuer's credential, a refresh) run inside the page instead, through the
 * injected harness (harness.ts), so they use the keys the seed published. The world here never
 * signs: its `keyFor` throws.
 */

import type { World } from "@mortgage/content/mortgage/world";
import { createDemoCalendar, type DemoCalendar } from "@mortgage/demo-kit/calendar";
import type { AppNote } from "@mortgage/demo-kit/contracts";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { expect, type Page } from "@playwright/test";
import {
  fetchAs as fetchInPage,
  injectHarness as injectHarnessBundle,
} from "../../../test-support/e2e.ts";
import { HARNESS_DIR } from "./build-harness.ts";

/** The app slug whose `actsAs` is `owner`. */
const appOf = (owner: PodOwner): string => (owner === "alex" ? "wallet" : owner);

/** A `fetch` run inside the page as `owner`'s app, so the page's pod service worker answers. */
export function fetchAs(page: Page, owner: PodOwner): typeof fetch {
  return fetchInPage(page, appOf(owner));
}

export interface TestWorld extends World {
  day: number;
  readonly notes: AppNote[];
}

/** A journey world over the page's pods, for setup and read-back. */
export function testWorld(page: Page): TestWorld {
  const podOrigin = new URL(page.url()).origin;
  // Day 1 is fixed by today's date (demoDayOne), the same rule the pod runtime uses.
  const calendar: DemoCalendar = createDemoCalendar();
  const notes: AppNote[] = [];
  return {
    calendar,
    day: 1,
    fetchAs: (owner) => fetchAs(page, owner),
    keyFor(owner) {
      return Promise.reject(new Error(`the test world does not sign (asked for ${owner}'s key)`));
    },
    note: (note) => {
      notes.push(note);
    },
    notes,
    podOrigin,
  };
}

/** Run a journey function on a given demo day. */
export async function on<T>(
  world: TestWorld,
  day: number,
  step: (world: World) => Promise<T>,
): Promise<T> {
  world.day = day;
  return step(world);
}

/** The status `owner` gets for a GET of `url`. */
export async function statusAs(page: Page, owner: PodOwner, url: string): Promise<number> {
  return (await fetchAs(page, owner)(url, { headers: { accept: "text/turtle" } })).status;
}

/** Put the harness in the page; it acts on the page's service worker with the shared keys. */
export function injectHarness(page: Page): Promise<void> {
  return injectHarnessBundle(page, HARNESS_DIR);
}

/** Run journey beats (by name) inside the page, as their owners' apps would. */
export async function runBeats(page: Page, names: readonly string[]): Promise<void> {
  await page.evaluate((list) => window.__harness?.run(list), names);
}

/** Alex approves an access request, as the wallet's Approve button does. */
export async function approveAs(page: Page, request: string, day: number): Promise<string> {
  return page.evaluate(
    ([url, on]) => window.__harness?.approve(url as string, on as number) ?? "",
    [request, day] as const,
  );
}

/** A second page in the same context carries the test's own pod requests. */
export async function helper(page: Page): Promise<{ world: TestWorld; helperPage: Page }> {
  const helperPage = await page.context().newPage();
  await helperPage.goto("manual?tour=off");
  await expect(helperPage.getByRole("heading", { name: "Filling in by hand" })).toBeVisible();
  // The page is controlled once its first pod read has been answered.
  await expect
    .poll(() => helperPage.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  // The controller can arrive before the data vaults are seeded. Juniper mounts the Lens after ready().
  await expect(helperPage.locator("solid-lens")).toBeAttached({ timeout: 60_000 });
  await injectHarness(helperPage);
  return { helperPage, world: testWorld(helperPage) };
}
