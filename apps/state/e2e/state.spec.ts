// AUTHORED-BY Claude Opus 5.5
import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSideScroll,
  expectTrustSurfaces,
  OUTSIDE_LENS,
  open,
  readAs,
} from "../../../test-support/e2e.ts";
import { act, gotoStep, startTour } from "./demo.ts";

test("the services home renders with the trust banner and its own metadata", async ({ page }) => {
  await open(page, "./");
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expectTrustSurfaces(page);
  await expect(page).toHaveTitle(/State Online Services/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#17375E");
  await expect(page.getByRole("heading", { level: 1, name: "Online services" })).toBeVisible();
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("not-found keeps the banner", async ({ page }) => {
  await open(page, "./no-such-page");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expectTrustSurfaces(page);
  await expectAccessible(page, OUTSIDE_LENS);
});

test("before Alex grants anything, the pod refuses Driver Services' read", async ({ page }) => {
  await open(page, "./driver-services");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Your data vault refused our request.",
    { timeout: 60_000 },
  );
  await expect(page.locator('[data-tour="state-update-licence"]')).toHaveCount(0);
  await expect(page.getByTestId("state-address")).toHaveCount(0);
  // The refusal is the pod's: the state may not read Alex's address.
  expect([401, 403]).toContain((await readAs(page, "state", "alex/profile/address")).status);
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});

test("step 4 from its tour button: Driver Services reads the address and re-issues the licence", async ({
  page,
}) => {
  // Steps 2 and 3 in Alex's wallet, by the tour's own buttons.
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await act(page, "change");
  await gotoStep(page, "who", "/wallet/moving/who");
  await act(page, "who");

  await gotoStep(page, "driver-services", "/state/driver-services");
  await expect(page.getByTestId("state-address")).toContainText("14 Larch Lane", {
    timeout: 60_000,
  });
  await expect(page.getByTestId("state-change").locator("s")).toHaveText(
    "208 Fenwick Street, Apt 3",
  );
  await expect(page.getByTestId("state-proof")).toContainText(
    "Street matches the deed. The deed shows no unit: please check “Apt 3”.",
  );
  const licences = page.getByTestId("state-licence").getByRole("listitem");
  await expect(licences).toHaveCount(1);
  await expect(licences.first()).toContainText("208 Fenwick Street, Apt 3");
  // The licence Alex already had was signed years ago, not this morning.
  await expect(licences.first()).toContainText("Signed Jul 12, 2021");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);

  await act(page, "driver-services");
  await expect(page.getByTestId("state-reissued")).toBeVisible({ timeout: 60_000 });
  await expect(licences).toHaveCount(2);
  await expect(licences.first()).toContainText("Valid");
  await expect(licences.last()).toContainText("Withdrawn");
  await expect(page.locator('[data-tour="state-update-licence"]')).toHaveCount(0);
  await expectAccessible(page, OUTSIDE_LENS);

  // Read back from the pods: the licence in Alex's pod carries the new address, the state
  // keeps a pointer to what it issued, and its status list is public.
  const licence = await readAs(page, "alex", "alex/identity/driver-licence");
  expect(licence.status).toBe(200);
  expect(licence.body).toContain("Larch Lane");
  expect(licence.body).not.toContain("Fenwick Street");
  expect((await readAs(page, "state", "state/issued/driver-licence-v2")).status).toBe(200);
  expect((await readAs(page, null, "state/status/list")).status).toBe(200);
  // The copy Driver Services keeps says where it came from.
  const copy = await readAs(page, "state", "state/licensing/alex-address");
  expect(copy.status).toBe(200);
  expect(copy.body).toContain("/alex/profile/address");
});

test("on a phone, step 8 goes to Alder Bank, and access ended by mistake can be given back", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ height: 844, width: 390 });
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await act(page, "change");
  await gotoStep(page, "who", "/wallet/moving/who");
  await act(page, "who");
  await gotoStep(page, "revoke-bank", "/wallet/moving/sharing");
  // Six buttons all said "Withdraw access", with the state's first: it was pressed by mistake.
  const bank = page.getByRole("button", { name: "Withdraw Alder Bank" });
  await expect(bank).toBeInViewport({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Withdraw access" })).toHaveCount(0);

  const state = page.getByTestId("mh-grant-state");
  await state.getByRole("button", { name: "Withdraw the state" }).click();
  // It was a plain grey button that looked switched off.
  const again = state.getByRole("button", { name: "Share again with the state" });
  await expect(again).toHaveClass(/\bprimary\b/);
  await again.click();
  await expect(state.getByRole("button", { name: "Withdraw the state" })).toBeVisible({
    timeout: 60_000,
  });
  expect((await readAs(page, "alex", "alex/profile/address.acl")).body).toContain("/pods/state/");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
  await act(page, "revoke-bank");
  await gotoStep(page, "who", "/wallet/moving/who");
  await expect(page.getByRole("checkbox", { name: /Alder Bank/ })).not.toBeChecked();
  await expect(page.getByRole("button", { name: /^Approve/ })).toHaveCount(0);
});

test("catch-up keeps an unchecked recipient out, even after reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await act(page, "change");
  await gotoStep(page, "who", "/wallet/moving/who");
  const bank = page.getByRole("checkbox", { name: /Alder Bank/ });
  await bank.uncheck();
  await page.reload();
  await expect(bank).toBeVisible();
  await expect(bank).not.toBeChecked();
  await page.goto("/state/driver-services?tour=moving-house&step=driver-services");
  const lens = page.locator("solid-lens");
  await lens.getByRole("button", { name: "Do them for me" }).click();
  await expect(bank).toBeVisible({ timeout: 60_000 });
  await expect(bank).not.toBeChecked();
  for (const code of ["h1", "h2", "h3", "h4", "h5", "h6"]) {
    expect((await readAs(page, "alex", `alex/policies/${code}`)).status, code).toBe(404);
  }
  await page.getByRole("button", { name: "Approve 5" }).click();
  await expect(lens).toHaveAttribute("ended", "", { timeout: 60_000 });
  await expect(lens).toContainText("Alex shared with 5 organizations");
  expect((await readAs(page, "alex", "alex/policies/h3")).status).toBe(404);
  expect((await readAs(page, "alex", "alex/policies/h1")).status).toBe(200);
  expect([401, 403]).toContain((await readAs(page, "bank", "alex/profile/address")).status);
  await bank.check();
  await page.getByRole("button", { name: "Approve 1", exact: true }).click();
  await expect(page.getByText("6 organizations may read your address")).toBeVisible();
  expect((await readAs(page, "alex", "alex/policies/h3")).status).toBe(200);
  await expect(lens).not.toHaveAttribute("ended", "");
});

test("Alex can choose no recipients and then allow just one", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startTour(page);
  await gotoStep(page, "change", "/wallet/moving/address");
  await act(page, "change");
  await gotoStep(page, "who", "/wallet/moving/who");
  const boxes = page.getByRole("checkbox");
  await expect(boxes).toHaveCount(6);
  for (const box of await boxes.all()) await box.uncheck();
  const lens = page.locator("solid-lens");
  await expect(lens).toHaveAttribute("ended", "");
  await expect(lens).toContainText("Alex kept the address private");
  await expect(page.getByRole("button", { name: /^Approve/ })).toHaveCount(0);
  await expect(page.getByText("Only you can read your address.")).toBeVisible();
  expect((await readAs(page, "alex", "alex/policies/h1")).status).toBe(404);
  await boxes.first().check();
  await page.getByRole("button", { name: "Approve 1", exact: true }).click();
  await expect(page.getByText("1 organization may read your address")).toBeVisible();
  await expect(lens).toContainText("Alex shared with 1 organization");
  await expectAccessible(page, OUTSIDE_LENS);
  await expectNoSideScroll(page);
});
