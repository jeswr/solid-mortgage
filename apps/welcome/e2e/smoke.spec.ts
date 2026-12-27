// AUTHORED-BY Claude Opus 5.5
import { ORG_SLUGS } from "@mortgage/demo-kit/registry";
import { expect, type Page, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoHorizontalScroll,
  open,
  podRequest,
  WCAG_21,
} from "../../../test-support/e2e.ts";

const ROUTES = [
  "./",
  "./?for=insurer",
  "./story/mortgage",
  "./watch/mortgage",
  "./watch/moving-house",
  "./watch/motor-claim",
  "./watch/small-dollar-lending",
  "./watch/business-kyb",
  "./watch/medication-handover",
  "./watch/reusable-kyc",
  "./questions",
  "./honesty",
  "./journey",
  "./nope",
];

test.describe("every route", () => {
  for (const route of ROUTES) {
    test(`${route} has the banner, noindex, its theme colour and no axe violations`, async ({
      page,
    }) => {
      await page.goto(route);
      await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
      await expect(
        page.getByText("Every organization in these demos is a fictional organization."),
      ).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        "noindex, nofollow",
      );
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#13212E");
      await expect(page.getByRole("contentinfo")).toContainText(
        "All organizations and people are fictional.",
      );
      await expectAccessible(page, WCAG_21);
    });
  }
});

test("home: title, order, demos, launcher and join-in links", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle("Solid demos for EDMA members");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "See what changes when the customer holds the data.",
  );
  const sections = await page
    .locator("main > section")
    .evaluateAll((nodes) => nodes.map((n) => n.id || "hero"));
  expect(sections).toEqual(["hero", "demos", "solid", "adoption", "apps", "real", "join"]);

  await expect(
    page.getByRole("list", { name: "Single interactions" }).getByRole("article").first(),
  ).toHaveAttribute("id", "demo-moving-house");
  // The mortgage opens the list, with its two routes.
  const mortgage = page.locator("#demos").getByRole("article").first();
  await expect(mortgage).toHaveAttribute("id", "demo-mortgage");
  await expect(mortgage.getByRole("link", { name: /^Short version/ })).toHaveAttribute(
    "href",
    "/welcome/?tour=mortgage&step=welcome&route=short",
  );
  await expect(mortgage.getByRole("heading", { level: 3 })).toHaveText("Buying a home");
  await expect(mortgage.getByRole("link", { name: /^Read the story first/ })).toHaveAttribute(
    "href",
    "/welcome/story/mortgage",
  );
  await expect(mortgage.getByRole("link", { name: /^Try it yourself/ })).toHaveAttribute(
    "href",
    "/welcome/?tour=mortgage&step=welcome",
  );

  const tiles = page.getByRole("list", { name: "Organization apps" }).getByRole("link");
  // One tile per organisation app in the registry.
  await expect(tiles).toHaveCount(ORG_SLUGS.length);

  await expect(page.getByRole("link", { name: /Register for the weekly meeting/ })).toHaveAttribute(
    "href",
    "https://hub.edmcouncil.org/NC__Event?id=a0lVQ0000061alxYAA",
  );
  await expect(page.getByRole("link", { name: /Join the forum/ })).toHaveAttribute(
    "href",
    "https://edmconnect.edmcouncil.org/solidforum/home",
  );
  await expect(page.getByRole("link", { name: /source code on GitHub/ })).toHaveAttribute(
    "href",
    "https://github.com/jeswr/solid-mortgage",
  );
});

test("home: every link inside the welcome app leads to a real page", async ({ page }) => {
  await page.goto("./");
  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
  const own = [
    ...new Set(
      hrefs.filter((href) => new URL(href).pathname.startsWith("/welcome/")).map((h) => h),
    ),
  ];
  expect(own.length).toBeGreaterThan(3);
  for (const href of own) {
    const url = new URL(href);
    await page.goto(url.pathname);
    await expect(page.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
    if (url.hash.length > 1) {
      await expect(page.locator(url.hash)).toHaveCount(1);
    }
  }
});

test("without a published recording the player says Video coming soon and fetches nothing", async ({
  page,
}) => {
  const videoGets: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/video/") && request.method() !== "HEAD")
      videoGets.push(request.url());
  });
  // The site ships recordings (video/published/); take them away to see the fallback.
  await page.route("**/video/**", (route) =>
    route.request().method() === "HEAD" ? route.fulfill({ status: 404 }) : route.continue(),
  );
  await page.goto("./watch/mortgage");
  await expect(page.getByRole("img", { name: /video coming soon/ })).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
  // Chapters point at the transcript instead of offering controls that would do nothing.
  await page
    .getByRole("link", { name: "Read chapter in the transcript: The week before closing" })
    .click();
  await expect(page).toHaveURL(/\/welcome\/watch\/mortgage#chapter-week$/);
  await expect(page.locator("#chapter-week")).toBeInViewport();
  expect(videoGets).toEqual([]);
});

test("with a published recording the poster plays in place, preload none, with captions", async ({
  page,
}) => {
  const gets: string[] = [];
  await page.route("**/video/mortgage/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "HEAD" && url.pathname.endsWith("video.mp4")) {
      await route.fulfill({ status: 200, headers: { "content-type": "video/mp4" } });
      return;
    }
    gets.push(url.pathname);
    if (url.pathname.endsWith(".vtt")) {
      await route.fulfill({
        status: 200,
        headers: { "content-type": "text/vtt" },
        body: "WEBVTT\n\ncall\n00:00:00.000 --> 00:00:30.000\nThe call before closing\n",
      });
      return;
    }
    // The MP4 body itself is never needed here: leave it pending.
  });
  await page.goto("./watch/mortgage");
  const play = page.getByRole("button", {
    name: /Play the narrated video: A mortgage where nobody asks twice/,
  });
  await expect(play).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Play from chapter: The week before closing/ }),
  ).toBeVisible();
  expect(gets.filter((path) => path.endsWith(".mp4"))).toEqual([]);
  await play.click();
  const video = page.locator("video");
  await expect(video).toHaveAttribute("preload", "none");
  await expect(video).toHaveAttribute("poster", "/video/mortgage/poster.jpg");
  await expect(video.locator('track[kind="captions"]')).toHaveAttribute(
    "src",
    "/video/mortgage/captions.vtt",
  );
  await expect(video.locator("source")).toHaveAttribute("src", "/video/mortgage/video.mp4");
  await expectAccessible(page, WCAG_21);
});

test("watch page carries the full transcript", async ({ page }) => {
  await page.goto("./watch/mortgage");
  await expect(page).toHaveTitle("Watch: Buying a home · Solid demos for EDMA members");
  await expect(page.getByRole("heading", { name: "Transcript" })).toBeVisible();
  await expect(page.locator(".transcript__chapter")).toHaveCount(7);
  await expect(page.getByText("like holding a twenty up to the light")).toBeVisible();
});

test("honesty page reports the runtime mode and the fictional organisations", async ({ page }) => {
  await page.goto("./honesty");
  await expect(page.locator(".runtime-status")).not.toHaveAttribute(
    "data-runtime-mode",
    "checking",
  );
  // A header row, then one row per organisation app in the registry.
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(ORG_SLUGS.length + 1);
});

test("the old ledger path redirects to the journey ledger", async ({ page }) => {
  await page.goto("./ledger");
  await expect(page).toHaveURL(/\/welcome\/journey$/);
  await expect(page.locator('#journey-ledger[data-tour="journey-ledger"]')).toHaveCount(1);
});

test("the journey ledger renders the pods' request log", async ({ page }) => {
  test.setTimeout(240_000);
  // Any organisation app's page starts the pods; its first reads are in the log.
  await open(page, "/payroll/?tour=off");
  await expect(page.getByRole("status").filter({ hasText: "Connecting" })).toHaveCount(0, {
    timeout: 60_000,
  });
  await page.goto("./journey");
  const ledger = page.locator("#journey-ledger journey-ledger");
  await expect(ledger).toHaveCount(1, { timeout: 60_000 });
  await expect(ledger.getByRole("heading", { level: 2 }).first()).toBeVisible({ timeout: 60_000 });
  await expect(
    page.getByText("The ledger appears here after you run the mortgage demo."),
  ).toHaveCount(0);
  await expect(page.locator("solid-lens")).toHaveCount(1);
});

test.describe("at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const route of [
    "./",
    "./?for=bank",
    "./story/mortgage",
    "./watch/mortgage",
    "./watch/medication-handover",
    "./questions",
    "./honesty",
    "./journey",
  ]) {
    test(`${route} fits without horizontal scrolling and passes axe`, async ({ page }) => {
      await page.goto(route);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page, WCAG_21);
    });
  }
});

// Five links used to take two rows, and push the demos down the first screen.
test("at 360 px the header's links share one row", async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 360 });
  await page.goto("./");
  const links = page.getByRole("navigation", { name: "Site" }).getByRole("link");
  await expect(links).toHaveCount(5);
  await page.evaluate(() => document.fonts.ready);
  const middles = await links.evaluateAll((all) =>
    all.map((a) => {
      const box = a.getBoundingClientRect();
      return Math.round(box.top + box.height / 2);
    }),
  );
  expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(8);
});

// The app renders after the browser has looked for #join and given up, so these links opened the
// home page at its top.
for (const [device, viewport] of [
  ["desktop", { height: 800, width: 1280 }],
  ["phone", { height: 844, width: 390 }],
] as const) {
  test.describe(`links into a section, ${device}`, () => {
    test.use({ viewport });

    for (const [link, id] of [
      ["Demos", "demos"],
      ["Apps", "apps"],
      ["Join in", "join"],
    ] as const) {
      test(`${link} in the header opens that section from another page`, async ({ page }) => {
        await page.goto("./honesty");
        await page
          .getByRole("navigation", { name: "Site" })
          .getByRole("link", { exact: true, name: link })
          .click();
        await expect(page).toHaveURL(new RegExp(`/welcome/#${id}$`));
        await expectAtSection(page, id);
      });
    }

    test("a shared link to one kind of visitor's demos opens at the list", async ({ page }) => {
      await page.goto("./?for=bank#demos");
      await expect(
        page.getByRole("heading", { name: "Demos for banks and lenders" }),
      ).toBeVisible();
      await expectAtSection(page, "demos");
    });
  });
}

/** The section's top is at the top of the window, or as near as the end of the page allows. */
async function expectAtSection(page: Page, id: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page.evaluate((name) => {
        const top = document.getElementById(name)?.getBoundingClientRect().top ?? Number.NaN;
        const root = document.documentElement;
        const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
        return window.scrollY > 0 && (Math.abs(top) < 20 || (atEnd && top < window.innerHeight));
      }, id),
    )
    .toBe(true);
}

test("a page opened from the foot of another starts at its top", async ({ page }) => {
  await page.goto("./");
  const link = page.getByRole("contentinfo").getByRole("link", { name: /Questions your boss/ });
  await link.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Questions your boss will ask");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("a forwarded link says what its page is, without running any script", async ({ request }) => {
  const tag = (html: string, name: string) =>
    new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`).exec(html)?.[1];
  const titles = new Set<string>();
  const ids = ["mortgage", "moving-house", "motor-claim", "medication-handover", "reusable-kyc"];
  ids.push("small-dollar-lending", "business-kyb", "small-business-loan");
  for (const path of ["", "questions", ...ids.map((id) => `watch/${id}`)]) {
    const response = await request.get(`./${path}`);
    expect(response.headers()["x-robots-tag"]).toMatch(/noindex/);
    const html = await response.text();
    const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "";
    titles.add(title);
    expect(tag(html, "og:title"), path).toBe(title);
    expect(tag(html, "og:url")).toBe(`https://solid-mortgage.vercel.app/welcome/${path}`);
    expect(tag(html, "og:description")).toBe(tag(html, "description"));
    expect(tag(html, "twitter:card")).toBe("summary_large_image");
    expect(tag(html, "robots")).toBe("noindex, nofollow");
    const image = new URL(tag(html, "og:image") ?? "");
    expect(image.origin).toBe("https://solid-mortgage.vercel.app");
    const picture = await request.get(image.pathname);
    expect(picture.status(), image.pathname).toBe(200);
  }
  expect(titles.size).toBe(ids.length + 2);
});

test("questions: short answers, the detail one click away, and a way back to the demos", async ({
  page,
}) => {
  await page.goto("./questions#cost");
  await expectAtSection(page, "cost");
  await expect(page.getByText("This is not legal advice.")).toBeVisible();
  const maturity = page.getByRole("region", { name: /how mature is it/ });
  const source = maturity.getByRole("link", { name: /working group charter/i });
  await expect(source).toBeHidden();
  await maturity.getByText("More detail").click();
  await expect(source).toBeVisible();
  await expectAccessible(page, WCAG_21);
});

test("a watch page copies its own link for a colleague", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./watch/medication-handover#chapter-ward");
  await page.getByRole("button", { name: "Copy the link for a colleague" }).click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copied).pathname + new URL(copied).hash).toBe(
    "/welcome/watch/medication-handover",
  );
});

test("the finder: a visitor finds the demos about their work, by keyboard, and Back undoes it", async ({
  page,
}) => {
  await page.goto("./");
  const finder = page.getByRole("navigation", { name: "Find the demo about your work" });
  // On screen on arrival, without scrolling.
  await expect(finder).toBeInViewport({ ratio: 1 });
  await finder.getByRole("link", { name: /^Insurer/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/welcome\/\?for=insurer#demos$/);
  const title = page.getByRole("heading", { level: 2, name: "Demos for insurers" });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await expect(page.locator("#demos").getByRole("article")).toHaveCount(3);
  // The next Tab presses go through the choice, then into the first demo.
  const first = page.getByRole("link", { name: /^Try it yourself.*Motor claim/ });
  for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
  await expect(first).toBeFocused();
  await expectAccessible(page, WCAG_21);

  await page.goBack();
  await expect(page.locator("#demos").getByRole("article")).toHaveCount(8);

  // A link in the adoption story reaches its card even when the choice hides that demo.
  await page.goto("./?for=health");
  await expect(page.locator("#demos").getByRole("article")).toHaveCount(1);
  await page.getByRole("link", { name: /^Reuse it for a claim/ }).click();
  await expect(page.locator("#demo-motor-claim")).toBeInViewport();
});

// It took a quarter of the front page to say that nothing had happened yet.
test("the Lens is folded away until the visitor is on the tour", async ({ page }) => {
  test.setTimeout(120_000);
  const lens = page.locator("solid-lens");
  await page.goto("./");
  await expect(lens).toHaveAttribute("collapsed", "", { timeout: 60_000 });
  await expect(
    lens.getByRole("button", { name: "Expand the Solid Lens", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await page.goto("./?tour=mortgage&step=welcome");
  await expect(lens.getByRole("button", { name: "Do it for me" })).toBeVisible({ timeout: 60_000 });
  await expect(lens).not.toHaveAttribute("collapsed", "");
});

test("the finder starts a role's first demo at its first step", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("./?for=insurer");
  await page
    .locator("#demos")
    .getByRole("link", { name: /^Try it yourself/ })
    .first()
    .click();
  await page.waitForURL(/\/wallet\/claim\?tour=motor-claim&step=new-claim$/, { timeout: 120_000 });
});

test("a Questions link into a different demo starts with that demo's records", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("./");
  await page
    .locator("#demo-small-business-loan")
    .getByRole("link", { name: /^Try it yourself/ })
    .click();
  await page.locator('[data-tour="bank-business-publish-cash-flow"]').click();
  await expect(page.getByTestId("bank-s1-state")).toContainText("active", { timeout: 60_000 });
  const cashFlow = () => podRequest(page, "northwind", "northwind/finance/cash-flow");
  expect((await cashFlow()).status).toBe(200);
  await page.goto("./questions");
  await page.getByRole("link", { name: /each due diligence duty/ }).click();
  await page.waitForURL(/\/bank\/kyb\/examiner\?tour=business-kyb&step=examiner/);
  await expect(page.locator("solid-lens")).toBeAttached({ timeout: 60_000 });
  // The application belongs to a different Northwind story, after the sale.
  expect((await cashFlow()).status).toBe(404);
});

test("a question in the same demo keeps the answer the visitor gave", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./watch/medication-handover");
  await page.getByRole("link", { name: /Rosa's approvals/ }).click();
  const lens = page.locator("solid-lens");
  const earlier = lens.getByRole("button", { name: "Do them for me" });
  await earlier.click();
  await expect(earlier).toHaveCount(0, { timeout: 60_000 });
  await page.getByRole("button", { name: /^Decline Corner/ }).click();
  await expect(page.getByTestId("med-declined")).toContainText("Corner Dispensary");
  await page.goto("./watch/medication-handover");
  await page.getByRole("link", { name: /the pharmacist's check/ }).click();
  await earlier.click();
  await expect(page.getByTestId("med-declined")).toContainText("Corner Dispensary", {
    timeout: 60_000,
  });
  expect((await podRequest(page, "rosa", "rosa/policies/m2")).status).toBe(404);
});

test("a question keeps a refusal made without a tour", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/wallet/health/requests");
  await page.getByRole("button", { name: /^Decline Corner/ }).click();
  await expect(page.getByTestId("med-declined")).toContainText("Corner Dispensary");
  await page.goto("./watch/medication-handover");
  await page.getByRole("link", { name: /the pharmacist's check/ }).click();
  const earlier = page.locator("solid-lens").getByRole("button", { name: "Do them for me" });
  await earlier.click();
  await expect(earlier).toHaveCount(0, { timeout: 60_000 });
  expect((await podRequest(page, "rosa", "rosa/policies/m2")).status).toBe(404);
  await expect(page.getByTestId("med-declined")).toContainText("Corner Dispensary");
});

test("the self-hosted font loads from the app's own origin", async ({ page }) => {
  const fontRequests: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fontRequests.push(request.url());
  });
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  expect(fontRequests.length).toBeGreaterThan(0);
  for (const url of fontRequests) expect(new URL(url).pathname).toMatch(/^\/welcome\/assets\//);
});

test("keyboard: the skip link is first and moves focus to the content", async ({ page }) => {
  await page.goto("./");
  // The page renders on the client, after the load event: press Tab only once it is there.
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeAttached();
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("Try it yourself restarts the pods from the seed, then opens step 1 here", async ({
  page,
}) => {
  test.setTimeout(240_000);
  // Start the pods from an organisation app and leave a resource the seed does not have.
  await open(page, "/payroll/?tour=off");
  // A controlling worker is not yet a started runtime: wait until the app has connected, or the
  // PUT can arrive first and get the runtime's 503.
  await expect(page.getByRole("status").filter({ hasText: "Connecting" })).toHaveCount(0, {
    timeout: 60_000,
  });
  const marker = "alex/e2e-try-it-marker";
  const put = await podRequest(page, "wallet", marker, {
    body: "left by the welcome e2e suite",
    contentType: "text/plain",
    method: "PUT",
  });
  expect(put.status, put.body).toBeLessThan(300);
  expect((await podRequest(page, "wallet", marker)).status).not.toBe(404);

  await page.goto("./");
  await page
    .locator("#demo-mortgage")
    .getByRole("link", { name: /^Try it yourself/ })
    .click();
  await page.waitForURL(/\/welcome\/\?tour=mortgage&step=welcome$/, { timeout: 120_000 });

  // Step 1 of the tour: this page, its Start button, the step card in the Solid Lens.
  await expect(page.locator('[data-tour="tour-start"]')).toBeVisible();
  await expect(page.locator('[data-tour="tour-start"]')).toHaveAttribute("href", "/wallet/");
  await expect(page.locator("solid-lens")).toHaveCount(1, { timeout: 60_000 });
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null);
  expect((await podRequest(page, "wallet", marker)).status).toBe(404);
});

for (const modified of [false, true]) {
  test(`a ${modified ? "Ctrl-click" : "click"} starts the business account before the sale, even with a loan tab open`, async ({
    page: loan,
    context,
  }) => {
    test.setTimeout(120_000);
    await loan.goto("/wallet/loan/requests?tour=small-business-loan&step=apply");
    const earlier = loan.locator("solid-lens").getByRole("button", { name: "Do them for me" });
    await Promise.all([loan.waitForEvent("load"), earlier.click()]);
    await loan
      .getByTestId("wallet-loan-request-s2")
      .getByRole("button", { name: "Approve" })
      .click();
    await expect(loan.getByTestId("wallet-loan-approved")).toBeVisible({ timeout: 60_000 });
    const ownership = "northwind/credentials/beneficial-ownership";
    expect((await podRequest(loan, "business-lender", ownership)).status).toBe(200);

    const welcome = await context.newPage();
    await welcome.goto("./");
    const link = welcome
      .locator("#demo-business-kyb")
      .getByRole("link", { name: /^Try it yourself/ });
    const opened = modified ? context.waitForEvent("page") : Promise.resolve(welcome);
    await link.click({ modifiers: modified ? ["ControlOrMeta"] : [] });
    const account = await opened;
    await account.waitForURL(/\/wallet\/kyb\?tour=business-kyb&step=vault$/);
    await expect(
      loan.getByText("A new demo started in another tab.", { exact: false }),
    ).toBeVisible();
    await expect(account.getByTestId("kyb-asked")).toBeVisible({ timeout: 60_000 });
    expect((await podRequest(account, "business-lender", ownership)).status).toBe(403);
    await expect(account.getByText("Nothing signed yet")).toHaveCount(3);
    await account.goto("/registry/ownership?tour=business-kyb&step=ownership");
    await expect(account.getByRole("button", { name: "Issue ownership record" })).toBeEnabled();
    await expect(account.getByRole("row", { name: /Dana Reyes/ })).toContainText("12%");
    expect((await podRequest(account, "northwind", ownership)).status).toBe(404);
    expect((await podRequest(account, "northwind", "northwind/policies/s2")).status).toBe(404);
  });
}
