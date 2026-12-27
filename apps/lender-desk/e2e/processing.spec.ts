// AUTHORED-BY GPT-6.3 Astra
import { DAY } from "@mortgage/content/mortgage/facts";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { expect, test } from "@playwright/test";
import { beats, openHarness, read, UP_TO_APPLICATION } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";

const loan = "loans/JHL-1001";
const submitted = [...UP_TO_APPLICATION, "pull-credit-and-run-aus", "deliver-loan-estimate"];

test("an interrupted second request can finish without a second order", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...submitted, "intend-to-proceed");
  await page.goto(`${loan}/verifications?tour=off`);
  const order = page.locator('[data-tour="desk-order-services"]');
  await expect(order).toBeEnabled();
  await interruptWrite(page, order, "/pods/alex/consents/g6-given");
  await expect(order).toBeEnabled();
  await expect(order).toHaveText(/resume/i);
  const before = await read(harness, "title", "inbox/");
  expect(before.status).toBe(200);
  await order.click();
  await expect(order).toHaveAccessibleDescription("Services ordered.");
  await expect(order).toBeDisabled();
  expect((await read(harness, "alex", "consents/g6-given")).status).toBe(200);
  expect((await read(harness, "title", "inbox/")).body).toBe(before.body);
});

test("Juniper waits for recorded intent before it orders paid services", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...submitted);
  await page.goto(`${loan}/verifications?tour=off`);
  await expect(page.getByText("JHL-1001-CR")).toBeVisible();
  const order = page.locator('[data-tour="desk-order-services"]');
  await expect(order).toBeDisabled();
  await expect(order).toHaveAccessibleDescription(/intent to proceed/i);
  await beats(harness, "intend-to-proceed");
  await expect(order).toBeEnabled();
});

test("the underwriter sees the next missing item until the file is complete", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...submitted, "intend-to-proceed", "order-services");
  await page.goto(`${loan}/conditions?tour=off`);
  const clear = page.locator('[data-tour="desk-refresh-clear"]');
  await expect(page.getByText(/outside the 10-day rule/)).toBeVisible();
  for (const [item, beat] of [
    [/appraisal/i, "submit-appraisal"],
    [/title/i, "issue-title-commitment"],
    [/insurance/i, "bind-insurance"],
  ] as const) {
    await expect(clear).toBeDisabled();
    await expect(clear).toHaveAccessibleDescription(item);
    expect((await read(harness, "lender", `${loan}/decision`)).status).toBe(404);
    await beats(harness, beat);
  }
  await expect(clear).toBeEnabled();
  await page.goto(`${loan}/closing?tour=off`);
  await expect(page.getByRole("main")).toContainText(/receipt of the Closing Disclosure/);
  await expect(page.getByRole("main")).toContainText(/three business days/);
});

test("the desk distinguishes the score used and a historical check from current access", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...submitted, "revoke-juniper");
  await page.goto(`${loan}/credit?tour=off`);
  await expect(page.getByRole("table", { name: /median score.*742/i })).toBeVisible();
  await page.goto(`${loan}/verifications?tour=off`);
  await expect(page.getByText(/at the time of the check/i).first()).toBeVisible();
  await page.locator('[data-tour="desk-read-again"]').click();
  const kept = page.getByTestId("kept-records");
  await expect(kept).toContainText("application");
  await expect(kept).not.toContainText("from closing day");
  await expect(kept).toContainText(/another way to verify/);
  await page.goto(`${loan}/1003?tour=off`);
  const file = page.getByRole("main");
  await expect(file).toContainText("$1,180, from the three-bureau report");
  await expect(file).not.toContainText("Each record came from Alex's vault");
  await expect(file).toContainText(/credit report directly from Quillon/i);
});

test("a sale awaiting a revised insurance record can finish without a second purchase", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(
    harness,
    ...submitted,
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
  );
  await page.goto(`${loan}/post-closing?tour=off`);
  const send = page.locator('[data-tour="desk-deliver-loan"]');
  await expect(send).toBeEnabled();
  const issued = "issued/evidence-of-insurance";
  const original = await read(harness, "insurer", issued);
  expect(original.status).toBe(200);
  await interruptWrite(page, send, `/pods/insurer/${issued}`);
  const purchase = await read(harness, "lender", `${loan}/records/purchase-confirmation`);
  expect(purchase.status).toBe(200);
  await expect(send).toBeEnabled();
  await expect(send).toHaveText(/resume/i);
  await send.click();
  await expect(send).toHaveAccessibleDescription(/delivered to Castellan/i);
  await expect(send).toBeDisabled();
  expect((await read(harness, "lender", `${loan}/records/purchase-confirmation`)).body).toBe(
    purchase.body,
  );
  expect((await read(harness, "insurer", issued)).body).not.toBe(original.body);
});

test("the sale and servicing notices show when sent and when effective", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(
    harness,
    ...submitted,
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
  );
  await page.goto(`${loan}/post-closing?tour=off`);
  await expect(page.getByRole("row", { name: /Notice of servicing transfer/ })).toHaveText(
    /issued \d{4}-\d\d-\d\d.*effective \d{4}-\d\d-\d\d/,
  );
  await expect(page.getByRole("row", { name: /eNote reference/i })).toContainText("MIN ");
  await expect(page.getByRole("main")).toContainText(/transfer of control.*separate/i);
  // Juniper can still reconcile the two filed disclosures when the vault is no longer shared.
  await page.goto(`${loan}/insurance?tour=off`);
  await expect(page.getByRole("main")).toContainText("c/o Marigold Loan Servicing");
  await expect(page.getByRole("main")).toContainText(/Evidence issued.*\d{4}-\d\d-\d\d/);
  await beats(harness, "connect-servicer", "revoke-juniper");
  await page.goto(`${loan}/insurance?tour=off`);
  await expect(page.getByRole("main")).toContainText("Juniper Home Loans, its successors");
  await expect(page.getByRole("main")).toContainText("original evidence");
  await page.goto(`${loan}/disclosures?tour=off`);
  const file = page.getByRole("main");
  await expect(file).toContainText("$86,310");
  await expect(file).toContainText("$86,350");
  await expect(file).toContainText("$9,810");
  await expect(file).toContainText("$9,850");
  await expect(file).toContainText(/\$40 .*recording fee/i);
  await page.goto(`${loan}/summary?tour=off`);
  const messages = page.getByRole("region", { name: "Inbox messages" }).locator("tbody tr");
  await expect(messages).toHaveCount(8);
  await expect(messages.first()).toContainText("Purchase confirmation");
  await expect(messages.nth(1)).toContainText("Recording confirmation");
  await expect(messages.nth(2)).toContainText("Closing confirmation");
  const days = await messages.locator("td:first-child").allTextContents();
  expect(days).toEqual([...days].sort().reverse());
});

test("declining interrupted orders turns off both permissions and still allows a fresh yes", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...submitted, "intend-to-proceed");
  await page.goto(`${loan}/verifications?tour=off`);
  const order = page.locator('[data-tour="desk-order-services"]');
  await interruptWrite(page, order, "/pods/alex/consents/g6-given");
  expect((await read(harness, "alex", "property/subject-property", "appraisal")).status).toBe(200);
  await page.getByRole("button", { name: "Decline", exact: true }).click();
  await expect(page.locator("main")).toContainText(/sharing (stays|is) off/i);
  for (const [who, path] of [
    ["appraisal", "property/subject-property"],
    ["appraisal", "property/purchase-agreement"],
    ["title", "property/purchase-agreement"],
    ["title", "profile/card"],
  ] as const) {
    expect((await read(harness, "alex", path, who)).status).toBe(403);
  }
  await page.reload();
  await expect(order).toHaveAccessibleName(/^Yes,/);
  await order.click();
  await expect(order).toHaveAccessibleDescription("Services ordered.");
  expect((await read(harness, "alex", "property/subject-property", "appraisal")).status).toBe(200);
  expect((await read(harness, "alex", "profile/card", "title")).status).toBe(200);
});

test("a reload after the first title rule still offers to finish the service requests", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await beats(harness, ...submitted, "intend-to-proceed");
  await page.goto(`${loan}/verifications?tour=mortgage&step=order-services`);
  const order = page.locator('[data-tour="desk-order-services"]');
  const next = page.locator("solid-lens").getByRole("button", { name: /^Next/ });
  await expect(order).toBeEnabled();
  await interruptWrite(page, order, "/pods/alex/profile/card.acl");
  await expect(page.getByText("JHL-1001-CR")).toBeVisible();
  for (const path of ["profile/card", "property/purchase-agreement"])
    expect((await read(harness, "alex", path, "title")).status).toBe(403);
  await expect(next).toHaveCount(0);
  await expect(order).toBeEnabled();
  await expect(order).toHaveText(/resume/i);
  const inbox = await read(harness, "title", "inbox/");
  await order.click();
  await expect(order).toHaveAccessibleDescription("Services ordered.");
  await expect(next).toBeEnabled({ timeout: 15_000 });
  for (const path of ["profile/card", "property/purchase-agreement"])
    expect((await read(harness, "alex", path, "title")).status).toBe(200);
  expect((await read(harness, "title", "inbox/")).body).toBe(inbox.body);
  await page.reload();
  await expect(next).toBeEnabled();
  await expect(order).toBeDisabled();
});

test("the delivery guide dates the sale first and the servicing notice when sent", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await beats(
    harness,
    ...submitted,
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
  );
  await page.goto(`${loan}/post-closing?tour=mortgage&step=deliver-loan`);
  const calendar = createDemoCalendar();
  const label = (day: number) =>
    calendar.clock(day).toLocaleDateString("en-US", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const guide = page.locator("solid-lens");
  const date = guide.locator(".step-meta .day");
  await expect(date).toContainText(label(DAY.sale));
  await page.locator('[data-tour="desk-deliver-loan"]').click();
  await expect(page.getByRole("row", { name: /Notice of servicing transfer/ })).toContainText(
    `issued ${calendar.date(DAY.transferNotice)}`,
  );
  await expect(guide.getByRole("button", { name: /^Next/ })).toBeEnabled();
  await expect(date).toContainText(label(DAY.transferNotice), { timeout: 3000 });
  await page.reload();
  await expect(date).toContainText(label(DAY.transferNotice));
});
