// AUTHORED-BY Claude Opus 5.6
/**
 * What a visitor can do in the motor claim that the tour does not: decline Anvil at first, change
 * the report after the insurer has read it, and end the insurer's access before the claim is paid.
 */
import { expect, type Page, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSideScroll,
  OUTSIDE_LENS,
  readAs,
} from "../../../test-support/e2e.ts";
import { act, gotoStep, startTour } from "./demo.ts";

test.setTimeout(480_000);

const CLAIM = "alex/claims/CLM-1";

async function visit(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expectNoSideScroll(page);
}

// The wallet used to say Wrenfield had approved its share before it had, and the desk went on
// "Waiting for Anvil" with no sign that Alex's vault had refused it.
test("Alex ends the insurer's access early: the claim stops, says so, and carries on once shared again", async ({
  page,
}) => {
  await startTour(page);
  await act(page, "new-claim");
  await gotoStep(page, "report", "/insurer/claims");
  await act(page, "report");
  await gotoStep(page, "claims-desk", "/insurer/claims/desk");
  await act(page, "claims-desk");
  await expect(page.getByTestId("mc-report-now")).toHaveCount(0);

  // Alex changes the report the desk has just read.
  await visit(page, "/wallet/claim");
  await page.getByRole("button", { name: "Change your report" }).click();
  await page.getByRole("textbox", { name: "What happened" }).fill("I was in the car.");
  await page.getByRole("button", { name: "Save change" }).click();
  await expect(page.getByTestId("mc-report-changed")).toContainText("It can see that the report");
  await expect(page.getByTestId("mc-incident")).toContainText("I was in the car.");
  await expectAccessible(page, OUTSIDE_LENS);
  await visit(page, "/insurer/claims/desk");
  const reportNow = page.getByTestId("mc-report-now");
  await expect(reportNow).toContainText("Alex has changed the report since we read it.", {
    timeout: 60_000,
  });
  // Both versions, above the decision, and a line in the log. The warning used to sit below the
  // Approve button, with neither version, and the log said nothing.
  await expect(reportNow).toContainText(/What we read, .+10:05 AMParked and empty\./);
  await expect(reportNow).toContainText(/What it says now, saved .+10:27 AMI was in the car\./);
  const log = page.getByRole("region", { name: "Claim log" });
  await expect(log).toContainText("Alex changed the report after we read it.");
  const above = async () => {
    const [warning, button] = await Promise.all([
      reportNow.boundingBox(),
      page.locator('[data-tour="insurer-mc-approve-estimate"]').boundingBox(),
    ]);
    return (warning?.y ?? Number.POSITIVE_INFINITY) < (button?.y ?? 0);
  };
  expect(await above()).toBe(true);
  await expectAccessible(page, OUTSIDE_LENS);

  // Decline Anvil, then approve after all.
  await gotoStep(page, "repairer-consent", "/wallet/claim/requests");
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByTestId("mc-declined")).toContainText("Not shared.");
  const choice = page.locator("solid-lens");
  await expect(choice).toHaveAttribute("ended", "");
  await expect(choice).toContainText("Alex declined the repair shop");
  await expect(choice.getByRole("button", { name: "Do it for me" })).toHaveCount(0);
  await page.reload();
  await expect(choice).toHaveAttribute("ended", "");
  const shop = page.getByTestId("mc-request-c2");
  await expect(shop).toContainText("Declined");
  await expect(shop).not.toContainText(/Can read|Can add/);
  await expect(shop).toContainText("Asked to read");
  await expect(shop).toContainText("Asked to add");
  await expect(page.getByTestId("mc-request-c1")).toContainText("Can read");
  await expect(page.getByTestId("mc-request-c1")).toContainText(
    "New documents, such as its damage report and settlement letter",
  );
  await expectAccessible(page, OUTSIDE_LENS);
  expect((await readAs(page, "repairer", `${CLAIM}/damage-report`)).status).toBe(403);
  await act(page, "repairer-consent");
  await expect(choice).not.toHaveAttribute("ended", "");
  await expect(shop).toContainText("Can read");
  await gotoStep(page, "job-card", "/repairer/jobs/CLM-1");
  await act(page, "job-card");

  // End Wrenfield's access with the estimate waiting.
  await visit(page, "/wallet/claim/sharing");
  await expect(page.getByText(/^Wrenfield has not finished your claim\./)).toBeVisible({
    timeout: 60_000,
  });
  await page.getByRole("button", { name: "End Wrenfield's access" }).click();
  await expect(page.getByTestId("mc-stopped")).toContainText("Your claim has stopped.");
  await expect(page.getByText("recovers the money")).toHaveCount(0);
  await expectAccessible(page, OUTSIDE_LENS);
  await visit(page, "/insurer/claims/desk");
  await expect(page.getByTestId("mc-access-ended")).toContainText(
    "We cannot read the estimate. Ask Alex to share it again.",
    { timeout: 60_000 },
  );
  await expect(page.getByTestId("mc-case")).toContainText("Stopped: access ended");
  await expect(page.getByText(/Waiting for Anvil/)).toHaveCount(0);
  await expect(page.locator('[data-tour="insurer-mc-approve-estimate"]')).toBeDisabled();
  await expectAccessible(page, OUTSIDE_LENS);

  // Share again, and the claim goes on to the end.
  await visit(page, "/wallet/claim/sharing");
  await page.getByRole("button", { name: "Share again with Wrenfield" }).click();
  await expect(page.getByTestId("mc-shared-again")).toContainText("It can carry on");
  await gotoStep(page, "approve-estimate", "/insurer/claims/desk");
  await expect(page.getByTestId("mc-case")).toContainText("Estimate to approve", {
    timeout: 60_000,
  });
  await expect(reportNow).toContainText("I was in the car.");
  expect(await above()).toBe(true);
  await expect(log).toContainText("Alex ended our access to the claim file.");
  await expect(log).toContainText("Alex gave us access to the claim file again.");
  await act(page, "approve-estimate");
  // Newest first, and no line later than the one above it.
  const times = await log
    .locator("time")
    .evaluateAll((all) => all.map((each) => each.getAttribute("datetime") ?? ""));
  expect(times).toEqual([...times].sort().reverse());
  await gotoStep(page, "complete", "/repairer/jobs/CLM-1");
  await act(page, "complete");
  await expect(page.getByTestId("job-invoice")).toContainText("Wrenfield matched it");
  // Paid on the report as the desk read it.
  const kept = await readAs(page, "insurer", "insurer/claims/CLM-1-file/incident");
  expect(kept.status).toBe(200);
  expect(kept.body).not.toContain("I was in the car.");
  // Wrenfield has approved a payment; nobody has paid yet.
  await visit(page, "/insurer/claims/desk");
  await expect(page.getByTestId("mc-case")).toContainText("Payment approved, recovery open", {
    timeout: 60_000,
  });
});

test("declining while the guide is moving to Approve cancels the click", async ({ page }) => {
  await page.goto("/wallet/claim/requests?tour=motor-claim&step=repairer-consent");
  const lens = page.locator("solid-lens");
  await lens.getByRole("button", { name: "Do them for me" }).click();
  const decline = page.getByRole("button", { name: "Decline" });
  await expect(decline).toBeVisible({ timeout: 90_000 });
  expect((await readAs(page, "repairer", `${CLAIM}/damage-report`)).status).toBe(403);

  await lens.getByRole("button", { name: "Do it for me" }).click();
  // Hold the cursor mid-flight until the wallet and guide have accepted the answer.
  const flight = await page.waitForFunction(() => {
    const dot = document.querySelector("[data-tour-cursor]")?.shadowRoot?.querySelector(".c");
    const move = dot?.getAnimations().find((a) => !(a instanceof CSSTransition));
    if (move) move.pause();
    return move;
  });
  await decline.click();
  await expect(lens).toHaveAttribute("ended", "");
  await flight.evaluate(async (move) => {
    if (!move) throw new Error("The guide did not move to Approve");
    move.finish();
    await move.finished;
  });
  await expect(page.getByTestId("mc-declined")).toBeVisible();
  await expect(page.getByTestId("mc-request-c2").getByRole("button")).toBeEnabled();
  expect((await readAs(page, "alex", "alex/policies/c2")).status).toBe(404);
  expect((await readAs(page, "repairer", `${CLAIM}/damage-report`)).status).toBe(403);
});
