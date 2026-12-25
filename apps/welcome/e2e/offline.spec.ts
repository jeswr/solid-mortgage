// AUTHORED-BY GPT-6.3 Astra
import { appUrl } from "@mortgage/demo-kit/urls";
import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoHorizontalScroll, WCAG_21 } from "../../../test-support/e2e.ts";

test("a dropped connection leaves a way back to the next step", async ({ page, context }) => {
  await page.goto("./?tour=mortgage&step=welcome");
  await page.waitForFunction(() => window.__demo?.state()?.step === "welcome");
  const next = page.locator('solid-lens [data-lens="next"]:visible');
  await page.locator('solid-lens [data-lens="act"]:visible').click();
  await expect(next).toHaveText(/Next/);
  await context.setOffline(true);
  await next.click({ noWaitAfter: true });
  const retry = page.getByRole("link", { name: /try again/i });
  await expect(retry).toBeVisible();
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const url = page.url();
  await page.reload();
  await expect(retry).toBeVisible();
  expect(page.url()).toBe(url);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalScroll(page);
  await expectAccessible(page, WCAG_21);
  // The backup is one generic page. No case data or partially loaded app enters its cache.
  expect(
    await page.evaluate(async () => {
      const cache = await caches.open("solid-demo-connection-help");
      return (await cache.keys()).map((r) => new URL(r.url).pathname);
    }),
  ).toEqual([appUrl("welcome", "offline.html")]);
  await context.setOffline(false);
  await retry.click();
  await page.waitForFunction(() => window.__demo?.state()?.step === "payroll-share");
  expect(await page.evaluate(() => window.__demo?.state()?.done)).toContain("welcome");
});
