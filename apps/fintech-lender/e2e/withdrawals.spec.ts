// AUTHORED-BY GPT-6.3 Astra
import { expect, type Page, test } from "@playwright/test";
import { open, readAs } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";
import { stepDone } from "./demo.ts";

test.setTimeout(360_000);

const lender = "fintech-lender";
const access = "/wallet/lending/sharing?tour=off";
const papers = "maya/loans/finchly/disclosure";
const summary = "maya/credentials/cash-flow";
const authority = "maya/consents/l1-credit-report-authorisation";
const permission = (page: Page, code: string) => page.getByTestId(`sd-grant-${code}`);

async function accepted(page: Page) {
  await open(page, "/fintech-lender/decision?tour=small-dollar-lending&step=decision");
  const guide = page.locator("solid-lens");
  await Promise.all([
    page.waitForEvent("load", { timeout: 180_000 }),
    guide.getByRole("button", { name: "Do them for me" }).click(),
  ]);
  await stepDone(page, "apply");
  await page.locator('[data-tour="fintech-accept"]').click({ timeout: 90_000 });
  await expect(page.getByTestId("fintech-disclosed")).toBeVisible();
  await open(page, access);
  await expect(permission(page, "l3")).toContainText("Has access");
  for (const path of [papers, summary]) expect((await readAs(page, lender, path)).status).toBe(200);
  expect((await readAs(page, "bureau", authority)).status).toBe(200);
}

test("interrupted withdrawals end only the selected permission, in either drawer", async ({
  page,
}) => {
  await accepted(page);
  await interruptWrite(
    page,
    permission(page, "l1").getByRole("button"),
    "/pods/maya/credentials/identity.acl",
  );
  await expect(permission(page, "l1")).toBeVisible();
  for (const name of ["cash-flow", "employment-income", "identity"]) {
    const path = "maya/credentials/" + name;
    expect((await readAs(page, "maya", path)).status).toBe(200);
    expect.soft((await readAs(page, lender, path)).status).toBe(403);
  }
  expect((await readAs(page, "bureau", authority)).status).toBe(403);
  expect((await readAs(page, lender, papers)).status).toBe(200);
  expect.soft(await permission(page, "l1").innerText()).toContain("Withdrawn");
  await expect(permission(page, "l3")).toContainText("Has access");
  await interruptWrite(
    page,
    permission(page, "l3").getByRole("button"),
    "/pods/maya/consents/l3-withdrawn",
  );
  await expect(permission(page, "l3")).toBeVisible();
  expect((await readAs(page, "maya", papers)).status).toBe(200);
  expect((await readAs(page, lender, papers)).status).toBe(403);
  expect(await permission(page, "l3").innerText()).toContain("Withdrawn");
  await expect(page.getByTestId("sd-withdrawn")).toContainText("Finchly's access has ended");
});

test("Maya sees a real notice and the refusal after it, even if delivery was interrupted", async ({
  page,
}) => {
  // A refusal before the loan exists does not count as a reply to a later withdrawal.
  await open(page, access);
  await expect(page.getByText("You have not shared anything yet.", { exact: false })).toBeVisible();
  expect((await readAs(page, lender, papers)).status).toBe(403);
  await accepted(page);
  await page.evaluate(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, options) => {
      if (
        input instanceof Request &&
        input.method === "POST" &&
        new URL(input.url).pathname === "/pods/fintech-lender/inbox/"
      ) {
        document.documentElement.dataset.pending = "notice";
        return new Promise<Response>(() => {});
      }
      return original(input, options);
    };
  });
  await permission(page, "l3").getByRole("button").click();
  await expect(page.locator("html")).toHaveAttribute("data-pending", "notice");
  await page.reload();
  await expect(page.getByTestId("sd-withdrawn")).toBeVisible();
  expect((await readAs(page, lender, "fintech-lender/inbox/")).body).toContain(
    "grant-withdrawn-l3",
  );
  await expect(page.getByTestId("sd-withdrawn")).toContainText("Your data vault refused.");
  await expect
    .poll(
      async () => (await readAs(page, lender, "fintech-lender/loans/fl-2048-access-ended")).status,
    )
    .toBe(200);
  expect((await readAs(page, lender, papers)).status).toBe(403);
  expect((await readAs(page, lender, summary)).status).toBe(200);
  expect((await readAs(page, "bureau", authority)).status).toBe(200);
});

test("Finchly shows the actual end of servicing access when the year runs out", async ({
  page,
}) => {
  await accepted(page);
  const servicing = "/fintech-lender/servicing?tour=off";
  const permissions = page.getByTestId("fintech-permissions");
  await open(page, servicing);
  await expect(permissions).toContainText("For 12 months");
  await expect(page.locator('[data-tour="fintech-pay"]')).toBeEnabled();

  // Move the demo calendar past both end dates, then let the wallet apply them.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const controller = navigator.serviceWorker.controller;
        if (!controller) throw new Error("No pod runtime");
        const channel = new MessageChannel();
        channel.port1.onmessage = ({ data }) => {
          channel.port1.close();
          if (data.ok) resolve();
          else reject(new Error(data.error));
        };
        controller.postMessage({ type: "day", day: 366 }, [channel.port2]);
      }),
  );
  await open(page, access);
  await expect(permission(page, "l3")).toContainText("Ended", { timeout: 60_000 });
  await open(page, servicing);
  await expect(permissions).toContainText("Ended");
  for (const path of [papers, summary]) {
    expect((await readAs(page, "maya", path)).status).toBe(200);
    expect((await readAs(page, lender, path)).status).toBe(403);
  }
  expect(await permissions.innerText()).not.toContain("For 12 months");
  await expect(permissions.getByText("Ended", { exact: true })).toHaveCount(2);
  await expect(page.getByRole("main")).not.toContainText("You can end either");
});
