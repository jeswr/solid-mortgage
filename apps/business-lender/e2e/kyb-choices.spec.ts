// AUTHORED-BY GPT-6.3 Astra
import { expect, type Page, test } from "@playwright/test";
import { readAs } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";
import { pauseWrites } from "../../../test-support/pause-writes.ts";
import { act, gotoStep, startTour } from "./demo.ts";

const requests = "/wallet/kyb/requests?tour=off";
const sharing = "/wallet/kyb/sharing?tour=off";
const request = (page: Page) => page.getByTestId("kyb-request-k1");
const approve = (page: Page) => request(page).getByRole("button", { name: "Approve" });
const decline = (page: Page) => request(page).getByRole("button", { name: "Decline" });
const grant = (page: Page) => page.getByTestId("kyb-grant-k1");
const withdraw = (page: Page) => grant(page).getByRole("button", { name: "Withdraw Alder" });
const lastRule = "/pods/northwind/credentials/org-identity.acl";

async function register(page: Page) {
  await startTour(page);
  for (const [id, path] of [
    ["org-identity", "entity"],
    ["officer", "officers"],
    ["ownership", "ownership"],
  ] as const) {
    await gotoStep(page, id, `/registry/${path}`);
    await act(page, id);
  }
  await page.goto(requests);
  await expect(approve(page)).toBeEnabled();
}

async function access(page: Page, actor: string, status: 200 | 403) {
  for (const record of ["beneficial-ownership", "officer-authorisation", "org-identity"]) {
    const path = `northwind/credentials/${record}`;
    expect((await readAs(page, "northwind", path)).status, path).toBe(200);
    expect((await readAs(page, actor, path)).status, `${actor} / ${record}`).toBe(status);
  }
}

test("an interrupted yes and a subsequent no leave none of the three records readable", async ({
  page,
}) => {
  await register(page);
  await interruptWrite(page, approve(page), lastRule);
  await expect(decline(page)).toBeEnabled();
  expect.soft(await page.getByRole("main").innerText()).not.toContain("Alder Bank (can read)");
  await decline(page).click();
  await expect(page.getByTestId("wallet-declined")).toBeVisible();
  await page.goto(sharing);
  await expect(grant(page)).toBeVisible();
  await access(page, "bank", 403);
  await expect(grant(page)).not.toContainText("Can read:");
  await page.goto(requests);
  await page.getByRole("button", { name: "Let it ask again" }).click();
  await approve(page).click();
  await expect(page.getByText("Alder Bank can now read three records")).toBeVisible();
  await access(page, "bank", 200);
});

test("an interruption before the last withdrawal write never restores earlier reads", async ({
  page,
}) => {
  await register(page);
  await approve(page).click();
  await expect(page.getByText("Alder Bank can now read three records")).toBeVisible();
  await access(page, "bank", 200);
  await page.goto(sharing);
  await expect(withdraw(page)).toBeEnabled();
  await interruptWrite(page, withdraw(page), lastRule);
  await expect(grant(page)).toBeVisible();
  await access(page, "bank", 403);
  await expect(grant(page)).toContainText("Withdrawn");
  await page.goto(requests);
  await expect(decline(page)).toBeEnabled();
  await access(page, "bank", 403);
  await access(page, "business-lender", 403);
});

test("a later decline in the second tab stops an in-flight approval", async ({ page, context }) => {
  const path = "northwind/consents/k1-given";
  const release = await pauseWrites(page, path);
  await register(page);
  const other = await context.newPage();
  await other.goto(requests);
  await expect(decline(other)).toBeEnabled();
  await approve(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-pending", `/pods/${path}`);
  await decline(other).click();
  await release(path);
  await expect(other.getByRole("button", { name: "Let it ask again" })).toBeEnabled();
  await expect(page.getByTestId("wallet-declined")).toBeVisible();
  await access(page, "bank", 403);
  await expect(page.getByText("Alder Bank can now read three records")).toHaveCount(0);
  await other.reload();
  await expect(other.getByTestId("wallet-declined")).toBeVisible();
  await access(other, "bank", 403);
});

test("the earlier tab reflects withdrawal and reapproval in the other tab", async ({
  page,
  context,
}) => {
  await register(page);
  await approve(page).click();
  await expect(page.getByText("Alder Bank can now read three records")).toBeVisible();
  const other = await context.newPage();
  await other.goto(sharing);
  await withdraw(other).click();
  await expect(other.getByTestId("kyb-withdrawn")).toBeVisible();
  await access(page, "bank", 403);
  await expect(page.getByText("Alder Bank can now read three records")).toHaveCount(0);
  await expect(approve(page)).toBeEnabled();
  await approve(page).click();
  await expect(withdraw(other)).toBeEnabled();
  await access(other, "bank", 200);
  await expect(other.getByTestId("kyb-withdrawn")).toHaveCount(0);
});
