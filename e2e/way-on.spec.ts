// AUTHORED-BY Claude Opus 5.6
/**
 * The way on is never lost (design.md §d.6): Next opens as soon as a step has finished, a phone's bar
 * always shows what to press, the keyboard goes on from step to step, "Do it for me" says when it
 * cannot work, and an app opened in the middle of another demo does not start its own.
 */
import { expect, type Locator, type Page, test } from "@playwright/test";
import { openApp, waitForRuntime } from "./support/site.ts";
import { loadDemoTour, type TourStep } from "./support/tour-content.ts";
import { tourState, walkTour } from "./support/walk.ts";

const card = (page: Page) => page.locator("solid-lens");
const next = (page: Page) => card(page).locator('[data-lens="next"]');
const doneSteps = async (page: Page) => (await tourState(page))?.done ?? [];
/** What has the keyboard, inside the Lens or on the page. */
const focused = (page: Page) =>
  page
    .evaluate(() => {
      let at: Element | null = document.activeElement;
      while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
      return at === null || at === document.body
        ? "nothing"
        : ((at as HTMLElement).dataset.lens ?? (at as HTMLElement).dataset.bar ?? at.tagName);
    })
    .catch(() => "navigating");

test("Next opens once the new servicer is approved, not eight seconds later", async ({ page }) => {
  test.setTimeout(6 * 60_000);
  const tour = await loadDemoTour("mortgage");
  const index = tour.steps.findIndex((step) => step.id === "servicer-connect");
  const step = tour.steps[index] as TourStep;
  await openApp(page, step.app, step.path, {
    params: { step: step.id, tour: "mortgage" },
    tour: true,
  });
  await card(page).getByRole("button", { name: "Do them for me" }).click();
  await expect(card(page).getByText(/^Done for you: \d+ earlier steps?\./)).toBeVisible({
    timeout: 180_000,
  });
  await waitForRuntime(page, { tour: true });
  await card(page).getByRole("button", { name: "Do it for me" }).click();
  await expect.poll(() => doneSteps(page), { timeout: 60_000 }).toContain(step.id);
  // The full wait is 8 seconds: a note logged as the page changed was never counted.
  await expect(card(page).locator(".step-settling")).toHaveCount(0, { timeout: 6000 });
  await expect(next(page)).toHaveClass(/primary/);
});

test.describe("on a phone", () => {
  test.use({ viewport: { height: 844, width: 390 } });

  const shownWhole = (el: Locator) =>
    el.evaluate((node) => {
      const at = node.getBoundingClientRect();
      return (
        at.height > 0 &&
        at.bottom <= window.innerHeight &&
        node.scrollHeight <= node.clientHeight + 1 &&
        node.scrollWidth <= node.clientWidth + 1
      );
    });

  for (const demo of [
    "mortgage",
    "moving-house",
    "reusable-kyc",
    "small-dollar-lending",
    "business-kyb",
    "medication-handover",
    "small-business-loan",
    "motor-claim",
  ]) {
    // The bar cut the step's text at four lines, and what to press was often on the fifth.
    test(`${demo}: the bar says what to press, in full`, async ({ page }) => {
      test.setTimeout(4 * 60_000);
      const tour = await loadDemoTour(demo);
      for (const [i, step] of tour.steps.entries()) {
        if (step.action === undefined) continue;
        await openApp(page, step.app, step.path, {
          params: { step: step.id, tour: demo },
          tour: true,
        });
        // Its own text shows once nothing before it is missing.
        await page.evaluate(async (ids) => {
          const lens = document.querySelector("solid-lens") as unknown as {
            setStep(step: unknown): void;
            step: { earlier?: unknown };
            flush(): void;
          };
          lens.setStep({ ...lens.step, earlier: undefined, id: ids });
          lens.flush();
        }, step.id);
        const todo = card(page).locator(".peek-todo");
        await expect(todo, `step ${i + 1}`).toHaveText(`Press “${step.action.label}”.`);
        // The bar slides in.
        await expect
          .poll(() => shownWhole(todo), { message: `step ${i + 1} is not cut short` })
          .toBe(true);
      }
    });
  }
});

test("a visitor with only a keyboard goes on from step to step", async ({ page }) => {
  test.setTimeout(3 * 60_000);
  const tour = await loadDemoTour("motor-claim");
  const first = tour.steps[0] as TourStep;
  await openApp(page, first.app, first.path, {
    params: { step: first.id, tour: tour.demo },
    tour: true,
  });
  for (const [i, step] of tour.steps.slice(0, 4).entries()) {
    if (step.action === undefined) {
      await page.locator(`[data-tour="${step.done.target}"]`).first().click();
    } else {
      const button = page.locator(`[data-tour="${step.action.target}"]`).first();
      await expect(button).toBeEnabled({ timeout: 30_000 });
      await button.focus();
      await page.keyboard.press("Enter");
    }
    await expect.poll(() => doneSteps(page), { timeout: 60_000 }).toContain(step.id);
    if (step.action !== undefined) {
      // It used to fall to the top of the page, with every step.
      await expect.poll(() => focused(page), { timeout: 20_000 }).toBe("next");
    } else await next(page).focus();
    await page.keyboard.press("Enter");
    const following = tour.steps[i + 1] as TourStep;
    await expect
      .poll(async () => (await tourState(page))?.step, { timeout: 30_000 })
      .toBe(following.id);
    await waitForRuntime(page, { tour: true });
    await expect.poll(() => focused(page), { timeout: 20_000 }).toBe("title");
  }
});

test("“Do it for me” says so when access was withdrawn, and Restart puts it right", async ({
  page,
}) => {
  test.setTimeout(5 * 60_000);
  const tour = await loadDemoTour("mortgage");
  const index = tour.steps.findIndex((step) => step.id === "apply-submit");
  const step = tour.steps[index] as TourStep;
  const walked = await walkTour(page, tour, { to: index });
  expect(walked.error).toBeUndefined();
  await page.goto("/wallet/sharing");
  await waitForRuntime(page, { tour: true });
  await page.locator('[data-tour="wallet-revoke-juniper"]').first().click();
  await expect(page.locator('[data-tour="wallet-revoke-juniper"]')).toHaveCount(0, {
    timeout: 20_000,
  });
  await openApp(page, step.app, step.path, {
    params: { step: step.id, tour: "mortgage" },
    tour: true,
  });
  await card(page).getByRole("button", { name: "Do it for me" }).click();
  // It used to do nothing the visitor could see.
  await expect(
    card(page)
      .getByText(/vault refused|button is not on the page|step has not happened/)
      .last(),
  ).toBeVisible({ timeout: 60_000 });
  expect(await doneSteps(page)).not.toContain(step.id);
  await card(page).locator('[data-lens="stuck-restart"]').click();
  await expect.poll(() => doneSteps(page), { timeout: 60_000 }).toEqual([]);
  await expect
    .poll(async () => (await tourState(page))?.step, { timeout: 30_000 })
    .toBe(tour.steps[0]?.id);
});

test("an app's front page opened during another demo keeps the visitor's place", async ({
  page,
}) => {
  const tour = await loadDemoTour("motor-claim");
  const [first] = tour.steps as [TourStep];
  await openApp(page, first.app, first.path, {
    params: { step: first.id, tour: tour.demo },
    tour: true,
  });
  await page.goto("/insurer/");
  await waitForRuntime(page);
  // It used to say "Step 1 of 24", of a demo nobody had asked for.
  await expect(card(page).getByText("You are in the middle of a demo").first()).toBeVisible();
  await expect(card(page).getByText("Step 1 of 24")).toHaveCount(0);
  await card(page).getByRole("link", { name: "Back to your step" }).first().click();
  await expect.poll(async () => (await tourState(page))?.step, { timeout: 30_000 }).toBe(first.id);
  // A link that asks for the mortgage still gets it.
  await page.goto("/?guided=1");
  await expect(card(page).getByText("Step 1 of 24").first()).toBeVisible({ timeout: 30_000 });
});

test("an app's front page opened first shows its own tour", async ({ page }) => {
  await page.goto("/insurer/");
  await waitForRuntime(page, { tour: true });
  await expect(card(page).getByText("Step 1 of 24").first()).toBeVisible();
});
