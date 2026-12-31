// AUTHORED-BY Claude Opus 5.5
import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSideScroll,
  expectTrustSurfaces,
  OUTSIDE_LENS,
  open,
  readAs,
} from "../../../test-support/e2e.ts";

test("the start page renders with the trust banner and its own metadata", async ({ page }) => {
  await open(page, "./");
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expectTrustSurfaces(page);
  await expect(page).toHaveTitle(/Finchly Loans/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#5B3FD1");
  await expect(
    page.getByRole("heading", { level: 1, name: "Small loans, decided on what you earn" }),
  ).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("not-found keeps the banner", async ({ page }) => {
  await open(page, "./no-such-page");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expectTrustSurfaces(page);
  await expectAccessible(page, OUTSIDE_LENS);
});

test("before Maya applies, nothing is shared and the pod refuses Finchly's reads", async ({
  page,
}) => {
  await open(page, "./apply");
  await expect(page.getByTestId("fintech-access")).toContainText("Not shared", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("fintech-access").getByText("Shared", { exact: true })).toHaveCount(
    0,
  );
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);

  await open(page, "./decision");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Refused by Maya's data vault. Maya has not applied",
    { timeout: 60_000 },
  );
  await expect(page.getByTestId("fintech-bureau-only")).toHaveCount(0);
  expect([401, 403]).toContain(
    (await readAs(page, "fintech-lender", "maya/credentials/cash-flow")).status,
  );
  expect(
    (await readAs(page, "fintech-lender", "fintech-lender/loans/fl-2048-decision")).status,
  ).toBe(404);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("the servicing page at phone width", async ({ page }) => {
  await open(page, "./servicing");
  await expect(page.locator('[data-tour="fintech-pay"]')).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("a visitor without a loan has no payments due or servicing access", async ({ page }) => {
  await open(page, "./servicing?tour=off");
  const permissions = page.getByTestId("fintech-permissions");
  await expect(permissions).toContainText("Not given");
  expect((await readAs(page, "maya", "maya/loans/finchly/disclosure")).status).toBe(404);
  const main = page.getByRole("main");
  expect
    .soft(await main.innerText())
    .not.toMatch(/Left to pay|2,359.50|0 of 26 payments|For 12 months/);
  await expect.soft(permissions.getByText("Not given", { exact: true })).toHaveCount(2);
  await expect(main.locator('[data-tour="fintech-pay"]')).toBeDisabled();
});

test("a fresh application cannot promise a quote or share missing records", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "./apply?tour=off");
  const main = page.getByRole("main");
  await expect(page.getByTestId("fintech-access")).toContainText("Not shared");
  await expect(main).toContainText("No quote yet");
  expect.soft(await main.innerText()).not.toMatch(/Your quote|Pre-qualified|\$2,000/i);
  await main.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByTestId("fintech-declined")).toBeVisible();
  expect.soft(await main.innerText()).not.toMatch(/Your quote|Pre-qualified|\$2,000/i);
  const apply = main.getByRole("button", { name: "Apply and share" });
  expect.soft(await apply.isDisabled()).toBe(true);
  // A disabled button ignores a click. If it goes through, check the resulting records as well.
  await apply.evaluate((el: HTMLButtonElement) => el.click());
  await expect(main.getByText("Asking your wallet…")).toHaveCount(0);
  await expect(page.getByTestId("fintech-access").getByText("Shared", { exact: true })).toHaveCount(
    0,
    { timeout: 2_000 },
  );
  expect((await readAs(page, "maya", "maya/credentials/cash-flow")).status).toBe(404);
  expect((await readAs(page, "maya", "maya/policies/l1")).status).toBe(404);
  await expect(main.getByRole("link", { name: /wallet/i })).toBeVisible();
  await expectNoSideScroll(page);
});
