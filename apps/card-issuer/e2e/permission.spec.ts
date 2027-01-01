// AUTHORED-BY GPT-6.3 Astra
import { expect, type Page, test } from "@playwright/test";
import { open, readAs } from "../../../test-support/e2e.ts";
import { act, gotoStep, STATEMENT, startTour } from "./demo.ts";

async function approveBeforeReading(page: Page) {
  await startTour(page);
  await act(page, "attestation");
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await page.getByRole("button", { name: "Use verified identity" }).click();
  await page.getByRole("button", { name: "Approve once" }).click();
  await expect(page.getByTestId("card-approved")).toBeVisible();
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(200);
}

test("a day-old approval cannot be used to read the replacement statement", async ({ page }) => {
  await approveBeforeReading(page);
  await open(page, "/bank/kyc?tour=off");
  await page.getByRole("button", { name: "Report ID lost" }).click();
  await expect(page.getByTestId("bank-kyc-withdrawn")).toBeVisible();
  await open(page, "./apply?tour=off");
  await page.getByRole("button", { name: "Check identity" }).click();
  await expect(
    page.getByTestId("card-prefilled").or(page.getByRole("main").getByRole("alert")),
  ).toBeVisible();
  expect(
    (await readAs(page, "card-issuer", "card-issuer/applications/alex-identity-check")).status,
  ).toBe(404);
  await expect(page.getByTestId("card-approved")).toHaveCount(0);
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);

  const again = page.locator('[data-tour="card-use-verified-identity"]');
  await again.evaluate((button: HTMLElement) => button.click());
  const approve = page.getByRole("button", { name: "Approve once" });
  await expect(approve).toBeEnabled();
  await expect(page.getByText(/about to press Approve once/)).toHaveCount(0);
  await approve.click();
  await page.getByRole("button", { name: "Check identity" }).click();
  await expect(page.getByTestId("card-prefilled")).toBeVisible();
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
});

test("declining a second request closes the unused read in every tab", async ({
  page,
  context,
}) => {
  await approveBeforeReading(page);
  const other = await context.newPage();
  await open(other, "./apply?tour=off");
  await page.getByRole("button", { name: "Ask my wallet again" }).click();
  const notice = page.getByText(/Already approved/);
  await expect(notice).toBeVisible();
  const warning = await notice.innerText();
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByRole("heading", { name: "You declined in your wallet" })).toBeVisible();
  await expect(page.locator("solid-lens")).toContainText("Pennant cannot read");
  expect((await readAs(other, "card-issuer", STATEMENT)).status).toBe(403);
  await expect(other.getByRole("heading", { name: "You declined in your wallet" })).toBeVisible();
  await expect(other.getByTestId("card-approved")).toHaveCount(0);
  expect(warning).toMatch(/declin.*(close|end|cancel)/i);
  expect((await readAs(other, "alex", "alex/consents/y1-withdrawn")).status).toBe(200);
});

test("Back twice after starting fresh cannot revive an old receipt", async ({ page }) => {
  await approveBeforeReading(page);
  await page.goto("/welcome/");
  await page
    .locator("#demo-reusable-kyc")
    .getByRole("link", { name: /^Try it yourself/ })
    .click();
  await expect(page.getByRole("button", { name: "Get signed statement" })).toBeEnabled();
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/card-issuer\/apply/);
  await expect(page.locator('[data-tour="card-use-verified-identity"]')).toBeEnabled();
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(404);
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
  expect(await page.getByTestId("card-approved").count()).toBe(0);
  await expect(page.getByRole("button", { name: "Use verified identity" })).toBeEnabled();
});

test("running earlier steps cannot replace a consumed read that left no saved check", async ({
  page,
}) => {
  await approveBeforeReading(page);
  // Pennant received its only read. Simulate closing the page before its check was saved.
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(200);
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
  await open(page, "./apply?tour=reusable-kyc&step=used-up");
  await Promise.all([
    page.waitForEvent("load"),
    page.locator("solid-lens").getByRole("button", { name: "Do them for me" }).click(),
  ]);
  await expect(
    page.locator('[data-tour="card-use-verified-identity"]').or(page.getByTestId("card-prefilled")),
  ).toBeVisible();
  expect(
    (await readAs(page, "card-issuer", "card-issuer/applications/alex-identity-check")).status,
  ).toBe(404);
  await expect(page.getByText(/earlier permission ended/i)).toBeVisible();
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
});

test("a wallet closed during a decline leaves a visible, retryable decision", async ({
  page,
  context,
}) => {
  await approveBeforeReading(page);
  await page.getByRole("button", { name: "Ask my wallet again" }).click();
  await expect(page.getByText(/Already approved/)).toBeVisible();
  // Hold the writer lock until this tab closes. Alex's no reaches storage but no pod write runs.
  await page.evaluate(
    () =>
      new Promise<void>((held) => {
        void navigator.locks.request("mortgage-alex-grants", () => {
          held();
          return new Promise<void>(() => {});
        });
      }),
  );
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByRole("button", { name: "Declining…" })).toBeVisible();
  await page.close();

  const back = await context.newPage();
  await back.setViewportSize({ width: 390, height: 844 });
  await open(back, "./apply?tour=reusable-kyc&step=card-consent");
  const again = back.getByRole("button", { name: "Ask my wallet again" });
  await expect(again).toBeEnabled();
  expect((await readAs(back, "alex", `${STATEMENT}.acl`)).body).toContain("card-issuer");
  await expect(back.getByRole("main")).toContainText("Pennant can still read");
  await expect(back.locator("solid-lens")).not.toContainText("Pennant cannot read");
  await expect(back.getByRole("button", { name: "Check identity" })).toHaveCount(0);
  await back.reload();
  await expect(back.getByRole("main")).toContainText("Pennant can still read");
  await again.click();
  await back.getByRole("button", { name: "Decline" }).click();
  await expect(back.getByRole("heading", { name: "You declined in your wallet" })).toBeVisible();
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
  await again.click();
  await back.getByRole("button", { name: "Approve once" }).click();
  await expect(back.getByTestId("card-approved")).toBeVisible();
  await back.reload();
  await expect(back.getByTestId("card-approved")).toBeVisible();
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(200);
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
});
