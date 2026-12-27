// AUTHORED-BY GPT-6.3 Astra

import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { expect, type Page, test } from "@playwright/test";
import { open, readAs } from "../../../test-support/e2e.ts";

test.setTimeout(180_000);

/** Same event history as the wallet's ledger. Read it without opening or writing another record. */
async function northwindWrites(page: Page) {
  const entries = await page.evaluate(
    () =>
      new Promise<LensEntry[]>((resolve, reject) => {
        const controller = navigator.serviceWorker.controller;
        if (!controller) throw new Error("No pod runtime");
        const channel = new MessageChannel();
        channel.port1.onmessage = ({ data }) => {
          channel.port1.close();
          if (data.ok) resolve(data.events);
          else reject(new Error(data.error));
        };
        controller.postMessage({ type: "events" }, [channel.port2]);
      }),
  );
  return entries
    .filter((e) => e.source === "pod")
    .filter((e) => e.pod === "northwind" && e.kind === "write");
}

async function fillIn(page: Page, path: string) {
  await open(page, path);
  await Promise.all([
    page.waitForEvent("load", { timeout: 90_000 }),
    page.locator("solid-lens").getByRole("button", { name: "Do them for me" }).click(),
  ]);
  await expect(page.locator("solid-lens")).toBeAttached({ timeout: 60_000 });
}

const requests = "/wallet/loan/requests?tour=small-business-loan&step=monitoring";
const quarterly = "/business-lender/loan/covenants";
const guide = `${quarterly}?tour=small-business-loan&step=quarter`;
const identity = "northwind/credentials/org-identity";
const cash = "northwind/finance/cash-flow";
const lender = "business-lender";

async function approve(page: Page, code: "k1" | "k2" | "s3") {
  const loan = code === "s3";
  const request = page.getByTestId(loan ? "wallet-loan-request-s3" : `kyb-request-${code}`);
  await request.getByRole("button", { name: "Approve" }).click({ timeout: 60_000 });
  const receipt = loan
    ? page.getByTestId("wallet-loan-approved")
    : page.getByText(/can now read three records/);
  await expect(receipt).toBeVisible({ timeout: 60_000 });
}

for (const [code, step, next, agent, name] of [
  [
    "k1",
    "onboarding-consent",
    "/bank/kyb/due-diligence?tour=business-kyb&step=due-diligence",
    "bank",
    "Alder",
  ],
  [
    "k2",
    "disclosed-grant",
    "/registry/ownership?tour=business-kyb&step=ownership-change",
    lender,
    "Brackenridge",
  ],
] as const) {
  test(`${name} stays withdrawn when the guide catches up`, async ({ page }) => {
    await fillIn(page, `/wallet/kyb/requests?tour=business-kyb&step=${step}`);
    await expect(page.getByTestId(`kyb-request-${code}`)).toBeVisible();
    await open(page, "/wallet/kyb/requests?tour=off");
    await approve(page, code);
    expect((await readAs(page, agent, identity)).status).toBe(200);
    await open(page, "/wallet/kyb/sharing?tour=off");
    await page.getByRole("button", { name: `Withdraw ${name}` }).click();
    await expect(page.getByTestId("kyb-withdrawn")).toBeVisible();
    expect((await readAs(page, agent, identity)).status).toBe(403);

    await fillIn(page, next);
    expect((await readAs(page, agent, identity)).status).toBe(403);
    await expect(page.getByTestId(`kyb-request-${code}`)).toContainText(/withdr|ended/i);
    await expect(
      page.locator("solid-lens").getByRole("button", { name: "Do it for me" }),
    ).toHaveCount(0);
    await approve(page, code);
    expect((await readAs(page, agent, identity)).status).toBe(200);
  });
}

test("the guide cannot replace a withdrawn quarterly read", async ({ page }) => {
  await fillIn(page, requests);
  await expect(page.getByTestId("wallet-loan-request-s3")).toBeVisible();
  await open(page, "/wallet/loan/requests?tour=off");
  await approve(page, "s3");
  await open(page, "/wallet/loan/sharing?tour=off");
  await page.getByRole("button", { name: "Withdraw the quarterly read" }).click();
  await expect(page.getByTestId("wallet-loan-withdrawn")).toBeVisible();
  await fillIn(page, guide);
  const entries = await northwindWrites(page);
  expect(entries.filter((e) => e.path === "/consents/s3-given")).toHaveLength(1);
  await expect(page.getByTestId("wallet-loan-request-s3")).toContainText(/withdr|ended/i);
  await expect(
    page.locator("solid-lens").getByRole("button", { name: "Do it for me" }),
  ).toHaveCount(0);
  await approve(page, "s3");
  expect((await readAs(page, lender, cash)).status).toBe(200);
});
