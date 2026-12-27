// AUTHORED-BY Claude Opus 5.5
import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSideScroll,
  expectTrustSurfaces,
  OUTSIDE_LENS,
  open,
  readAs,
} from "../../../test-support/e2e.ts";
import { act, actThroughWallet, gotoStep, PENNANT, STATEMENT, startTour } from "./demo.ts";

test("a person's click: the wallet's Requests screen sends Y1 to the one-time screen, not Approve", async ({
  page,
}) => {
  test.setTimeout(300_000);
  // Step 1 by its tour button, then the tour is left: Alex clicks for themselves.
  await startTour(page);
  await act(page, "attestation");
  await open(page, "/card-issuer/apply?tour=off");
  await page.locator('[data-tour="card-use-verified-identity"]').click();
  await page.waitForURL((url) => url.pathname === "/wallet/kyc/consent", { timeout: 60_000 });
  // A person's click is not approved for them.
  await expect(page.locator('[data-tour="wallet-kyc-approve"]')).toBeEnabled({ timeout: 60_000 });
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(404);

  // The general Requests screen lists Y1 but offers no Approve for it. The borrower's screens
  // show no grant codes, so the card is found by who is asking.
  await page.goto("/wallet/requests?tour=off");
  const card = page.locator("article.consent").filter({ hasText: "Pennant" });
  await expect(card).toBeVisible({ timeout: 60_000 });
  await expect(card.getByRole("button", { name: "Approve" })).toHaveCount(0);
  const link = card.getByTestId("request-one-time");
  await expect(link).toHaveAttribute("href", /\/wallet\/kyc\/consent\?request=/);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);

  // Followed, it is the one-time screen; approving there registers the one-time grant.
  await link.click();
  await page.waitForURL((url) => url.pathname === "/wallet/kyc/consent", { timeout: 60_000 });
  await page.locator('[data-tour="wallet-kyc-approve"]').click();
  await expect(page.getByRole("status").filter({ hasText: "Shared once" })).toBeVisible({
    timeout: 60_000,
  });
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(200);
  expect((await readAs(page, "alex", `${STATEMENT}.acl`)).body).toContain(PENNANT);
  const pending = await page.evaluate(async () => {
    const response = await fetch("/pods/.runtime/one-time-grants", {
      headers: { "x-demo-agent": "alex" },
    });
    return { body: await response.text(), status: response.status };
  });
  expect(pending.status).toBe(200);
  expect(pending.body).toContain("kyc-attestation");
});

test("the offer page renders with the trust banner and its own metadata", async ({ page }) => {
  await open(page, "./");
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expectTrustSurfaces(page);
  await expect(page).toHaveTitle(/Pennant Card/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#B3122B");
  await expect(
    page.getByRole("heading", { level: 1, name: /Pennant Everyday Card/ }),
  ).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("not-found keeps the banner", async ({ page }) => {
  await open(page, "./no-such-page");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expectTrustSurfaces(page);
  await expectAccessible(page, OUTSIDE_LENS);
});

test("declined in the wallet: Pennant says so, and nothing is shared", async ({ page }) => {
  test.setTimeout(300_000);
  await startTour(page);
  await act(page, "attestation");
  await open(page, "/card-issuer/apply?tour=off");
  await page.locator('[data-tour="card-use-verified-identity"]').click();
  await page.waitForURL((url) => url.pathname === "/wallet/kyc/consent", { timeout: 60_000 });
  await page.getByRole("button", { name: "Decline" }).click();
  await page.waitForURL((url) => url.pathname === "/card-issuer/apply", { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "You declined in your wallet" })).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByTestId("card-approved")).toHaveCount(0);
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(404);
});

test("a person can approve in the wallet without a button for the page they just left", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startTour(page);
  await act(page, "attestation");
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await page.getByRole("button", { name: "Use verified identity" }).click();
  const approve = page.getByRole("button", { name: "Approve once" });
  await expect(approve).toBeEnabled();
  const lens = page.locator("solid-lens");
  await expect(lens).toBeAttached();
  await expect(lens.getByRole("button", { name: "Do it for me" })).toHaveCount(0);
  await expect(lens).not.toContainText("Use verified identity");
  await approve.click();
  await expect(page.getByTestId("card-approved")).toBeVisible({ timeout: 60_000 });
  await expect(lens.getByRole("button", { name: /^Next/ })).toBeVisible();
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(200);
  await page.reload();
  await expect(page.getByTestId("card-approved")).toContainText("One read");
});

test("a second wallet request after a refusal needs an explicit answer", async ({ page }) => {
  await startTour(page);
  await act(page, "attestation");
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await page.getByRole("button", { name: "Use verified identity" }).click();
  await page.getByRole("button", { name: "Decline" }).click();
  const declined = page.getByRole("heading", { name: "You declined in your wallet" });
  await expect(declined).toBeVisible();
  const lens = page.locator("solid-lens");
  await expect(lens).toHaveAttribute("ended", "");
  await expect(lens).toContainText("Alex kept the statement private");
  await expect(lens.getByRole("button", { name: "Do it for me" })).toHaveCount(0);
  await page.reload();
  await expect(declined).toBeVisible();
  await expect(lens).toHaveAttribute("ended", "");
  // A tour cursor asks again. The previous refusal still rules out automatic approval.
  const again = page.getByRole("button", { name: "Ask my wallet again" });
  await expect(again).toBeEnabled();
  await again.evaluate((el: HTMLElement) => el.click());
  const approve = page.getByRole("button", { name: "Approve once" });
  await expect(approve).toBeEnabled();
  expect(await page.getByText(/about to press Approve once/).count()).toBe(0);
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(declined).toBeVisible();
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(404);
  await again.click();
  await approve.click();
  await expect(page.getByTestId("card-approved")).toContainText("One read");
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(200);
  await expect(lens).not.toHaveAttribute("ended", "");
  await expect(lens.getByRole("button", { name: /^Next/ })).toBeVisible();
});

test("a fresh run from Welcome does not inherit Pennant's previous answer", async ({ page }) => {
  await startTour(page);
  await act(page, "attestation");
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await actThroughWallet(page, "card-consent");
  await expect(page.getByTestId("card-approved")).toBeVisible();
  await page.goto("/welcome/");
  await page
    .locator("#demo-reusable-kyc")
    .getByRole("link", { name: /^Try it yourself/ })
    .click();
  await page.waitForURL((url) => url.pathname === "/bank/kyc");
  await expect(page.getByRole("button", { name: "Get signed statement" })).toBeEnabled();
  expect((await readAs(page, "alex", "alex/policies/y1")).status).toBe(404);
  await act(page, "attestation");
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await expect(page.getByRole("button", { name: "Use verified identity" })).toBeEnabled();
  await expect(page.getByTestId("card-approved")).toHaveCount(0);
});

test("before Alex grants anything, the pod refuses Pennant's read", async ({ page }) => {
  await open(page, "./apply");
  // One main way in; the long form is there, folded away.
  await expect(page.getByRole("button", { name: "Use verified identity" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Your details" })).toBeHidden();
  await page.getByText("Or fill in the form and send photos of your ID").click();
  await expect(page.getByRole("group", { name: "Your details" })).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  await page.locator('[data-tour="card-check-identity"]').click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Your data vault refused Pennant.",
    { timeout: 60_000 },
  );
  // Nothing was checked, so Pennant keeps no record, and the form stays open.
  expect(
    (await readAs(page, "card-issuer", "card-issuer/applications/alex-identity-check")).status,
  ).toBe(404);
  await expect(page.getByTestId("card-prefilled")).toHaveCount(0);
  expect([401, 403]).toContain((await readAs(page, "card-issuer", STATEMENT)).status);
  await expectAccessible(page, OUTSIDE_LENS);
});

test("steps 2 to 5 from their tour buttons: one read under Y1, then a refusal", async ({
  page,
}) => {
  test.setTimeout(480_000);
  // Step 1 at Alder Bank, by its tour button.
  await startTour(page);
  await act(page, "attestation");
  expect((await readAs(page, "alex", STATEMENT)).status).toBe(200);

  // 2. Use verified identity: the request, the wallet's approval, and back to Pennant.
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  await actThroughWallet(page, "card-consent");
  const policy = await readAs(page, "alex", "alex/policies/y1");
  expect(policy.status).toBe(200);
  expect(policy.body).toContain("count");
  expect((await readAs(page, "alex", "alex/consents/y1-given")).status).toBe(200);
  expect((await readAs(page, "alex", `${STATEMENT}.acl`)).body).toContain(PENNANT);

  // 3. Check identity: one read, three checks, the form is filled in.
  await gotoStep(page, "card-verify", "/card-issuer/apply");
  await act(page, "card-verify");
  await expect(page.getByTestId("card-prefilled")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator(".gates li.pass")).toHaveCount(4);
  await expect(page.locator("[data-gate]")).toHaveCount(4);
  await expect(page.getByTestId("card-progress")).toContainText("Accepted");
  await expect(page.getByRole("group", { name: "Your details" })).toHaveCount(0);
  await expect(page.getByTestId("card-claims")).toContainText("14 Larch Lane");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  const record = await readAs(page, "card-issuer", "card-issuer/applications/alex-identity-check");
  expect(record.status).toBe(200);
  expect(record.body).toContain("/alex/credentials/kyc-attestation");
  // Pennant files the signed statement it relied on.
  const filed = await readAs(page, "card-issuer", "card-issuer/applications/alex-signed-statement");
  expect(filed.status).toBe(200);
  expect(filed.body).toContain("eddsa-rdfc-2022");
  // The runtime closed Y1 after that read: Pennant's rule is gone from the statement's ACL.
  await expect
    .poll(async () => (await readAs(page, "alex", `${STATEMENT}.acl`)).body, { timeout: 30_000 })
    .not.toContain(PENNANT);

  // The Lens names who closed it.
  await page.evaluate(() =>
    (window as unknown as { __demo?: { lens(view: string): unknown } }).__demo?.lens("step"),
  );
  await expect(
    page
      .locator("solid-lens")
      .getByText(/one-time grant, closed by Alex's wallet/)
      .first(),
  ).toBeAttached({ timeout: 30_000 });

  // 4. What Pennant did not see: a summary step on the same page.
  await gotoStep(page, "not-shared", "/card-issuer/apply");
  await expect(page.getByRole("heading", { name: "Identity file: Alex Rivera" })).toBeInViewport();

  // 5. Ask again: the pod refuses.
  await gotoStep(page, "used-up", "/card-issuer/apply");
  await act(page, "used-up");
  await expect(page.getByTestId("card-refresh-refused")).toContainText(
    "Alex allowed one read, and Pennant has used it",
  );
  await expectAccessible(page, OUTSIDE_LENS);
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);

  // Alex's wallet, the same day: the grant shows as used up, and the wallet records it.
  await page.goto("/wallet/kyc");
  await expect(page.getByTestId("wallet-kyc-sharing")).toHaveAttribute("data-state", "used", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("wallet-kyc-sharing")).toContainText(
    "Has read it once. Your wallet then closed its access.",
  );
  await expect
    .poll(async () => (await readAs(page, "alex", "alex/consents/y1-used")).status, {
      timeout: 30_000,
    })
    .toBe(200);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("the bank withdraws the statement: Pennant is told, holds the application, and can accept the new one", async ({
  page,
}) => {
  test.setTimeout(480_000);
  await startTour(page);
  await act(page, "attestation");
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await actThroughWallet(page, "card-consent");
  await gotoStep(page, "card-verify", "/card-issuer/apply");
  await act(page, "card-verify");
  await gotoStep(page, "reissue", "/bank/kyc");
  await act(page, "reissue");
  await expect
    .poll(
      async () =>
        (await readAs(page, "card-issuer", "card-issuer/applications/alex-identity-recheck"))
          .status,
      { timeout: 60_000 },
    )
    .toBe(200);

  // What Pennant learned, from the bank's own link: withdrawn, and the application on hold.
  await page.getByRole("link", { name: "See what Pennant does about it" }).click();
  await page.waitForURL((url) => url.pathname === "/card-issuer/apply");
  await expect(page.getByTestId("card-withdrawn")).toContainText("has withdrawn the statement", {
    timeout: 60_000,
  });
  await expect(page.locator('[data-gate="status"]')).toContainText("Withdrawn");
  await expect(page.locator(".gates li.pass")).toHaveCount(3);
  await expect(page.getByTestId("card-progress")).toContainText("On hold");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);

  // A new statement needs a new permission: Alex approves one more read, and it stands.
  await page.getByRole("button", { name: "Use the new statement" }).click();
  await page.waitForURL((url) => url.pathname === "/wallet/kyc/consent", { timeout: 60_000 });
  await page.locator('[data-tour="wallet-kyc-approve"]').click();
  await page.waitForURL((url) => url.pathname === "/card-issuer/apply", { timeout: 60_000 });
  // The person's own press leaves the same receipt, and the answer does not stay in the address.
  await expect(page.getByTestId("card-approved")).toContainText(
    "Your identity statement from Alder Bank",
    { timeout: 60_000 },
  );
  expect(new URL(page.url()).searchParams.has("answer")).toBe(false);
  await page.getByRole("button", { name: "Check identity" }).click();
  await expect(page.getByTestId("card-prefilled")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("card-withdrawn")).toHaveCount(0);
  await expect(page.getByTestId("card-record")).toContainText("Replacement government photo ID");
});

// Reported before Pennant had looked, the new statement was a day ahead of Pennant's check, which
// answered "credential not valid before …".
test("the ID cannot be lost before its day on the tour, and at any time off it", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await startTour(page);
  await act(page, "attestation");
  const report = page.getByRole("button", { name: "Report ID lost" });
  await expect(page.getByTestId("bank-kyc-statement")).toBeVisible();
  await expect(report).toHaveCount(0);

  // On the same page, the step that needs it offers it.
  await gotoStep(page, "reissue", "/bank/kyc");
  await expect(report).toBeVisible({ timeout: 60_000 });
  await gotoStep(page, "attestation", "/bank/kyc");
  await expect(report).toHaveCount(0);

  // Looking around: lost at once, then the application.
  await open(page, "/bank/kyc?tour=off");
  await report.click();
  await expect(page.getByTestId("bank-kyc-withdrawn")).toBeVisible({ timeout: 60_000 });
  // The page used to fail here once reloaded: it read the bank's list as on an earlier day.
  await page.reload();
  await expect(page.getByTestId("bank-kyc-withdrawn")).toBeVisible({ timeout: 60_000 });
  await open(page, "/card-issuer/apply?tour=off");
  await page.locator('[data-tour="card-use-verified-identity"]').click();
  await page.waitForURL((url) => url.pathname === "/wallet/kyc/consent", { timeout: 60_000 });
  await page.locator('[data-tour="wallet-kyc-approve"]').click();
  await page.waitForURL((url) => url.pathname === "/card-issuer/apply", { timeout: 60_000 });
  await page.getByRole("button", { name: "Check identity" }).click();
  await expect(page.getByTestId("card-prefilled")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-gate="status"]')).toContainText("Alder had not withdrawn it on");

  // Both of Alder's checks are counted, and both statements that it signed.
  await open(page, "/wallet/kyc/ledger?tour=off");
  await expect(page.locator('[data-metric="reusable-kyc.checks"]')).toHaveText("2 sets of checks", {
    timeout: 60_000,
  });
  await expect(page.locator('journey-ledger [data-total="credentials"]')).toHaveAttribute(
    "data-value",
    "2",
  );
});

test("Why we ask distinguishes Pennant's choice from the rule on verification timing", async ({
  page,
}) => {
  await open(page, "./apply?tour=off");
  const why = page.getByRole("main").locator("p").filter({ hasText: "Why we ask" });
  const text = await why.innerText();
  expect(text).toMatch(/collect.*before/i);
  expect(text).toMatch(/credit card.*third party.*before.*credit/i);
  expect(text).toMatch(/verif.*reasonable time after/i);
  expect(text).toMatch(/Pennant chooses.*before/i);
  await expect(why.getByRole("link", { name: /31 CFR 1020.220/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.ecfr\.gov\/current\/title-31\/.+section-1020\.220/,
  );
});
