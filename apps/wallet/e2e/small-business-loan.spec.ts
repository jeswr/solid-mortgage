// AUTHORED-BY Claude Opus 5.5
/**
 * Cairn's small business loan screens (steps 3, 6, 8 and 9) against the real pods: Northwind
 * approves S2 and S3 from their tour buttons and withdraws S3 on repayment; each grant is read
 * back from the pod, and the pod refuses Brackenridge before S2 and after the withdrawal.
 */

import { DAY } from "@mortgage/content/small-business-loan/facts";
import { expect, type Page, test } from "@playwright/test";
import { dateOfDay } from "../../../test-support/dates.ts";
import {
  expectAccessible,
  expectNoSideScroll,
  expectTrustSurfaces,
  OUTSIDE_LENS,
  readAs,
} from "../../../test-support/e2e.ts";
import { actStep, openStep, playLoanUpTo } from "../../business-lender/e2e/loan-demo.ts";

test.setTimeout(600_000);

async function checkPage(page: Page): Promise<void> {
  await expectTrustSurfaces(page);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
}

const card = (who: string) => `/pods/${who}/profile/card#me`;

test("steps 3, 6, 8 and 9: Northwind's grants from their tour buttons", async ({ page }) => {
  // 3. Brackenridge's request is waiting; the pod refuses it until Northwind approves.
  await playLoanUpTo(page, "apply");
  const request = page.getByTestId("wallet-loan-request-s2");
  await expect(request).toBeVisible({ timeout: 90_000 });
  await expect(request).toContainText("Credit decision");
  await expect(request).toContainText(`30 days, to ${dateOfDay(DAY.apply + 30)}`);
  await expect(request).toContainText("$150,000");
  await checkPage(page);
  expect(
    (await readAs(page, "business-lender", "northwind/credentials/tax-compliance")).status,
  ).toBe(403);
  await actStep(page, "apply");
  await expect(page.getByTestId("wallet-loan-approved")).toContainText(
    "Brackenridge Bank can read four records for 30 days",
  );
  const s2 = await readAs(page, "northwind", "northwind/policies/s2");
  expect(s2.status).toBe(200);
  expect((await readAs(page, "northwind", "northwind/consents/s2-given")).status).toBe(200);
  for (const path of ["credentials/org-identity", "finance/cash-flow"]) {
    expect((await readAs(page, "northwind", `northwind/${path}.acl`)).body).toContain(
      card("business-lender"),
    );
  }

  // 4 and 5 (the lender).
  await openStep(page, "assessment");
  await actStep(page, "assessment");
  await openStep(page, "decision");
  await actStep(page, "decision");

  // 6. The monitoring request, sent with the decision: quarterly, until repaid.
  await openStep(page, "monitoring");
  const monitoring = page.getByTestId("wallet-loan-request-s3");
  await expect(monitoring).toBeVisible({ timeout: 90_000 });
  await expect(monitoring).toContainText("until the loan is repaid");
  // The vault does not enforce the frequency, and the request says so.
  await expect(monitoring).toContainText("it does not count them");
  await checkPage(page);
  await actStep(page, "monitoring");
  const s3 = await readAs(page, "northwind", "northwind/policies/s3");
  expect(s3.status).toBe(200);
  expect(s3.body).toContain("P3M");

  // 7 (the lender).
  await openStep(page, "quarter");
  await actStep(page, "quarter");

  // 8. Repaid: S3 withdrawn; the pod refuses Brackenridge's next read.
  await openStep(page, "revoke");
  await expect(page.getByTestId("wallet-loan-grant-s2")).toContainText("Ended", {
    timeout: 60_000,
  });
  await checkPage(page);
  await actStep(page, "revoke");
  // The refusal shows where the button was; it used to land below the phone frame's fold.
  await expect(
    page.getByTestId("wallet-loan-grant-s3").getByTestId("wallet-loan-withdrawn"),
  ).toContainText("refused by the vault");
  await expect(page.getByTestId("wallet-loan-withdrawn")).toBeInViewport({ ratio: 1 });
  expect((await readAs(page, "northwind", "northwind/consents/s3-withdrawn")).status).toBe(200);
  expect((await readAs(page, "business-lender", "northwind/finance/cash-flow")).status).toBe(403);
  await expect(page.getByTestId("wallet-loan-grant-s3")).toContainText("Withdrawn");

  // 9. The ledger: the totals from the log, the examiner view, Northwind's documents.
  await openStep(page, "ledger");
  await expect(page.getByTestId("wallet-loan-issuers")).toHaveText("2", { timeout: 60_000 });
  await expect(page.getByTestId("wallet-loan-lenders")).toHaveText("1");
  await expect(page.getByTestId("wallet-loan-decisions")).toHaveText("1");
  await expect(page.locator("journey-ledger .obligation")).toHaveCount(4, { timeout: 60_000 });
  await checkPage(page);
  await page.goto("/wallet/loan?tour=off");
  await expect(page.getByTestId("wallet-loan-notice")).toContainText(
    "Notice of action taken: approved",
    { timeout: 60_000 },
  );
  await expect(page.getByTestId("wallet-loan-cash-flow")).toContainText("months");
  await checkPage(page);
});

test("a declined request shares nothing, and withdrawing with the loan open says what follows", async ({
  page,
}) => {
  await playLoanUpTo(page, "monitoring");
  const request = page.getByTestId("wallet-loan-request-s3");
  await expect(request).toBeVisible({ timeout: 90_000 });
  await expect(request).toContainText("compliance certificate");
  await request.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByTestId("wallet-declined")).toContainText(
    "Nothing was shared with Brackenridge Bank",
    { timeout: 60_000 },
  );
  // The application still lets the lender read cash flow even when monitoring is declined.
  expect((await readAs(page, "business-lender", "northwind/finance/cash-flow")).status).toBe(200);
  await expect(page.getByTestId("wallet-declined")).toContainText(
    "Nothing was shared with Brackenridge Bank through this request.",
  );
  await expect(page.getByTestId("wallet-declined")).toContainText(
    "The 30-day application permission is unchanged.",
  );
  await expect(page.locator("solid-lens")).toHaveAttribute("ended", "");
  await expect(page.locator("solid-lens")).toContainText("30-day application permission");
  expect((await readAs(page, "northwind", "northwind/policies/s3")).status).toBe(404);
  await checkPage(page);
  await page.getByRole("button", { name: "Let it ask again" }).click();
  await expect(request).toBeVisible({ timeout: 60_000 });
  await actStep(page, "monitoring");
  await expect(page.getByTestId("wallet-loan-approved")).toBeVisible({ timeout: 60_000 });

  // The loan is open: the page used to offer "Loan repaid: withdraw" on it.
  await page.goto("/wallet/loan/sharing?tour=off");
  const grant = page.getByTestId("wallet-loan-grant-s3");
  await expect(grant.getByTestId("wallet-loan-open")).toContainText("The loan is still open", {
    timeout: 60_000,
  });
  await expect(page.getByText("Loan repaid")).toHaveCount(0);
  await checkPage(page);
  await grant.getByRole("button", { name: "Withdraw the quarterly read" }).click();
  await expect(page.getByTestId("wallet-loan-withdrawn")).toContainText(
    "a signed compliance certificate each quarter",
    { timeout: 60_000 },
  );
  // The application's 30 days still run and cover the same record, and the page says so.
  await expect(page.getByTestId("wallet-loan-withdrawn")).toContainText(
    `to ${dateOfDay(DAY.apply + 30)}`,
  );
  await expect(page.getByTestId("wallet-loan-withdrawn")).toContainText("this loan agreement");
  await expect(page.getByTestId("wallet-loan-withdrawn")).not.toContainText("default");
  await checkPage(page);

  // The lender used to say Northwind "has not let us read its cash flow each quarter".
  await page.goto("/business-lender/loan/covenants?tour=off");
  const ended = page.getByTestId("lender-monitoring-ended");
  await expect(ended).toContainText("Northwind withdrew our access on Jan", { timeout: 60_000 });
  await expect(ended).toContainText("signed compliance certificate each quarter");
  await expect(ended).toContainText("cash flow");
  await expect(ended).not.toContainText("default");
  await checkPage(page);
});
