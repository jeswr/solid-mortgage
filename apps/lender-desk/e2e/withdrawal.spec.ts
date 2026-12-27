// AUTHORED-BY GPT-6.3 Astra
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, test } from "@playwright/test";
import { beats, openHarness, UP_TO_APPLICATION } from "../../../test-support/e2e.ts";

const intent = [
  ...UP_TO_APPLICATION,
  "pull-credit-and-run-aus",
  "deliver-loan-estimate",
  "intend-to-proceed",
];

for (const check of [
  { action: "desk-order-services", code: "G4", path: "verifications", prepare: intent },
  {
    action: "desk-refresh-clear",
    code: "G1",
    path: "conditions",
    prepare: [
      ...intent,
      "order-services",
      "submit-appraisal",
      "issue-title-commitment",
      "bind-insurance",
    ],
  },
]) {
  test(`a withdrawal puts ${check.path} on hold across tabs and a reload`, async ({
    page,
    context,
  }) => {
    const harness = await openHarness(context);
    await beats(harness, ...check.prepare);
    await page.goto(`loans/JHL-1001/${check.path}?tour=off`);
    const action = page.locator(`[data-tour="${check.action}"]`);
    await expect(action).toBeEnabled();
    const wallet = await context.newPage();
    await wallet.goto(appUrl("wallet", "sharing", { tour: "off" }));
    const grant = wallet.locator(`article[aria-labelledby="grant-${check.code}"]`);
    await grant.getByRole("button", { name: "Revoke", exact: true }).click();
    await expect(grant).toContainText(/withdrawn/i);
    await wallet.close();
    await expect(action).toBeDisabled();
    await expect(action).toHaveAccessibleDescription(/hold.*Alex/i);
    await page.reload();
    await expect(action).toHaveAccessibleDescription(/hold.*Alex/i);
    await expect(action).toBeDisabled();

    const review = await context.newPage();
    await review.goto(appUrl("wallet", "sharing", { tour: "off" }));
    const renewed = review.locator(`article[aria-labelledby="grant-${check.code}"]`);
    await renewed.getByRole("button", { name: "Review sharing again" }).click();
    await review.getByRole("button", { name: "Yes, share again" }).click();
    await expect(renewed).toContainText("Active");
    await expect(action).toBeEnabled({ timeout: 6000 });
    await page.reload();
    await expect(action).toBeEnabled();
  });
}
