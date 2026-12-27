// AUTHORED-BY GPT-6.3 Astra

import type { LensEntry } from "@mortgage/demo-kit/contracts";
import type {} from "@mortgage/tour/mount";
import { expect, type Page, test } from "@playwright/test";
import { open, readAs } from "../../../test-support/e2e.ts";
import { interruptWrite } from "../../../test-support/interrupt-write.ts";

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

async function declineQuarterly(page: Page) {
  await fillIn(page, requests);
  await page.getByTestId("wallet-loan-request-s3").getByRole("button", { name: "Decline" }).click();
  await expect(page.getByTestId("wallet-declined")).toBeVisible();
  expect((await readAs(page, lender, identity)).status).toBe(200);
  expect((await readAs(page, lender, cash)).status).toBe(200);
}

test("a quarter without monitoring closes the application before the test is run", async ({
  page,
}) => {
  await declineQuarterly(page);
  await open(page, guide);
  await expect(page.getByTestId("lender-covenant-table")).toBeVisible({ timeout: 60_000 });
  for (const path of [
    identity,
    "northwind/credentials/beneficial-ownership",
    "northwind/credentials/tax-compliance",
    cash,
  ])
    expect((await readAs(page, lender, path)).status, path).toBe(403);
  expect((await readAs(page, "northwind", "northwind/consents/s2-expired")).status).toBe(200);
});

test("the quarterly log dates application closure exactly thirty days after approval", async ({
  page,
}) => {
  await fillIn(page, requests);
  await approve(page, "s3");
  await open(page, guide);
  await expect(page.getByTestId("lender-covenant-table")).toBeVisible({ timeout: 60_000 });
  const entries = await northwindWrites(page);
  const day = (suffix: string) =>
    entries.find((e) => e.path === `/consents/s2-${suffix}`)?.at.slice(0, 10);
  const start = day("given");
  if (!start) throw new Error("The application was never approved");
  const due = new Date(start);
  due.setUTCDate(due.getUTCDate() + 30);
  expect(day("expired")).toBe(due.toISOString().slice(0, 10));
  expect((await readAs(page, lender, identity)).status).toBe(403);
  expect((await readAs(page, lender, cash)).status).toBe(200);
});

test("the lender explains the certificate without a tour, before and after the refusal", async ({
  page,
}) => {
  await declineQuarterly(page);
  await open(page, `${quarterly}?tour=off`);
  await expect(page.getByTestId("lender-covenant-table")).toBeVisible({ timeout: 60_000 });
  const before = await page.getByRole("main").innerText();
  await page.locator('[data-tour="lender-loan-quarter"]').click();
  await expect(page.getByTestId("lender-refused")).toContainText("signed compliance certificate");
  expect(await page.getByText(/prepares no certificate/).count()).toBe(0);
  expect(before).toContain("signed certificate");
  expect(before).not.toContain("prepares no certificate");
});

test("a quarterly agreement alone cannot complete the guide or replace the certificate", async ({
  page,
}) => {
  await declineQuarterly(page);
  await open(page, guide);
  await expect(page.getByTestId("lender-covenant-table")).toBeVisible({ timeout: 60_000 });
  await open(page, requests);
  await page.getByRole("button", { name: "Let it ask again" }).click();
  await interruptWrite(
    page,
    page.getByTestId("wallet-loan-request-s3").getByRole("button", { name: "Approve" }),
    `/pods/${cash}.acl`,
  );
  await expect(page.getByTestId("wallet-declined")).toBeVisible();
  const done = await page.evaluate(() => window.__demo?.state()?.done);
  expect.soft(done).toBeDefined();
  expect.soft(done).not.toContain("monitoring");
  await open(page, guide);
  await expect(page.getByTestId("lender-covenant-table")).toBeVisible({ timeout: 60_000 });
  expect((await readAs(page, lender, cash)).status).toBe(403);
  expect(await page.getByRole("main").innerText()).toContain("signed certificate");
});
