// AUTHORED-BY Claude Opus 5.5
/**
 * The whole business KYB tour on the built site (flows.md section 3), step by step through the
 * tour engine, across the wallet (Northwind), Halyard LEI Services, Alder Bank and Brackenridge
 * Bank: every interactive step by its own tour button, the proof made live in the browser, each
 * step's page checked for accessibility and phone width, and each step's effect read back from
 * the pods. Read-backs are made as Northwind or as the organisation in its own pod, so the test's
 * own reads do not add organisation reads of Northwind's credentials to the ledger.
 */

import { DAY } from "@mortgage/content/business-kyb/facts";
import { expect, type Page, test } from "@playwright/test";
import { dateOfDay } from "../../../test-support/dates.ts";
import {
  expectAccessible,
  expectNoSideScroll,
  OUTSIDE_LENS,
  readAs,
} from "../../../test-support/e2e.ts";
import { keepToOrigin } from "../../../test-support/origin-guard.ts";
import { act, gotoStep, startTour, stepDone } from "./demo.ts";

test.setTimeout(900_000);

async function checkPage(page: Page): Promise<void> {
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
}

const card = (who: string) => `/pods/${who}/profile/card#me`;

test("the business KYB tour, all twelve steps, with the pods read back", async ({
  baseURL,
  context,
  page,
}) => {
  // Nothing may leave the site, Aztec's CRS hosts included: the prover loads the site's pinned CRS.
  const guard = await keepToOrigin(context, new URL(baseURL as string).origin);
  // 1. Northwind's pod, empty.
  await startTour(page);
  await expect(page.getByTestId("kyb-asked").getByText("Nothing signed yet")).toHaveCount(3, {
    timeout: 90_000,
  });
  await stepDone(page, "vault");
  await checkPage(page);
  expect((await readAs(page, "northwind", "northwind/credentials/")).status).toBe(200);

  // 2 to 4. The register issues three credentials and the anchors.
  await gotoStep(page, "org-identity", "/registry/entity");
  await checkPage(page);
  await act(page, "org-identity");
  await gotoStep(page, "officer", "/registry/officers");
  await act(page, "officer");
  await gotoStep(page, "ownership", "/registry/ownership");
  await checkPage(page);
  await act(page, "ownership");
  const v1 = await readAs(page, "northwind", "northwind/credentials/beneficial-ownership");
  expect(v1.body).toContain("4200");
  expect((await readAs(page, "northwind", "northwind/credentials/anchors/owner-2")).status).toBe(
    200,
  );

  // 5. Alder Bank's request; Northwind approves K1.
  await gotoStep(page, "onboarding-consent", "/wallet/kyb/requests");
  await expect(page.getByTestId("kyb-request-k1")).toBeVisible({ timeout: 60_000 });
  // The page promises "until the date shown", so the request must show a date.
  await expect(page.getByTestId("kyb-request-k1")).toContainText(
    `1 year, to ${dateOfDay(DAY.onboarding + 365)}`,
  );
  // The review is three years off, so the request says how the access keeps up with it.
  await expect(page.getByTestId("kyb-request-k1")).toContainText("renew once a year");
  await checkPage(page);
  await act(page, "onboarding-consent");
  expect((await readAs(page, "northwind", "northwind/policies/k1")).status).toBe(200);
  expect((await readAs(page, "northwind", "northwind/consents/k1-given")).status).toBe(200);
  const acl = (await readAs(page, "northwind", "northwind/credentials/beneficial-ownership.acl"))
    .body;
  expect(acl).toContain(card("bank"));
  expect(acl).not.toContain(card("business-lender"));

  // 6. Due diligence at Alder Bank.
  await gotoStep(page, "due-diligence", "/bank/kyb/due-diligence");
  await checkPage(page);
  await act(page, "due-diligence");
  await expect(page.getByTestId("bank-cdd-decision")).toHaveText(
    "Company and ownership checks passed",
    { timeout: 60_000 },
  );
  // Used to say "Account opened" while the owners' own identities were still to be verified.
  await expect(page.getByTestId("bank-cdd-waiting")).toContainText(
    "The account opens once Jordan's and Priya's own identities are verified",
  );
  await expect(page.getByText("Account opened")).toHaveCount(0);
  for (const name of ["org-identity", "officer-authorisation", "beneficial-ownership"]) {
    await expect(page.getByTestId(`bank-check-${name}`)).toContainText("Verified");
  }
  // The analyst sees all four owners, who must be identified, the screening and the rating.
  await expect(page.locator("[data-demo-signed-in]")).toContainText("Ruth Adeyemi");
  const owners = page.getByTestId("bank-owners");
  await expect(owners.getByRole("row", { name: /Priya Nandakumar/ })).toContainText("Yes");
  await expect(owners.getByRole("row", { name: /Marcus Webb/ })).toContainText("No: under 25%");
  await expect(page.getByTestId("bank-screening").locator("tbody tr")).toHaveCount(3);
  await expect(page.getByTestId("bank-screening")).not.toContainText("Marcus Webb");
  await expect(page.getByTestId("bank-risk-rating")).toContainText("Low risk");
  await checkPage(page);
  const cdd = await readAs(page, "bank", "bank/kyb/cdd/northwind");
  expect(cdd.status).toBe(200);
  expect(cdd.body).toContain("Priya Nandakumar");
  expect(cdd.body).not.toContain("Marcus Webb");

  // 7. The proof, made live in this browser on the cross-origin isolated page.
  await gotoStep(page, "proof", "/wallet/prove/kyb");
  expect(await page.evaluate(() => globalThis.crossOriginIsolated)).toBe(true);
  await expect(page.locator('[data-tour="wallet-kyb-prove"]')).toBeEnabled({ timeout: 90_000 });
  await checkPage(page);
  await act(page, "proof");
  const live = page.getByTestId("kyb-proved-live");
  await expect(live).toContainText(/Proved live in this browser in [\d.]+ s/, { timeout: 60_000 });
  const ms = Number(await live.getAttribute("data-ms"));
  expect(ms).toBeGreaterThan(0);
  console.log(`business KYB: proved live in the browser in ${ms} ms`);
  await expect(page.getByTestId("kyb-pre-decision")).toContainText(
    "Jordan Blake and Priya Nandakumar",
  );
  const pre = await readAs(page, "business-lender", "business-lender/kyb/pre-decisions/northwind");
  expect(pre.body).toContain("Pre-decision: proceed");
  expect(pre.body).not.toContain("Marcus Webb");
  // Checked once Brackenridge has decided, so its verification of the proof is covered as well as
  // the proving: neither loaded anything from off the site, and the site's G1 file was used.
  expect(guard.cdn).toEqual([]);
  expect(guard.outside).toEqual([]);
  expect(guard.crs.some((path) => path.startsWith("/crs/bn254-g1-"))).toBe(true);
  // The challenge was single-use: it is gone.
  expect(
    (await readAs(page, "business-lender", "business-lender/kyb/challenges/northwind")).status,
  ).toBe(404);

  // 8. K2: Brackenridge reads the credentials for its deal sheet.
  await gotoStep(page, "disclosed-grant", "/wallet/kyb/requests");
  await expect(page.getByTestId("kyb-request-k2")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("kyb-request-k2")).toContainText(
    `90 days, to ${dateOfDay(DAY.credit + 90)}`,
  );
  await expect(page.getByTestId("kyb-request-k2")).toContainText(
    "it needs the signed ownership record itself on its credit file",
  );
  await checkPage(page);
  await act(page, "disclosed-grant");
  expect((await readAs(page, "northwind", "northwind/policies/k2")).status).toBe(200);
  // The step completes on the desk's read; the deal sheet's record is written just after.
  await expect
    .poll(
      async () =>
        (await readAs(page, "business-lender", "business-lender/kyb/deals/northwind-ownership"))
          .status,
      { timeout: 60_000 },
    )
    .toBe(200);
  await expect(
    page.getByRole("status").filter({ hasText: "Brackenridge Bank can now read three records" }),
  ).toBeVisible();

  // 9. The sale at the register.
  await gotoStep(page, "ownership-change", "/registry/ownership");
  await act(page, "ownership-change");
  const v2 = await readAs(page, "northwind", "northwind/credentials/beneficial-ownership");
  expect(v2.body).toContain("3000");

  // 10. Brackenridge's deal page: its desk and Alder's monitoring read the re-issue.
  await gotoStep(page, "both-banks", "/business-lender/deal");
  await stepDone(page, "both-banks");
  await expect(page.getByTestId("lender-owners")).toContainText("30%", { timeout: 60_000 });
  const dana = page.getByTestId("lender-owners").getByRole("row", { name: /Dana Reyes/ });
  await expect(dana).toContainText("12%");
  await expect(dana).toContainText("Yes");
  await expect(page.getByTestId("lender-review")).toContainText("Dana Reyes now holds 30%");
  await expect(page.getByTestId("lender-covenants")).toContainText("now with Dana Reyes");
  await expect(page.getByText(/replacing the record of/)).toBeVisible();
  // The same change at the other bank, read into its own file.
  await expect(page.getByTestId("alder-review")).toContainText(
    "New owner at 25% or more: Dana Reyes, now 30%",
  );
  // Beside the owners, not under them: the step is about both banks, so both show without a scroll.
  const [owners10, alder10] = await Promise.all([
    page.getByTestId("lender-owners").boundingBox(),
    page.getByTestId("alder-review").boundingBox(),
  ]);
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    expect(alder10?.y).toBeLessThan(owners10?.y ?? 0);
  }
  expect((await readAs(page, "bank", "bank/kyb/reviews/northwind-ownership")).status).toBe(200);
  await expect(page.getByTestId("lender-covenants")).toContainText("Met");
  await checkPage(page);

  // 11. Northwind drops the credit line: K2 withdrawn, Brackenridge's next read refused.
  await gotoStep(page, "revoke", "/wallet/kyb/sharing");
  await checkPage(page);
  await act(page, "revoke");
  await expect(page.getByTestId("kyb-withdrawn")).toContainText("refused by the vault");
  // The date the other request promised is the one the vault holds.
  await expect(page.getByTestId("kyb-grant-k1")).toContainText(
    `ends ${dateOfDay(DAY.onboarding + 365)}`,
  );
  expect(
    (await readAs(page, "business-lender", "northwind/credentials/beneficial-ownership")).status,
  ).toBe(403);
  expect((await readAs(page, "northwind", "northwind/consents/k2-withdrawn")).status).toBe(200);
  const after = (await readAs(page, "northwind", "northwind/credentials/beneficial-ownership.acl"))
    .body;
  expect(after).toContain(card("bank"));
  expect(after).not.toContain(card("business-lender"));
  // Alder keeps its own record.
  expect((await readAs(page, "bank", "bank/kyb/cdd/northwind")).status).toBe(200);

  // 12. Alder's examiner view: its own entries, and the one duty this demo does not show.
  await gotoStep(page, "examiner", "/bank/kyb/examiner");
  await expect(page.locator("[data-demo-signed-in]")).toContainText("Ruth Adeyemi");
  const obligations = page.locator("journey-ledger .obligation");
  await expect(obligations).toHaveCount(6, { timeout: 60_000 });
  for (const id of [
    "identify-customer",
    "ownership-prong",
    "control-prong",
    "monitoring",
    "retention",
  ]) {
    await expect(
      page.locator(`journey-ledger .obligation[data-obligation="${id}"]`),
    ).toHaveAttribute("data-met", "true");
  }
  await expect(
    page.locator('journey-ledger .obligation[data-obligation="verify-people"]'),
  ).toHaveAttribute("data-met", "false");
  // One bank's examiner sees nothing of the other bank.
  await expect(page.locator('[data-tour="kyb-journey-ledger"]')).not.toContainText("Brackenridge");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  // Brackenridge's deal page afterwards: when its access ended, and the ownership it keeps. It used
  // to say Northwind "has not let Brackenridge read its records", though it had read all three.
  await page.goto("/business-lender/deal?tour=off");
  await expect(page.getByTestId("lender-ended")).toContainText(
    `Northwind withdrew our access on ${dateOfDay(DAY.sale)}`,
    { timeout: 60_000 },
  );
  await expect(page.getByTestId("lender-ended")).toContainText(
    "We keep the signed ownership details we relied on",
  );
  await expect(page.getByTestId("lender-owners")).toContainText("Dana Reyes");
  await expect(page.getByTestId("lender-refused")).toHaveCount(0);
  await checkPage(page);
  // And nothing left the site in the rest of the tour either.
  expect(guard.cdn).toEqual([]);
  expect(guard.outside).toEqual([]);
});

// The proof cannot be made for the visitor. The page then said "No answer yet" and "Answered" at
// once, and "No one new" above a table with a new owner (content/test/business-kyb/deal-desk.test.ts).
test("a link to step 10, with the earlier steps done for the visitor, tells one story", async ({
  page,
}) => {
  await page.goto("/business-lender/deal?tour=business-kyb&step=both-banks");
  const card = page.locator("solid-lens");
  await card.getByRole("button", { name: "Do them for me" }).click({ timeout: 90_000 });
  await expect(card.getByText(/^Done for you/)).toBeVisible({ timeout: 120_000 });

  await expect(page.getByTestId("lender-review")).toContainText("Dana Reyes now holds 30%", {
    timeout: 60_000,
  });
  const dana = page.getByTestId("lender-owners").getByRole("row", { name: /Dana Reyes/ });
  await expect(dana).toContainText("12%");
  await expect(page.getByTestId("alder-review")).toContainText("Dana Reyes, now 30%");
  const unnamed = page.getByTestId("lender-covenants").getByRole("row", { name: /No unnamed/ });
  await expect(unnamed).toContainText("Met by the record itself");
  await expect(page.getByText("Northwind did not answer our question")).toBeVisible();
  await expect(page.getByText(/No answer yet|Answered/)).toHaveCount(0);
  await checkPage(page);

  // Nor does the wallet say that a proof nobody made was sent.
  await gotoStep(page, "proof", "/wallet/prove/kyb");
  await expect(page.getByTestId("kyb-overtaken")).toContainText("No longer needed", {
    timeout: 60_000,
  });
  await expect(page.getByText(/Proved and sent|has the proof/)).toHaveCount(0);

  // Both accesses withdrawn: each bank keeps what it has on file, and no more is claimed.
  await page.goto("/wallet/kyb/sharing?tour=off");
  await page.getByRole("button", { name: "Withdraw Brackenridge" }).click({ timeout: 60_000 });
  const withdrawn = page.getByTestId("kyb-withdrawn");
  await expect(withdrawn).toContainText("keeps the signed ownership details", { timeout: 60_000 });
  await page.getByRole("button", { name: "Withdraw Alder" }).click();
  await expect(withdrawn).toContainText("keeps its own due diligence record", { timeout: 60_000 });
  await page.goto("/business-lender/deal?tour=off");
  await expect(page.getByTestId("lender-ended")).toContainText("signed ownership details", {
    timeout: 60_000,
  });
  await expect(page.getByText("No answer yet")).toHaveCount(0);
});

test("Northwind can decline a bank's request: nothing is shared, and the bank can ask again", async ({
  page,
}) => {
  await startTour(page);
  await page.goto("/wallet/kyb/requests?tour=off");
  const request = page.getByTestId("kyb-request-k1");
  await expect(request).toBeVisible({ timeout: 60_000 });
  await request.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByTestId("wallet-declined")).toContainText("Nothing was shared with Alder", {
    timeout: 60_000,
  });
  await expect(request).toHaveCount(0);
  expect((await readAs(page, "northwind", "northwind/policies/k1")).status).toBe(404);
  await checkPage(page);
  await page.reload();
  await expect(page.getByTestId("wallet-declined")).toContainText("Nothing was shared with Alder");
  await expect(request).toHaveCount(0);
  await expect(page.getByText("No request is waiting.")).toHaveCount(0);
  await page.getByRole("button", { name: "Let it ask again" }).click();
  await expect(request).toBeVisible({ timeout: 60_000 });
});

test("letting a bank ask again does not let catch-up approve for Northwind", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/wallet/kyb/requests?tour=business-kyb&step=onboarding-consent");
  const lens = page.locator("solid-lens");
  const earlier = lens.getByRole("button", { name: "Do them for me" });
  await earlier.click();
  await expect(earlier).toHaveCount(0, { timeout: 60_000 });
  const request = page.getByTestId("kyb-request-k1");
  await request.getByRole("button", { name: "Decline" }).click();
  await page.getByRole("button", { name: "Let it ask again" }).click();
  await expect(request).toBeVisible();
  await page.goto("/bank/kyb/due-diligence?tour=business-kyb&step=due-diligence");
  await earlier.click();
  await expect(page.getByTestId("wallet-declined")).toContainText("Nothing was shared with Alder");
  await expect(lens).toHaveAttribute("ended", "");
  await expect(request).toHaveCount(0);
  expect((await readAs(page, "northwind", "northwind/policies/k1")).status).toBe(404);
  await page.getByRole("button", { name: "Let it ask again" }).click();
  await request.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Alder Bank can now read three records")).toBeVisible();
  expect((await readAs(page, "northwind", "northwind/policies/k1")).status).toBe(200);
});

test("before Northwind grants K1, Alder Bank's due diligence is refused by the pod", async ({
  page,
}) => {
  await startTour(page);
  await page.goto("/bank/kyb/due-diligence?tour=off");
  // The bank's pages re-render once the pods are up; press after that.
  await expect(page.getByRole("status").filter({ hasText: "Connecting" })).toHaveCount(0, {
    timeout: 60_000,
  });
  await page.getByRole("button", { name: "Run due diligence" }).click();
  await expect(page.getByRole("alert")).toContainText("Refused by the vault", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("bank-cdd-record")).toHaveCount(0);
  expect((await readAs(page, "bank", "bank/kyb/cdd/northwind")).status).toBe(404);
  await checkPage(page);
});
