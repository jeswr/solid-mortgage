// AUTHORED-BY GPT-6.3 Astra
import type {} from "@mortgage/tour/mount";
import { expect, type Page, test } from "@playwright/test";
import { expectNoSideScroll, open, readAs } from "../../../test-support/e2e.ts";
import { act, gotoStep, onStep, stepDone } from "./demo.ts";

test.setTimeout(360_000);

async function earlier(page: Page, path: string, last: string) {
  await open(page, path);
  const guide = page.locator("solid-lens");
  await Promise.all([
    page.waitForEvent("load", { timeout: 180_000 }),
    guide.getByRole("button", { name: "Do them for me" }).click(),
  ]);
  await stepDone(page, last);
}

test("the phone shows both Alder permissions before proving, including the guide's first line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await earlier(
    page,
    "/wallet/lending/prove?tour=small-dollar-lending&step=prove",
    "credit-summary",
  );
  const button = page.locator('[data-tour="wallet-lending-prove"]');
  await expect(button).toBeEnabled({ timeout: 60_000 });
  const before = await button.evaluate(
    (control: HTMLButtonElement) => control.closest("main")?.innerText.split(control.innerText)[0],
  );
  expect.soft(before).toMatch(/Quillon.*credit check/i);
  expect.soft(before).toMatch(/Alder.*(deliver|send|put|write).*decision.*vault/i);
  const story = page.locator("solid-lens .peek-story:visible");
  await expect(story).toBeInViewport({ ratio: 1 });
  expect.soft(await story.innerText()).toMatch(/Alder.*credit check/i);
  expect.soft(await story.innerText()).toMatch(/(send|deliver|put|write).*decision/i);
  expect(
    (await readAs(page, "bureau", "maya/consents/a1-credit-report-authorisation")).status,
  ).not.toBe(200);
  await expectNoSideScroll(page);
});

test("the guide waits for the decline notice and permission closure before payout", async ({
  page,
}) => {
  await earlier(page, "./decision?tour=small-dollar-lending&step=decision", "apply");
  await expect(page.locator('[data-tour="fintech-accept"]')).toBeEnabled({ timeout: 90_000 });
  await act(page, "decision");
  await expect(page.getByTestId("fintech-disclosed")).toBeVisible();
  const notice = "maya/loans/alder/adverse-action";
  const end = "maya/consents/a1-expired";
  const permission = "maya/consents/a1-credit-report-authorisation";
  // Hold both writes in sequence, at the last possible moment before they reach the real pod.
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
    [`/pods/${notice}`, `/pods/${end}`],
  );
  await gotoStep(page, "decline-notice", "/bank/lending/loans");
  const guide = page.locator("solid-lens");
  for (const path of [notice, end]) {
    await expect(page.locator("html")).toHaveAttribute("data-pending", `/pods/${path}`, {
      timeout: 60_000,
    });
    expect((await readAs(page, "maya", path)).status).toBe(404);
    if (path === notice) expect((await readAs(page, "bureau", permission)).status).toBe(200);
    expect
      .soft(await page.evaluate(() => window.__demo?.state()?.done))
      .not.toContain("decline-notice");
    const forward = guide.getByRole("button", { name: /^(Next|Skip)/ });
    await expect
      .soft(forward.and(page.locator(':enabled:not([aria-disabled="true"])')))
      .toHaveCount(0, { timeout: 1_000 });
    await page.evaluate((name) => window.dispatchEvent(new Event(name)), `/pods/${path}`);
  }
  await expect(page.getByTestId("bank-lending-notice")).toBeVisible();
  expect((await readAs(page, "maya", notice)).status).toBe(200);
  expect((await readAs(page, "maya", end)).status).toBe(200);
  expect((await readAs(page, "bureau", permission)).status).toBe(403);
  await page.reload();
  await onStep(page, "decline-notice");
  await guide.getByRole("button", { name: /^Next/ }).click();
  await page.waitForURL((u) => u.pathname === "/payout/status");
  await onStep(page, "payout");
});

test("declining while the cursor is moving blocks the pending application and another tab", async ({
  page,
  context,
}) => {
  await earlier(page, "./apply?tour=small-dollar-lending&step=apply", "prove");
  const guide = page.locator("solid-lens");
  await expect(page.getByTestId("fintech-quote")).toBeVisible();
  await guide.getByRole("button", { name: "Do it for me" }).click();
  const flight = await page.waitForFunction(() => {
    const dot = document.querySelector("[data-tour-cursor]")?.shadowRoot?.querySelector(".c");
    const move = dot?.getAnimations().find((a) => !(a instanceof CSSTransition));
    if (move) move.pause();
    return move;
  });
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(guide).toHaveAttribute("ended", "");
  await flight.evaluate(async (move) => {
    if (!move) throw new Error("The guide did not move to Apply");
    move.finish();
    await move.finished;
  });
  await expect(page.getByTestId("fintech-declined")).toBeVisible();
  await expect(page.getByRole("button", { name: "Apply and share" })).toBeEnabled();
  const access = (tab: Page) => readAs(tab, "fintech-lender", "maya/credentials/cash-flow");
  expect((await access(page)).status).toBe(403);
  const other = await context.newPage();
  await open(other, "./decision?tour=small-dollar-lending&step=decision");
  await other.locator("solid-lens").getByRole("button", { name: "Do them for me" }).click();
  await other.waitForURL((url) => url.pathname === "/fintech-lender/apply");
  await expect(other.getByTestId("fintech-declined")).toBeVisible();
  expect((await access(other)).status).toBe(403);
  expect((await readAs(page, "maya", "maya/policies/l1")).status).toBe(404);
});
