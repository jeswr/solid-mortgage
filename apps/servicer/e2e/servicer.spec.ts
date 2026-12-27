// AUTHORED-BY Claude Opus 5.5
/**
 * Marigold against the real pods: the built site, the real service worker, the real wasm
 * server. Every test gets a fresh browser context, so fresh pods. The wallet's Approve (lane
 * A1's screen) is stood in for by the harness calling the same `approveRequest` as Alex.
 */
import { ACCOUNTS, DAY, LOAN } from "@mortgage/content/mortgage/facts";
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, type Page, test } from "@playwright/test";
import { catchUp, expectAccessible, OUTSIDE_LENS } from "../../../test-support/e2e.ts";
import { pauseMortgageWrite } from "../../../test-support/mortgage-write.ts";
import { usd } from "../src/view.ts";
import { injectHarness, noHorizontalScroll, podsReady, readAs, runUntil } from "./pods.ts";

const ROUTES = ["./", "./connect", "./account", "./escrow", "./insurance", "./no-such-page"];

test.setTimeout(240_000);

/** Run the journey to step 21, connect through the hand-off, and come back approved. */
async function connectThroughTheWallet(page: Page, interrupt = false): Promise<void> {
  await page.goto("./connect");
  await podsReady(page);
  await injectHarness(page);
  await runUntil(page, "connect-servicer");
  await page.reload();

  // The wallet is lane A1's app and is not in this branch's build: stand in for its page.
  await page.route("**/wallet/**", (route) =>
    route.fulfill({ body: "<!doctype html><title>Wallet</title>", contentType: "text/html" }),
  );
  const connect = page.getByRole("button", { name: "Connect with Cairn" });
  await expect(connect).toBeEnabled({ timeout: 20_000 });
  await connect.click();

  // The hand-off carries the request and the return address, nothing else.
  await page.waitForURL(/\/wallet\/requests\?/);
  await page.unroute("**/wallet/**");
  const handoff = new URL(page.url());
  expect([...handoff.searchParams.keys()].sort()).toEqual(["request", "return"]);
  const request = handoff.searchParams.get("request") ?? "";
  expect(new URL(request).pathname).toMatch(/^\/pods\/alex\/inbox\/request-g8/);
  const back = handoff.searchParams.get("return") ?? "";
  expect(back).toBe("/servicer/connect?from=wallet");

  // Alex approves in the wallet.
  await page.goto("./");
  await injectHarness(page);
  const code = await page.evaluate(
    ([url, day]) => window.__harness?.approve(url as string, day as number),
    [request, DAY.servicingTransfer] as const,
  );
  expect(code).toBe("G8");

  // Back at Marigold, the Connect screen finishes setting up the account.
  const write = interrupt
    ? await pauseMortgageWrite(page, "/pods/alex/mortgage/servicing/escrow-statement", true)
    : undefined;
  await page.goto(back);
  if (write) {
    await write.paused();
    await injectHarness(page);
    expect((await readAs(page, "alex", "mortgage/servicing/transfer-notice")).status).toBe(200);
    expect((await readAs(page, "alex", "mortgage/servicing/escrow-statement")).status).toBe(404);
    await expect(page.getByText("Connected.")).toHaveCount(0);
    await page.reload();
  }
  await expect(page.getByText("Connected.")).toBeVisible({ timeout: 60_000 });
  await injectHarness(page);
  // Both documents must be available before Marigold invites Alex to leave Connect.
  expect((await readAs(page, "alex", "mortgage/servicing/escrow-statement")).status).toBe(200);
  await expect
    .poll(async () => (await readAs(page, "alex", "mortgage/servicing/escrow-statement")).status, {
      timeout: 30_000,
    })
    .toBe(200);
}

test("Connect finishes an interrupted escrow statement after reload", async ({ page }) => {
  await connectThroughTheWallet(page, true);
});

test("every route has the trust banner, noindex and its own metadata", async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
    await expect(
      page.getByText("Marigold Loan Servicing is a fictional organization."),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#E9A100");
    await expect(page).toHaveTitle(/Marigold Loan Servicing/);
  }
});

test("step 21: Connect asks, the wallet approves, Marigold delivers and reads under G8", async ({
  page,
}) => {
  await connectThroughTheWallet(page);

  // What Marigold wrote is in Alex's pod, read back as Alex.
  const notice = await readAs(page, "alex", "mortgage/servicing/transfer-notice");
  expect(notice.status).toBe(200);
  expect(notice.body).toContain("Marigold Loan Servicing");
  expect((await readAs(page, "alex", "mortgage/servicing/escrow-statement")).status).toBe(200);
  const mandateStatus = async () => (await readAs(page, "alex", "banking/payment-mandate")).status;
  expect(await mandateStatus()).toBe(404);
  await page.reload();
  await page.getByRole("link", { name: "Go to your account" }).click();
  await expect(page.getByText("Autopay is off", { exact: true })).toBeVisible();
  await expect(page.getByText(usd(LOAN.estimatedTotalMonthlyPaymentUsd))).toBeVisible();
  const manage = page.getByRole("link", { name: "Manage autopay in Cairn" });
  await manage.click();
  const payments = page.getByRole("region", { name: "Autopay with Marigold" });
  await expect(payments).toContainText(ACCOUNTS[0].accountLast4);
  await expect(payments).toContainText(usd(LOAN.estimatedTotalMonthlyPaymentUsd));
  await payments.getByRole("button", { name: "Pay manually" }).click();
  await page.reload();
  await injectHarness(page);
  expect(await mandateStatus()).toBe(404);
  await payments.getByRole("button", { name: "Yes, turn on autopay" }).click();
  await expect(payments.getByRole("button", { name: "Cancel autopay" })).toBeVisible();
  expect((await readAs(page, "alex", "banking/payment-mandate")).status).toBe(200);
  expect((await readAs(page, "alex", "consents/g8-given")).status).toBe(200);

  // The portal shows what it reads from the pod.
  await page.goto("./");
  await expect(
    page.getByRole("heading", { name: "Welcome: notice of servicing transfer" }),
  ).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Late-fee protection until")).toBeVisible();
  await expect(page.getByRole("article")).toContainText(/Juniper receives/i);
  await expect(page.getByRole("article")).toContainText(/inclusive/i);
  await expectAccessible(page, OUTSIDE_LENS);

  await page.goto("./account");
  await expect(page.getByText(usd(LOAN.estimatedTotalMonthlyPaymentUsd))).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText(/•••• \d{4}/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where we reach you" })).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await manage.click();
  await payments.getByRole("button", { name: "Cancel autopay" }).click();
  await expect(payments.getByText("Autopay is off", { exact: true })).toBeVisible();
  await page.goto("./connect");
  await expect(page.getByText("Connected.")).toBeVisible();
  await injectHarness(page);
  expect(await mandateStatus()).toBe(404);
  expect((await readAs(page, "alex", "profile/contact", "servicer")).status).toBe(200);
  await page.goto("./account");
  await expect(page.getByText("Autopay is off", { exact: true })).toBeVisible();
  await expect(page.getByText(/•••• \d{4}/)).toHaveCount(0);

  await page.goto("./escrow");
  await expect(page.getByRole("rowheader", { name: "Property taxes" })).toBeVisible({
    timeout: 20_000,
  });
  // The balance that moved is money in the account, not another yearly bill.
  await expect(page.locator("main")).toContainText("Balance transferred from Juniper: $1,020.00");
  await expect(page.getByRole("rowheader", { name: "Homeowner's insurance" })).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);

  await page.goto("./insurance");
  await expect(page.getByRole("heading", { name: "Policy WM-HO-558120" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Signed by Wrenfield Mutual")).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await page.setViewportSize({ height: 844, width: 390 });
  for (const route of ["./", "./account", "./escrow", "./insurance"]) {
    await page.goto(route);
    await expect(page.locator(".panel").first()).toBeVisible({ timeout: 20_000 });
    await noHorizontalScroll(page);
  }

  // Alex can still cancel after ending data sharing, even on a return visit.
  await page.goto("./account");
  await manage.click();
  await payments.getByRole("button", { name: "Yes, turn on autopay" }).click();
  await expect(payments.getByText("Autopay is on", { exact: true })).toBeVisible();
  await injectHarness(page);
  expect((await readAs(page, "alex", "banking/payment-mandate", "servicer")).status).toBe(200);
  await page
    .getByRole("article", { name: /Marigold/ })
    .getByRole("button", { name: "Revoke" })
    .click();
  await expect(page.getByRole("status").filter({ hasText: /Access withdrawn/ })).toBeVisible();
  await page.reload();
  await payments.getByRole("button", { name: "Cancel autopay" }).click();
  await expect(payments).toHaveCount(0);
  await injectHarness(page);
  expect(await mandateStatus()).toBe(404);
  expect((await readAs(page, "alex", "profile/contact", "servicer")).status).toBe(403);

  // Restoring the original permission does not restore a canceled payment instruction.
  await page
    .getByRole("article", { name: /Marigold/ })
    .getByRole("button", { name: "Review sharing again" })
    .click();
  const review = page.getByRole("region", { name: "Review sharing again" });
  await expect(review).toContainText("Autopay is a separate choice");
  await review.getByRole("button", { name: "Yes, share again" }).click();
  await expect(payments.getByText("Autopay is off", { exact: true })).toBeVisible();
  await expect
    .poll(async () => (await readAs(page, "alex", "profile/contact", "servicer")).status)
    .toBe(200);
  expect(await mandateStatus()).toBe(404);
  await page.goto("./account");
  await expect(page.getByRole("heading", { name: "Where we reach you" })).toBeVisible();
  await expect(page.getByText("Autopay is off", { exact: true })).toBeVisible();
});

test("Marigold asked for three things: reading income is refused", async ({ page }) => {
  await connectThroughTheWallet(page);
  await page.getByRole("button", { name: "Read income as Marigold" }).click();
  await expect(page.getByText("Alex's data vault refused this read (403)")).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
});

test("axe passes on every route and nothing scrolls sideways at 390 px", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
    await expectAccessible(page, OUTSIDE_LENS);
    await noHorizontalScroll(page);
  }
});

test("the self-hosted font loads from the app's own origin", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(request.url());
  });
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.length).toBeGreaterThan(0);
  for (const url of fonts) expect(new URL(url).pathname).toMatch(/^\/servicer\/assets\//);
});

// Opened outside the tour, Marigold had nothing to connect and nothing said how to get there.
test("free play: a loan that has not moved yet offers to run the earlier steps", async ({
  page,
}) => {
  await page.goto("./");
  await podsReady(page);
  await expect(page.getByRole("main")).not.toContainText("now serviced by Marigold");
  await expect(page.getByRole("main")).toContainText("Juniper");
  await expect(page.getByRole("main")).toContainText(/optional/i);
  await page.goto("./connect");
  const connect = page.getByRole("button", { name: "Connect with Cairn" });
  await expect(connect).toBeDisabled();
  await expectAccessible(page, OUTSIDE_LENS);
  await catchUp(page);
  await expect(connect).toBeEnabled({ timeout: 20_000 });
});

test("an open account recovers both reads when Alex restores Marigold", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await podsReady(page);
  await injectHarness(page);
  await runUntil(page, "revoke-juniper");
  const wallet = await context.newPage();
  await wallet.goto(appUrl("wallet", "sharing"));
  const payment = wallet.getByRole("region", { name: "Autopay with Marigold" });
  await payment.getByRole("button", { name: "Yes, turn on autopay" }).click();
  await expect(payment.getByText("Autopay is on", { exact: true })).toBeVisible();
  await page.goto("./account");
  const contact = page.getByRole("heading", { name: "Where we reach you" });
  const account = page.getByText(/•••• \d{4}/);
  await expect(contact).toBeVisible();
  await expect(account).toBeVisible();
  const card = wallet.getByRole("article", { name: /Marigold/ });
  await card.getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByRole("heading", { name: /not connected/ })).toBeVisible();
  await card.getByRole("button", { name: "Review sharing again" }).click();
  await wallet.getByRole("button", { name: "Yes, share again" }).click();
  await expect(wallet.getByText(/Sharing restored for Marigold/)).toBeVisible();
  await injectHarness(page);
  for (const path of ["profile/contact", "banking/payment-mandate"]) {
    expect((await readAs(page, "alex", path, "servicer")).status).toBe(200);
  }
  await expect(contact).toBeVisible();
  await expect(account).toBeVisible();
  await expect(page.locator("main")).not.toContainText("403");
});
