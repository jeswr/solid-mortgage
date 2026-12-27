// AUTHORED-BY Claude Opus 5.5
/**
 * Alder Bank against the real pods: the site's own service worker runs the wasm Solid server in
 * this browser. Nothing is mocked. Owner reads use the path-mode identity header the pod
 * runtime's `podFetch` sends.
 */
import { stepsBefore } from "@mortgage/content/mortgage/catch-up";
import { ACCOUNTS, DAY, LOAN } from "@mortgage/content/mortgage/facts";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { expect, test } from "@playwright/test";
import {
  podRequest as asOwner,
  expectAccessible,
  expectNoSideScroll,
  openReady,
} from "../../../test-support/e2e.ts";
import { bankDate, money } from "../src/view.ts";

test("step 3: Send writes a signed account summary into Alex's pod", async ({ page }) => {
  await openReady(page, "share");
  const button = page.locator('[data-tour="bank-send"]');
  await expect(button).toHaveCount(1);
  await expect(button).toBeEnabled({ timeout: 60_000 });
  await button.click();
  await expect(page.getByRole("heading", { name: "Sent to your data vault" })).toBeVisible({
    timeout: 60_000,
  });
  await expect(button).toHaveText("Sent");
  await expect(button).toBeDisabled();

  const credential = await asOwner(page, "alex", "alex/credentials/assets");
  expect(credential.status).toBe(200);
  expect(credential.body).toContain("AssetCredential");
  expect(credential.body).toContain("7730");
  const record = await asOwner(page, "bank", "bank/issued/assets");
  expect(record.status).toBe(200);
  expect(record.body).toContain("credentials/assets");

  // The receipt shows the status-list entry, read from the bank's own list.
  const receipt = page.locator(".receipt");
  await expect(receipt.getByText(/Entry \d+: not revoked/)).toBeVisible();
  // The bank cannot read back what it wrote: the pod refuses, and the screen says so.
  await receipt.getByRole("button", { name: /Try to read it back/ }).click();
  await expect(receipt.locator(".refusal")).toContainText("403 Forbidden");
  expect((await asOwner(page, "bank", "alex/credentials/assets")).status).toBe(403);
  await expectAccessible(page);
});

test("Connected services: the seeded identity credential, and no access to read it", async ({
  page,
}) => {
  await openReady(page, "connected");
  const card = page.locator(".issued-card").filter({ hasText: "Verified identity" });
  await expect(card).toBeVisible({ timeout: 30_000 });
  await expect(card).toContainText("/identity/identity-credential");
  await expect(card.getByText(/Entry \d+: not revoked/)).toBeVisible();
  await card.getByRole("button", { name: /Try to read it back/ }).click();
  await expect(card.locator(".refusal")).toContainText("no access to this part of the data vault");
  expect((await asOwner(page, "bank", "alex/identity/identity-credential")).status).toBe(403);
  expect((await asOwner(page, "alex", "alex/identity/identity-credential")).status).toBe(200);
});

test("the closing wire debits savings once and leaves the earlier signed balances intact", async ({
  page,
}) => {
  await openReady(page, "");
  await expect(page.locator("solid-lens")).toBeAttached();
  const run = (ids: readonly string[]) =>
    page.evaluate(
      (steps) =>
        (
          window as unknown as { __demo: { run(steps: readonly string[]): Promise<void> } }
        ).__demo.run(steps),
      ids,
    );
  await run(stepsBefore("closing-sign"));
  const initial = ACCOUNTS[0].balanceUsd + ACCOUNTS[1].balanceUsd;
  const net = initial - LOAN.cashToCloseUsd;
  const savings = ACCOUNTS[1].balanceUsd - LOAN.cashToCloseUsd;
  const signed = await asOwner(page, "alex", "alex/credentials/assets");
  expect(signed.status).toBe(200);
  const total = page.locator(".total .balance");
  await expect(total).toContainText(money(initial));
  await run(["closing-sign"]);
  await expect(total).toContainText(money(net), { timeout: 4000 });
  await page.reload();
  await expect(total).toContainText(money(net));
  await expect(page.locator(".account-card").filter({ hasText: "Checking" })).toContainText(
    money(ACCOUNTS[0].balanceUsd),
  );
  await page.getByRole("link", { name: /Reserve Savings/ }).click();
  await expect(page.locator(".account-head .balance")).toContainText(money(savings));
  const wire = page.getByRole("row", { name: /Cash to close/ });
  await expect(wire).toHaveCount(1);
  await expect(wire).toContainText(money(-LOAN.cashToCloseUsd));
  await expect(wire).toContainText(money(savings));
  const calendar = createDemoCalendar();
  await expect(wire).toContainText(bankDate(calendar.date(DAY.closing)));
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoSideScroll(page);
  await expectAccessible(page);
  await openReady(page, "share");
  await expect(page.locator("main")).toContainText(
    `Balances as of ${bankDate(calendar.date(DAY.credentials))}`,
  );
  await expect(page.locator(".summary")).toContainText(money(ACCOUNTS[1].balanceUsd));
  expect((await asOwner(page, "alex", "alex/credentials/assets")).body).toBe(signed.body);
  expect((await asOwner(page, "bank", "alex/mortgage/closing/settlement-statement")).status).toBe(
    403,
  );
});

test("account detail shows the bank's own ledger, which never reaches a pod", async ({ page }) => {
  await openReady(page, "accounts/2291");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Everyday Checking");
  const rows = page.locator("table.ledger tbody tr");
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThan(5);
  await expect(page.getByText("60-day average balance")).toBeVisible();
  await page.goto("accounts/0000?tour=off");
  await expect(page.getByRole("heading", { name: "We could not find that account" })).toBeVisible();
});

for (const path of ["", "accounts/2291", "share", "connected", "no-such-page"]) {
  test(`/${path}: trust banner, no axe violations, no horizontal scroll at 390 px`, async ({
    page,
  }) => {
    await openReady(page, path);
    await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1F5135");
    await expectAccessible(page);
    await page.setViewportSize({ height: 844, width: 390 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("the self-hosted fonts load from the app's own origin", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(request.url());
  });
  await openReady(page, "");
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.length).toBeGreaterThan(1);
  for (const url of fonts) expect(new URL(url).pathname).toMatch(/^\/bank\/assets\//);
});

test("both statement periods include quiet days in the 60-day average", async ({ page }) => {
  const firstDay = Date.parse(createDemoCalendar().dayOne);
  const daysBefore = (days: number) => bankDate(new Date(firstDay - 86_400_000 * days));
  for (const account of ["2291", "7730"]) {
    await openReady(page, `accounts/${account}`);
    const period = page.locator(".account-head dt").filter({ hasText: "Statement period" });
    await expect(period).toBeVisible();
    await expect
      .soft(period.locator("+ dd"))
      .toHaveText(`${daysBefore(60)} to ${daysBefore(1)}`, { timeout: 3000 });
  }
});
