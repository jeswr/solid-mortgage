// AUTHORED-BY Claude Opus 5.5
/**
 * The whole reusable-KYC tour on the built site (flows.md section 8), step by step through the
 * tour engine, across Alder Bank, Pennant and Alex's wallet: every interactive step by its own
 * tour button, every step's page checked for accessibility and phone width, each step's effect
 * read back from the pods, and the ledger's totals, counted from the log, checked at the end.
 */
import { expect, type Page, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSideScroll,
  OUTSIDE_LENS,
  readAs,
} from "../../../test-support/e2e.ts";
import {
  act,
  actThroughWallet,
  gotoStep,
  onStep,
  PENNANT,
  STATEMENT,
  startTour,
  stepDone,
} from "./demo.ts";

test.setTimeout(600_000);

async function checkPage(page: Page): Promise<void> {
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
}

const metric = (page: Page, key: string) => page.locator(`[data-metric="reusable-kyc.${key}"]`);

test("the reusable-KYC tour, all seven steps, with the pods read back", async ({ page }) => {
  // 1. Alder Bank states what it verified, and signs it.
  await startTour(page);
  await expect(page.getByRole("heading", { level: 1, name: "Your identity" })).toBeVisible();
  await checkPage(page);
  // Nothing is signed yet, so there is nothing to withdraw: one button.
  await expect(page.locator('[data-tour="bank-kyc-report-lost"]')).toHaveCount(0);
  await act(page, "attestation");
  await expect(page.getByTestId("bank-kyc-statement")).toBeVisible({ timeout: 60_000 });
  const v1 = await readAs(page, "alex", STATEMENT);
  expect(v1.status).toBe(200);
  expect(v1.body).toContain("eddsa-rdfc-2022");
  expect(v1.body).toContain("BitstringStatusListEntry");
  expect((await readAs(page, "bank", "bank/issued/kyc-attestation-v1")).status).toBe(200);
  await checkPage(page);

  // 2. Pennant asks for one read; Alex's wallet approves Y1.
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await checkPage(page);
  await actThroughWallet(page, "card-consent");
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(200);
  expect((await readAs(page, "alex", "alex/consents/y1-given")).status).toBe(200);
  expect((await readAs(page, "alex", `${STATEMENT}.acl`)).body).toContain(PENNANT);

  // 3. Pennant reads once and checks signature, status and the scheme's list.
  await gotoStep(page, "card-verify", "/card-issuer/apply");
  await act(page, "card-verify");
  await expect(page.locator(".gates li.pass")).toHaveCount(4, { timeout: 60_000 });
  await checkPage(page);
  expect(
    (await readAs(page, "card-issuer", "card-issuer/applications/alex-identity-check")).status,
  ).toBe(200);

  // 4. What Pennant did not see.
  await gotoStep(page, "not-shared", "/card-issuer/apply");
  await checkPage(page);

  // 5. Asking again is refused.
  await gotoStep(page, "used-up", "/card-issuer/apply");
  await act(page, "used-up");
  await expect(page.getByTestId("card-refresh-refused")).toContainText(
    "Alex's data vault refused.",
  );
  await checkPage(page);

  // 6. The next day: the bank withdraws version 1 and re-issues.
  await gotoStep(page, "reissue", "/bank/kyc");
  await checkPage(page);
  await act(page, "reissue");
  await expect(page.getByTestId("bank-kyc-withdrawn")).toContainText("Withdrawn.", {
    timeout: 60_000,
  });
  // Reported once: the offer to report it used to stay, about the statement just signed.
  await expect(page.locator('[data-tour="bank-kyc-report-lost"]')).toHaveCount(0);
  await checkPage(page);
  expect((await readAs(page, "bank", "bank/issued/kyc-attestation-v2")).status).toBe(200);
  expect((await readAs(page, null, "bank/status/list")).status).toBe(200);
  const v2 = await readAs(page, "alex", STATEMENT);
  expect(v2.body).toContain("Replacement government photo ID");
  expect(v2.body).not.toBe(v1.body);

  // 7. The journey ledger, with totals counted from the log.
  await gotoStep(page, "ledger", "/wallet/kyc/ledger");
  await expect(page.locator("journey-ledger")).toBeVisible({ timeout: 60_000 });
  const expected: Record<string, number> = {
    accessWithdrawn: 1,
    checks: 2,
    denied: 1,
    institutions: 2,
    reads: 1,
    statementsWithdrawn: 1,
    withdrawals: 2,
  };
  for (const [key, value] of Object.entries(expected)) {
    await expect(metric(page, key)).toHaveAttribute("data-value", String(value), {
      timeout: 30_000,
    });
  }
  // The Lens counts from the same log; the narration's "two institutions" is its figure.
  const lens = await page.evaluate(() =>
    (
      window as unknown as { __demo?: { totals(): { organisations: number; denied: number } } }
    ).__demo?.totals(),
  );
  expect(lens?.organisations).toBe(2);
  expect(lens?.denied).toBe(1);
  await checkPage(page);
  // Y1 is on record as ended: the wallet's first visit after the read is the day after, when its
  // expiry check closes the record (or, earlier, its "used" record does).
  await expect
    .poll(
      async () =>
        Math.min(
          (await readAs(page, "alex", "alex/consents/y1-used")).status,
          (await readAs(page, "alex", "alex/consents/y1-expired")).status,
        ),
      { timeout: 30_000 },
    )
    .toBe(200);
});

test("the access log opened first says nothing has happened, and where to start", async ({
  page,
}) => {
  // It used to list seven zeros.
  await page.goto("/wallet/kyc/ledger");
  await expect(page.getByText("Nothing has happened yet.")).toBeVisible({ timeout: 90_000 });
  await expect(page.locator(".kyc-totals")).toHaveCount(0);
  await page.getByRole("link", { name: "Start Alex's story from the beginning" }).click();
  await expect(page).toHaveURL(/\/bank\/kyc\?.*step=attestation/);
  await expect(page.getByRole("button", { name: "Get signed statement" })).toBeEnabled({
    timeout: 60_000,
  });
});

test("the page's own buttons keep the step card up, for a visitor who never presses Next", async ({
  page,
}) => {
  await startTour(page);
  await act(page, "attestation");
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await actThroughWallet(page, "card-consent");
  // Back from the wallet the card is still on the step just done. Pressing the page's own button
  // before Next used to leave step 3 undone for good: its card offered "Do it for me" beside an
  // accepted identity, and the end card said that steps had been skipped.
  await onStep(page, "card-consent");
  await page.getByRole("button", { name: "Check identity" }).click();
  await stepDone(page, "card-verify");
  await onStep(page, "card-verify");
  await expect(page.locator(".gates li.pass")).toHaveCount(4, { timeout: 60_000 });
  await page.getByRole("button", { name: "Ask again" }).click();
  await stepDone(page, "used-up");
  await onStep(page, "used-up");
});
