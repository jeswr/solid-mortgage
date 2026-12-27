// AUTHORED-BY Claude Opus 5.5
/**
 * Brackenridge Bank's equipment loan pages (small business loan, steps 4, 5 and 7) against the
 * real pods: each step from its own tour button with its record read back, and the pod refusing
 * the desk before S2, its write-back once S2 has ended, and its covenant read once S3 is
 * withdrawn.
 */
import { expect, type Page, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSideScroll,
  expectTrustSurfaces,
  OUTSIDE_LENS,
  podRequest,
  readAs,
} from "../../../test-support/e2e.ts";
import { actStep, openStep, playLoanUpTo } from "./loan-demo.ts";

test.setTimeout(600_000);

async function checkPage(page: Page): Promise<void> {
  await expectTrustSurfaces(page);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
}

/** The page with the tour off, ready to press by hand. */
async function freePlay(page: Page, path: string): Promise<void> {
  await page.goto(`${path}?tour=off`);
  await expect(page.getByRole("status").filter({ hasText: "Connecting" })).toHaveCount(0, {
    timeout: 60_000,
  });
}

test("before Northwind approves S2, the pod refuses the assessment", async ({ page }) => {
  await playLoanUpTo(page, "apply");
  await freePlay(page, "/business-lender/loan");
  await checkPage(page);
  await page.locator('[data-tour="lender-loan-assess"]').click();
  await expect(page.getByTestId("lender-refused")).toContainText("Refused by the vault", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("lender-deal-sheet")).toHaveCount(0);
  expect(
    (await readAs(page, "business-lender", "business-lender/credit/northwind/assessment")).status,
  ).toBe(404);
});

test("steps 4, 5 and 7 from their tour buttons, with the refusals after S2 and S3 end", async ({
  page,
}) => {
  // 4. The assessment: four signatures checked at source, twelve months measured.
  await playLoanUpTo(page, "assessment");
  await checkPage(page);
  await actStep(page, "assessment");
  await expect(page.getByTestId("lender-deal-sheet")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("lender-sheet-dscr")).toHaveText("1.76x");
  // The answer comes before the sum that makes it.
  const [answer, sum] = await Promise.all([
    page.getByTestId("lender-sheet-dscr").boundingBox(),
    page.getByTestId("lender-coverage").boundingBox(),
  ]);
  expect(answer?.y).toBeLessThan(sum?.y ?? 0);
  const assessment = await readAs(
    page,
    "business-lender",
    "business-lender/credit/northwind/assessment",
  );
  expect(assessment.status).toBe(200);
  expect(assessment.body).toContain("CashFlowAssessment");
  await checkPage(page);

  // Pressed once, the button says what happened.
  await expect(page.locator('[data-tour="lender-loan-assess"]')).toContainText("Assessed");

  // 5. The decision: three documents written into Northwind's pod under S2.
  await openStep(page, "decision");
  // The credit memo is on the page before anyone approves.
  await expect(page.getByTestId("lender-memo")).toContainText("1.76x", { timeout: 60_000 });
  await checkPage(page);
  await actStep(page, "decision");
  await expect(page.getByTestId("lender-terms")).toContainText("$150,000", { timeout: 60_000 });
  await expect(page.getByTestId("lender-notice-name")).toContainText("approved");
  for (const path of ["decision", "terms", "notice-of-action"]) {
    expect((await readAs(page, "northwind", `northwind/loans/brackenridge/${path}`)).status).toBe(
      200,
    );
  }
  await checkPage(page);

  // 6 (wallet). S3 approved.
  await openStep(page, "monitoring");
  await actStep(page, "monitoring");

  // 7. The quarter's covenant test, read under S3.
  await openStep(page, "quarter");
  await checkPage(page);
  // The months read once showed for a moment beside "Not tested yet": watch every change.
  await page.evaluate(() => {
    const seen = window as unknown as { __halfDone?: boolean };
    seen.__halfDone = false;
    new MutationObserver(() => {
      const months = document.querySelector('[data-testid="lender-quarter-months"]');
      if (months && document.body.textContent?.includes("Not tested yet")) seen.__halfDone = true;
    }).observe(document.body, { characterData: true, childList: true, subtree: true });
  });
  await actStep(page, "quarter");
  await expect(page.getByTestId("lender-quarter")).toContainText("Met", { timeout: 60_000 });
  expect(await page.evaluate(() => (window as { __halfDone?: boolean }).__halfDone)).toBe(false);
  const test1 = await readAs(
    page,
    "business-lender",
    "business-lender/credit/northwind/covenant-test-q1",
  );
  expect(test1.status).toBe(200);
  expect(test1.body).toContain("covenantsMet");
  // The quarter beside the figures at approval, and the three months behind it.
  await expect(page.getByTestId("lender-covenant-table")).toContainText("1.76x");
  await expect(page.getByTestId("lender-quarter-months").locator("tbody tr")).toHaveCount(3);
  await checkPage(page);

  // S2 has ended (its 30 days ran out): the pod refuses another write-back. The page still says
  // what was sent, from the bank's own copy, and does not offer to send it again.
  const again = await podRequest(page, "business-lender", "northwind/loans/brackenridge/decision", {
    body: "",
    contentType: "text/turtle",
    method: "PUT",
  });
  expect(again.status).toBe(403);
  await freePlay(page, "/business-lender/loan/decision");
  await expect(page.locator('[data-tour="lender-loan-decide"]')).toContainText(
    "Approved and sent",
    { timeout: 60_000 },
  );
  await expect(page.locator('[data-tour="lender-loan-decide"]')).toBeDisabled();
  await expect(page.getByTestId("lender-notice-name")).toContainText("approved");

  // 8 (wallet). S3 withdrawn: the next covenant read is refused.
  await openStep(page, "revoke");
  await actStep(page, "revoke");
  await freePlay(page, "/business-lender/loan/covenants");
  await expect(page.locator('[data-tour="lender-loan-quarter"]')).toContainText("Tested", {
    timeout: 60_000,
  });
  await page.getByTestId("lender-read-again").click();
  await expect(page.getByTestId("lender-refused")).toContainText("Refused by the vault", {
    timeout: 60_000,
  });
  await checkPage(page);
});

test("the quarterly page, opened before there is a loan, does not say a test is due", async ({
  page,
}) => {
  await page.goto("/business-lender/loan/covenants?tour=small-business-loan&step=quarter");
  await expect(page.getByText("There is no loan to test yet.")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("Quarter 1 test is due")).toHaveCount(0);
});

// Opening it used to bring May forward and end the 30-day permission, so the decision was refused.
test("looking at the quarterly page before the decision does not stop the decision", async ({
  page,
}) => {
  await playLoanUpTo(page, "decision");
  await page.getByRole("link", { name: "Quarterly conditions" }).click();
  await expect(page.getByText("There is no loan to test yet.")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-tour="lender-loan-quarter"]')).toBeDisabled();
  await page.getByRole("link", { name: "Decision" }).click();
  await actStep(page, "decision");
  expect((await readAs(page, "northwind", "northwind/loans/brackenridge/decision")).status).toBe(
    200,
  );
});

/** The page's log, as the examiner view lists it: the rows about reads of the cash flow. */
const cashFlowReads = (page: Page) =>
  page
    .locator("journey-ledger tr")
    .filter({ hasText: "Brackenridge" })
    .filter({ hasText: "read" })
    .filter({ hasText: "Cash flow record" });

test("declined and then approved, the quarterly read names its grant in the examiner view", async ({
  page,
}) => {
  await playLoanUpTo(page, "monitoring");
  const request = page.getByTestId("wallet-loan-request-s3");
  await request.getByRole("button", { name: "Decline" }).click({ timeout: 60_000 });
  await expect(page.getByTestId("wallet-declined")).toBeVisible({ timeout: 60_000 });

  // At the bank meanwhile: no read of the record is promised, and none is allowed later either.
  await openStep(page, "quarter");
  await expect(page.getByText(/We test this quarter from its signed certificate/)).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText(/prepares no certificate/)).toHaveCount(0);

  await openStep(page, "monitoring");
  // Coming back is not permission for a new request. Northwind must ask to reconsider.
  await expect(page.getByTestId("wallet-declined")).toBeVisible();
  await expect(request).toHaveCount(0);
  await expect(page.locator("solid-lens")).toHaveAttribute("ended", "");
  await page.getByRole("button", { name: "Let it ask again" }).click();
  await expect(request).toBeVisible();
  await expect(page.locator("solid-lens")).not.toHaveAttribute("ended", "");
  await actStep(page, "monitoring");
  await openStep(page, "quarter");
  await expect(page.getByText(/prepares no certificate/)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/prepares no certificate/)).toContainText(
    "prepares no certificate for this quarterly check",
  );
  await actStep(page, "quarter");
  await openStep(page, "revoke");
  await actStep(page, "revoke");
  await openStep(page, "ledger");
  // It said only "the access rules of Northwind's vault".
  await expect(cashFlowReads(page).filter({ hasText: "the quarterly grant" })).toHaveCount(1, {
    timeout: 60_000,
  });
  await expect(cashFlowReads(page).filter({ hasText: "the access rules of" })).toHaveCount(0);
});

test("withdrawn early, the quarter's test waits for a certificate and says nothing else", async ({
  page,
}) => {
  await playLoanUpTo(page, "monitoring");
  await actStep(page, "monitoring");
  // The step is done on the agreement; the access follows it.
  await expect(page.getByTestId("wallet-loan-approved")).toBeVisible({ timeout: 60_000 });
  await page.goto("/wallet/loan/sharing");
  await page.getByRole("button", { name: "Withdraw the quarterly read" }).click({
    timeout: 60_000,
  });
  await expect(page.getByTestId("wallet-loan-withdrawn")).toBeVisible({ timeout: 60_000 });

  await page.goto("/business-lender/loan/covenants?tour=small-business-loan&step=quarter");
  await expect(page.getByTestId("lender-monitoring-ended")).toContainText(
    "signed compliance certificate",
    { timeout: 60_000 },
  );
  await expect(page.getByText(/We test this quarter from its signed certificate/)).toBeVisible();
  // Under a banner that asks for certificates, the page said "Northwind prepares no certificate."
  await expect(page.getByText(/prepares no certificate/)).toHaveCount(0);
  await page.locator('[data-tour="lender-loan-quarter"]').click();
  await expect(page.getByTestId("lender-refused")).toContainText("signed certificate", {
    timeout: 60_000,
  });
  await checkPage(page);
});
