// AUTHORED-BY Claude Opus 5.5
/**
 * Castellan's console against the real service-worker pods: step 10's source checks read each
 * credential where it lives and check it against its issuer's status list; after Alex withdraws
 * G4 the same reads come back refused. The harness plays every other app's beats.
 */
import { expect, type Page, test } from "@playwright/test";
import {
  beats,
  catchUp,
  expectAccessible,
  expectNoHorizontalScroll,
  expectTrustSurfaces,
  openHarness,
  read,
  UP_TO_APPLICATION,
  WCAG_21,
} from "../../../test-support/e2e.ts";

const CHECKS = "casefiles/JHL-1001/source-checks";

async function open(page: Page, path: string): Promise<void> {
  await page.goto(`${path}${path.includes("?") ? "&" : "?"}tour=off`);
  await expectTrustSurfaces(page);
}

const THROUGH_SALE = [
  "deliver-loan-estimate",
  "intend-to-proceed",
  "order-services",
  "submit-appraisal",
  "issue-title-commitment",
  "bind-insurance",
  "refresh-employment-and-clear",
  "deliver-closing-disclosure",
  "acknowledge-closing-disclosure",
  "sign-at-closing",
  "record-with-county",
  "deliver-loan",
  "announce-servicing-transfer",
];

test("source checks, the purchase, and the same checks refused after the revoke", async ({
  context,
}) => {
  const harness = await openHarness(context);
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error(`aus: ${error.message}`));

  await test.step("the journey up to Juniper's casefile submission", () =>
    beats(harness, ...UP_TO_APPLICATION, "pull-credit-and-run-aus"));

  await test.step("step 10: each credential checked at its source", async () => {
    await open(page, CHECKS);
    const table = page.locator('[data-tour="aus-source-checks"]');
    await expect(table).toHaveCount(1);
    const rows = table.locator("tbody tr");
    await expect(rows).toHaveCount(2);
    // Credit is not among them: it comes from the lender's own report, not the consumer's summary.
    for (const path of ["/credentials/employment-income", "/credentials/assets"]) {
      const row = rows.filter({ hasText: path });
      await expect(row).toContainText("valid, key from the issuer's WebID");
      await expect(row).toContainText("not revoked (status list read)");
      await expect(row).toContainText("Same version");
      await expect(row).toContainText("in its validity window");
    }
    // The pointers and findings are Castellan's own records.
    const listing = await read(harness, "aus", `${CHECKS}/`);
    expect(listing.status).toBe(200);
    expect((await read(harness, "aus", "casefiles/JHL-1001/findings")).status).toBe(200);
    await expectAccessible(page, WCAG_21);
  });

  await test.step("an altered copy of the income record fails the same check", async () => {
    const before = await read(harness, "alex", "credentials/employment-income", "alex");
    await page.getByRole("button", { name: "Try an altered record" }).click();
    const result = page.getByTestId("altered-result");
    await expect(result).toContainText("$8,500 a month");
    await expect(result).toContainText("$9,800 a month");
    await expect(result).toContainText("signature does not match");
    await expect(result).toContainText("Rejected. Ledgerly Payroll did not sign this version");
    // A test on the page only: the vault's record is byte for byte what it was.
    expect(await read(harness, "alex", "credentials/employment-income", "alex")).toEqual(before);
    await expectAccessible(page, WCAG_21);
  });

  await test.step("findings: numbered messages from the casefile", async () => {
    await open(page, "casefiles/JHL-1001");
    await expect(page.getByText("0001")).toBeVisible();
    await expectAccessible(page, WCAG_21);
  });

  await test.step("the rest of the journey, through the loan sale", () =>
    beats(harness, ...THROUGH_SALE));

  await test.step("a later pay record does not change the original checks", async () => {
    await page.setViewportSize({ width: 853, height: 480 });
    await open(page, CHECKS);
    const table = page.locator('[data-tour="aus-source-checks"]');
    const income = table.getByRole("row").filter({ hasText: "Ledgerly Payroll" });
    await expect(income).toContainText("Different version");
    await expect(table.getByRole("row").filter({ hasText: "Alder Bank" })).toContainText(
      "Same version",
    );
    await expect(table.getByRole("columnheader", { name: "At submission" })).toBeVisible();
    const original = await income.getByRole("cell").filter({ hasText: "Checked on" }).innerText();
    const latest = await income
      .getByRole("cell")
      .filter({ hasText: "Different version" })
      .innerText();
    const date = /\d{4}-\d\d-\d\d/;
    expect(original).toMatch(date);
    expect(latest).toMatch(date);
    expect(Date.parse(latest.match(date)?.[0] ?? "")).toBeGreaterThan(
      Date.parse(original.match(date)?.[0] ?? ""),
    );
    expect(
      await table.evaluate((t) => t.scrollWidth <= (t.parentElement?.clientWidth ?? 0) + 1),
    ).toBe(true);
  });

  await test.step("the purchase confirmation and the closing record Juniper shared", async () => {
    expect((await read(harness, "aus", "deliveries/JHL-1001")).status).toBe(200);
    await open(page, "deliveries/JHL-1001");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("JHL-1001");
    await expect(page.getByRole("row", { name: /eNote reference/i })).toContainText("MIN ");
    await expect(page.getByRole("main")).toContainText(/transfer of control.*separate/i);
    await expect(page.getByText(/refused/i)).toHaveCount(0);
    await expectAccessible(page, WCAG_21);
  });

  await test.step("after the revoke, the source checks are refused by Alex's pod", async () => {
    await beats(harness, "connect-servicer", "revoke-juniper");
    expect((await read(harness, "alex", "credentials/assets", "aus")).status).toBe(403);
    await open(page, CHECKS);
    const rows = page.locator('[data-tour="aus-source-checks"] tbody tr');
    await expect(rows.filter({ hasText: "/credentials/assets" })).toContainText(
      "REFUSED 403 · The data vault no longer lets Castellan read this credential at source",
    );
    // With nothing to read there is nothing to alter.
    await expect(rows.filter({ hasText: "/credentials/assets" })).toContainText("Checked on");
    await expect(rows.filter({ hasText: /Same version|Different version/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Try an altered record" })).toHaveCount(0);
    await expectAccessible(page, WCAG_21);
  });

  await test.step("every route: axe and 390 px", async () => {
    for (const route of ["", "casefiles/JHL-1001", CHECKS, "deliveries/JHL-1001", "nope"]) {
      await page.setViewportSize({ height: 900, width: 1280 });
      await open(page, route);
      await expect(page.locator("main h1, h1").first()).toBeVisible();
      await expectAccessible(page, WCAG_21);
      await page.setViewportSize({ height: 844, width: 390 });
      await expectNoHorizontalScroll(page);
    }
  });
});

test("Castellan's agent answers a casefile on its own", async ({ context }) => {
  const harness = await openHarness(context);
  await beats(harness, ...UP_TO_APPLICATION);
  // Juniper submits the casefile but does not run Castellan in line: the worker agent must.
  await harness.evaluate(() => window.harness.submitCasefileOnly());
  await expect
    .poll(async () => (await read(harness, "aus", "casefiles/JHL-1001/findings")).status, {
      timeout: 90_000,
    })
    .toBe(200);
});

test("free play on fresh pods: no casefile yet", async ({ page }) => {
  await open(page, "");
  await expect(page.getByRole("heading", { name: "Automated underwriting" })).toBeVisible();
  await open(page, CHECKS);
  await expect(page.locator("body")).not.toContainText("■ valid");
  await expectAccessible(page, WCAG_21);
});

// Opened outside the tour, the source checks said "NO SOURCE CHECKS ON FILE." and stopped there.
test("free play: the source checks offer to run the earlier steps", async ({ page }) => {
  await open(page, "");
  await expect(page.locator(".catch-up")).toBeVisible();
  await open(page, CHECKS);
  await catchUp(page);
  await expect(page.getByText("valid, key from the issuer's WebID").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Try an altered record" })).toBeVisible();
  await expect(page.locator(".catch-up")).toHaveCount(0);
  // An id the demo does not have: a restart cannot bring it, so none is offered.
  await open(page, "casefiles/NOPE-1");
  await expect(page.getByText("NO FINDINGS ON FILE.")).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.locator(".catch-up")).toHaveCount(0);
});

test("phone layout shows the checks and their results without panning", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...UP_TO_APPLICATION, "pull-credit-and-run-aus");
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, CHECKS);
  const checks = page.locator(".table-wrap");
  await expect(checks.locator("tbody tr")).toHaveCount(2);
  await expect(checks).toContainText("not revoked");
  expect.soft((await page.locator(".pane").boundingBox())?.y).toBeLessThan(380);
  expect
    .soft(await checks.evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBeLessThanOrEqual(1);
  for (const link of await page.locator(".report-tabs a").all()) {
    expect.soft((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  await expectNoHorizontalScroll(page);
  await expectAccessible(page, WCAG_21);
});
