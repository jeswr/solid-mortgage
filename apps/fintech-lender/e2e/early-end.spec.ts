// AUTHORED-BY Claude Opus 5.6
/**
 * What a visitor can do in the lending demo that the tour does not: end Finchly's access before the
 * loan is repaid, and arrive by a link when the permissions have long run out.
 */
import { expect, type Page, test } from "@playwright/test";
import { longDate } from "../../../content/small-dollar-lending/facts.ts";
import {
  expectAccessible,
  expectNoSideScroll,
  OUTSIDE_LENS,
  readAs,
} from "../../../test-support/e2e.ts";
import { act, gotoStep, onStep, startTour } from "./demo.ts";

test.setTimeout(480_000);

/** Bring the loan to its payout: the earlier steps done from the step card, the last one here. */
async function paidOut(page: Page): Promise<void> {
  await startTour(page);
  await gotoStep(page, "payout", "/payout/status");
  const card = page.locator("solid-lens");
  await card.getByRole("button", { name: "Do them for me" }).click();
  // The page comes back once they are done.
  await expect(card.getByText(/^Done for you: \d+ earlier steps\./)).toBeVisible({
    timeout: 180_000,
  });
  await onStep(page, "payout");
  await expect(page.locator('[data-tour="payout-authorise"]')).toBeEnabled({ timeout: 60_000 });
  await act(page, "payout");
}

// The payments used to stop at "Refused by Maya's data vault", with 0 of 26 paid.
test("Maya ends Finchly's access before repaying: the payments still complete, and the tour goes on", async ({
  page,
}) => {
  await paidOut(page);
  await page.goto("/wallet/lending/sharing");
  await page.getByRole("button", { name: "Withdraw Finchly's access" }).click();
  await expect(page.getByTestId("sd-withdrawn")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("sd-ended-early")).toHaveCount(0);

  await gotoStep(page, "repayments", "/fintech-lender/servicing");
  await act(page, "repayments");
  await expect(page.getByTestId("fintech-paid-not-added")).toHaveText(
    "Loan paid in full. Finchly could not add the repayment record, because you ended its access.",
  );
  await expect(page.locator(".schedule > .met")).toHaveCount(26);
  await expect(page.getByTestId("fintech-repayment")).toContainText("Reported to Quillon.");
  await expect(page.getByTestId("fintech-repayment")).not.toContainText("Yours to show.");
  await expect(page.getByText("Refused by")).toHaveCount(0);
  expect((await readAs(page, "maya", "maya/credentials/repayment-history")).status).toBe(404);
  await expectAccessible(page, OUTSIDE_LENS);

  // The last step has nothing to withdraw: Maya lets Finchly try, and it is refused.
  await gotoStep(page, "revoke", "/wallet/lending/sharing");
  await expect(page.getByTestId("sd-ended-early")).toContainText("before the loan was repaid", {
    timeout: 60_000,
  });
  await act(page, "revoke");
  await expect(page.getByTestId("sd-tried")).toContainText("Refused by your data vault.");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

// The 30-day permission used to read "Closed on" the last day of the loan, a year later.
test("a link to the last step dates each permission's end the day it ran out", async ({ page }) => {
  await paidOut(page);
  // The wallet opens a year on, with nothing having ended the permissions in between.
  await page.goto("/wallet/lending/sharing?tour=small-dollar-lending&step=revoke");
  await expect(page.getByTestId("sd-grant-l1")).toContainText(`Closed on ${longDate(31)}.`, {
    timeout: 60_000,
  });
  await expect(page.getByTestId("sd-grant-s1")).toContainText(`Closed on ${longDate(8)}.`);
});
