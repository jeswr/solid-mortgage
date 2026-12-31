// AUTHORED-BY GPT-6.3 Astra
import { beatsBefore } from "@mortgage/content/mortgage/catch-up";
import { DAY } from "@mortgage/content/mortgage/facts";
import { podUrl, putResource, readDataset } from "@mortgage/content/mortgage/world";
import { ClosingDisclosure, LoanEstimate } from "@mortgage/data-model";
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, type Page, test } from "@playwright/test";
import { DataFactory } from "n3";
import { pauseMortgageWrite } from "../../../test-support/mortgage-write.ts";
import { fetchAs, helper, runBeats } from "./pods.ts";

async function before(page: Page, step: string) {
  const setup = await helper(page);
  await runBeats(
    setup.helperPage,
    (await beatsBefore(step)).map((beat) => beat.name),
  );
  return setup;
}

for (const [name, step, target, day] of [
  ["loan-estimate", "intent-to-proceed", "lender-intent-to-proceed", DAY.loanEstimate],
  ["closing-disclosure", "cd-received", "lender-cd-received", DAY.closingDisclosure],
] as const) {
  test(`a delayed first ${name} delivery preserves both confirmed copies`, async ({
    page,
    context,
  }) => {
    const { helperPage, world } = await before(page, step);
    const path = `loans/JHL-1001/records/${name}`;
    const url = podUrl(world, "lender", path);
    const late = await pauseMortgageWrite(page, new URL(url).pathname, true);
    await page.goto("disclosures?tour=off");
    await late.paused();
    const other = await context.newPage();
    await other.goto(`disclosures?tour=mortgage&step=${step}`);
    const answer = other.locator(`[data-tour="${target}"]`);
    await answer.click();
    const confirmed =
      name === "loan-estimate" ? "You said you intend to proceed" : "Receipt confirmed";
    await expect(answer).toHaveText(confirmed);
    const arrived = page.waitForResponse(
      (response) => response.url() === url && response.request().method() === "PUT",
    );
    await late.resume();
    await arrived;
    await expect(page.locator(`[data-tour="${target}"]`)).toHaveText(confirmed);
    await other.reload();
    await expect(answer).toHaveText(confirmed);
    for (const [owner, iri] of [
      ["lender", url],
      ["alex", podUrl(world, "alex", `mortgage/juniper/${name}`)],
    ] as const) {
      const data = await readDataset(fetchAs(helperPage, owner), iri);
      const date =
        name === "loan-estimate"
          ? new LoanEstimate(iri, data, DataFactory).intentToProceedDate
          : new ClosingDisclosure(iri, data, DataFactory).receivedDate;
      expect(date?.toISOString().slice(0, 10)).toBe(world.calendar.date(day));
    }
    await expect(other.locator("solid-lens").getByRole("button", { name: /^Next/ })).toBeEnabled({
      timeout: 15000,
    });
  });
}

test("repeating an unconfirmed delivery does not stand for Alex's receipt", async ({
  page,
  context,
}) => {
  const { helperPage, world } = await before(page, "cd-received");
  await page.goto("disclosures?tour=mortgage&step=cd-received");
  const answer = page.locator('[data-tour="lender-cd-received"]');
  await expect(answer).toBeEnabled();
  const iri = podUrl(world, "alex", "mortgage/juniper/closing-disclosure");
  const lender = fetchAs(helperPage, "lender");
  const delivery = new ClosingDisclosure(iri, await readDataset(lender, iri), DataFactory);
  expect(delivery.receivedDate).toBeUndefined();
  await putResource(lender, delivery);
  const room = await context.newPage();
  await room.goto(appUrl("title", "/files/STE-2026-0417/closing", { tour: "off" }));
  const sign = room.locator('[data-tour="title-sign"]');
  await expect(sign).toBeVisible();
  await expect(sign).toBeDisabled();
  const next = page.locator("solid-lens").getByRole("button", { name: /^Next/ });
  await expect(next).toHaveCount(0);
  await answer.click();
  await expect(next).toBeEnabled({ timeout: 15000 });
  await expect(sign).toBeEnabled();
});

test("an interrupted filing leaves a way to finish the receipt without changing the date", async ({
  page,
}) => {
  const { helperPage, world } = await before(page, "cd-received");
  await page.goto("disclosures?tour=mortgage&step=cd-received");
  const confirm = page.locator('[data-tour="lender-cd-received"]');
  await expect(confirm).toBeEnabled();
  const waiting = await pauseMortgageWrite(
    page,
    "/pods/lender/loans/JHL-1001/records/closing-disclosure-receipt",
  );
  await confirm.click();
  await waiting.paused();
  const iri = podUrl(world, "alex", "mortgage/juniper/closing-disclosure");
  const copy = async () =>
    new ClosingDisclosure(iri, await readDataset(fetchAs(helperPage, "alex"), iri), DataFactory);
  const date = (await copy()).receivedDate;
  expect(date).toBeDefined();
  await page.reload();
  await expect(confirm).toHaveText("Finish recording receipt");
  const appointment = await page.context().newPage();
  await appointment.goto(appUrl("lender", "closing", { tour: "off" }));
  await expect(appointment.getByRole("heading", { name: "Your appointment" })).toBeVisible();
  await expect(appointment.getByRole("link", { name: /finish recording/i })).toBeVisible({
    timeout: 3000,
  });
  await appointment.close();
  const next = page.locator("solid-lens").getByRole("button", { name: /^Next/ });
  await expect(next).toHaveCount(0);
  await confirm.click();
  await expect(next).toBeEnabled({ timeout: 15000 });
  await expect(confirm).toHaveText("Receipt confirmed");
  expect((await copy()).receivedDate).toEqual(date);
});

test("Submit stays disabled until the receipt replaces the application button", async ({
  page,
}) => {
  await before(page, "apply-submit");
  await page.goto("application?tour=mortgage&step=apply-submit");
  const submit = page.locator('[data-tour="lender-submit-application"]');
  await expect(submit).toBeEnabled();
  // Polling after the fact misses the window in which a second press is accepted.
  const enabled = await submit.evaluateHandle((el) => {
    const reopened: string[] = [];
    new MutationObserver(() => {
      if (el.isConnected && el.matches(":enabled")) reopened.push(el.textContent ?? "");
    }).observe(el, { attributes: true, attributeFilter: ["disabled"] });
    return reopened;
  });
  await submit.click();
  await expect(page.getByText(/copy of the application is in your data vault/i)).toBeVisible();
  await expect(submit).toHaveCount(0);
  expect(await enabled.jsonValue()).toEqual([]);
});

test("Submit finishes an interrupted application copy before promising it reached Alex", async ({
  page,
}) => {
  const { world, helperPage } = await before(page, "apply-submit");
  await page.goto("application?tour=mortgage&step=apply-submit");
  const submit = page.locator('[data-tour="lender-submit-application"]');
  await expect(submit).toBeEnabled();
  const held = await pauseMortgageWrite(page, "/pods/alex/mortgage/juniper/application");
  await submit.click();
  await held.paused();
  await page.reload();
  const file = podUrl(world, "lender", "loans/JHL-1001/application");
  const personal = podUrl(world, "alex", "mortgage/juniper/application");
  const original = await fetchAs(helperPage, "lender")(file);
  expect(original.status).toBe(200);
  expect((await fetchAs(helperPage, "alex")(personal)).status).toBe(404);
  await expect(page.getByText("Alex Rivera").first()).toBeVisible();
  await expect(page.getByText(/copy of the application is in your data vault/i)).toHaveCount(0);
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveAccessibleName(/finish|send.*copy/i);
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT" && request.url() === file) writes.push(file);
  });
  await submit.click();
  await expect(page.getByText(/copy of the application is in your data vault/i)).toBeVisible();
  await expect(page.locator("solid-lens").getByRole("button", { name: /^Next/ })).toBeEnabled({
    timeout: 15000,
  });
  expect((await fetchAs(helperPage, "alex")(personal)).status).toBe(200);
  expect(await (await fetchAs(helperPage, "lender")(file)).text()).toBe(await original.text());
  expect(writes).toEqual([]);
});

test("loan amount and term are identified as fixed demo defaults", async ({ page }) => {
  await before(page, "apply-submit");
  await page.goto("application?tour=off");
  const fields = page.getByRole("region", { name: /Loan and property/ });
  await expect(fields).toContainText("$340,000");
  await expect(fields).toContainText("30-year fixed");
  await expect(fields.getByText(/demo default/i)).toHaveCount(2);
  await expect(fields).not.toContainText("Chosen by you");
});
