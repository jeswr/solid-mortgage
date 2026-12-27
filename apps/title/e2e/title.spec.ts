// AUTHORED-BY Claude Opus 5.5
import { BORROWER, LOAN } from "@mortgage/content/mortgage/facts";
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, type Page, test } from "@playwright/test";
import {
  catchUp,
  expectAccessible,
  expectNoSideScroll,
  OUTSIDE_LENS,
  open,
  readAs,
} from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";
import { pauseMortgageWrite } from "../../../test-support/mortgage-write.ts";
import { usd } from "../src/view.ts";

const FILE = "files/STE-2026-0417";

test("a signed commitment can finish delivery without a second issue", async ({ page }) => {
  await open(page, `./${FILE}/commitment`);
  await catchUp(page);
  const issue = page.locator('[data-tour="title-issue-commitment"]');
  await expect(issue).toBeEnabled();
  await interruptWrite(page, issue, "/pods/lender/loans/JHL-1001/orders/title");
  await expect(issue).toBeEnabled();
  await expect(issue).toHaveText(/resume/i);
  await expect(page.getByText(/waiting for Juniper/i)).toBeVisible();
  const before = await readAs(page, "title", `title/${FILE}/commitment`);
  expect(before.status).toBe(200);
  await issue.click();
  await expect(page.getByText(/Juniper confirmed/i)).toBeVisible();
  await expect(issue).toBeDisabled();
  expect((await readAs(page, "title", `title/${FILE}/commitment`)).body).toBe(before.body);
});

test("a reload before settlement can finish the signing without showing a false close", async ({
  page,
}) => {
  await open(page, `./${FILE}/closing`);
  await catchUp(page);
  const sign = page.locator('[data-tour="title-sign"]');
  await interruptWrite(page, sign, "/pods/alex/mortgage/closing/settlement-statement");
  await expect(sign).toBeEnabled();
  await expect(page.getByText(/Closed\. 14 Larch Lane/)).toHaveCount(0);
  await expect(page.locator(".sig-field.signed")).toHaveCount(3, { timeout: 3000 });
  await expect(page.getByText("Awaiting signature")).toHaveCount(1);
  await sign.click();
  await expect(sign).toHaveText("Signed");
  expect((await readAs(page, "alex", "alex/mortgage/closing/settlement-statement")).status).toBe(
    200,
  );
});

const ROOMS: { path: string; heading: string }[] = [
  { heading: "File STE-2026-0417", path: FILE },
  { heading: "Title search", path: `${FILE}/search` },
  { heading: "Commitment for title insurance", path: `${FILE}/commitment` },
  { heading: "Closing room", path: `${FILE}/closing` },
  { heading: "Disbursement ledger", path: `${FILE}/ledger` },
  { heading: "Recording", path: `${FILE}/recording` },
  { heading: "Policies", path: `${FILE}/policy` },
];

/** Client-side navigation keeps the pods (a full reload would too, but this is what a visitor does). */
async function visitEveryRoom(page: Page): Promise<void> {
  for (const room of ROOMS) {
    await page
      .getByRole("navigation", { name: "File" })
      .getByRole("link", { exact: true, name: navLabel(room.heading) })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: room.heading })).toBeVisible();
    await expect(page.getByText("Reading the data vaults…")).toHaveCount(0);
    if (room.heading === "Disbursement ledger") {
      const costs = page.getByRole("table", { name: "What the closing costs are" });
      await expect(costs).toContainText(/Prepaid interest.*day.*365/);
      await expect(costs).toContainText("$9,850");
    }
    await expectAccessible(page, OUTSIDE_LENS);
    await expectNoSideScroll(page);
  }
}

function navLabel(heading: string): string {
  if (heading.startsWith("File ")) return "File overview";
  if (heading.startsWith("Commitment")) return "Commitment";
  return heading;
}

test("the open files list renders with the trust banner and its own metadata", async ({ page }) => {
  await open(page, "./");
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expect(page).toHaveTitle(/Sextant Title & Escrow/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1B2A49");
  await expect(page.getByRole("heading", { name: "Open files" })).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("not-found keeps the banner", async ({ page }) => {
  await open(page, "./no-such-document");
  await expect(page.getByRole("heading", { name: "No such document" })).toBeVisible();
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
});

test("step 14: Sextant searches title and issues the signed commitment", async ({ page }) => {
  await open(page, `./${FILE}/commitment`);
  await catchUp(page);
  // Before issue: a draft built from the two documents G6 lets Sextant read.
  await expect(page.getByText("Draft. Not issued.")).toBeVisible();
  const issue = page.locator('[data-tour="title-issue-commitment"]');
  await expect(issue).toBeEnabled();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  await issue.click();
  await expect(page.getByText(/^Issued .*, signed by Sextant Title & Escrow/)).toBeVisible({
    timeout: 60_000,
  });
  await expect(issue).toBeDisabled();

  const own = await readAs(page, "title", "title/files/STE-2026-0417/commitment");
  expect(own.status).toBe(200);
  expect(own.body).toContain("STE-2026-0417");
  expect((await readAs(page, "alex", "alex/mortgage/closing/title-commitment")).status).toBe(200);

  await visitEveryRoom(page);
  await open(page, `./${FILE}/closing`);
  const early = page.locator('[data-tour="title-sign"]');
  await expect(early).toBeDisabled();
  await expect(early).toHaveAccessibleDescription(/Closing Disclosure/i);
});

test("step 18: the closing is signed (simulated) and Sextant cannot read back what it delivered", async ({
  page,
}) => {
  await open(page, `./${FILE}/closing`);
  await expect(
    page.getByRole("note").filter({ hasText: "Simulated signing: not a notarial act." }),
  ).toBeVisible();
  await catchUp(page);
  const sign = page.locator('[data-tour="title-sign"]');
  await expect(sign).toBeEnabled();
  await expect(sign).toHaveAccessibleName("Sign as Alex (simulated)");
  await expect(page.locator("[data-demo-signed-in]")).toHaveText(
    `Signed in as ${BORROWER.name}, buyer (simulated)`,
  );
  const signing = page.getByRole("region", { name: "Review before signing" });
  await expect(signing).toContainText(usd(LOAN.principalUsd));
  await expect(signing).toContainText(usd(LOAN.estimatedTotalMonthlyPaymentUsd));
  await expect(signing).toContainText(usd(LOAN.cashToCloseUsd));
  await expect(sign).toHaveAccessibleDescription(/no three-day right to cancel/);
  await expect(page.getByText(/seller signs the deed separately/i)).toBeVisible();
  await expect(page.getByText(/signs for everyone/)).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoSideScroll(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  await sign.click();
  await expect(page.getByText("Signed (simulated)").first()).toBeVisible({ timeout: 60_000 });
  await expect(sign).toBeDisabled();
  // The signed copies and settlement statement must arrive before "Signed".
  await expect(sign).toHaveText("Signed", { timeout: 60_000 });
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);

  for (const path of [
    "settlement-statement",
    "signed/promissory-note",
    "signed/mortgage",
    "signed/warranty-deed",
  ]) {
    expect((await readAs(page, "alex", `alex/mortgage/closing/${path}`)).status, path).toBe(200);
  }

  // G6 is write-only on mortgage/closing/: the read-back is refused, and the screen says so.
  await page.getByRole("button", { name: "Try to open Alex's settlement statement" }).click();
  await expect(page.getByRole("alert")).toContainText("Refused by the data vault (403)");
  await expectAccessible(page, OUTSIDE_LENS);

  await visitEveryRoom(page);
});

test("phone layout keeps signing details and file navigation in reach", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, `./${FILE}/closing`);
  const documents = page.getByRole("region", { name: "Documents" });
  await expect(documents).toBeVisible();
  expect
    .soft(await documents.evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBeLessThanOrEqual(1);
  expect.soft((await page.locator(".paper").boundingBox())?.y).toBeLessThan(350);
  const section = page.getByRole("combobox", { name: "File section" });
  await expect(section).toBeVisible({ timeout: 2000 });
  expect((await section.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await section.selectOption({ label: "Commitment" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Commitment for title insurance",
  );
  await expectNoSideScroll(page);
  await expectAccessible(page, OUTSIDE_LENS);
});

test("closing after Ledgerly was withdrawn completes the guide and the four signed rows", async ({
  page,
}) => {
  await open(page, `./${FILE}/closing`);
  await catchUp(page);
  await page.goto(appUrl("wallet", "sharing", { tour: "off" }));
  const grant = page.locator("article.grant:has(#grant-G1)");
  await grant.getByRole("button", { name: "Revoke", exact: true }).click();
  await expect(grant).toContainText("Withdrawn");
  await page.goto(`./${FILE}/closing?tour=mortgage&step=closing-sign`);
  const sign = page.locator('[data-tour="title-sign"]');
  await sign.click();
  await expect
    .poll(
      async () =>
        (await readAs(page, "alex", "alex/mortgage/juniper/initial-escrow-statement")).status,
    )
    .toBe(200);
  expect((await readAs(page, "alex", "alex/consents/g1-expired")).status).toBe(404);
  const next = page.locator("solid-lens").getByRole("button", { name: /^Next/ });
  await expect(sign).toHaveText("Signed");
  await expect(next).toBeEnabled();
  await page.reload();
  await expect(next).toBeEnabled();
  await expect(sign).toBeDisabled();
  await expect(page.getByText("Signed (simulated)", { exact: true })).toHaveCount(4);
  await expect(page.getByText("Awaiting signature")).toHaveCount(0);
});

test("ending Juniper access puts a live closing room on hold without signing or paying", async ({
  page,
  context,
}) => {
  await open(page, `./${FILE}/closing`);
  await catchUp(page);
  const sign = page.locator('[data-tour="title-sign"]');
  await expect(sign).toBeEnabled();
  const wallet = await context.newPage();
  await wallet.goto(appUrl("wallet", "sharing", { tour: "off" }));
  const grant = wallet.locator("article.grant:has(#grant-G4)");
  await grant.getByRole("button", { name: "Revoke", exact: true }).click();
  await expect(grant).toContainText("Withdrawn");
  await expect(sign).toBeDisabled();
  await expect(sign).toHaveAccessibleDescription(/closing.*(access|permission)/i);
  await page.reload();
  await expect(sign).toBeDisabled();
  for (const path of [
    "closing/signed/promissory-note",
    "closing/settlement-statement",
    "juniper/initial-escrow-statement",
  ])
    expect((await readAs(page, "alex", `alex/mortgage/${path}`)).status).toBe(404);
  await grant.getByRole("button", { name: "Review sharing again" }).click();
  await wallet.getByRole("button", { name: "Yes, share again" }).click();
  await expect(sign).toBeEnabled();
  await sign.click();
  await expect(sign).toHaveText("Signed");
  expect((await readAs(page, "alex", "alex/mortgage/closing/settlement-statement")).status).toBe(
    200,
  );
});

test("a withdrawal during signing stops the pending settlement before any wire", async ({
  page,
  context,
}) => {
  await open(page, `./${FILE}/closing`);
  await catchUp(page);
  const wallet = await context.newPage();
  await wallet.goto(appUrl("wallet", "sharing", { tour: "off" }));
  const grant = wallet.locator("article.grant:has(#grant-G4)");
  const revoke = grant.getByRole("button", { name: "Revoke", exact: true });
  await expect(revoke).toBeEnabled();
  const pending = await pauseMortgageWrite(
    page,
    "/pods/alex/mortgage/closing/settlement-statement",
  );
  await page.locator('[data-tour="title-sign"]').click();
  await pending.paused();
  await revoke.click();
  await pending.resume();
  await expect(grant).toContainText("Withdrawn");
  await expect(page.locator('[data-tour="title-sign"]')).not.toHaveText("Signing…");
  expect((await readAs(page, "alex", "alex/mortgage/closing/settlement-statement")).status).toBe(
    404,
  );
  expect(
    (await readAs(page, "lender", "lender/loans/JHL-1001/records/initial-escrow-statement")).status,
  ).toBe(404);
});

test("after funding, resume the escrow delivery without signing or wiring again", async ({
  page,
}) => {
  await open(page, `./${FILE}/closing`);
  await catchUp(page);
  const sign = page.locator('[data-tour="title-sign"]');
  const escrow = "alex/mortgage/juniper/initial-escrow-statement";
  const hold = await pauseMortgageWrite(page, `/pods/${escrow}`);
  await sign.click();
  await hold.paused();
  await page.reload();
  const settlement = "alex/mortgage/closing/settlement-statement";
  const paid = await readAs(page, "alex", settlement);
  expect(paid.status).toBe(200);
  expect((await readAs(page, "alex", escrow)).status).toBe(404);
  await expect(sign).toBeEnabled();
  await expect.soft(page.locator(".sig-field.signed")).toHaveCount(4, { timeout: 2500 });
  await expect.soft(sign).toHaveAccessibleName(/finish.*escrow/i, { timeout: 2500 });
  const ledger = await page.context().newPage();
  await ledger.goto(appUrl("title", `${FILE}/ledger`, { tour: "off" }));
  await expect.soft(ledger.getByText(/disbursed at closing/)).toBeVisible({ timeout: 3000 });
  await ledger.goto(appUrl("lender", "closing", { tour: "off" }));
  await expect(ledger.getByRole("heading", { name: "Signed and funded" })).toBeVisible();
  await expect.soft(ledger.getByText(/escrow.*pending/i)).toBeVisible({ timeout: 2500 });
  const writes: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (request.method() === "PUT" && path.startsWith("/pods/alex/mortgage/closing/"))
      writes.push(path);
  });
  await sign.click();
  await expect(sign).toHaveText("Signed");
  await expect(sign).toBeDisabled();
  expect((await readAs(page, "alex", escrow)).status).toBe(200);
  expect((await readAs(page, "alex", settlement)).body).toBe(paid.body);
  expect(writes).toEqual([]);
  await ledger.reload();
  await expect(ledger.getByText("Closing complete")).toBeVisible();
});
