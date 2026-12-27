// AUTHORED-BY Claude Opus 5.5
/**
 * The whole moving-house tour on the built site (flows.md section 2), step by step through the
 * tour engine, across the wallet, State Online Services, the county, the insurer and the bank:
 * every interactive step by its own tour button, every step's page checked for accessibility and
 * phone width, and each step's effect read back from the pods.
 */
import type {} from "@mortgage/tour/mount";
import { expect, type Page, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSideScroll,
  OUTSIDE_LENS,
  readAs,
} from "../../../test-support/e2e.ts";
import { pauseWrites } from "../../../test-support/pause-writes.ts";
import { act, gotoStep, onStep, startTour, stepDone } from "./demo.ts";

test.setTimeout(600_000);

async function checkPage(page: Page): Promise<void> {
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
}

/**
 * Poll an organisation's record until it holds `text`: a back office acts a moment after the
 * event, and until then its record is the old address.
 */
async function eventuallyHolds(page: Page, agent: string, path: string, text: string) {
  await expect
    .poll(async () => (await readAs(page, agent, path)).body, { timeout: 60_000 })
    .toContain(text);
}

/** An organisation's page shows the address it had, the one it has now and when that changed. */
async function expectBeforeAndNow(page: Page, before: string, now: string, times: number) {
  const change = page.getByTestId("mh-held-change");
  await expect(change).toContainText(now, { timeout: 60_000 });
  await expect(change.locator("s")).toHaveText(before);
  await expect(page.getByTestId("mh-held-history").getByRole("listitem")).toHaveCount(times);
}

const OLD = "208 Fenwick Street, Apt 3";

const metric = (page: Page, key: string) => page.locator(`[data-metric="moving-house.${key}"]`);

test("the moving-house tour, all ten steps, with the pods read back", async ({ page }) => {
  // 1. One address, kept by Alex.
  await startTour(page);
  await expect(page.getByTestId("mh-consumers")).toHaveText("Only you", { timeout: 60_000 });
  await checkPage(page);
  const before = await readAs(page, "alex", "alex/profile/address");
  expect(before.status).toBe(200);
  expect(before.body).toContain("Fenwick Street");

  // 2. Change it once, with the deed.
  await gotoStep(page, "change", "/wallet/moving/address");
  // The planted mistake: the old flat's unit, marked as carried over. Alex misses it.
  await expect(page.getByLabel("Unit")).toHaveValue("Apt 3");
  await expect(page.getByText("Filled in from your old address")).toBeVisible();
  await checkPage(page);
  await act(page, "change");
  await expect(page.getByText("No organization has it yet.")).toBeVisible();
  await expect(page.locator('[data-tour="wallet-mh-correct-unit"]')).toHaveCount(0);
  const saved = await readAs(page, "alex", "alex/profile/address");
  expect(saved.body).toContain("Larch Lane");
  expect(saved.body).toContain("/alex/mortgage/closing/recording-receipt");

  // 3. Choose who should know: six standing grants; bank, payroll and servicer read at once.
  await gotoStep(page, "who", "/wallet/moving/who");
  // The state's permission is the only wider one (deed receipt, licence), and Alex is told so
  // before approving: it used to be described as reading the address and nothing more.
  await expect(page.getByText(/^Also reads your deed receipt/)).toHaveCount(1);
  await checkPage(page);
  await act(page, "who");
  for (const code of ["h1", "h2", "h3", "h4", "h5", "h6"]) {
    expect((await readAs(page, "alex", `alex/policies/${code}`)).status).toBe(200);
    expect((await readAs(page, "alex", `alex/consents/${code}-given`)).status).toBe(200);
  }
  for (const [holder, copy] of [
    ["bank", "bank/customers/alex-address"],
    ["payroll", "payroll/employees/alex-address"],
    ["servicer", "servicer/accounts/alex-address"],
  ] as const) {
    await eventuallyHolds(page, holder, copy, "Larch Lane");
  }
  // The address's access rules name the six organisations and nobody else. (Read as Alex: a
  // test-side read as an organisation would itself count in the ledger.)
  const acl = (await readAs(page, "alex", "alex/profile/address.acl")).body;
  for (const holder of ["state", "county", "bank", "insurer", "payroll", "servicer"])
    expect(acl).toContain(`/pods/${holder}/profile/card#me`);
  expect(acl).not.toContain("/pods/lender/");

  // 4. Driver Services reads, then re-issues.
  await gotoStep(page, "driver-services", "/state/driver-services");
  await expect(page.getByTestId("state-address")).toContainText("14 Larch Lane", {
    timeout: 60_000,
  });
  await checkPage(page);
  await act(page, "driver-services");
  const licences = page.getByTestId("state-licence").getByRole("listitem");
  await expect(licences).toHaveCount(2, { timeout: 60_000 });
  await expect(licences.first()).toContainText("Valid");
  await expect(licences.first()).toContainText("14 Larch Lane");
  await expect(licences.last()).toContainText("Withdrawn");
  await expect(licences.last()).toContainText(OLD);
  expect((await readAs(page, "alex", "alex/identity/driver-licence")).body).toContain("Larch Lane");

  // 5. The county treasurer reads it.
  await gotoStep(page, "treasurer", "/county/moving/treasurer");
  await expectBeforeAndNow(page, OLD, "14 Larch Lane, Apt 3", 2);
  // The treasurer's own parcel record catches the unit: a house has none.
  await expect(page.getByTestId("mh-held-check")).toContainText("Check the unit: Apt 3");
  // So the bill goes to the parcel's address, not to a unit it does not have.
  await expect(page.getByRole("row", { name: /half-year bill/ }).locator("strong")).toHaveText(
    "14 Larch Lane",
  );
  await checkPage(page);
  expect((await readAs(page, "county", "county/treasurer/alex-address")).body).toContain(
    "/alex/profile/address",
  );

  // 6. The insurer updates the car policy.
  await gotoStep(page, "insurer", "/insurer/moving/policies");
  await expectBeforeAndNow(page, OLD, "14 Larch Lane, Apt 3", 2);
  await expect(page.getByRole("listitem").filter({ hasText: "$1,148 a year" })).toContainText(
    "No change",
  );
  await expect(page.getByText(/Illustrative premium, not a quote/)).toBeVisible();
  await checkPage(page);
  expect((await readAs(page, "insurer", "insurer/policyholders/alex-address")).status).toBe(200);

  // 7. Six readers, one record.
  await gotoStep(page, "readers", "/wallet/moving/readers");
  await expect(metric(page, "organisations")).toHaveAttribute("data-value", "6", {
    timeout: 60_000,
  });
  await expect(metric(page, "records")).toHaveAttribute("data-value", "1");
  await checkPage(page);

  // 8. Withdraw Alder Bank's grant: the rule is removed, the bank is refused at once.
  await gotoStep(page, "revoke-bank", "/wallet/moving/sharing");
  await checkPage(page);
  await act(page, "revoke-bank");
  expect((await readAs(page, "alex", "alex/consents/h3-withdrawn")).status).toBe(200);
  const after = (await readAs(page, "alex", "alex/profile/address.acl")).body;
  expect(after).not.toContain("/pods/bank/");
  expect(after).toContain("/pods/payroll/profile/card#me");

  // 9. Correct the unit, a week later: five read it again; the bank's read is refused (403).
  await gotoStep(page, "correction", "/wallet/moving/address");
  await expect(
    page.getByText("The state and the county have both flagged it.", { exact: false }),
  ).toBeVisible({ timeout: 60_000 });
  await checkPage(page);
  await act(page, "correction");
  for (const copy of [
    ["payroll", "payroll/employees/alex-address"],
    ["servicer", "servicer/accounts/alex-address"],
    ["state", "state/licensing/alex-address"],
    ["county", "county/treasurer/alex-address"],
    ["insurer", "insurer/policyholders/alex-address"],
  ] as const) {
    await expect
      .poll(async () => (await readAs(page, copy[0], copy[1])).body, { timeout: 60_000 })
      .not.toContain("Apt 3");
  }
  // The wallet says who has the correction and who was refused.
  for (const holder of ["state", "county", "insurer", "payroll", "servicer"])
    await expect(page.getByTestId(`mh-reach-${holder}`)).toContainText("Updated");
  await expect(page.getByTestId("mh-reach-bank")).toContainText("Refused");
  await expect(page.getByTestId("mh-reach-bank")).toContainText("14 Larch Lane, Apt 3");
  const stale = await readAs(page, "bank", "bank/customers/alex-address");
  expect(stale.body).toContain("Apt 3");
  expect(stale.body).toContain("invalidatedAtTime");

  // The bank says what happened: it asked, and was refused. It used to say when Alex moved, which
  // it could not know.
  await page.goto("/bank/moving/address");
  await expect(page.getByTestId("mh-held-stale")).toContainText(
    /We asked your data vault for your address on .* and it refused, so we treat this one as out of date/,
    { timeout: 60_000 },
  );
  await checkPage(page);

  // 10. The journey ledger: totals counted from the log.
  await gotoStep(page, "ledger", "/wallet/moving/ledger");
  await expect(metric(page, "reads")).toHaveAttribute("data-value", "11", { timeout: 60_000 });
  await expect(metric(page, "records")).toHaveAttribute("data-value", "1");
  await expect(metric(page, "organisations")).toHaveAttribute("data-value", "6");
  await expect(metric(page, "denied")).toHaveAttribute("data-value", "1");
  // The Lens counts every read of the vault: this page says what the twelfth was.
  await expect(page.getByTestId("mh-all-reads")).toContainText(
    "12 reads of your vault in all: 11 of your address, and 1 of your deed receipt",
  );
  await checkPage(page);

  // Every step of the tour is done.
  const done = await page.evaluate(
    () => (window as unknown as { __demo: { state(): { done: string[] } } }).__demo.state().done,
  );
  expect([...done].sort()).toEqual(
    [
      "address",
      "change",
      "who",
      "driver-services",
      "treasurer",
      "insurer",
      "readers",
      "revoke-bank",
      "correction",
      "ledger",
    ].sort(),
  );
});

// The county and the insurer used to say "the record below is unchanged" over an empty page.
test("a page opened before the story starts sends the visitor to its first step", async ({
  page,
}) => {
  for (const at of [
    "/insurer/moving/policies",
    "/county/moving/treasurer",
    "/state/driver-services",
  ]) {
    await page.goto(at);
    const start = page.getByTestId("mh-not-started");
    await expect(start).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText(/below is unchanged/)).toHaveCount(0);
    await expect(start.getByRole("link", { name: "Start in Alex's wallet" })).toHaveAttribute(
      "href",
      "/wallet/moving?step=address&tour=moving-house",
    );
  }
  await page.getByRole("link", { name: "Start in Alex's wallet" }).click();
  await onStep(page, "address");
});

test("after the tour, the bank's page says its copy is out of date; payroll's is current", async ({
  page,
}) => {
  await startTour(page);
  for (const [step, at] of [
    ["change", "/wallet/moving/address"],
    ["who", "/wallet/moving/who"],
  ] as const) {
    await gotoStep(page, step, at);
    await act(page, step);
  }
  await eventuallyHolds(page, "bank", "bank/customers/alex-address", "Larch Lane");
  await page.goto("/bank/moving/address");
  await expect(page.getByTestId("mh-held-address")).toContainText("14 Larch Lane", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("mh-held-stale")).toHaveCount(0);
  await checkPage(page);

  await page.goto("/wallet/moving/sharing?tour=moving-house&step=revoke-bank");
  await onStep(page, "revoke-bank");
  await act(page, "revoke-bank");
  await gotoStep(page, "correction", "/wallet/moving/address");
  await act(page, "correction");
  // The bank's back office runs in this tab: let it mark its copy before the page changes.
  await expect
    .poll(async () => (await readAs(page, "bank", "bank/customers/alex-address")).body, {
      timeout: 60_000,
    })
    .toContain("invalidatedAtTime");

  // From the wallet's list to the bank's own page, as a visitor would.
  await page.getByRole("link", { name: "See Alder's record" }).click();
  await page.waitForURL((url) => url.pathname === "/bank/moving/address");
  await expect(page.getByTestId("mh-held-stale")).toBeVisible({ timeout: 60_000 });
  await expectBeforeAndNow(page, OLD, "14 Larch Lane, Apt 3", 2);
  await expect(page.getByText("Held until you confirm your address")).toBeVisible();
  await checkPage(page);
  await page.goto("/payroll/moving/address");
  await expect(page.getByTestId("mh-held-address")).not.toContainText("Apt 3", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("mh-held-stale")).toHaveCount(0);
  await expectBeforeAndNow(page, "14 Larch Lane, Apt 3", "14 Larch Lane", 3);
  await checkPage(page);
  await page.goto("/servicer/moving/address");
  await expectBeforeAndNow(page, "14 Larch Lane, Apt 3", "14 Larch Lane", 3);
  await expect(page.getByTestId("mh-held-check")).toContainText("Matches the property");
  await checkPage(page);
});

test("clearing Unit on moving day leaves nothing to correct the following week", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await page.getByLabel("Unit").fill("");
  await act(page, "change");
  const saved = await readAs(page, "alex", "alex/profile/address");
  expect(saved.status).toBe(200);
  expect(saved.body).toContain("Larch Lane");
  expect(saved.body).not.toContain("Apt 3");
  await expect.soft(page.getByText("No organization has it yet.")).toBeVisible({ timeout: 4_000 });
  expect.soft(await page.getByText(/Correction saved/).count()).toBe(0);
  await gotoStep(page, "who", "/wallet/moving/who");
  await act(page, "who");
  await gotoStep(page, "driver-services", "/state/driver-services");
  await act(page, "driver-services");
  const guide = page.locator("solid-lens");
  await expect.soft(guide).not.toContainText("the state asks Alex to check", { timeout: 2_000 });
  await gotoStep(page, "treasurer", "/county/moving/treasurer");
  await eventuallyHolds(page, "county", "county/treasurer/alex-address", "Larch Lane");
  await gotoStep(page, "insurer", "/insurer/moving/policies");
  await eventuallyHolds(page, "insurer", "insurer/policyholders/alex-address", "Larch Lane");
  await gotoStep(page, "readers", "/wallet/moving/readers");
  await expect(metric(page, "organisations")).toHaveAttribute("data-value", "6");
  await gotoStep(page, "revoke-bank", "/wallet/moving/sharing");
  await act(page, "revoke-bank");
  await gotoStep(page, "correction", "/wallet/moving/address");

  await expect(page.getByTestId("mh-consumers")).toBeVisible();
  await expect.soft(page.getByTestId("mh-consumers")).not.toContainText("Alder");
  await expect(page.getByRole("main")).toContainText(/already correct|no correction/i, {
    timeout: 8_000,
  });
  await expect(guide).toContainText(/already correct|no correction/i);
  await expect(guide).not.toContainText(/Apt 3|Save correction/);
  await expect(guide.getByRole("button", { name: "Do it for me" })).toHaveCount(0);
  await expect(guide.getByRole("button", { name: /^Next/ })).toBeEnabled();
  await checkPage(page);
  await page.reload();
  await expect(guide.getByRole("button", { name: /^Next/ })).toBeEnabled();
  await guide.getByRole("button", { name: /^Next/ }).click();
  await onStep(page, "ledger");
  await expect(guide).not.toContainText("Apt 3");
  await expect(metric(page, "denied")).toHaveAttribute("data-value", "0");
  expect((await readAs(page, "alex", "alex/profile/address")).body).toBe(saved.body);
  const bank = await readAs(page, "bank", "bank/customers/alex-address");
  expect(bank.body).toContain("Larch Lane");
  expect(bank.body).not.toContain("invalidatedAtTime");
  await guide.getByRole("button", { name: /^Finish/ }).click();
  await expect(guide).toHaveAttribute("ended", "");
  await expect(guide).not.toContainText(/read the correction|was refused|out of date/);
});

test("approval is finished once the bank, payroll and servicer have the new address on file", async ({
  page,
}) => {
  // Moving on at once used to cut the bank off after reading the address and before saving it.
  // The back offices run in a worker of the open page; here the bank takes a second to save.
  page.on("worker", (worker) => {
    void worker
      .evaluate(() => {
        const fetch = self.fetch.bind(self);
        self.fetch = async (input, options) => {
          if (
            input instanceof Request &&
            input.method === "PUT" &&
            input.url.endsWith("/customers/alex-address")
          )
            await new Promise((resolve) => setTimeout(resolve, 1000));
          return fetch(input, options);
        };
      })
      .catch(() => undefined);
  });
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await act(page, "change");
  await gotoStep(page, "who", "/wallet/moving/who");
  await act(page, "who");
  await gotoStep(page, "driver-services", "/state/driver-services");
  for (const [owner, path] of [
    ["bank", "bank/customers/alex-address"],
    ["payroll", "payroll/employees/alex-address"],
    ["servicer", "servicer/accounts/alex-address"],
  ] as const)
    expect.soft((await readAs(page, owner, path)).body).toContain("Larch Lane");
});

test("ending the county's access before its step does not hold the visitor there", async ({
  page,
}) => {
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await act(page, "change");
  await gotoStep(page, "who", "/wallet/moving/who");
  await act(page, "who");
  await page.goto("/wallet/moving/sharing?tour=off");
  await page.getByRole("button", { name: /^Withdraw .*Marlow County/ }).click();
  await expect(page.getByRole("button", { name: /^Share again with .*Marlow/ })).toBeVisible();
  await page.goto("/county/moving/treasurer?tour=moving-house&step=treasurer");
  await onStep(page, "treasurer");
  const guide = page.locator("solid-lens");
  await guide.getByRole("button", { name: /^(Next|Skip)/ }).click();
  await onStep(page, "insurer");
});

test("Next waits for the treasurer and the insurer to finish saving the new address", async ({
  page,
}) => {
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await act(page, "change");
  await gotoStep(page, "who", "/wallet/moving/who");
  await act(page, "who");
  await gotoStep(page, "driver-services", "/state/driver-services");
  await act(page, "driver-services");
  const steps = [
    ["treasurer", "/county/moving/treasurer", "county", "county/treasurer/alex-address"],
    ["insurer", "/insurer/moving/policies", "insurer", "insurer/policyholders/alex-address"],
  ] as const;
  const release = await pauseWrites(page, ...steps.map(([, , , path]) => path));
  const guide = page.locator("solid-lens");
  for (const [step, route, owner, path] of steps) {
    await gotoStep(page, step, route);
    await expect(page.locator("html")).toHaveAttribute("data-pending", `/pods/${path}`, {
      timeout: 60_000,
    });
    expect((await readAs(page, owner, path)).body).toContain("Fenwick Street");
    expect.soft(await page.evaluate(() => window.__demo?.state()?.done)).not.toContain(step);
    const forward = guide.getByRole("button", { name: /^(Next|Skip)/ });
    await expect
      .soft(forward.and(page.locator(':enabled:not([aria-disabled="true"])')))
      .toHaveCount(0, { timeout: 1000 });
    await release(path);
    await stepDone(page, step, 20_000);
    await eventuallyHolds(page, owner, path, "Larch Lane");
    await expect(guide.getByRole("button", { name: /^Next/ })).toBeEnabled();
    await page.reload();
    await onStep(page, step);
    await expect(guide.getByRole("button", { name: /^Next/ })).toBeEnabled();
  }
});

test("Next recognizes a saved address when the file was first opened outside the guide", async ({
  page,
}) => {
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await act(page, "change");
  await gotoStep(page, "who", "/wallet/moving/who");
  await act(page, "who");
  await gotoStep(page, "driver-services", "/state/driver-services");
  await act(page, "driver-services");
  for (const [step, route] of [
    ["treasurer", "/county/moving/treasurer"],
    ["insurer", "/insurer/moving/policies"],
  ] as const) {
    await page.goto(`${route}?tour=off`);
    await expectBeforeAndNow(page, OLD, "14 Larch Lane", 2);
    await page.goto(`${route}?tour=moving-house&step=${step}`);
    await onStep(page, step);
    await expectBeforeAndNow(page, OLD, "14 Larch Lane", 2);
    await expect
      .soft(page.locator("solid-lens").getByRole("button", { name: /^Next/ }))
      .toBeEnabled({ timeout: 5_000 });
  }
  await page.goto("/wallet/moving/sharing?tour=off");
  await page.getByRole("button", { name: "Withdraw Alder Bank" }).click();
  await expect(page.getByRole("button", { name: "Share again with Alder Bank" })).toBeVisible();
  expect((await readAs(page, "bank", "alex/profile/address")).status).toBe(403);
  await page.goto("/wallet/moving/sharing?tour=moving-house&step=revoke-bank");
  await onStep(page, "revoke-bank");
  await expect(page.locator("solid-lens").getByRole("button", { name: /^Next/ })).toBeEnabled();
});
