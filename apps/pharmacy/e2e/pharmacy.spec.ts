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
import { act, gotoStep, startTour, throughGrants } from "./demo.ts";

test("before Rosa shares anything, the pod refuses the queue's read of her medicines", async ({
  page,
}) => {
  await open(page, "./queue");
  await expectTrustSurfaces(page);
  await expect(page).toHaveTitle(/Corner Dispensary/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#006B3C");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Rosa's data vault refused",
    { timeout: 60_000 },
  );
  await expect(page.getByTestId("pharmacy-lines")).toHaveCount(0);
  await expect(page.locator('[data-tour="pharmacy-dispense"]')).toHaveCount(0);
  // A bookmarked queue is not the first step in the patient's wallet.
  const lens = page.locator("solid-lens");
  await expect(lens).toBeAttached();
  await expect(lens.locator('[data-lens="title"], [data-bar="title"]')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Rosa's data vault refused",
  );
  await expect(lens).toBeAttached();
  await expect(lens.locator('[data-lens="title"], [data-bar="title"]')).toHaveCount(0);
  // The refusal is the pod's: M2 is requested, not given.
  expect([401, 403]).toContain((await readAs(page, "pharmacy", "rosa/medications/")).status);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("not-found keeps the banner", async ({ page }) => {
  await open(page, "./no-such-page");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expectTrustSurfaces(page);
  await expectAccessible(page, OUTSIDE_LENS);
});

test("steps 4 and 7 from their tour buttons, then the refusal after Rosa changes pharmacy", async ({
  page,
}) => {
  test.setTimeout(480_000);
  await throughGrants(page);

  // 4. The queue reads Rosa's list under M2 and compares it with the last supply.
  await gotoStep(page, "dispense", "/pharmacy/queue");
  await expect(page.getByTestId("line-ibuprofen")).toHaveAttribute("data-status", "stopped", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("line-lisinopril")).toHaveAttribute("data-status", "changed");
  await expect(page.getByTestId("line-atorvastatin")).toHaveAttribute("data-status", "new");
  await expect(page.getByTestId("line-ibuprofen")).toContainText("Kidney function fell");
  await expect(page.getByTestId("pharmacy-allergies")).toContainText("Amoxicillin");
  const checks = page.getByTestId("pharmacy-checks");
  await expect(checks.locator('[data-check="duplicates"]')).toHaveAttribute(
    "data-result",
    "action",
  );
  await expect(checks.locator('[data-check="allergy"]')).toHaveAttribute("data-result", "clear");
  await expect(checks.locator('[data-result="action"]')).toHaveCount(1);
  // The duplicate is settled with the hospital prescriber before anything is supplied.
  await expect(page.getByTestId("pharmacy-call")).toContainText("Dr Paul Adeyemi");
  await expect(page.getByTestId("pharmacy-call")).toContainText(
    "Take atorvastatin only. Do not take simvastatin.",
  );
  const labels = page.getByTestId("label-preview");
  await expect(labels).toContainText("ATORVASTATIN 40 MG TABLET");
  await expect(labels).toContainText("LISINOPRIL 20 MG TABLET");
  await expect(labels).not.toContainText("IBUPROFEN");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  await act(page, "dispense");
  await expect(page.getByTestId("pharmacy-supplied")).toContainText("Simvastatin 20 mg tablet", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("pharmacy-scope")).toContainText("The discharge summary");
  const held = await readAs(page, "rosa", "rosa/medications/dispenses/simvastatin-day-53");
  expect(held.body).toContain("declined");
  // Read back: the supply is in Rosa's pod and in the pharmacy's own records.
  const dispensed = await readAs(page, "rosa", "rosa/medications/dispenses/atorvastatin-day-53");
  expect(dispensed.status).toBe(200);
  expect(dispensed.body).toContain("83367");
  const own = await readAs(page, "pharmacy", "pharmacy/dispensing/rosa-atorvastatin-day-53");
  expect(own.status).toBe(200);

  await expect(page.getByTestId("pharmacy-scope")).toContainText("Her prescriptions");
  await expect(
    page.getByRole("link", { name: "See “On hold: do not take” on Rosa's list" }),
  ).toHaveAttribute("href", /\/wallet\/health$/);

  // Rosa's own list: the held statin is no longer among what to take.
  await gotoStep(page, "health", "/wallet/health");
  await expect(page.getByTestId("med-held")).toContainText("Do not take simvastatin", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("med-take-now")).toContainText("Atorvastatin 40 mg");
  await expect(page.getByTestId("med-take-now")).not.toContainText("Simvastatin");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);

  // 5 and 6: what the pharmacy does not see, then the practice stops the duplicate statin.
  await gotoStep(page, "not-shared", "/pharmacy/queue");
  await gotoStep(page, "consultation", "/clinic/consultation");
  await act(page, "consultation");

  // 7. Refresh reads the list again: simvastatin is now stopped, with the practice's reason.
  await gotoStep(page, "pharmacy-refresh", "/pharmacy/queue");
  await expect(page.locator('[data-tour="pharmacy-refresh"]')).toBeEnabled({ timeout: 60_000 });
  // Only the pharmacy's historical record is loaded. Rosa's list has changed since the fill.
  expect(await page.getByTestId("pharmacy-supplied").innerText()).not.toContain(
    "On hold: do not take",
  );
  await act(page, "pharmacy-refresh");
  const refreshed = page.getByTestId("pharmacy-refreshed");
  await expect(refreshed.getByTestId("line-simvastatin")).toHaveAttribute("data-status", "stopped");
  await expect(refreshed.getByTestId("line-simvastatin")).toContainText("Duplicate statin");
  await expect(page.getByTestId("pharmacy-decided")).toContainText("stopped by Dr Lena Marsh");
  await expect(page.getByTestId("pharmacy-decided")).not.toContainText("had to call");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  const statin = await readAs(page, "rosa", "rosa/medications/simvastatin");
  expect(statin.body).toContain("Duplicate statin");

  // 8 and 9: Alex's view, then Rosa withdraws M2 (the tour's own revoke button).
  await gotoStep(page, "carer", "/wallet/health/shared");
  await gotoStep(page, "revoke", "/wallet/health/sharing");
  await act(page, "revoke");

  // Back at the dispensary: our records still read, Rosa's list is refused.
  await open(page, "./queue");
  await expect(page.getByTestId("pharmacy-supplied")).toBeVisible({ timeout: 60_000 });
  await page.locator('[data-tour="pharmacy-refresh"]').click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Rosa's data vault refused",
    { timeout: 60_000 },
  );
  expect((await readAs(page, "pharmacy", "rosa/medications/simvastatin")).status).toBe(403);
  expect(
    (await readAs(page, "pharmacy", "pharmacy/dispensing/rosa-atorvastatin-day-53")).status,
  ).toBe(200);
  await expectAccessible(page, OUTSIDE_LENS);
});

test("a reload during Rosa's last refusal still ends the hospital stay", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/wallet/health/requests?tour=medication-handover&step=grants");
  const lens = page.locator("solid-lens");
  const earlier = lens.getByRole("button", { name: "Do them for me" });
  await earlier.click();
  await expect(earlier).toHaveCount(0, { timeout: 60_000 });
  await page.getByRole("button", { name: /^Decline Corner/ }).click();
  await page.getByRole("button", { name: /^Decline Larch/ }).click();
  // Reload in the same task, after the choice but before its asynchronous writes can finish.
  const last = page.getByRole("button", { name: /^Decline Alex$/ });
  await Promise.all([
    page.waitForEvent("load"),
    last.evaluate((button: HTMLButtonElement) => {
      button.click();
      location.reload();
    }),
  ]);
  await expect(page.getByTestId("med-private")).toBeVisible({ timeout: 60_000 });
  await expect(lens).toHaveAttribute("ended", "");
  expect((await readAs(page, "rosa", "rosa/consents/m1-expired")).status).toBe(200);
  expect((await readAs(page, "hospital", "rosa/medications/lisinopril")).status).toBe(403);
  for (const code of ["m2", "m3", "m4"])
    expect((await readAs(page, "rosa", `rosa/policies/${code}`)).status, code).toBe(404);
});

// She could only approve all of them, or leave.
test("Rosa can decline the pharmacy, the practice and her son, and approve one later", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ height: 844, width: 390 });
  await startTour(page);
  await gotoStep(page, "discharge", "/hospital/discharge");
  await act(page, "discharge");
  await gotoStep(page, "grants", "/wallet/health/requests");
  for (const who of [/^Decline Corner/, /^Decline Larch/, /^Decline Alex$/])
    await page.getByRole("button", { name: who }).click();
  await expect(page.getByTestId("med-declined").getByRole("listitem")).toHaveCount(3);
  await expect(page.locator('[data-tour="wallet-med-approve"]')).toHaveCount(0);
  const end = page.locator("solid-lens[ended]");
  await expect(
    end.getByText("Rosa declined all three requests", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(end.getByRole("link", { name: "All demos" })).toBeVisible();
  await expect(page.getByTestId("med-private")).toContainText("No new access");
  await expect(page.getByTestId("med-approved")).toHaveCount(0);
  await expect(page.locator('solid-lens [data-bar="act"]')).toHaveCount(0);
  expect((await readAs(page, "rosa", "rosa/consents/m1-expired")).status).toBe(200);
  expect((await readAs(page, "hospital", "rosa/medications/lisinopril")).status).toBe(403);
  for (const code of ["m2", "m3", "m4"])
    expect((await readAs(page, "rosa", `rosa/policies/${code}`)).status, code).toBe(404);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);

  // The answers outlast a reload, and the practice's can be changed.
  await page.reload();
  const declined = page.getByTestId("med-declined");
  await expect(declined.getByRole("listitem")).toHaveCount(3, { timeout: 60_000 });
  await expect(end).toHaveAttribute("ended", "");
  await declined.getByRole("button", { name: /^Approve Larch/ }).click();
  await expect(page.getByTestId("med-approved")).toContainText("Larch Lane", { timeout: 60_000 });
  await expect(page.getByTestId("med-private")).toHaveCount(0);
  await expect(page.locator("solid-lens")).not.toContainText("Rosa declined all three requests");
  await expect(declined.getByRole("listitem")).toHaveCount(2);
  expect((await readAs(page, "clinic", "rosa/medications/lisinopril")).status).toBe(200);
  expect((await readAs(page, "pharmacy", "rosa/medications/lisinopril")).status).toBe(403);
  expect((await readAs(page, "alex", "rosa/medications/lisinopril")).status).toBe(403);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  await page.goto("/wallet/health/shared?holder=alex&tour=off");
  await expect(page.getByText("Nothing is shared with you yet.")).toBeVisible({ timeout: 60_000 });
});

// The son was told that he "keeps the dispensing records", with a "(403)", and the withdrawal was
// dated the day after it was made.
test("access that Rosa ends early is dated that day, and each party is told what it keeps", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await throughGrants(page);
  await gotoStep(page, "consultation", "/clinic/consultation");
  await expect(page.getByTestId("clinic-summary")).toContainText("See her within a week", {
    timeout: 60_000,
  });
  await act(page, "consultation");
  const visit = (await readAs(page, "rosa", "rosa/medications/provenance/simvastatin-day-60")).body;
  const day = /\d{4}-\d\d-\d\d(?=T)/.exec(visit)?.[0];
  await page.goto("/wallet/health/sharing?tour=medication-handover&step=carer");
  await page.getByRole("button", { name: /^Withdraw Alex$/ }).click();
  await expect(page.getByText("Alex could only read your list.")).toBeVisible({ timeout: 60_000 });
  expect(day).toBeDefined();
  expect((await readAs(page, "rosa", "rosa/consents/m4-withdrawn")).body).toContain(`${day}T`);
  await page.getByRole("button", { name: /^Withdraw Larch/ }).click();
  await expect(page.getByText(/It keeps its own chart/)).toBeVisible({ timeout: 60_000 });

  await page.goto("/wallet/health/shared?holder=alex&tour=off");
  const ended = page.getByTestId("med-ended");
  await expect(ended).toContainText("Rosa has ended your access to her list.", { timeout: 60_000 });
  await expect(page.getByRole("main")).not.toContainText("403");
  await expect(page.locator("solid-lens")).toContainText(
    "Alex could only read the list. He can no longer open it.",
  );
  await expect(page.locator("solid-lens")).not.toContainText("dispensing records it is required");
});

test("a second tab running the earlier steps cannot approve Rosa's three refusals", async ({
  page,
  context,
}) => {
  await page.goto("/wallet/health/requests?tour=medication-handover&step=grants");
  const earlier = { name: "Do them for me" };
  await page.locator("solid-lens").getByRole("button", earlier).click();
  await expect(page.getByTestId("med-request-M2")).toBeVisible({ timeout: 60_000 });
  for (const who of [/^Decline Corner/, /^Decline Larch/, /^Decline Alex$/])
    await page.getByRole("button", { name: who }).click();
  await expect(page.locator("solid-lens")).toHaveAttribute("ended", "");

  const other = await context.newPage();
  await other.goto("/pharmacy/queue?tour=medication-handover&step=dispense");
  await Promise.all([
    other.waitForEvent("load"),
    other.locator("solid-lens").getByRole("button", earlier).click(),
  ]);
  for (const reader of ["pharmacy", "clinic", "alex"])
    expect((await readAs(other, reader, "rosa/medications/lisinopril")).status, reader).toBe(403);
  for (const code of ["m2", "m3", "m4"])
    expect((await readAs(other, "rosa", `rosa/policies/${code}`)).status, code).toBe(404);
  await expect(other.getByTestId("med-private")).toBeVisible();
});

test("neither Rosa nor Alex is instructed to take both statins before the check", async ({
  page,
}) => {
  await throughGrants(page);
  for (const path of ["/wallet/health?tour=off", "/wallet/health/shared?holder=alex&tour=off"]) {
    await page.goto(path);
    await expect(page.getByTestId("med-simvastatin")).toContainText("Simvastatin");
    await expect(page.getByTestId("med-atorvastatin")).toContainText("Atorvastatin");
    const list = await page.getByRole("main").ariaSnapshot();
    expect.soft(list).not.toMatch(/Take now|4 medicines to take/);
    expect.soft(list).toMatch(/two statins/i);
  }
});

test("the receipt reports actual holds and separates past sharing from current access", async ({
  page,
}) => {
  await throughGrants(page);
  // The practice stops the old statin before the pharmacist opens the queue.
  await page.goto("/clinic/consultation?tour=off");
  await page.locator('[data-tour="clinic-save-consultation"]').click();
  await expect(page.getByTestId("clinic-saved")).toBeVisible();
  await open(page, "./queue");
  await page.locator('[data-tour="pharmacy-dispense"]').click();
  await expect(page.getByTestId("pharmacy-supplied")).toContainText("Atorvastatin");
  expect(
    (await readAs(page, "pharmacy", "pharmacy/dispensing/rosa-simvastatin-day-53")).status,
  ).toBe(404);
  expect
    .soft(await page.getByRole("main").innerText())
    .not.toMatch(/1 refill on hold|we must keep/);
  await page.goto("/wallet/health/sharing?tour=off");
  await page.getByRole("button", { name: "Withdraw Corner" }).click();
  await expect(page.getByTestId("med-grant-M2")).toContainText("Withdrawn");
  await open(page, "./queue");
  await page.locator('[data-tour="pharmacy-refresh"]').click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("refused");
  expect((await readAs(page, "pharmacy", "rosa/medications/simvastatin")).status).toBe(403);
  expect(
    (await readAs(page, "pharmacy", "pharmacy/dispensing/rosa-atorvastatin-day-53")).status,
  ).toBe(200);
  await expect(page.getByTestId("pharmacy-supplied")).toContainText("Atorvastatin");
  expect(await page.getByRole("main").innerText()).not.toMatch(
    /Rosa shares with us|her doctor can see it|now shows it/,
  );
});
