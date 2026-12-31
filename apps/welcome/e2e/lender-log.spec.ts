// AUTHORED-BY GPT-6.3 Astra
import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll } from "../../../test-support/e2e.ts";

test("the log links a presenter straight to the five lender answers at projector size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 853, height: 480 });
  await page.goto("./journey");
  await page.getByRole("link", { name: "Questions a lender asks" }).click();
  await expect(page.getByRole("heading", { name: "Questions a lender asks" })).toBeInViewport();
  const questions = page
    .getByRole("region", { name: "Questions a lender asks" })
    .locator("details");
  await expect(questions).toHaveCount(5);
  for (const item of await questions.all()) {
    await item.locator("summary").click();
    await expect(item.locator("p")).toBeVisible();
  }
  await expectNoHorizontalScroll(page);
});

test("the timeline keeps a manual payroll visit separate after Leave tour", async ({
  page,
  context,
}) => {
  await page.goto("./?tour=mortgage&step=welcome");
  await page.locator('solid-lens [data-lens="act"]:visible').click();
  await expect(page.locator('solid-lens [data-lens="next"]:visible')).toHaveText(/Next/);
  await page.getByRole("button", { name: "Leave tour" }).click();
  const log = await context.newPage();
  await log.goto("./journey?tour=off");
  const welcome = log.getByRole("region", { name: "Timeline" }).locator("[data-step=welcome]");
  await expect(welcome).toContainText(/[1-9]\d* data vault request/);
  const before = await welcome.textContent();
  await page.bringToFront();
  await page.getByRole("link", { name: "Open Prove" }).click();
  await page.getByRole("link", { name: /get it from Ledgerly/ }).click();
  const send = page.locator('[data-tour="payroll-sign-send"]');
  await send.click();
  await expect(send).toHaveText(/Already in your data vault/);
  await expect(log.locator('[data-grant="G1"]')).toHaveAttribute("data-state", "active");
  await expect(welcome).toHaveText(before ?? "");
  await page.goto("./journey?tour=off");
  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.locator("[data-step=welcome]")).toContainText(
    /[1-9]\d* data vault request/,
  );
  await expect(timeline.locator('[data-step=""]')).toContainText(
    /Free play.*[1-9]\d* data vault request/,
  );
  await expect(timeline.locator("[data-step=welcome]")).toHaveText(before ?? "");
});

test("the permissions table follows a withdrawal in the other tab", async ({ page, context }) => {
  await page.goto("./?tour=mortgage&step=welcome");
  await page.waitForFunction(() => window.__demo?.state()?.step === "welcome");
  await page.evaluate(() =>
    window.__demo?.run(["welcome", "payroll-share", "bank-share", "bureau-share", "apply-consent"]),
  );
  const log = await context.newPage();
  await log.goto("./journey?tour=off");
  const juniper = log.locator('[data-grant="G4"]');
  await expect(juniper).toHaveAttribute("data-state", "active");
  await page.evaluate(() => window.__demo?.run(["revoke-juniper"]));
  await expect(juniper).toHaveAttribute("data-state", "revoked");
  await expect(juniper.getByRole("cell").last()).toHaveText(/^\d{4}-\d\d-\d\d$/);
  await expect(log.getByText(/also names Castellan/)).toBeVisible();
});
