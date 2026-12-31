// AUTHORED-BY Claude Opus 5.5
/**
 * Wrenfield against the real pods: the built site, the real service worker, the real wasm
 * server. Every test gets a fresh browser context, so fresh pods.
 */
import { DAY, INSURANCE } from "@mortgage/content/mortgage/facts";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { expect, type Page, test } from "@playwright/test";
import { catchUp, expectAccessible, OUTSIDE_LENS } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";
import { injectHarness, noHorizontalScroll, podsReady, readAs, runUntil } from "./pods.ts";

const ROUTES = ["./", "./property", "./quote", "./evidence", "./no-such-page"];

test("after binding, a reload can finish the lender check on the same evidence", async ({
  page,
}) => {
  await page.goto("./quote");
  await podsReady(page);
  await injectHarness(page);
  await runUntil(page, "bind-insurance");
  const bind = page.locator('[data-tour="insurer-bind"]');
  await expect(bind).toBeEnabled();
  const pointer = "loans/JHL-1001/pointers/evidence-of-insurance";
  await interruptWrite(page, bind, `/pods/lender/${pointer}`);
  await injectHarness(page);
  await expect(bind).toBeEnabled();
  await expect(bind).toHaveText(/resume.*check/i);
  expect((await readAs(page, "lender", pointer)).status).toBe(404);
  const original = await readAs(page, "alex", "insurance/evidence-of-insurance");
  expect(original.status).toBe(200);
  await bind.click();
  await bindSettled(page);
  await expect(bind).toBeDisabled();
  expect((await readAs(page, "lender", pointer)).status).toBe(200);
  expect((await readAs(page, "alex", "insurance/evidence-of-insurance")).body).toBe(original.body);
});

/**
 * "You are covered." shows as soon as the evidence is in Alex's pod (the screen reads the pod
 * log), but the bind goes on: Wrenfield records what it issued, then Juniper checks the evidence
 * at source and keeps its pointer. The button leaves "Binding…" only when all of that is done.
 */
async function bindSettled(page: Page): Promise<void> {
  const bind = page.locator('[data-tour="insurer-bind"]');
  await expect(bind).toHaveText("Coverage bound", { timeout: 60_000 });
  await expect(page.getByRole("alert").filter({ hasText: "Binding stopped" })).toHaveCount(0);
}

test("every route has the trust banner, noindex and its own metadata", async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
    await expect(page.getByText("Wrenfield Mutual is a fictional organization.")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#2F80ED");
    await expect(page).toHaveTitle(/Wrenfield Mutual/);
  }
});

test("step 15: Bind reads the property facts and writes the evidence into Alex's pod", async ({
  page,
}) => {
  await page.goto("./quote");
  await podsReady(page);
  await injectHarness(page);
  await runUntil(page, "bind-insurance");

  // Before binding, Wrenfield holds nothing and reads nothing.
  expect((await readAs(page, "alex", "insurance/evidence-of-insurance")).status).toBe(404);
  const bind = page.locator('[data-tour="insurer-bind"]');
  await expect(bind).toBeEnabled({ timeout: 20_000 });
  await bind.click();
  await expect(page.getByText("You are covered.")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    /starting on closing day, you are covered/i,
  );
  await bindSettled(page);

  // The evidence exists in Alex's pod, read back as Alex, the owner.
  const evidence = await readAs(page, "alex", "insurance/evidence-of-insurance");
  expect(evidence.status).toBe(200);
  expect(evidence.body).toContain("EvidenceOfInsuranceCredential");
  expect(evidence.body).toContain("WM-HO-558120");
  // The grant and consent record the wallet wrote, and Juniper's pointer to the evidence.
  expect((await readAs(page, "alex", "consents/g7-given")).status).toBe(200);
  expect(
    (await readAs(page, "lender", "loans/JHL-1001/pointers/evidence-of-insurance")).status,
  ).toBe(200);
  await expect(bind).toBeDisabled();

  // The property screen now shows facts read from the pod, each with its source.
  await page.goto("./property");
  await expect(page.getByText("1998")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Asphalt shingle")).toBeVisible();
  await expect(page.getByText("Appraised value")).toBeVisible();
  await expect(page.getByText("Alex's data vault · property record").first()).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
});

test("the evidence is write-only for Wrenfield: reading it back is refused", async ({ page }) => {
  await page.goto("./evidence");
  await podsReady(page);
  await expect(page.getByRole("main")).toContainText("No policy yet");
  await expect(page.getByRole("main")).not.toContainText(/covered/i);
  await injectHarness(page);
  await runUntil(page, "bind-insurance");
  await page.goto("./quote");
  await page.locator('[data-tour="insurer-bind"]').click({ timeout: 20_000 });
  await expect(page.getByText("You are covered.")).toBeVisible({ timeout: 60_000 });
  // Leaving the page now would end the bind before Wrenfield records what it issued.
  await bindSettled(page);

  await page.goto("./evidence");
  await expect(page.getByText("Fingerprint (SHA-256)")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Coverage starts", { exact: true })).toBeVisible();
  const calendar = createDemoCalendar();
  await expect(page.locator(".terms")).toContainText(calendar.date(DAY.closing));
  await expect(page.locator(".terms")).toContainText(calendar.date(DAY.insurance));
  await expect(page.locator(".terms")).toContainText(INSURANCE.mortgageeClause);
  await expect(page.locator(".terms")).not.toContainText(INSURANCE.mortgageeClauseAfterSale);
  await page.getByRole("button", { name: "Read the evidence as Wrenfield" }).click();
  await expect(page.getByText("Refused by Alex's data vault (403)")).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
});

test("Wrenfield sees the replacement it issued without reading Alex's copy", async ({
  page,
  context,
}) => {
  await page.goto("./evidence");
  await podsReady(page);
  const driver = await context.newPage();
  await driver.goto("./quote?tour=off");
  await podsReady(driver);
  await injectHarness(driver);
  await runUntil(driver, "connect-servicer");
  const terms = page.locator(".terms");
  await expect(terms).toContainText(INSURANCE.mortgageeClauseAfterSale);
  await expect(terms).toContainText(INSURANCE.mortgageeClause);
  const calendar = createDemoCalendar();
  await expect(terms).toContainText(calendar.date(DAY.transferNotice));
  await expect(terms).toContainText(calendar.date(DAY.closing));
  await expect(page.getByRole("main")).not.toContainText("written once");
  await page.reload();
  await expect(terms).toContainText(INSURANCE.mortgageeClauseAfterSale);
  await page.getByRole("button", { name: "Read the evidence as Wrenfield" }).click();
  await expect(page.getByText("Refused by Alex's data vault (403)")).toBeVisible();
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
  for (const url of fonts) expect(new URL(url).pathname).toMatch(/^\/insurer\/assets\//);
});

// Opened outside the tour, the quote could not be bound and nothing said how to get there.
test("free play: a quote with no appraisal yet offers to run the earlier steps", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.goto("./quote");
  const bind = page.locator('[data-tour="insurer-bind"]');
  await expect(bind).toBeDisabled();
  await expectAccessible(page, OUTSIDE_LENS);
  await catchUp(page);
  await expect(bind).toBeEnabled({ timeout: 20_000 });
  await bind.click();
  await bindSettled(page);
});
