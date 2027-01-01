// AUTHORED-BY Claude Opus 5.5
/**
 * Juniper Loan Desk against the real service-worker pods: steps 9, 12, 16, 20 and 23 run
 * through their buttons; the harness plays the other apps' beats in between and reads back,
 * as the owner, what each step wrote. Step 23's refusal comes from the pod's own access check.
 */
import { expect, type Page, test } from "@playwright/test";
import {
  beats,
  catchUp,
  expectAccessible,
  expectNoHorizontalScroll,
  expectTrustSurfaces,
  openHarness,
  press,
  read,
  UP_TO_APPLICATION,
  WCAG_21,
} from "../../../test-support/e2e.ts";

const LOAN = "loans/JHL-1001";
const TABS = [
  "summary",
  "1003",
  "credit",
  "aus",
  "verifications",
  "appraisal",
  "title",
  "insurance",
  "conditions",
  "disclosures",
  "closing",
  "post-closing",
];

/** A desk route in free play (no tour), loaded fresh so it reads the pods again. */
async function open(page: Page, path: string): Promise<void> {
  await page.goto(`${path}${path.includes("?") ? "&" : "?"}tour=off`);
  await expectTrustSurfaces(page);
}

async function expectStatus(
  harness: Page,
  owner: string,
  path: string,
  status: number,
  reader?: string,
) {
  const result = await read(harness, owner, path, reader);
  expect(result.status, `${reader ?? owner} GET /pods/${owner}/${path}`).toBe(status);
  return result.body;
}

/** A completed desk action must not reopen while its results are loading. */
async function pressOnce(page: Page, target: string) {
  const button = page.locator(`[data-tour="${target}"]`);
  await expect(button).toBeEnabled({ timeout: 60_000 });
  const gaps = await button.evaluateHandle((el) => {
    const reopened: string[] = [];
    el.addEventListener(
      "click",
      () => {
        new MutationObserver(() => {
          if (el.matches(":enabled")) reopened.push(el.textContent ?? "");
        }).observe(el, { attributes: true, attributeFilter: ["disabled"] });
      },
      { once: true },
    );
    return reopened;
  });
  await press(page, target);
  await expect(button).toBeDisabled();
  expect.soft(await gaps.jsonValue(), target).toEqual([]);
}

test("the desk's five steps write to the pods, and the revoke ends in a 403 on screen", async ({
  context,
}) => {
  const harness = await openHarness(context);
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error(`desk: ${error.message}`));

  await test.step("the portal's beats: credentials shared, access approved, application in", () =>
    beats(harness, ...UP_TO_APPLICATION));

  await test.step("step 9: pull credit and run underwriting", async () => {
    await open(page, `${LOAN}/credit`);
    await pressOnce(page, "desk-credit-aus");
    const order = await expectStatus(harness, "lender", `${LOAN}/orders/credit-report`, 200);
    expect(order).toContain("OrderDelivered");
    await expectStatus(harness, "bureau", "orders/JHL-1001/report", 200);
    await expectStatus(harness, "alex", "mortgage/juniper/score-notice", 200);
    await expectStatus(harness, "aus", "casefiles/JHL-1001/findings", 200);
    await page.reload();
    await expect(page.getByText("Credit pulled and underwriting run.")).toBeVisible();
  });

  await test.step("the portal's beats: Loan Estimate and intent to proceed", () =>
    beats(harness, "deliver-loan-estimate", "intend-to-proceed"));

  await test.step("before the revoke, the same read is allowed", async () => {
    await open(page, `${LOAN}/verifications`);
    const message = await press(page, "desk-read-again");
    expect(message).toContain("allowed the read (200)");
    await expect(page.getByTestId("denied-result")).toHaveCount(0);
  });

  await test.step("step 12: order services (Alex approves both requests)", async () => {
    await open(page, `${LOAN}/verifications`);
    await pressOnce(page, "desk-order-services");
    await expectStatus(harness, "lender", `${LOAN}/orders/appraisal`, 200);
    await expectStatus(harness, "lender", `${LOAN}/orders/title`, 200);
    // Both requests were approved, so the providers can now read what they asked for.
    await expectStatus(harness, "alex", "property/subject-property", 200, "appraisal");
  });

  await test.step("the providers' beats: appraisal, title commitment, insurance", () =>
    beats(harness, "submit-appraisal", "issue-title-commitment", "bind-insurance"));

  await test.step("step 16: refresh employment and clear to close", async () => {
    await open(page, `${LOAN}/conditions`);
    await pressOnce(page, "desk-refresh-clear");
    const decision = await expectStatus(harness, "lender", `${LOAN}/decision`, 200);
    expect(decision).toContain("Approved");
  });

  await test.step("the closing beats: CD, signing, recording", () =>
    beats(
      harness,
      "deliver-closing-disclosure",
      "acknowledge-closing-disclosure",
      "sign-at-closing",
      "record-with-county",
    ));

  await test.step("step 20: deliver the loan to Castellan", async () => {
    await open(page, `${LOAN}/post-closing`);
    await pressOnce(page, "desk-deliver-loan");
    await expectStatus(harness, "lender", `${LOAN}/closing-record`, 200);
    await expectStatus(harness, "aus", "deliveries/JHL-1001", 200);
    await expectStatus(harness, "alex", "mortgage/juniper/servicing-transfer-notice", 200);
  });

  await test.step("the wallet's beats: connect the servicer, revoke Juniper (G4)", () =>
    beats(harness, "connect-servicer", "revoke-juniper"));

  await test.step("step 23: read bank data again: 403 on screen, own records kept", async () => {
    // The pod itself, independent of the screen: Alex still reads it; Juniper no longer can.
    await expectStatus(harness, "alex", "credentials/assets", 200);
    await expectStatus(harness, "alex", "credentials/assets", 403, "lender");
    await open(page, `${LOAN}/verifications`);
    expect(await press(page, "desk-read-again")).toContain("refused");
    const denied = page.getByTestId("denied-result");
    await expect(denied).toContainText("403 Forbidden");
    await expect(denied).toContainText("GET /credentials/assets");
    await expect(denied).toContainText("Alex withdrew this permission.");
    // What the lender keeps is not part of the refusal: it has its own, neutral place.
    const keeps = page.getByTestId("kept-records");
    await expect(keeps).toContainText("Juniper keeps the loan file from closing day");
    const kept = keeps.getByRole("table");
    await expect(kept.getByRole("row", { name: /Loan application/ })).toContainText("200");
    // Listed from the container itself.
    for (const record of ["assets", "employment income reverified", "appraisal"]) {
      await expect(kept.getByRole("row", { name: `Filed record: ${record}` })).toBeVisible();
    }
    await expect(kept.getByRole("row", { name: /Underwriting decision/ })).toBeVisible();
    await expect(kept.getByRole("row", { name: /Closing record/ })).toBeVisible();
    await expectAccessible(page, WCAG_21);
  });

  await test.step("the loan file still holds what Juniper relied on, from its own records", async () => {
    // These tabs used to go blank with the grant, though a lender has to keep the file.
    for (const record of [
      "appraisal",
      "evidence-of-insurance",
      "loan-estimate",
      "assets",
      "credit-report",
      "score-notice",
      "title-commitment",
      "servicing-transfer-notice",
    ]) {
      await expectStatus(harness, "lender", `${LOAN}/records/${record}`, 200);
    }
    for (const [tab, fact, copies] of [
      ["appraisal", "$428,000", 1],
      ["insurance", "WM-HO-558120", 1],
      ["disclosures", "Rate / APR", 2],
      ["credit", "The FCRA notice and the scores Juniper used", 1],
      ["post-closing", "Notice of servicing transfer", 1],
    ] as const) {
      await open(page, `${LOAN}/${tab}`);
      await expect(page.getByTestId("filed-record")).toHaveCount(copies);
      await expect(page.locator("main")).toContainText(fact);
      await expect(page.getByText(/refused to show/)).toHaveCount(0);
    }
    // The application tab: who employs Alex, what is in the accounts, what is owed, from whom.
    await open(page, `${LOAN}/1003`);
    const figures = page.locator("main");
    await expect(figures).toContainText("signed by Ledgerly Payroll");
    await expect(figures).toContainText("signed by Alder Bank");
    await expect(figures).toContainText("from the three-bureau report");
  });

  await test.step("every route, with the whole file on record: axe and 390 px", async () => {
    const routes = ["", ...TABS.map((tab) => `${LOAN}/${tab}`), "no-such-page"];
    for (const route of routes) {
      await page.setViewportSize({ height: 900, width: 1280 });
      await open(page, route);
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.getByText(/^Loading /)).toHaveCount(0);
      await expectAccessible(page, WCAG_21);
      await page.setViewportSize({ height: 844, width: 390 });
      await expectNoHorizontalScroll(page);
    }
  });
});

// It used to say "Loading purchase confirmation…" until the loan was sold, weeks of the story later.
test("a document that has not come yet is not on file, rather than loading for ever", async ({
  page,
}) => {
  for (const [tab, what] of [
    ["credit", "credit report"],
    ["aus", "findings"],
    ["post-closing", "purchase confirmation"],
  ]) {
    await open(page, `./${LOAN}/${tab}`);
    await expect(page.getByText(`No ${what} on file yet.`)).toBeVisible();
    await expect(page.getByText(`Loading ${what}…`)).toHaveCount(0);
  }
});

test("the pipeline describes the copies this lender keeps", async ({ page }) => {
  await open(page, "");
  const main = page.getByRole("main");
  await expect(main).toContainText("Juniper keeps copies of the signed records");
  await expect(main).not.toContainText("as a lender must");
});

test("free play on fresh pods: every action waits for its prerequisite", async ({ page }) => {
  await open(page, "");
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Application" })).toBeVisible();
  await open(page, `${LOAN}/credit`);
  const button = page.locator('[data-tour="desk-credit-aus"]');
  await expect(button).toBeDisabled();
  await expect(page.getByText("Waiting for the application")).toBeVisible();
  for (const [tab, target] of [
    ["verifications", "desk-order-services"],
    ["verifications", "desk-read-again"],
    ["conditions", "desk-refresh-clear"],
    ["post-closing", "desk-deliver-loan"],
  ] as const) {
    await open(page, `${LOAN}/${tab}`);
    await expect(page.locator(`[data-tour="${target}"]`)).toBeDisabled();
  }
  await expectAccessible(page, WCAG_21);
});

// Opened outside the tour, every tab stopped at "Order services first" with no way to get there.
test("free play: a tab whose step has to wait offers to run the earlier steps", async ({
  page,
}) => {
  await open(page, `${LOAN}/conditions`);
  await expectNoHorizontalScroll(page);
  await catchUp(page);
  await expect(page.locator('[data-tour="desk-refresh-clear"]')).toBeEnabled({ timeout: 20_000 });
  await expect(page.locator(".catch-up")).toHaveCount(0);
  expect(await press(page, "desk-refresh-clear")).toContain("Cleared to close");
  await expect(page.locator(".catch-up")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("cell", { name: /Approve\/Eligible/ })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const broken = await page.locator(".facts th").evaluateAll((labels) => {
    const range = document.createRange();
    return labels.flatMap((label) => {
      const node = label.firstChild;
      if (!node) return [];
      return [...(node.textContent ?? "").matchAll(/\w+/g)].flatMap((word) => {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        return range.getClientRects().length > 1 ? [word[0]] : [];
      });
    });
  });
  expect(broken).toEqual([]);
  await expectNoHorizontalScroll(page);
});

test("phone layout keeps the loan file near the top with a usable role and section picker", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, `${LOAN}/credit`);
  const role = page.getByRole("combobox", { name: "Role" });
  await expect(role).toBeVisible();
  expect.soft((await role.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  const file = page.locator(".tab-body");
  await expect(file).toBeVisible();
  expect.soft((await file.boundingBox())?.y).toBeLessThan(410);
  const section = page.getByRole("combobox", { name: "Loan file" });
  await expect(section).toHaveValue("credit", { timeout: 2000 });
  await section.selectOption("verifications");
  await expect(page).toHaveURL(/\/verifications$/);
  await expect(section).toHaveValue("verifications");
  await expectNoHorizontalScroll(page);
  await expectAccessible(page, WCAG_21);
});

test("on a phone the guide leaves the full credit button visible and notices have legible status", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...UP_TO_APPLICATION);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${LOAN}/credit?tour=mortgage&step=desk-credit-aus`);
  const button = page.locator('[data-tour="desk-credit-aus"]');
  const guide = page.locator("solid-lens[guided-bar]");
  await expect(button).toBeEnabled();
  await expect(guide).toBeVisible();
  await expect(page.getByText("No score notice on file yet.")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const top = await guide.evaluate((el) => el.getBoundingClientRect().top);
  expect
    .soft(await button.evaluate((el) => el.getBoundingClientRect().bottom))
    .toBeLessThanOrEqual(top);

  await open(page, `${LOAN}/post-closing`);
  const status = page.locator(".grid td .chip").filter({ hasText: /^none$/ });
  await expect(status).toHaveCount(2);
  // Even short words must fit on one line.
  for (const chip of await status.all()) {
    expect(
      await chip.evaluate((el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)),
    ).toBe(1);
  }
});

test("the credit action clears the guide when phone fallback fonts wrap labels", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...UP_TO_APPLICATION);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${LOAN}/credit?tour=mortgage&step=desk-credit-aus`);
  const button = page.locator('[data-tour="desk-credit-aus"]');
  const guide = page.locator("solid-lens[guided-bar]");
  await expect(button).toBeEnabled();
  await expect(guide).toBeVisible();
  await expect(page.getByText("No score notice on file yet.")).toBeVisible();
  await page.addStyleTag({
    content: ":root { --font-text: system-ui, sans-serif; --font-mono: monospace; }",
  });
  for (const [width, spacing] of [
    [390, 0],
    [390, 0.04],
    [390, 0.08],
    [360, 0],
  ] as const) {
    await page.evaluate((n) => {
      document.body.style.letterSpacing = `${n}em`;
    }, spacing);
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const top = await guide.evaluate((el) => el.getBoundingClientRect().top);
    const { bottom, height } = await button.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { bottom: rect.bottom, height: rect.height };
    });
    expect.soft(bottom, `at ${width}px with ${spacing}em extra spacing`).toBeLessThanOrEqual(top);
    expect(height).toBeGreaterThanOrEqual(44);
    await expectNoHorizontalScroll(page);
  }
});
