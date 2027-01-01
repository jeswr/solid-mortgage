// AUTHORED-BY GPT-6.3 Astra
import type {} from "@mortgage/tour/mount";
import { expect, type Page, test } from "@playwright/test";
import { readAs } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";
import { stepDone } from "./demo.ts";

async function earlier(page: Page, path: string, step: string) {
  await page.goto(`${path}?tour=business-kyb&step=${step}`);
  const earlier = page.locator("solid-lens").getByRole("button", { name: "Do them for me" });
  await earlier.click();
  await expect(earlier).toHaveCount(0, { timeout: 90_000 });
}

test("a due diligence file missing its rating can still be completed", async ({ page }) => {
  const id = "due-diligence";
  const rating = "bank/kyb/rating/northwind";
  const run = page.locator('[data-tour="bank-kyb-run-cdd"]');
  await earlier(page, "/bank/kyb/due-diligence", id);
  await interruptWrite(page, run, `/pods/${rating}`);
  expect((await readAs(page, "bank", "bank/kyb/cdd/northwind")).status).toBe(200);
  expect((await readAs(page, "bank", rating)).status).toBe(404);
  await expect(run).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Reading our records" })).toHaveCount(0);
  await expect(run).toBeEnabled();
  await expect(page.getByTestId("bank-cdd-decision")).toHaveCount(0);
  await run.click();
  await stepDone(page, id);
  expect((await readAs(page, "bank", rating)).status).toBe(200);
  await expect(page.getByTestId("bank-risk-rating")).toBeVisible();
});

const lender = "business-lender";

test("the credit desk completes its file after closing between approval and filing", async ({
  page,
}) => {
  const id = "disclosed-grant";
  const path = "business-lender/kyb/deals/northwind-ownership";
  await earlier(page, "/wallet/kyb/requests", id);
  const approve = page.locator('[data-tour="wallet-kyb-approve-k2"]');
  await expect(approve).toBeEnabled();
  await interruptWrite(page, approve, `/pods/${path}`);
  await expect(page.getByText(/Brackenridge Bank \(can read\)/)).toBeVisible();
  expect((await readAs(page, lender, "northwind/credentials/beneficial-ownership")).status).toBe(
    200,
  );
  expect((await readAs(page, lender, path)).status).toBe(200);
  await stepDone(page, id);
});

test("a withdrawal interrupted after the refusal still leaves a dated bank record", async ({
  page,
}) => {
  const path = "business-lender/kyb/deals/northwind-access-ended";
  await earlier(page, "/wallet/kyb/sharing", "revoke");
  const withdraw = page.getByRole("button", { name: "Withdraw Brackenridge" });
  await expect(withdraw).toBeEnabled();
  await interruptWrite(page, withdraw, `/pods/${path}`);
  await expect(page.getByTestId("kyb-grant-k2")).toContainText("Withdrawn");
  expect((await readAs(page, lender, "northwind/credentials/beneficial-ownership")).status).toBe(
    403,
  );
  expect((await readAs(page, lender, path)).status).toBe(200);
  await stepDone(page, "revoke");
});
