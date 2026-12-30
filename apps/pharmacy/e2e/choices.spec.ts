// AUTHORED-BY GPT-6.3 Astra
import { expect, type Page, test } from "@playwright/test";
import { readAs } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";
import { pauseWrites } from "../../../test-support/pause-writes.ts";
import { act, gotoStep, startTour, throughGrants } from "./demo.ts";

const requests = "/wallet/health/requests?tour=off";
const sharing = "/wallet/health/sharing?tour=off";
const approve = (page: Page) => page.locator('[data-tour="wallet-med-approve"]');
const paths = ["medications/lisinopril", "allergies/amoxicillin", "medications/dispenses/"];

async function access(page: Page, reader: string, status: 200 | 403) {
  for (const path of paths) {
    expect((await readAs(page, "rosa", `rosa/${path}`)).status, path).toBe(200);
    expect((await readAs(page, reader, `rosa/${path}`)).status, `${reader}: ${path}`).toBe(status);
  }
}

test("the end of the hospital stay survives an interrupted approval", async ({ page }) => {
  await startTour(page);
  await gotoStep(page, "discharge", "/hospital/discharge");
  await act(page, "discharge");
  await page.goto(requests);
  // Ending the hospital's access is the first part of approving.
  await interruptWrite(page, approve(page), "/pods/rosa/medications/.acl");
  await expect(page.getByTestId("med-hospital-changes")).toBeVisible();
  for (const reader of ["pharmacy", "clinic", "alex", "hospital"]) await access(page, reader, 403);
  await expect(approve(page)).toBeEnabled();
});

test("closing during approval never leaves a partly shared list marked as approved", async ({
  page,
}) => {
  await startTour(page);
  await gotoStep(page, "discharge", "/hospital/discharge");
  await act(page, "discharge");
  // Let the hospital's permission expire, then interrupt the new permissions.
  await gotoStep(page, "revoke", "/wallet/health/sharing");
  await expect(page.getByTestId("med-grant-M1")).toContainText("Ended");
  await page.goto(requests);
  // The receipts are saved. No one can read the medicines yet.
  await interruptWrite(page, approve(page), "/pods/rosa/medications/.acl");
  await expect(page.getByTestId("med-hospital-changes")).toBeVisible();
  await expect(page.getByTestId("med-approved")).toHaveCount(0);
  for (const reader of ["pharmacy", "clinic", "alex", "hospital"]) await access(page, reader, 403);
  await page.getByRole("button", { name: /^Approve Alex/ }).click();
  await expect(page.getByTestId("med-approved")).toContainText("Alex Rivera");
  await access(page, "alex", 200);
  await access(page, "pharmacy", 403);
  await access(page, "clinic", 403);
});

test("reopening an interrupted withdrawal finishes it without changing the other choices", async ({
  page,
}) => {
  await throughGrants(page);
  await page.goto(sharing);
  await interruptWrite(
    page,
    page.getByRole("button", { name: "Withdraw Corner" }),
    "/pods/rosa/consents/m2-withdrawn",
  );
  await expect(page.getByTestId("med-grant-M2")).toContainText("Withdrawn");
  await access(page, "pharmacy", 403);
  await access(page, "clinic", 200);
  await access(page, "alex", 200);
  await page.goto(requests);
  await expect(page.getByTestId("med-hospital-changes")).toBeVisible();
  await expect(approve(page)).toHaveCount(0);
  await page.getByRole("button", { name: /^Approve Corner/ }).click();
  await expect(page.getByTestId("med-approved")).toContainText("Corner Dispensary");
  await access(page, "pharmacy", 200);
});

test("a later no in a second tab survives a slow group approval", async ({ page, context }) => {
  await startTour(page);
  await gotoStep(page, "discharge", "/hospital/discharge");
  await act(page, "discharge");
  const path = "rosa/consents/m2-given";
  const release = await pauseWrites(page, path);
  await page.goto(requests);
  const other = await context.newPage();
  await other.goto(requests);
  const decline = other.getByRole("button", { name: "Decline Corner" });
  await expect(decline).toBeEnabled();
  await approve(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-pending", `/pods/${path}`);
  await decline.click();
  await expect(other.getByTestId("med-declined")).toContainText("Corner Dispensary");
  await release(path);
  await expect(page.getByTestId("med-approved")).toContainText("Alex Rivera");
  await access(page, "pharmacy", 403);
  await access(page, "clinic", 200);
  await access(page, "alex", 200);
  await other.reload();
  await expect(other.getByTestId("med-declined")).toContainText("Corner Dispensary");
  await expect(other.getByTestId("med-approved")).not.toContainText("Corner Dispensary");
});
