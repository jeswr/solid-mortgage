// AUTHORED-BY GPT-6.3 Astra
import { expect, type Page, test } from "@playwright/test";
import { isPodEntry, podLog } from "../../../e2e/support/pod.ts";
import { open, readAs } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";
import { pauseWrites } from "../../../test-support/pause-writes.ts";

const status = "/payout/status?tour=off";
const wallet = "/wallet/lending/sharing?tour=off";
const instruction = "maya/banking/payout-instruction";
const receipt = "payout/payouts/fl-2048";
const approve = (page: Page) => page.locator('[data-tour="payout-authorise"]');

async function load(page: Page) {
  await open(page, status);
  await expect(approve(page)).toBeVisible();
  await expect(page.getByText("Connecting to the data vaults…")).toHaveCount(0);
}

async function closed(page: Page) {
  expect((await readAs(page, "maya", instruction)).status).toBe(200);
  expect((await readAs(page, "payout", instruction)).status).toBe(403);
}

async function paid(page: Page) {
  await expect(page.getByTestId("payout-receipt")).toContainText("3318");
  await expect(approve(page)).toBeDisabled();
  await closed(page);
  expect((await readAs(page, "payout", receipt)).status).toBe(200);
  expect((await readAs(page, "fintech-lender", receipt)).status).toBe(200);
  expect((await readAs(page, "maya", "maya/consents/l2-used")).status).toBe(200);
}

for (const point of ["before opening", "after reading"] as const) {
  test(`the wallet knows Swiftline cannot read ${point} if the page closes`, async ({ page }) => {
    await load(page);
    const before = point === "before opening";
    const path = before ? `${instruction}.acl` : receipt;
    await interruptWrite(page, approve(page), `/pods/${path}`);
    await open(page, wallet);
    const card = page.getByTestId("sd-grant-l2");
    await expect(card).toBeVisible();
    await closed(page);
    expect.soft(await card.innerText()).not.toContain("Has access");
    expect
      .soft(await card.innerText())
      .toContain(before ? "Approval unfinished" : "Used once, closed");
    await load(page);
    expect
      .soft(await page.getByRole("main").innerText())
      .not.toContain("You have not approved anything");
    await expect(page.getByTestId("payout-receipt")).toHaveCount(0);
    expect((await readAs(page, "payout", receipt)).status).toBe(404);
    await approve(page).click();
    await paid(page);
  });
}

test("an interrupted receipt reaches Finchly before the timeline says so", async ({ page }) => {
  await load(page);
  await interruptWrite(page, approve(page), `/pods/${receipt}.acl`);
  await paid(page);
  await expect(page.getByRole("listitem").filter({ hasText: "Finchly told" })).toContainText(
    "done",
  );
  await open(page, wallet);
  await expect(page.getByTestId("sd-grant-l2")).toContainText("Used once, closed");
});

test("a second tab cannot spend the payout while the first saves its receipt", async ({
  page,
  context,
}) => {
  const release = await pauseWrites(page, receipt);
  const other = await context.newPage();
  await load(page);
  await load(other);
  await approve(page).dblclick();
  await expect(page.locator("html")).toHaveAttribute("data-pending", `/pods/${receipt}`);
  await closed(page);
  await approve(other).click();
  // Give the second request time to queue behind the first, or to write a
  // duplicate receipt. Releasing the first immediately can hide that race.
  await other.waitForFunction(async () => {
    const locks = await navigator.locks.query();
    return locks.pending?.length || document.querySelector('[data-testid="payout-receipt"]');
  });
  await release(receipt);
  await paid(page);
  await paid(other);
  for (const tab of [page, other]) await expect(tab.getByRole("alert")).toHaveCount(0);
  const events = (await podLog(page)).filter(isPodEntry);
  expect
    .soft(events.filter((e) => e.kind === "write" && e.path.startsWith("/inbox/request-l2-")))
    .toHaveLength(1);
  expect
    .soft(
      events.filter(
        (e) =>
          e.kind === "read" && e.actor.org === "payout" && e.path === "/banking/payout-instruction",
      ),
    )
    .toHaveLength(1);
  expect(
    events.filter((e) => e.kind === "write" && e.pod === "payout" && e.path === "/payouts/fl-2048"),
  ).toHaveLength(1);
});
