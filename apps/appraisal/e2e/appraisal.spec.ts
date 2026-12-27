// AUTHORED-BY Claude Opus 5.5
import { APPRAISAL, COMPARABLES } from "@mortgage/content/mortgage/facts";
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, test } from "@playwright/test";
import {
  catchUp,
  expectAccessible,
  expectNoSideScroll,
  OUTSIDE_LENS,
  open,
  readAs,
} from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";

test("the signed report is pending until Juniper receives it and gives Alex a copy", async ({
  page,
}) => {
  await open(page, "./orders/PV-7731/field");
  await catchUp(page);
  const submit = page.locator('[data-tour="appraisal-submit-report"]');
  await expect(submit).toBeEnabled();
  await interruptWrite(page, submit, "/pods/appraisal/issued/appraisal");
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveText(/resume/i);
  await expect(page.getByText("Report delivered.")).toHaveCount(0);
  expect((await readAs(page, "alex", "alex/mortgage/juniper/appraisal")).status).toBe(404);
  await submit.click();
  await expect(page.getByText("Report delivered.")).toBeVisible();
  await expect(submit).toBeDisabled();
  expect((await readAs(page, "alex", "alex/mortgage/juniper/appraisal")).status).toBe(200);
  expect((await readAs(page, "alex", "alex/consents/g5-expired")).status).toBe(200);
});

test("the board renders with the trust banner, its own metadata, axe and no side scroll", async ({
  page,
}) => {
  await open(page, "./");
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expect(page.getByText("Plumbline Valuation is a fictional organization.")).toBeVisible();
  await expect(page).toHaveTitle(/Plumbline Valuation/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#E8590C");
  await expect(page.getByRole("heading", { name: "Order board" })).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("not-found keeps the banner", async ({ page }) => {
  await open(page, "./no-such-screen");
  await expect(page.getByRole("heading", { name: "No such screen" })).toBeVisible();
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
});

test("a pending appraisal needs a delivery route even after the order is placed", async ({
  page,
  context,
}) => {
  await open(page, "./orders/PV-7731/field");
  await catchUp(page);
  const submit = page.locator('[data-tour="appraisal-submit-report"]');
  await expect(submit).toBeEnabled();
  const wallet = await context.newPage();
  await wallet.goto(appUrl("wallet", "sharing", { tour: "off" }));
  const grant = wallet.locator('article[aria-labelledby="grant-G4"]');
  await grant.getByRole("button", { name: "Revoke", exact: true }).click();
  await expect(grant).toContainText(/withdrawn/i);
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(/hold.*Alex/i);
  await page.reload();
  await expect(submit).toHaveAccessibleDescription(/hold.*Alex/i);
  await expect(submit).toBeDisabled();
  expect((await readAs(page, "appraisal", "appraisal/orders/PV-7731/appraisal")).status).toBe(404);
  await grant.getByRole("button", { name: "Review sharing again" }).click();
  await wallet.getByRole("button", { name: "Yes, share again" }).click();
  await expect(grant).toContainText("Active");
  await expect(submit).toBeEnabled({ timeout: 6000 });
  await page.reload();
  await expect(submit).toBeEnabled();
});

test("step 13: the appraiser reads two documents, then submits the signed report", async ({
  page,
}) => {
  await open(page, "./orders/PV-7731/field");
  await catchUp(page);

  // Inspected on the board (the visit is over); the order detail shows the engagement and refuses a read outside G5.
  await page.getByRole("link", { exact: true, name: "Board" }).click();
  await expect(page.getByRole("link", { name: /PV-7731/ }).first()).toBeVisible();
  await expect(page.locator(".column", { hasText: "Inspected" }).locator(".ticket")).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);

  await page.getByRole("link", { name: "Order PV-7731" }).click();
  await expect(page.getByRole("heading", { name: "Independence" })).toBeVisible();
  await page.getByRole("button", { name: "Try to read Alex's credit summary" }).click();
  await expect(page.getByRole("alert")).toContainText("Refused by the data vault (403)");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);

  // The field app shows the property as read from Alex's pod under G5.
  await page.getByRole("link", { exact: true, name: "Field" }).click();
  await expect(page.getByText("14 Larch Lane").first()).toBeVisible();
  await expect
    .soft(page.getByText("Site, easements and neighborhood observed"))
    .toBeVisible({ timeout: 1500 });
  const sales = page.getByRole("region", { name: "Comparables" }).getByRole("listitem");
  await expect(sales).toHaveCount(COMPARABLES.length);
  for (const sale of COMPARABLES) {
    await expect(sales.filter({ hasText: sale.address })).toContainText(
      `$${sale.priceUsd.toLocaleString("en-US")}`,
    );
  }
  const submit = page.locator('[data-tour="appraisal-submit-report"]');
  await expect(submit).toBeEnabled();
  const item = page.getByRole("checkbox").first();
  await item.uncheck();
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(/inspection/i);
  await page.reload();
  await expect(item).not.toBeChecked();
  await expect(submit).toBeDisabled();
  const other = await page.context().newPage();
  await other.goto(page.url());
  await other.getByRole("checkbox").first().check();
  await expect(submit).toBeEnabled();
  await other.close();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  await submit.click();
  await expect(page.getByText("Report delivered.")).toBeVisible({ timeout: 60_000 });
  await expect(submit).toBeDisabled();
  // The notice follows the first write (Plumbline's own report); the run goes on to deliver it,
  // wait for Juniper's copy in Alex's pod and end G5. The button's label says when it is over.
  await expect(submit).toHaveText("Submit the report", { timeout: 60_000 });
  await expect(page.getByRole("region", { name: "Field app" }).getByRole("alert")).toHaveCount(0);

  // The pods, read back as their owners.
  const report = await readAs(page, "appraisal", "appraisal/orders/PV-7731/appraisal");
  expect(report.status).toBe(200);
  expect(report.body).toContain(String(APPRAISAL.appraisedValueUsd));
  expect((await readAs(page, "alex", "alex/mortgage/juniper/appraisal")).status).toBe(200);
  // G5's end evidence is in Alex's pod; the wallet (another app) applies the expiry.
  expect((await readAs(page, "appraisal", "alex/mortgage/juniper/appraisal")).status).toBe(403);

  await page.getByRole("link", { exact: true, name: "Review" }).click();
  await expect(page.getByRole("heading", { name: "Appraisal report PV-7731" })).toBeVisible();
  await expect(
    page.getByText(`${APPRAISAL.appraiserName}, license ${APPRAISAL.appraiserLicenseId}`),
  ).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("catch-up returns to the incomplete inspection before signing the appraisal", async ({
  page,
}) => {
  await open(page, "./orders/PV-7731/field?tour=mortgage&step=appraisal-report");
  const guide = page.locator("solid-lens");
  const earlier = guide.getByRole("button", { name: "Do them for me" });
  await earlier.click();
  const submit = page.locator('[data-tour="appraisal-submit-report"]');
  await expect(submit).toBeEnabled({ timeout: 150000 });
  const exterior = page.getByRole("checkbox", { name: /Exterior/ });
  await exterior.uncheck();
  await expect(submit).toBeDisabled();
  await guide.getByRole("button", { name: /^Skip/ }).click();
  await expect(page).toHaveURL(/step=title-commitment/);
  await earlier.click();
  await expect(page).toHaveURL(/step=appraisal-report/, { timeout: 10000 });
  await expect(exterior).not.toBeChecked();
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(/inspection checklist/i);
  expect((await readAs(page, "appraisal", "appraisal/orders/PV-7731/appraisal")).status).toBe(404);
  expect((await readAs(page, "alex", "alex/mortgage/juniper/appraisal")).status).toBe(404);
  await exterior.check();
  await expect(submit).toBeEnabled();
  await guide.getByRole("button", { name: /^Skip/ }).click();
  await earlier.click();
  await expect(guide.getByText(/^Done for you: 1 earlier step/)).toBeVisible({ timeout: 30000 });
  expect((await readAs(page, "alex", "alex/mortgage/juniper/appraisal")).status).toBe(200);
});
