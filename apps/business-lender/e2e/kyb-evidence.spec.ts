// AUTHORED-BY GPT-6.3 Astra
import { expect, test } from "@playwright/test";
import { readAs } from "../../../test-support/e2e.ts";

test("the examiner sees the limits of the checks and the date the risk assessment applied", async ({
  page,
}) => {
  await page.goto("/wallet/kyb?tour=off");
  await expect(page.getByTestId("kyb-asked")).toBeVisible();
  const main = page.getByRole("main");
  expect.soft(await main.innerText()).not.toContain("The usual way:");
  await page.goto("/registry/?tour=off");
  await expect(page.getByRole("searchbox")).toBeVisible();
  expect.soft(await main.innerText()).not.toContain("a prefix no issuer uses");
  await page.goto("/registry/entity?tour=off");
  await page.locator('[data-tour="registry-issue-identity"]').click();
  await expect(page.getByTestId("registry-issued-org-identity")).toBeVisible();
  await page.goto("/registry/officers?tour=off");
  const issue = page.locator('[data-tour="registry-issue-officers"]');
  await expect(issue).toBeEnabled();
  expect((await readAs(page, "northwind", "northwind/credentials/org-identity")).status).toBe(200);
  expect.soft(await main.innerText()).not.toContain("nothing to show a bank");
  await issue.click();
  await expect(page.getByTestId("registry-issued-officer-authorisation")).toBeVisible();
  await page.goto("/registry/ownership?tour=off");
  await page.locator('[data-tour="registry-issue-ownership"]').click();
  await expect(page.getByTestId("registry-issued-beneficial-ownership")).toBeVisible();
  await page.goto("/wallet/kyb/requests?tour=off");
  await expect(page.getByTestId("kyb-request-k1")).toBeVisible();
  expect.soft(await main.innerText()).not.toContain("You send nothing");
  await page.locator('[data-tour="wallet-kyb-approve-k1"]').click();
  await expect(page.getByText("Alder Bank can now read three records")).toBeVisible();
  await page.goto("/bank/kyb/due-diligence?tour=off");
  await page.locator('[data-tour="bank-kyb-run-cdd"]').click();
  await expect(page.getByTestId("bank-risk-rating")).toBeVisible();
  await page.goto("/wallet/kyb/sharing?tour=off");
  await page.getByRole("button", { name: "Withdraw Alder" }).click();
  await expect(page.getByTestId("kyb-withdrawn")).toBeVisible();
  expect((await readAs(page, "bank", "northwind/credentials/org-identity")).status).toBe(403);
  await page.goto("/bank/kyb/examiner?tour=off");
  await expect(page.getByTestId("bank-risk-rating")).toBeVisible();
  const file = await main.innerText();
  expect.soft(file).not.toContain("show it was met");
  expect.soft(file).toMatch(/company.{0,45}tax(payer)? (identification|ID|number)/i);
  expect.soft(file).toMatch(/five years .{0,45}record (was|is) made/i);
  expect
    .soft(file)
    .toMatch(
      /(?:original|at the time|as of|when we checked).{0,45}(?:assessment|risk|rating|access)/is,
    );
});

test("after a sale the wallet does not present the original two owners as a current finding", async ({
  page,
}) => {
  await page.goto("/registry/ownership?tour=business-kyb&step=ownership-change");
  const earlier = page.locator("solid-lens").getByRole("button", { name: "Do them for me" });
  await earlier.click();
  await expect(earlier).toHaveCount(0, { timeout: 90_000 });
  await page.locator('[data-tour="registry-record-sale"]').click();
  await expect(page.getByTestId("registry-sale-recorded")).toBeVisible();
  await page.goto("/wallet/prove/kyb?tour=off");
  await expect(page.getByTestId("kyb-overtaken")).toBeVisible();
  const proof = await page.getByRole("main").innerText();
  expect(proof).not.toMatch(/no one else does|every owner's percentage/i);
});
