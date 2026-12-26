// AUTHORED-BY Claude Opus 5.5
/**
 * Juniper's borrower portal against the real pods: steps 7 (start screen), 8, 11 and 17 run from
 * their buttons; the steps before them run as journey beats inside the page, over the same pods
 * (see harness.ts and pods.ts). Every resource a step writes is read back as its owner.
 */
import { beatsBefore } from "@mortgage/content/mortgage/catch-up";
import { DAY } from "@mortgage/content/mortgage/facts";
import { podUrl, readDataset } from "@mortgage/content/mortgage/world";
import { ClosingDisclosure, LoanEstimate } from "@mortgage/data-model";
import { expect, type Page, test } from "@playwright/test";
import { DataFactory } from "n3";
import { expectAccessible, expectNoSideScroll } from "../../../test-support/e2e.ts";
import {
  approveAs,
  fetchAs,
  injectHarness,
  runBeats,
  statusAs,
  type TestWorld,
  testWorld,
} from "./pods.ts";

test.describe.configure({ mode: "serial" });

async function open(page: Page, path: string): Promise<void> {
  await page.goto(`${path}${path.includes("?") ? "&" : "?"}tour=off`);
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
}

async function checkPage(page: Page): Promise<void> {
  await expectAccessible(page);
  await expectNoSideScroll(page);
}

/** A second page in the same context carries the test's own pod requests. */
async function helper(page: Page): Promise<{ world: TestWorld; helperPage: Page }> {
  const helperPage = await page.context().newPage();
  await helperPage.goto("manual?tour=off");
  await expect(helperPage.getByRole("heading", { name: "Filling in by hand" })).toBeVisible();
  // The page is controlled once its first pod read has been answered.
  await expect
    .poll(() => helperPage.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  // The controller can arrive before the data vaults are seeded. Juniper mounts the Lens after ready().
  await expect(helperPage.locator("solid-lens")).toBeAttached({ timeout: 60_000 });
  await injectHarness(helperPage);
  return { helperPage, world: testWorld(helperPage) };
}

test("metadata, start screen and the hand-filled route", async ({ page }) => {
  await open(page, "./");
  await expect(page).toHaveTitle("Juniper Home Loans");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#2B6777");
  await expect(page.getByRole("button", { name: "Apply with your data vault" })).toBeEnabled();
  await checkPage(page);
  await open(page, "manual");
  await checkPage(page);
  await open(page, "nowhere");
  await expect(page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
  await checkPage(page);
});

test("apply, submit, intend to proceed and acknowledge the Closing Disclosure", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await open(page, "./");
  const { world, helperPage } = await helper(page);
  const alex = (path: string) => podUrl(world, "alex", path);
  const loanFile = (path: string) => podUrl(world, "lender", `loans/JHL-1001/${path}`);

  // Chapter 1 as the issuers' apps would do it.
  await runBeats(helperPage, ["share-employment", "share-assets", "share-credit-summary"]);

  // Before any grant the application screen shows the pod's refusal.
  await open(page, "application");
  await expect(page.getByRole("main")).toContainText(
    "your data vault refused to open anything for it (status 403)",
    { timeout: 30_000 },
  );
  await checkPage(page);

  // Step 7, Juniper's side: the request goes to Alex's inbox and the wallet opens with it.
  await open(page, "./");
  // The wallet is lane A1's app and may not be in this build: stand in for its page (only the
  // page, never a pod) so the hand-off URL can be checked. The pods are untouched.
  await page.route(/\/wallet\/requests\?/, (route) =>
    route.fulfill({ body: "<!doctype html><title>Wallet</title>", contentType: "text/html" }),
  );
  await page.getByRole("button", { name: "Apply with your data vault" }).click();
  await page.waitForURL(/\/wallet\/requests\?/);
  const handoff = new URL(page.url());
  const request = handoff.searchParams.get("request");
  expect(request).toBeTruthy();
  expect(handoff.searchParams.get("return")).toContain("/lender/application");
  expect(await statusAs(helperPage, "alex", request as string)).toBe(200);
  // The wallet's approval (lane A1's screen), made here as Alex.
  expect(await approveAs(helperPage, request as string, DAY.application)).toBe("G4");

  // Step 8: the form is filled from the pod, credentials are checked at source, Submit files it.
  await open(page, "application");
  await expect(page.getByText("Alex Rivera").first()).toBeVisible();
  await expect(
    page.getByText(/issued by Ledgerly Payroll · signature checked/).first(),
  ).toBeVisible();
  await expect(page.getByText(/issued by Alder Bank · signature checked/).first()).toBeVisible();
  const submit = page.locator('[data-tour="lender-submit-application"]');
  await expect(submit).toBeEnabled();
  await checkPage(page);
  // A wrong number keeps the six items incomplete; the demo number completes them.
  const ssn = page.getByLabel("Social Security number");
  const origin = page.locator(".field").filter({ has: ssn }).locator(".badge");
  const sample = await ssn.inputValue();
  await expect.soft(origin).toHaveText("Prefilled by the demo", { timeout: 1800 });
  await expect
    .soft(ssn)
    .toHaveAccessibleDescription(/Do not enter a real number/, { timeout: 1800 });
  await ssn.fill("900-00-0000");
  await expect(submit).toBeDisabled();
  await expect.soft(origin).toHaveText("Edited by you", { timeout: 1800 });
  await expect
    .soft(submit)
    .toHaveAccessibleDescription(/Social Security number.*last four digits/i, { timeout: 1800 });
  const desktop = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await ssn.clear();
  await submit.scrollIntoViewIfNeeded();
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(/Social Security number.*demo number/i, {
    timeout: 1800,
  });
  await expect(page.locator(".checklist [role=status]")).toBeInViewport();
  await checkPage(page);
  await page.getByRole("button", { name: "Use demo number" }).click();
  await expect(ssn).toHaveValue(sample);
  await expect(origin).toHaveText("Prefilled by the demo");
  await expect(submit).toBeEnabled();
  await expect(submit).not.toHaveAttribute("aria-describedby");
  if (desktop) await page.setViewportSize(desktop);
  await ssn.fill("900-00-4417");
  await submit.click();
  await expect(page.getByText(/Application received on/)).toBeVisible();
  expect(await statusAs(helperPage, "lender", loanFile("application"))).toBe(200);
  expect(await statusAs(helperPage, "alex", alex("mortgage/juniper/application"))).toBe(200);
  // The screen records the credit-report authorisation by itself when it opens, apart from Submit.
  await expect
    .poll(() => statusAs(helperPage, "alex", alex("consents/g4-credit-report-authorisation")), {
      timeout: 30_000,
    })
    .toBe(200);
  // The typed number went nowhere: not in Juniper's file, not in Alex's copy.
  for (const [owner, url] of [
    ["lender", loanFile("application")],
    ["alex", alex("mortgage/juniper/application")],
  ] as const) {
    const body = await (await fetchAs(helperPage, owner)(url)).text();
    expect(body).not.toContain("900-00-4417");
    expect(body).not.toContain("900004417");
  }

  await runBeats(helperPage, ["pull-credit-and-run-aus"]);
  // Step 11: opening the screen delivers the Loan Estimate; the button records intent.
  await open(page, "disclosures");
  const intent = page.locator('[data-tour="lender-intent-to-proceed"]');
  await expect(intent).toBeEnabled();
  await expect(page.getByText("Business day 1 of 3: on time")).toBeVisible();
  await checkPage(page);
  await intent.click();
  await expect(intent).toHaveText("You said you intend to proceed");
  const leUrl = alex("mortgage/juniper/loan-estimate");
  const estimate = new LoanEstimate(
    leUrl,
    await readDataset(fetchAs(helperPage, "alex"), leUrl),
    DataFactory,
  );
  expect(estimate.intentToProceedDate?.toISOString().slice(0, 10)).toBe(
    world.calendar.date(DAY.loanEstimate),
  );

  // Step 17 needs a loan cleared to close (the Loan Desk's step 16), set up here.
  await runBeats(helperPage, [
    "order-services",
    "submit-appraisal",
    "issue-title-commitment",
    "bind-insurance",
    "refresh-employment-and-clear",
  ]);
  await open(page, "disclosures");
  const received = page.locator('[data-tour="lender-cd-received"]');
  await expect(received).toBeEnabled();
  await expect(page.getByText("Must be received by")).toBeVisible();
  await expect(page.getByRole("table", { name: "What the closing costs are" })).toContainText(
    /Prepaid interest.*day.*365/,
  );
  await page.getByText("Why this passes the 10% test").click();
  await expect(page.getByText(/Alex could shop and chose/)).toBeVisible();
  await expect(page.getByRole("main")).toContainText(/\$2,379.*\$2,419.*1\.68%/);
  await expect(page.getByRole("main")).toContainText(/\$85,000.*\$9,850.*\$8,500.*\$86,350/);
  await received.click();
  await expect(received).toHaveText("Receipt confirmed");
  await expect(page.getByText("Closing date respects the waiting period")).toBeVisible();
  await checkPage(page);
  const cdUrl = alex("mortgage/juniper/closing-disclosure");
  const closing = new ClosingDisclosure(
    cdUrl,
    await readDataset(fetchAs(helperPage, "alex"), cdUrl),
    DataFactory,
  );
  expect(closing.receivedDate?.toISOString().slice(0, 10)).toBe(
    world.calendar.date(DAY.closingDisclosure),
  );

  // Status and closing read the same file.
  await open(page, "status");
  await expect(page.getByText("Clear to close")).toBeVisible();
  await checkPage(page);
  await open(page, "closing");
  await expect(page.getByText("Cash to close")).toBeVisible();
  await expect(page.getByText("Bring")).toBeVisible();
  await checkPage(page);

  // Closing, the investor's purchase and the servicing change happen on different days.
  const waiting = page.getByRole("region", { name: "Waiting on you" });
  await runBeats(helperPage, ["sign-at-closing"]);
  await open(page, "status");
  await expect(page.getByRole("listitem").filter({ hasText: "Closed" })).toHaveClass("is-done");
  await expect(waiting).toContainText("Your loan has closed");
  await expect(waiting).not.toContainText(/Castellan|Marigold/);
  await runBeats(helperPage, ["record-with-county"]);
  await open(page, "closing");
  await expect(page.getByRole("heading", { name: "Signed and funded" })).toBeVisible();
  await expect(page.getByText("Bring")).toHaveCount(0);
  await expect(page.getByRole("main")).toContainText("$86,350");
  await expect(page.getByRole("main")).toContainText(`Day ${DAY.closing}`);
  await checkPage(page);
  await runBeats(helperPage, ["deliver-loan"]);
  await open(page, "status");
  await expect(waiting).toContainText("Castellan Housing Finance");
  await expect(waiting).toContainText(`Day ${DAY.sale}`);
  await expect(waiting).not.toContainText("Marigold");
  await runBeats(helperPage, ["announce-servicing-transfer"]);
  await open(page, "status");
  await expect(waiting).toContainText("Marigold Loan Servicing will collect");
  await expect(waiting).toContainText(`Day ${DAY.servicingTransfer}`);
  await runBeats(helperPage, ["connect-servicer", "revoke-juniper"]);
  await open(page, "status");
  await expect(waiting).toContainText("Marigold Loan Servicing collects");
  await expect(waiting).toContainText(`Day ${DAY.servicingTransfer}`);
  await checkPage(page);
});

// Opened before anyone applied, the application showed "403 Forbidden" as if something had broken.
test("an application nobody has approved says how to start, and starts there", async ({ page }) => {
  await page.goto("./application?tour=off");
  await expect(
    page.getByRole("heading", { name: "Juniper cannot see your data vault" }),
  ).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByRole("link", { name: "Go to “Apply with your data vault”" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your home loan");
});

for (const [before, closed] of [
  ["county-record", true],
  ["revoke-juniper", true],
  ["desk-credit-aus", false],
] as const) {
  test(`withdrawal ${closed ? "after" : "before"} closing explains what happens to the application on the way to ${before}`, async ({
    page,
  }) => {
    const { world, helperPage } = await helper(page);
    await runBeats(
      helperPage,
      (await beatsBefore(before)).map((beat) => beat.name),
    );
    await runBeats(helperPage, ["revoke-juniper"]);
    await open(page, "application");
    const main = page.getByRole("main");
    await expect
      .soft(main)
      .toContainText(
        closed
          ? "You ended Juniper's access. Your loan is not affected."
          : "You ended Juniper's access. Your application is paused.",
        { timeout: 5000 },
      );
    await expect
      .soft(main)
      .not.toContainText(/403 Forbidden|No rule in force|\/pods\//, { timeout: 1000 });
    expect(await statusAs(helperPage, "lender", podUrl(world, "alex", "profile/card"))).toBe(403);
    await checkPage(page);
    if (closed) {
      await main.getByRole("link", { name: "See where the loan stands" }).click();
      await expect(page.getByText("Your loan has closed", { exact: false })).toBeVisible({
        timeout: 5000,
      });
      if (before === "county-record") await expect(main).not.toContainText("sold it to Castellan");
      else await expect(main).toContainText("sold it to Castellan");
    }
  });
}
