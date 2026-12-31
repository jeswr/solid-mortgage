// AUTHORED-BY GPT-6.3 Astra
import { expect, type Page, test } from "@playwright/test";
import { open, readAs } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";
import { pauseWrites } from "../../../test-support/pause-writes.ts";
import { stepDone } from "./demo.ts";

test.setTimeout(360_000);

const apply = "/fintech-lender/apply?tour=off";
const sharing = "/wallet/lending/sharing?tour=off";
const lender = "fintech-lender";
const lastRule = "maya/credentials/identity.acl";
const approve = (page: Page) => page.getByRole("button", { name: "Apply and share" });
const decline = (page: Page) => page.getByRole("button", { name: "Decline", exact: true });
const shared = (page: Page) =>
  page.getByTestId("fintech-access").getByText("Shared", { exact: true });

async function quote(page: Page) {
  await open(page, "/fintech-lender/apply?tour=small-dollar-lending&step=apply");
  const earlier = page.locator("solid-lens").getByRole("button", { name: "Do them for me" });
  await Promise.all([page.waitForEvent("load", { timeout: 180_000 }), earlier.click()]);
  await stepDone(page, "prove");
  await open(page, apply);
  await expect(approve(page)).toBeEnabled();
}

async function access(page: Page, status: number) {
  for (const name of ["cash-flow", "employment-income", "identity"]) {
    const path = `maya/credentials/${name}`;
    expect((await readAs(page, "maya", path)).status, path).toBe(200);
    expect.soft((await readAs(page, lender, path)).status, path).toBe(status);
  }
  const creditCheck = "maya/consents/l1-credit-report-authorisation";
  expect((await readAs(page, "maya", creditCheck)).status).toBe(200);
  expect.soft((await readAs(page, "bureau", creditCheck)).status).toBe(status);
  expect((await readAs(page, lender, "maya/credentials/credit-summary")).status).toBe(403);
  // Finchly's application does not control Alder's separate credit check.
  expect(
    (await readAs(page, "bureau", "maya/consents/a1-credit-report-authorisation")).status,
  ).toBe(200);
}

test("a closed application shares no subset of Maya's records and needs a new yes", async ({
  page,
}) => {
  await quote(page);
  await interruptWrite(page, approve(page), `/pods/${lastRule}`);
  await expect(decline(page)).toBeEnabled();
  await access(page, 403);
  await decline(page).click();
  await expect(page.getByTestId("fintech-declined")).toBeVisible();
  await open(page, sharing);
  await expect(page.getByTestId("sd-grant-a1")).toBeVisible();
  await expect.soft(page.getByTestId("sd-grant-l1")).not.toContainText("Has access");
  await access(page, 403);
  await open(page, apply);
  await expect(page.getByTestId("fintech-declined")).toBeVisible();
  await approve(page).click();
  await expect(shared(page)).toHaveCount(3);
  await access(page, 200);
});

test("a later no in another tab beats a slow application, including its credit authorization", async ({
  page,
  context,
}) => {
  await quote(page);
  const release = await pauseWrites(page, lastRule);
  await page.reload();
  const other = await context.newPage();
  await open(other, apply);
  await expect(decline(other)).toBeEnabled();
  await approve(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-pending", `/pods/${lastRule}`);
  await decline(other).click();
  await release(lastRule);
  await expect(approve(page)).toBeEnabled();
  await expect(page.getByTestId("fintech-declined")).toBeVisible();
  await expect(shared(other)).toHaveCount(0);
  await other.reload();
  await expect(other.getByTestId("fintech-declined")).toBeVisible();
  await access(other, 403);
  await approve(other).click();
  await expect(shared(page)).toHaveCount(3);
  await access(page, 200);
});
