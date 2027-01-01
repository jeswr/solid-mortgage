// AUTHORED-BY Claude Opus 5.5
/**
 * Cairn against the real service-worker pods (the assembled site, `pnpm run build` first).
 * Earlier journey steps are run by the test harness page with the same functions the apps call;
 * the wallet's own steps (5, 7, 21, 22) are run through the wallet's buttons. Every assertion
 * about access is a request the pod server answered: nothing is mocked.
 */
import AxeBuilder from "@axe-core/playwright";
import { ACCOUNTS, APPRAISAL, AUTOPAY, DAY, LOAN } from "@mortgage/content/mortgage/facts";
import { GRANTS } from "@mortgage/content/mortgage/grants";
import { SHORT_TOUR, TOUR } from "@mortgage/content/mortgage/tour";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { CRS_G1 } from "../../../packages/vc-kit/src/zk/crs-pins.ts";
import { pauseMortgageWrite } from "../../../test-support/mortgage-write.ts";
import { keepToOrigin } from "../../../test-support/origin-guard.ts";
import { ACL_LOCK } from "../src/acl-lock.ts";
import { longDate, ordinal, usd } from "../src/explain.ts";

type Owner =
  | "alex"
  | "maya"
  | "rosa"
  | "northwind"
  | "payroll"
  | "bank"
  | "bureau"
  | "lender"
  | "lender-b"
  | "aus"
  | "servicer";

interface Harness {
  setDay(day: number): Promise<void>;
  ready(): Promise<boolean>;
  dayOne(): Promise<string>;
  beats(names: readonly string[]): Promise<string[]>;
  request(code: string, day: number): Promise<string>;
  status(owner: Owner, pod: Owner, path: string, method?: string): Promise<number>;
  write(owner: Owner, pod: Owner, path: string, text: string): Promise<number>;
  members(owner: Owner, pod: Owner, path: string): Promise<string[]>;
  aclAgents(path: string): Promise<string[]>;
  webid(owner: Owner): string;
}

/** A page on the harness, in the same browser context (same pods) as the wallet pages. */
async function openHarness(context: BrowserContext) {
  const page = await context.newPage();
  await page.goto("/__wallet-e2e__/");
  await page.waitForFunction(
    () => (window as unknown as { __harness?: Harness }).__harness !== undefined,
  );
  await page.evaluate(() => (window as unknown as { __harness: Harness }).__harness.ready());
  return {
    page,
    setDay: (day: number) =>
      page.evaluate((d) => (window as unknown as { __harness: Harness }).__harness.setDay(d), day),
    calendar: createDemoCalendar(
      await page.evaluate(() => (window as unknown as { __harness: Harness }).__harness.dayOne()),
    ),
    beats: (names: string[]) =>
      page.evaluate((n) => (window as unknown as { __harness: Harness }).__harness.beats(n), names),
    request: (code: string, day: number) =>
      page.evaluate(
        ([c, d]) => (window as unknown as { __harness: Harness }).__harness.request(c, d),
        [code, day] as const,
      ),
    status: (owner: Owner, pod: Owner, path: string, method = "GET") =>
      page.evaluate(
        ([o, p, x, m]) =>
          (window as unknown as { __harness: Harness }).__harness.status(o, p, x, m),
        [owner, pod, path, method] as const,
      ),
    write: (owner: Owner, pod: Owner, path: string, text: string) =>
      page.evaluate(
        ([o, p, x, t]) => (window as unknown as { __harness: Harness }).__harness.write(o, p, x, t),
        [owner, pod, path, text] as const,
      ),
    members: (owner: Owner, pod: Owner, path: string) =>
      page.evaluate(
        ([o, p, x]) => (window as unknown as { __harness: Harness }).__harness.members(o, p, x),
        [owner, pod, path] as const,
      ),
    aclAgents: (path: string) =>
      page.evaluate(
        (p) => (window as unknown as { __harness: Harness }).__harness.aclAgents(p),
        path,
      ),
    webid: (owner: Owner) =>
      page.evaluate((o) => (window as unknown as { __harness: Harness }).__harness.webid(o), owner),
  };
}

const ISSUED = ["share-employment", "share-assets", "share-credit-summary"];

/** Every beat from step 2 to the second beat of step 20, except the proof and step 6. */
const UP_TO_SERVICING = [
  ...ISSUED,
  "approve-application-access",
  "submit-application",
  "pull-credit-and-run-aus",
  "aus-source-checks",
  "deliver-loan-estimate",
  "intend-to-proceed",
  "order-services",
  "submit-appraisal",
  "issue-title-commitment",
  "bind-insurance",
  "refresh-employment-and-clear",
  "deliver-closing-disclosure",
  "acknowledge-closing-disclosure",
  "sign-at-closing",
  "record-with-county",
  "deliver-loan",
  "announce-servicing-transfer",
];

async function expectTrust(page: Page) {
  await expect(page.getByRole("note", { name: "Concept demonstration notice" })).toBeVisible();
  await expect(page.getByText("Cairn is a fictional organization.").first()).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0F5C5A");
}

async function expectAxeClean(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`),
  ).toEqual([]);
}

async function expectNoSideScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("every screen: trust banner, axe clean, no horizontal scroll at 390 px", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  await harness.request("G4", 3);
  await page.setViewportSize({ height: 844, width: 390 });
  const routes: [string, RegExp][] = [
    ["./", /Drawers/],
    ["documents", /Employment and income/],
    ["documents/employment-income", /Signature, issuer key, validity and status all check out/],
    ["requests", /Juniper Home Loans/],
    ["sharing", /Ledgerly Payroll/],
    ["activity", /Given/],
    ["inbox", /Nothing has been delivered yet|Inbox/],
    ["prove", /The questions/],
    ["no-such-screen", /This screen is not part of Cairn/],
  ];
  for (const [route, content] of routes) {
    await page.goto(route);
    await expectTrust(page);
    await expect(page.locator("main")).toContainText(content);
    await expectNoSideScroll(page);
    await expectAxeClean(page);
  }
  await expect(page).toHaveTitle(/Cairn/);
});

test("home reads the drawers from the pod", async ({ context, page }) => {
  const harness = await openHarness(context);
  await harness.beats(["share-employment"]);
  await page.goto("./");
  const drawers = page.locator(".drawers > li");
  await expect(drawers.filter({ hasText: "Signed records" })).toContainText("2 items");
  await expect(drawers.filter({ hasText: "Identity" })).toContainText("1 item");
});

test("on a phone the tabs stay above the tour and the last consent terms clear the buttons", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  await page.setViewportSize({ width: 390, height: 844 });
  const tabs = page.getByRole("navigation", { name: "Wallet" });
  const canTap = (el: Element) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  };
  const tabsClear = async () => {
    const links = await tabs.getByRole("link").all();
    return (
      links.length > 0 &&
      (await Promise.all(links.map((link) => link.evaluate(canTap)))).every(Boolean)
    );
  };
  await page.goto("sharing?tour=off");
  await expect(page.locator("article.grant")).toHaveCount(ISSUED.length);
  await expect.poll(tabsClear, { message: "top of Sharing" }).toBe(true);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 3));
  await expect.poll(tabsClear, { message: "part way through Sharing" }).toBe(true);

  await page.goto("requests?tour=mortgage&step=apply-consent");
  const card = page.locator("article.consent").first();
  const terms = card.getByText(/You can end this at any time/);
  await expect(terms).toBeVisible();
  for (const height of [844, 664]) {
    await page.setViewportSize({ width: 390, height });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(tabsClear, { message: "with a request open" }).toBe(true);
    for (const name of ["Decline", "Approve"]) {
      const button = card.getByRole("button", { name, exact: true });
      expect.soft(await button.evaluate(canTap), name).toBe(true);
    }
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const textBottom = await terms.evaluate((el) => el.getBoundingClientRect().bottom);
    const controls = await card.locator(".answer").evaluate((el) => el.getBoundingClientRect().top);
    expect.soft(textBottom, "easy to read before deciding").toBeLessThanOrEqual(controls);
  }

  await page.goto("prove?tour=mortgage&step=wallet-prove");
  await page.locator("solid-lens").getByRole("button", { name: "Do them for me" }).click();
  await expect(page.locator("[data-tour-hint] button")).toBeVisible();
  // The previous page owns hit testing until the view transition has finished.
  await expect.poll(tabsClear, { message: "tabs clear of the tour hint" }).toBe(true);
});

test("step 5: prove to two lenders, cross-origin isolated, no grant given", async ({
  baseURL,
  context,
  page,
}) => {
  test.setTimeout(240_000);
  // Nothing may leave the site, Aztec's CRS hosts included: the prover loads the site's pinned CRS.
  const guard = await keepToOrigin(context, new URL(baseURL as string).origin);
  const harness = await openHarness(context);
  await harness.beats(["share-employment", "share-credit-summary"]);
  await page.goto("prove");
  expect(await page.evaluate(() => globalThis.crossOriginIsolated)).toBe(true);
  const prove = page.locator('[data-tour="wallet-prove"]');
  await expect(prove).toBeEnabled();
  await prove.click();
  // Seconds with the prover's threads. The prover's workers load from /wallet/assets/, which
  // must carry Cross-Origin-Embedder-Policy too, or the isolated page cannot start them.
  await expect(page.getByText("Checked: yes")).toHaveCount(2, { timeout: 180_000 });
  expect(guard.cdn).toEqual([]);
  expect(guard.outside).toEqual([]);
  expect(guard.crs.some((path) => path.startsWith("/crs/bn254-g1-"))).toBe(true);
  // Each lender wrote its own result; each challenge was used up; neither can read Alex's data.
  for (const lender of ["lender-b", "lender"] as const) {
    expect(await harness.status(lender, lender, "quotes/prequalification")).toBe(200);
    expect(await harness.status(lender, lender, "prequalification/challenge")).toBe(404);
    expect(await harness.status(lender, "alex", "credentials/employment-income")).toBe(403);
    expect(await harness.status(lender, "alex", "credentials/credit-summary")).toBe(403);
  }
});

test("step 5 fails closed on a CRS one bit off: no proof reaches either lender, and the retry proves", async ({
  baseURL,
  context,
  page,
}) => {
  test.setTimeout(300_000);
  const origin = new URL(baseURL as string).origin;
  const guard = await keepToOrigin(context, origin);
  // The one response this suite alters: the site's G1 file, served at its pinned length with its last
  // bit flipped. Only a SHA-256 check over every byte can tell it from the real file, so a browser
  // path that checked the length alone, or nothing, would prove here instead of failing.
  const g1Path = `/crs/${CRS_G1.file}`;
  let tampered = 0;
  await context.route(`${origin}${g1Path}`, async (route) => {
    const real = await route.fetch();
    const body = await real.body();
    expect(real.status()).toBe(200);
    expect(body.length).toBe(CRS_G1.bytes);
    body[body.length - 1] = (body[body.length - 1] ?? 0) ^ 1;
    tampered += 1;
    // no-store, so the browser cannot keep the altered bytes for the retry below.
    await route.fulfill({
      body,
      headers: { ...real.headers(), "cache-control": "no-store" },
      status: 200,
    });
  });
  const harness = await openHarness(context);
  await harness.beats(["share-employment", "share-credit-summary"]);
  const lenders = ["lender-b", "lender"] as const;
  const inboxes = () =>
    Promise.all(lenders.map((lender) => harness.members(lender, lender, "inbox/")));
  const before = await inboxes();
  await page.goto("prove");
  const prove = page.locator('[data-tour="wallet-prove"]');
  await expect(prove).toBeEnabled();
  await prove.click();
  const problem = page.getByRole("alert");
  await expect(problem).toContainText(`the CRS file ${g1Path} does not match its pinned SHA-256`, {
    timeout: 120_000,
  });
  await expect(prove).toBeEnabled();
  expect(tampered).toBeGreaterThan(0);
  await expect(page.getByText("Checked: yes")).toHaveCount(0);
  // Each lender opened its challenge before the prover started, and that is all that was written:
  // no proof presentation reached either inbox, no lender wrote a result, and bb.js did not go to
  // its CDN instead.
  for (const lender of lenders) {
    expect(await harness.status(lender, lender, "prequalification/challenge")).toBe(200);
    expect(await harness.status(lender, lender, "quotes/prequalification")).toBe(404);
  }
  expect(await inboxes()).toEqual(before);
  expect(guard.cdn).toEqual([]);
  expect(guard.outside).toEqual([]);

  // The site serves the right file again: the same tab retries, and proves.
  await context.unroute(`${origin}${g1Path}`);
  await prove.click();
  await expect(page.getByText("Checked: yes")).toHaveCount(2, { timeout: 180_000 });
  await expect(problem).toHaveCount(0);
  for (const lender of lenders) {
    expect(await harness.status(lender, lender, "quotes/prequalification")).toBe(200);
  }
  // The retry's presentations did arrive, one in each inbox: the inbox check above can see one.
  const after = await inboxes();
  for (const [index, members] of after.entries()) {
    const added = members.filter((member) => !(before[index] ?? []).includes(member));
    expect(added).toHaveLength(1);
    expect(added[0]).toMatch(/^inbox\//);
  }
  expect(guard.cdn).toEqual([]);
  expect(guard.outside).toEqual([]);
});

test("step 7: Juniper's request explained, approved, enforced, and the visitor sent back", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  expect(await harness.status("lender", "alex", "credentials/assets")).toBe(403);
  const request = await harness.request("G4", DAY.application);
  await page.goto(
    `requests?request=${encodeURIComponent(request)}&return=${encodeURIComponent("/lender/application")}`,
  );
  const card = page.locator("article.consent").first();
  await expect(card).toContainText("Juniper Home Loans");
  await expect(card).toContainText("may read");
  await expect(card).toContainText("Castellan Housing Finance may read");
  await expect(card.locator("dt").last()).toHaveText("Duration");
  await expect(card).toContainText("Credit report authorization");
  const end = GRANTS.G4.end;
  if (!("daysAfterClosing" in end)) throw new Error("Expected a term tied to closing");
  const expires = longDate(harness.calendar.clock(DAY.closing + end.daysAfterClosing));
  await expect(card).toContainText(`Until ${expires}, unless you end access sooner`);
  const credit = card.locator(".answer").getByText(/full credit report from Quillon Credit Bureau/);
  await expect(credit).toBeInViewport();
  await expect(
    card.getByRole("button", { name: "Approve", exact: true }),
  ).toHaveAccessibleDescription(/credit check/i);
  await page.locator('[data-tour="wallet-approve-g4"]').click();
  await page.waitForURL(/\/lender\/application$/);
  expect(await harness.status("alex", "alex", "policies/g4")).toBe(200);
  expect(await harness.status("alex", "alex", "consents/g4-given")).toBe(200);
  const lender = await harness.webid("lender");
  const aus = await harness.webid("aus");
  // Juniper gets the drawer; its underwriting service only the three documents it checks.
  expect(await harness.aclAgents("credentials/")).toContain(lender);
  expect(await harness.aclAgents("credentials/")).not.toContain(aus);
  expect(await harness.aclAgents("credentials/assets")).toEqual(expect.arrayContaining([aus]));
  expect(await harness.status("lender", "alex", "credentials/assets")).toBe(200);
  expect(await harness.status("aus", "alex", "credentials/assets")).toBe(200);
  expect(await harness.status("aus", "alex", "property/purchase-agreement")).toBe(403);
});

test("step 7 by Do it for me: the request is there on arrival, then the tour approves it", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  await page.goto("requests?tour=mortgage&step=apply-consent");
  // Juniper asks as the page opens: the visitor lands on the request, with Approve in view.
  const card = page.locator("article.consent").first();
  await expect(card).toContainText("Juniper Home Loans", { timeout: 30_000 });
  await expect(page.locator('[data-tour="wallet-approve-g4"]')).toBeInViewport();
  await expectAxeClean(page);
  // The tour's own "Do it for me": the cursor waits while the request is read, then approves.
  await page.evaluate(() =>
    (window as unknown as { __demo: { act(): Promise<string> } }).__demo.act(),
  );
  await page.waitForURL(/\/lender\/application$/, { timeout: 60_000 });
  expect(await harness.status("alex", "alex", "policies/g4")).toBe(200);
  expect(await harness.status("alex", "alex", "consents/g4-given")).toBe(200);
  expect(await harness.status("lender", "alex", "credentials/assets")).toBe(200);
});

// The wallet used to have Juniper ask again on every visit, whatever the visitor had answered.
test("step 7 declined: Juniper does not ask again by itself", async ({ context, page }) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  const url = "requests?tour=mortgage&step=apply-consent";
  await page.goto(url);
  const card = page.locator("article.consent").first();
  await card.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Declined" })).toBeVisible();
  await expect(page.locator("section.handoff")).toContainText("You said no to Juniper Home Loans");
  const askAgain = page.getByRole("button", { name: "Let Juniper Home Loans ask again" });
  await expect(askAgain).toBeVisible();
  await page.goto(url);
  await expect(askAgain).toBeVisible();
  await expect(card).toHaveCount(0);
  expect(await harness.status("alex", "alex", "policies/g4")).toBe(404);
  const act = () =>
    page.evaluate(() => (window as unknown as { __demo: { act(): Promise<string> } }).__demo.act());
  expect(await act()).toBe("no-action");
  await expect(askAgain).toBeVisible();
  // Another window uses the same data vault. Opening it must not change Alex's answer.
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.getByRole("button", { name: "Let Juniper Home Loans ask again" })).toBeVisible(
    { timeout: 4000 },
  );
  expect(
    await other.evaluate(() =>
      (window as unknown as { __demo: { act(): Promise<string> } }).__demo.act(),
    ),
  ).toBe("no-action");
  await other.close();
  // Even a visit to the first step is not a restart.
  await page.goto("./?tour=mortgage&step=welcome");
  await expect(page.locator("solid-lens")).toBeAttached();
  await page.goto(url);
  await askAgain.click();
  await expect(card).toContainText("Juniper Home Loans");
  expect(await act()).toBe("no-action");
  expect(await harness.status("alex", "alex", "policies/g4")).toBe(404);
  await card.getByRole("button", { name: "Approve", exact: true }).click();
  await expect.poll(() => harness.status("alex", "alex", "policies/g4")).toBe(200);
});

for (const [step, code, name] of [
  ["apply-consent", "g4", "Juniper"],
  ["servicer-connect", "g8", "Marigold"],
] as const) {
  test(`reviewing ${name}'s request leads, and declining it stops the tour's cursor`, async ({
    context,
    page,
  }) => {
    const harness = await openHarness(context);
    const guide = page.locator("solid-lens");
    await page.goto(`requests?tour=mortgage&step=${step}`);
    await guide.getByRole("button", { name: "Do them for me" }).click();
    await expect(guide.getByText(/^Done for you: \d+ earlier steps?\./)).toBeVisible({
      timeout: 150_000,
    });
    const card = page.locator("article.consent").first();
    const review = guide.getByRole("button", { name: "Show me the request" });
    const delegate = guide.getByRole("button", { name: "Do it for me" });
    await expect(card).toContainText(name);
    await expect(review).toHaveClass(/primary/, { timeout: 3000 });
    await expect(delegate).toBeVisible();
    await expect(delegate).not.toHaveClass(/primary/);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(review).toHaveClass(/primary/);
    await expect(delegate).not.toHaveClass(/primary/);
    await review.click();
    await expect(card).toBeFocused();
    await expect(card).toHaveCSS("outline-style", "solid", { timeout: 1500 });
    await expect(card.getByRole("button", { name: "Approve", exact: true })).toBeInViewport();
    expect(await harness.status("alex", "alex", `consents/${code}-given`)).toBe(404);
    await card.getByRole("button", { name: "Decline" }).click();
    await expect(guide.locator(".peek-why")).toContainText(/declined/i);
    await expect(guide.locator(".peek-why")).not.toContainText(/Press .*Approve/);
    await expect(delegate).toHaveCount(0);
    await page.reload();
    await expect(guide.locator(".peek-why")).toContainText(/declined/i);
    await expect(delegate).toHaveCount(0);
    // The same no applies to a background step on the short route.
    await expect(
      page.evaluate(
        (id) =>
          (window as unknown as { __demo: { run(ids: string[]): Promise<void> } }).__demo.run([id]),
        step,
      ),
    ).rejects.toThrow("could not run step");
    expect(await harness.status("alex", "alex", `consents/${code}-given`)).toBe(404);
    await page.getByRole("button", { name: /ask again/ }).click();
    await expect(card).toContainText(name);
    await expect(delegate).toHaveCount(0);
    expect(await harness.status("alex", "alex", `consents/${code}-given`)).toBe(404);
    await card.getByRole("button", { name: "Decline" }).click();
    await expect(page.getByRole("button", { name: /ask again/ })).toBeVisible();
  });
}

test("Decline can interrupt the cursor while the request is still being read", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  await page.goto("requests?tour=mortgage&step=apply-consent");
  const card = page.locator("article.consent").first();
  await expect(card).toContainText("Juniper");
  await page.evaluate(() =>
    (window as unknown as { __demo: { act(): Promise<string> } }).__demo.act(),
  );
  const decline = card.getByRole("button", { name: "Decline" });
  expect(await decline.isEnabled()).toBe(true);
  await decline.click();
  await expect(page.getByRole("button", { name: /ask again/ })).toBeVisible();
  await expect(page.locator("solid-lens")).toContainText(/declined/i);
  await page.reload();
  await expect(page.getByRole("button", { name: /ask again/ })).toBeVisible();
  expect(await harness.status("alex", "alex", "consents/g4-given")).toBe(404);
});

for (const [route, width, height] of [
  ["short", 390, 844],
  ["full", 1440, 900],
] as const) {
  test(`leave and resume the ${route} tour after a no, without changing that answer`, async ({
    context,
    page,
  }) => {
    const harness = await openHarness(context);
    await harness.beats(ISSUED);
    await page.setViewportSize({ width, height });
    await page.goto(`requests?tour=mortgage&step=apply-consent&route=${route}`);
    const guide = page.locator("solid-lens");
    const leave = guide.getByRole("button", { name: "Leave tour" });
    const resume = guide.getByRole("link", { name: "Resume tour" });
    const declined = page.getByRole("button", { name: "Let Juniper Home Loans ask again" });
    await page.getByRole("button", { name: "Decline" }).click();
    await expect(declined).toBeVisible();
    await expect(leave).toBeInViewport({ timeout: 3000 });
    await leave.click();
    await expect(resume).toBeInViewport();
    await expect(leave).toHaveCount(0);
    expect(new URL(page.url()).searchParams.has("step")).toBe(false);
    await page.getByRole("link", { name: "Documents", exact: true }).click();
    await page.reload();
    await expect(resume).toBeInViewport();
    await expectNoSideScroll(page);
    await expectAxeClean(page);
    await resume.click();
    await expect(page).toHaveURL(/wallet\/requests\?.*step=apply-consent/);
    await expect(declined).toBeVisible();
    await expect(leave).toBeVisible();
    await expect(guide.getByRole("button", { name: "Review my choice" })).toBeVisible();
    await expect(guide.getByRole("button", { name: "Do it for me" })).toHaveCount(0);
    const path = route === "short" ? SHORT_TOUR : TOUR.map(({ id }) => id);
    await expect(guide).toContainText(`of ${path.length}`);
    expect(await harness.status("alex", "alex", "policies/g4")).toBe(404);
  });
}

test("leaving while the cursor moves cancels the delegated approval", async ({ context, page }) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  await page.goto("requests?tour=mortgage&step=apply-consent");
  await expect(page.locator("article.consent").first()).toContainText("Juniper");
  const guide = page.locator("solid-lens");
  const leave = guide.getByRole("button", { name: "Leave tour" });
  await expect(leave).toBeVisible({ timeout: 3000 });
  await page.evaluate(() => {
    void (window as unknown as { __demo: { act(): Promise<string> } }).__demo.act();
  });
  await leave.click();
  await expect(guide.getByRole("link", { name: "Resume tour" })).toBeVisible();
  await page.waitForTimeout(3000);
  await expect(page.getByRole("button", { name: "Decline" })).toBeEnabled();
  expect(await harness.status("alex", "alex", "policies/g4")).toBe(404);
});

test("the phone guide shows the whole story and follows the reader's text size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./?tour=mortgage&step=welcome");
  const story = page.locator("solid-lens .peek-story");
  await expect(story).toBeVisible();
  const size = () => story.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
  const fits = () =>
    story.evaluate(
      (el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1,
    );
  const before = await size();
  expect.soft(await fits()).toBe(true);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "125%";
  });
  await expect.soft.poll(size, { timeout: 2000 }).toBeGreaterThan(before * 1.2);
  await expect.poll(fits, { timeout: 2000 }).toBe(true);
  const bar = page.locator("solid-lens");
  await expect
    .poll(() =>
      bar.evaluate((el) =>
        Math.abs(
          el.getBoundingClientRect().height -
            Number.parseFloat(
              getComputedStyle(document.documentElement).getPropertyValue(
                "--solid-lens-inset-bottom",
              ),
            ),
        ),
      ),
    )
    .toBeLessThan(1);
});

test("step 7 opened before there is anything to share: nobody asks by themselves", async ({
  context,
  page,
}) => {
  await openHarness(context);
  await page.goto("requests?tour=mortgage&step=apply-consent");
  await expect(page.locator("section.handoff")).toContainText("Waiting for Juniper Home Loans");
  await expect(page.locator("article.consent")).toHaveCount(0);
});

// Alex's vault used to list the loan's papers without a way to open one.
test("the loan's papers open from the vault, in plain words", async ({ context, page }) => {
  test.setTimeout(600_000);
  const harness = await openHarness(context);
  await harness.beats(UP_TO_SERVICING);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("documents");
  const papers = page.getByRole("region", { name: "Mortgage papers" });
  await expect(papers).toBeVisible({ timeout: 4000 });
  await expectAxeClean(page);
  await expectNoSideScroll(page);
  for (const [name, path] of [
    ["Loan Estimate", "juniper/loan-estimate"],
    ["Closing Disclosure", "juniper/closing-disclosure"],
    ["Promissory note", "closing/signed/promissory-note"],
    ["Warranty deed", "closing/signed/warranty-deed"],
  ] as const) {
    await papers.getByRole("link", { name: new RegExp(name) }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
    await expect(page.locator("main code")).toHaveText(`/mortgage/${path}`);
    if (name !== "Warranty deed") {
      await expect(page.locator("main")).toContainText(usd(LOAN.principalUsd));
    }
    const back = page.locator("a.back");
    await expect(back).toHaveText("Documents");
    await back.click();
    await expect(papers).toBeVisible();
  }
  await page.goto("inbox");
  // Every delivery is listed with its page, the appraiser's report among them: its copy here keeps
  // the appraiser's own IRI, and reading it by its address in the vault broke the whole list.
  const appraisal = page.getByRole("link", { name: /Appraisal/ });
  await appraisal.click();
  await expect(page.locator("main")).toContainText(usd(APPRAISAL.appraisedValueUsd));
  await page.goBack();
  await page.getByRole("link", { name: /Closing Disclosure/ }).click();
  await expect(page).toHaveURL(/papers\/mortgage\/juniper\/closing-disclosure/);
  const paper = page.locator("main");
  await expect(paper).toContainText(usd(LOAN.cashToCloseUsd));
  await expect(page.locator("a.back")).toHaveText("Inbox");
  await expectAxeClean(page);
  await expectNoSideScroll(page);
  // And from its drawer on the home screen.
  await page.goto("./");
  const drawer = page.locator(".drawers details").filter({ hasText: "Mortgage" });
  await drawer.locator("summary").first().click();
  await drawer.getByRole("link", { name: "Settlement statement" }).click();
  await expect(paper).toContainText("Earnest money deposit");
  await expectAxeClean(page);
  // The bookkeeping drawers lead to the screens that explain them, not to codes and file names.
  await page.goto("./");
  await page.locator(".drawers > li").first().waitFor();
  await page.locator(".drawers details").evaluateAll((all) => {
    for (const details of all) (details as HTMLDetailsElement).open = true;
  });
  await expect(page.getByRole("link", { name: "See who you share with" })).toBeVisible();
  await expect(page.locator(".drawers")).not.toContainText(/\bG\d\b/i);
  await expectAxeClean(page);
  // An address that is no paper says so instead of failing.
  await page.goto("papers/no/such-paper");
  await expectTrust(page);
  await expect(paper).toContainText("There is no page for that document in this data vault.");
});

test("a return URL outside the site is never followed", async ({ context, page }) => {
  const harness = await openHarness(context);
  const request = await harness.request("G2", 1);
  await page.goto(
    `requests?request=${encodeURIComponent(request)}&return=${encodeURIComponent("https://example.org/")}`,
  );
  await page.locator("article.consent button.primary").click();
  await expect(page.getByRole("status").filter({ hasText: "Shared" })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/wallet/requests");
});

test("declining shares nothing and removes the request", async ({ context, page }) => {
  const harness = await openHarness(context);
  await harness.request("G3", 1);
  await page.goto("requests");
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByText("No organization is waiting for an answer.")).toBeVisible();
  expect(await harness.status("alex", "alex", "policies/g3")).toBe(404);
  expect(await harness.status("bureau", "alex", "credentials/credit-summary", "PUT")).toBe(403);
});

test("the wallet applies expiry when the day moves past a grant's end", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(["share-assets", "share-credit-summary"]);
  expect(await harness.status("alex", "alex", "consents/g2-expired")).toBe(404);
  // The first check after the fixed deadline happens when the demo jumps to appraisal.
  await page.goto("sharing?tour=mortgage&step=appraisal-report");
  const g2 = page.locator("article.grant:has(#grant-G2)");
  await expect(g2).toContainText("Ended");
  expect(await harness.status("alex", "alex", "consents/g2-expired")).toBe(200);
  expect(await harness.aclAgents("credentials/")).not.toContain(await harness.webid("bank"));
  const applied = longDate(harness.calendar.clock(DAY.appraisal));
  for (const code of ["G2", "G3"] as const) {
    const end = GRANTS[code].end;
    if (!("daysAfterApproval" in end)) throw new Error("Expected fixed term");
    const expires = longDate(harness.calendar.clock(DAY.credentials + end.daysAfterApproval));
    const history = page.locator(`article:has(#grant-${code}) .history-expired`);
    await expect(history).toContainText(`Permission expired ${expires}`, { timeout: 3000 });
    await expect(history).toContainText(`Cairn removed access on ${applied}`);
  }
  await page.getByRole("link", { name: "Consent history" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Consent history", {
    timeout: 2000,
  });
  await expect(page).toHaveTitle(/Consent history/);
  await expect(page.locator("a.back")).toHaveText("Sharing");
  const logs = page.locator(".receipt-expired");
  await expect(logs).toHaveCount(2);
  for (const row of await logs.all()) {
    await expect(row).toContainText("Permission expired");
    await expect(row).toContainText(`Cairn removed access on ${applied}`);
  }
});

test("insurance shows policy coverage separately from the replacement proof", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(UP_TO_SERVICING);
  const coverage = longDate(harness.calendar.clock(DAY.closing));
  const evidence = longDate(harness.calendar.clock(DAY.transferNotice));
  await page.goto("documents");
  const card = page.getByRole("link", { name: /Evidence of insurance/ });
  await expect(card).toBeVisible();
  await expect.soft(card).toContainText(`Coverage starts ${coverage}`, { timeout: 3000 });
  await card.click();
  await expect(page.getByText("Coverage starts", { exact: true })).toBeVisible({ timeout: 3000 });
  const paper = page.locator("main");
  await expect(paper).toContainText(coverage);
  await expect(paper).toContainText("Proof issued");
  await expect(paper).toContainText(evidence);
  await expect(paper).not.toContainText("Valid from");
  await expectAxeClean(page);
});

test("the short tour keeps a closing recap in sight on the phone and leaves autopay off", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("link", { name: "Take the short version" }).click();
  const guide = page.locator("solid-lens");
  for (const id of SHORT_TOUR) {
    const step = TOUR.find((item) => item.id === id);
    if (!step) throw new Error(id);
    await expect(guide.locator(".peek-title")).toContainText(step.title, { timeout: 60_000 });
    if (id === "revoke-juniper") break;
    if (step.action) await guide.locator('[data-bar="act"]:visible').click();
    await guide
      .locator('[data-bar="next"]:visible')
      .filter({ hasText: "Next" })
      .click({ timeout: 60_000 });
  }

  const recap = page.getByRole("region", { name: "What the demo did for you" });
  await expect(recap).toBeInViewport({ ratio: 1, timeout: 5_000 });
  await expect(recap).toContainText("Closing Disclosure");
  await expect(recap).toContainText("signed");
  await expect(recap).toContainText("sold the loan to Castellan");
  await expect(recap).toContainText("Marigold");
  await expect(recap).toContainText("Autopay stayed off");
  const autopay = page.getByRole("region", { name: "Autopay with Marigold" });
  const manual = autopay.getByRole("button", { name: "Pay manually" });
  await expect(manual).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Wallet" });
  const tabTop = await nav.evaluate((el) => el.getBoundingClientRect().top);
  // A floating tour hint previously intercepted the choice just above the wallet tabs.
  await manual.evaluate((el, edge) => {
    window.scrollBy(0, el.getBoundingClientRect().bottom - edge + 10);
  }, tabTop);
  await expect.soft(page.locator("[data-tour-hint] button")).toBeHidden({ timeout: 1500 });
  expect
    .soft(
      await manual.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      }),
    )
    .toBe(true);
  const link = page.getByRole("link", { name: "Review Juniper’s access" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(link).toBeVisible({ timeout: 3000 });
  await link.click();
  await expect(page.locator("#grant-G4")).toBeFocused();
  await expect(page.locator("#grant-G4")).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-tour="wallet-revoke-juniper"]')).toBeEnabled();
  const harness = await openHarness(context);
  expect(await harness.status("lender", "alex", "credentials/assets")).toBe(200);
  expect(await harness.status("alex", "alex", "banking/payment-mandate")).toBe(404);
  await page.goBack();
  await page.reload();
  await expect(recap).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(recap).toBeInViewport({ ratio: 1 });
  // A fresh desktop visit opens the guide. Resizing keeps the phone's folded state.
  await page.reload();
  await expect(recap).toBeInViewport({ ratio: 1 });
  await expect(manual).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Both choices belong above the tabs when the short recap fits on the larger screen.
  expect
    .soft(await manual.evaluate((el) => el.getBoundingClientRect().bottom))
    .toBeLessThanOrEqual(await nav.evaluate((el) => el.getBoundingClientRect().top));
  const work = guide.locator(".for-you").filter({ hasText: "Marigold" });
  await expect(work).toBeVisible();
  await expect(work).not.toHaveText(/[?!][.;]/);
});

test("steps 21 and 22: approve Marigold, revoke Juniper, and the pod refuses Juniper", async ({
  context,
  page,
}) => {
  test.setTimeout(600_000);
  const harness = await openHarness(context);
  await harness.beats(UP_TO_SERVICING);
  expect(await harness.status("lender", "alex", "credentials/assets")).toBe(200);
  const request = await harness.request("G8", DAY.servicingTransfer);

  // Step 21, in the guided tour (day 71).
  await page.goto(
    `requests?tour=mortgage&step=servicer-connect&request=${encodeURIComponent(request)}`,
  );
  const card = page.locator("article.consent", { hasText: "Marigold Loan Servicing" });
  // The harness ran the earlier beats with agents off; on this first wallet page the back-office
  // agents catch up on every inbox message, and pod reads queue behind them for a while.
  await expect(card).toContainText("Contact details", { timeout: 90_000 });
  await expect(card).toContainText("Autopay instruction");
  const duration = "Until this company stops managing your loan, unless you end access sooner";
  await expect(card).toContainText(duration);
  // Seeing the terms or approving data sharing never authorizes a payment.
  await expect(card).toContainText("Autopay is a separate choice");
  await expect(card).toContainText(
    `${usd(LOAN.estimatedTotalMonthlyPaymentUsd)} on the ${ordinal(AUTOPAY.debitDayOfMonth)} of each month`,
  );
  await expect(card).toContainText(ACCOUNTS[0].accountLast4);
  await page.locator('[data-tour="wallet-approve-g8"]').click();
  await expect(page.getByRole("status").filter({ hasText: "Shared" })).toBeVisible({
    timeout: 90_000,
  });
  expect(await harness.status("alex", "alex", "consents/g8-given")).toBe(200);
  expect(await harness.status("alex", "alex", "banking/payment-mandate")).toBe(404);
  expect(await harness.status("servicer", "alex", "profile/contact")).toBe(200);
  expect(await harness.status("servicer", "alex", "credentials/assets")).toBe(403);

  // Step 22 (day 72): the sharing screen explains Juniper's grant, then Alex revokes it.
  await page.goto("sharing?tour=mortgage&step=revoke-juniper");
  const juniper = page.locator("article.grant:has(#grant-G4)");
  await expect(juniper).toContainText("Mortgage application");
  await expect(juniper).toContainText("Castellan Housing Finance may read");
  await expect(juniper).toContainText("Active", { timeout: 60_000 });
  await expect(juniper.locator(".consequence")).toBeVisible();
  for (const name of ["Show access rules", "Revoke"]) {
    await expect
      .soft(juniper.getByRole("button", { name, exact: true }))
      .toHaveAccessibleDescription(/Juniper Home Loans Mortgage application/);
  }
  await page.locator('[data-tour="wallet-revoke-juniper"]').click();
  await expect(juniper).toContainText("Withdrawn", { timeout: 60_000 });
  await expect(page.locator('[data-tour="wallet-revoke-juniper"]')).toHaveCount(0);
  await juniper.getByRole("button", { name: "Show access rules" }).click();
  await expect(juniper).toContainText("No access rule in your data vault names Juniper Home Loans");

  // The pod itself now refuses Juniper (the step 23 read); its own loan file is untouched.
  expect(await harness.status("alex", "alex", "consents/g4-withdrawn")).toBe(200);
  expect(await harness.status("lender", "alex", "credentials/assets")).toBe(403);
  expect(await harness.status("lender", "alex", "identity/identity-credential")).toBe(403);
  expect(await harness.status("aus", "alex", "credentials/assets")).toBe(403);
  expect(await harness.status("lender", "lender", "loans/JHL-1001/application")).toBe(200);
  expect(await harness.aclAgents("credentials/")).not.toContain(await harness.webid("lender"));
  // Grants that ended on their own are shown as ended, Marigold's is still active.
  await expect(page.locator("article.grant:has(#grant-G2)")).toContainText("Ended");
  await expect(page.locator("article.grant:has(#grant-G8)")).toContainText("Active");
  await expect(page.locator("article.grant:has(#grant-G8)")).toContainText(duration);
});

test("reviewing a withdrawal stays private until Alex chooses to share again", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats([...UP_TO_SERVICING, "connect-servicer"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("sharing?tour=mortgage&step=revoke-juniper");
  const juniper = page.getByRole("article", { name: "Juniper Home Loans" });
  const review = page.getByRole("region", { name: "Review sharing again" });
  const status = () => harness.status("lender", "alex", "credentials/assets");
  await juniper.getByRole("button", { name: "Revoke", exact: true }).click();
  const notice = page.getByRole("status").filter({ hasText: "Access withdrawn" });
  await expect(notice).toBeVisible();
  expect(await status()).toBe(403);
  const back = notice.getByRole("button", { name: "Review sharing again" });
  await expect(back).toBeInViewport({ timeout: 3000 });
  await back.click();
  await expect(review).toContainText("Castellan Housing Finance");
  await expect(review).toContainText("Credit check");
  await expect(review.locator("[data-tour]")).toHaveCount(0);
  await expectAxeClean(page);
  await expectNoSideScroll(page);
  expect(await status()).toBe(403);
  await review.getByRole("button", { name: "Keep access off" }).click();
  await expect(review).toHaveCount(0);
  await page.reload();
  expect(await status()).toBe(403);
  await expect(
    page
      .locator("article.grant:has(#grant-G2)")
      .getByRole("button", { name: "Review sharing again" }),
  ).toHaveCount(0);
  await juniper.getByRole("button", { name: "Review sharing again" }).click();
  await review.getByRole("button", { name: "Yes, share again" }).click();
  await expect(review).toHaveCount(0);
  await expect(juniper).toContainText("Active");
  await expect.poll(status).toBe(200);
  expect(await harness.status("aus", "alex", "credentials/assets")).toBe(200);
  await expect(page.getByRole("status").filter({ hasText: "Sharing restored" })).toBeVisible();
  await juniper.getByRole("button", { name: "Revoke", exact: true }).click();
  await expect.poll(status).toBe(403);
  await expect.poll(() => harness.status("aus", "alex", "credentials/assets")).toBe(403);
  expect(await harness.status("alex", "alex", "banking/payment-mandate")).toBe(404);
});

test("a withdrawn delivery permission cannot be restored beyond its original term", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(["share-assets"]);
  await page.goto("sharing?tour=mortgage&step=bank-share");
  const grant = page.locator("article.grant:has(#grant-G2)");
  await grant.getByRole("button", { name: "Revoke" }).click();
  await expect(grant).toContainText("Withdrawn");
  const access = () => harness.status("bank", "alex", "credentials/assets", "PUT");
  expect(await access()).toBe(403);
  await page.goto("sharing?tour=mortgage&step=appraisal-report");
  await grant.getByRole("button", { name: "Review sharing again" }).click();
  const review = page.getByRole("region", { name: "Review sharing again" });
  await expect(review).toContainText("The original permission can no longer be used");
  await expect(review.getByRole("button", { name: "Yes, share again" })).toHaveCount(0);
  await review.getByRole("button", { name: "Back to Sharing" }).click();
  expect(await access()).toBe(403);
});

test("holders: one wallet shows Alex's, Maya's, Rosa's and Northwind's pods, each as its holder", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  // Maya's own document: hers to read, refused to an organisation and to another holder.
  expect(await harness.write("maya", "maya", "notes/repair-quote", "car repair: $2,000")).toBe(201);
  expect(await harness.status("maya", "maya", "notes/repair-quote")).toBe(200);
  expect(await harness.status("bank", "maya", "notes/repair-quote")).toBe(403);
  expect(await harness.status("alex", "maya", "notes/repair-quote")).toBe(403);
  expect(await harness.status("maya", "alex", "credentials/")).toBe(403);

  expect(await harness.write("maya", "maya", "policies/loan", "an agreement")).toBe(201);

  // The mortgage demo names no holder: Alex, as before, with no parameter in the address.
  await page.goto("./");
  await expect(page.locator("main")).toContainText("Alex, everything below");
  await expect(page.locator(".drawers > li").filter({ hasText: "Signed records" })).toBeVisible();
  await expect(page.getByText("Signed in as Alex Rivera").first()).toBeVisible();
  expect(new URL(page.url()).searchParams.has("holder")).toBe(false);

  // Switch to Maya: the wallet now reads her pod as her (a read as Alex would be refused).
  await page.locator('[data-tour="wallet-holder-maya"]').click();
  await expect(page.locator("main")).toContainText("Maya, everything below");
  const drawers = page.locator(".drawers > li");
  await expect(drawers.filter({ hasText: "Notes" })).toContainText("1 item");
  await expect(drawers.filter({ hasText: "Profile" })).toBeVisible();
  // Sharing and Requests read the mortgage, so they said Maya shared nothing while she did.
  const agreements = drawers.filter({ hasText: "Sharing agreements" });
  await agreements.locator("summary").click();
  await expect(agreements.locator(".drawer-items li")).toHaveCount(1);
  await expect(agreements.getByRole("link", { name: "See who you share with" })).toHaveCount(0);
  await expect(page.locator(".tiles")).toHaveCount(0);
  await expect(drawers.filter({ hasText: "Signed records" })).toHaveCount(0);
  await expect(page.getByText("Signed in as Maya Torres").first()).toBeVisible();
  await expect(page.locator('[data-tour="wallet-holder-maya"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("link", { name: /Open Prove/ })).toHaveCount(0);
  await expectAxeClean(page);

  // Moving between screens and reloading keep Maya.
  await page.getByRole("link", { name: "Documents" }).click();
  await expect(page).toHaveURL(/holder=maya/);
  await page.reload();
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page.locator("main")).toContainText("Maya, everything below");

  // A business holder, shown as its operator.
  await page.locator('[data-tour="wallet-holder-northwind"]').click();
  await expect(page.locator("main")).toContainText(
    "Everything Northwind Logistics LLC keeps is in one data vault it controls",
  );
  await expect(
    page.getByText("Signed in as Jordan Blake, for Northwind Logistics LLC").first(),
  ).toBeVisible();
  await expect(page.locator(".drawers > li").filter({ hasText: "Notes" })).toHaveCount(0);

  // A link can name the holder; back to Alex, whose pod is as it was.
  await page.goto("./?holder=rosa");
  await expect(page.locator("main")).toContainText("Rosa, everything below");
  await page.locator('[data-tour="wallet-holder-alex"]').click();
  await expect(page.locator("main")).toContainText("Alex, everything below");
  await expect(page.locator(".drawers > li").filter({ hasText: "Signed records" })).toBeVisible();
  expect(new URL(page.url()).searchParams.has("holder")).toBe(false);
});

// A demo's screens and guide are separate files. One that did not arrive left an empty page, with
// no banner to say that Cairn is fictional.
test("a screen or a guide that cannot be fetched leaves the banner and a Reload button", async ({
  page,
}) => {
  const banner = page.getByRole("region", { name: "About this demo" });
  for (const [blocked, path] of [
    ["**/wallet/assets/MotorClaim-*.js", "./claim"],
    ["**/wallet/assets/mount-*.js", "./lending"],
  ] as const) {
    let aborted = 0;
    await page.route(blocked, (route) => {
      aborted++;
      return route.abort();
    });
    await page.goto(path);
    const reload = page.getByRole("button", { name: "Reload" });
    await expect(reload).toBeVisible();
    expect(aborted, `${blocked} was asked for`).toBeGreaterThan(0);
    await expect(banner).toBeVisible();
    await expectAxeClean(page);
    await page.unroute(blocked);
    await reload.click();
    await expect(reload).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Wallet" })).toBeVisible();
    await expect(page.locator("solid-lens")).toBeAttached();
  }
});

// The menu and the screens followed the link; the guide, the Lens and the holder stayed behind.
test("a link to another demo's page is a full page load, for that demo's own holder", async ({
  page,
}) => {
  const demo = () =>
    page.evaluate(
      () => (window as unknown as { __demo?: { state(): { step: string } } }).__demo?.state()?.step,
    );
  await page.goto("./?tour=motor-claim");
  await expect.poll(demo).toBeDefined();
  const first = await demo();
  await page.evaluate(() => Object.assign(window, { __sameLoad: true }));
  await page.getByRole("link", { name: "Documents" }).click();
  await expect(page).toHaveURL(/\/wallet\/documents$/);
  await expect.poll(() => page.evaluate(() => "__sameLoad" in window)).toBe(false);
  await expect.poll(demo).toBeDefined();
  expect(await demo()).not.toBe(first);
  // Within the mortgage the same menu stays in the page.
  await page.evaluate(() => Object.assign(window, { __sameLoad: true }));
  await page.getByRole("link", { name: "Inbox" }).click();
  await expect(page).toHaveURL(/\/wallet\/inbox/);
  expect(await page.evaluate(() => "__sameLoad" in window)).toBe(true);

  // Maya's demo has only Maya in it, whoever the address names.
  await page.goto("./lending?holder=alex");
  await expect(page.getByText("Signed in as Maya Torres").first()).toBeVisible();
  await expect(page).not.toHaveURL(/holder=/);
});

// Prove told Alex to "ask the issuer" and gave no way to do it.
test("Prove links each missing record to the company that signs it", async ({ page }) => {
  await page.goto("./prove");
  await expect(page.getByRole("link", { name: "get it from Ledgerly Payroll" })).toHaveAttribute(
    "href",
    /\/payroll\/share/,
  );
  await expect(
    page.getByRole("link", { name: "get it from Quillon Credit Bureau" }),
  ).toHaveAttribute("href", /\/bureau\/summary/);
});

test("the guide cannot send a declined credit summary, even in the background", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.request("G3", 1);
  await page.goto("requests?tour=mortgage&step=bureau-share");
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Declined" })).toBeVisible();
  await expect(
    page.evaluate(() =>
      (window as unknown as { __demo: { run(ids: string[]): Promise<void> } }).__demo.run([
        "bureau-share",
      ]),
    ),
  ).rejects.toThrow("could not run step");
  expect(await harness.status("alex", "alex", "consents/g3-given")).toBe(404);
  expect(await harness.status("alex", "alex", "credentials/credit-summary")).toBe(404);
});

for (const [id, codes] of [
  ["payroll-share", ["g1"]],
  ["bank-share", ["g2"]],
  ["bureau-share", ["g3"]],
  ["order-services", ["g5", "g6"]],
  ["insurance-bind", ["g7"]],
] as const) {
  test(`declining on ${id} survives a second tab and needs a manual yes`, async ({
    context,
    page,
  }) => {
    const step = TOUR.find((s) => s.id === id);
    if (!step?.action) throw new Error(id);
    const harness = await openHarness(context);
    const path = appUrl(step.app, step.path, { tour: "mortgage", step: id });
    await page.goto(path);
    const guide = page.locator("solid-lens");
    if (id !== "payroll-share") {
      await guide.getByRole("button", { name: "Do them for me" }).click();
      await expect(guide.getByText(/^Done for you: \d+ earlier steps?\./)).toBeVisible({
        timeout: 150_000,
      });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const decline = page.getByRole("button", { name: "Decline", exact: true });
    await expect(decline).toBeVisible({ timeout: 4000 });
    const review = guide.getByRole("button", { name: "Show me the request" });
    await expect(review).toHaveClass(/primary/, { timeout: 3000 });
    await expect(guide.getByRole("button", { name: "Do it for me" })).not.toHaveClass(/primary/);
    await review.click();
    await expect(page.locator("[data-tour-request]")).toBeFocused();
    await expect(page.locator("[data-tour-request]")).toHaveCSS("outline-style", "solid", {
      timeout: 1500,
    });
    await expect(decline).toBeInViewport({ ratio: 1 });
    // Each of these requests includes Write on a document or folder. The
    // visitor sees that existing records may be replaced before deciding.
    await expect(page.locator("[data-tour-request]")).toContainText(/replace/i, { timeout: 1500 });
    for (const code of codes)
      expect(await harness.status("alex", "alex", `consents/${code}-given`)).toBe(404);
    await decline.click();
    await expect(guide.locator(".peek-why")).toContainText(/declined/i);
    await expect(guide.getByRole("button", { name: "Do it for me" })).toHaveCount(0);
    const other = await context.newPage();
    await other.goto(path);
    await expect(other.locator("solid-lens")).toContainText(/declined/i);
    expect(
      await other.evaluate(() =>
        (window as unknown as { __demo: { act(): Promise<string> } }).__demo.act(),
      ),
    ).toBe("no-action");
    await other.close();
    const action = page.locator(`[data-tour="${step.action.target}"]`);
    await action.evaluate((el) => (el as HTMLButtonElement).click());
    for (const code of codes)
      expect(await harness.status("alex", "alex", `consents/${code}-given`)).toBe(404);
    await guide.getByRole("button", { name: "Review my choice" }).click();
    await expect(action).toBeInViewport();
    await expect(action).toHaveAccessibleName(/^Yes,/);
    await action.click();
    for (const code of codes)
      await expect
        .poll(() => harness.status("alex", "alex", `consents/${code}-given`), { timeout: 30000 })
        .toBe(200);
    await expect(action).toBeDisabled();
  });
}

test("an old Sharing tab uses the current demo day even without a new pod write", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(["share-assets"]);
  await harness.setDay(DAY.orders);
  await page.goto("sharing?tour=off");
  const grant = page.locator("article.grant:has(#grant-G2)");
  await grant.getByRole("button", { name: "Revoke" }).click();
  await expect(grant).toContainText("Withdrawn");
  await grant.getByRole("button", { name: "Review sharing again" }).click();
  const yes = page.getByRole("button", { name: "Yes, share again" });
  await expect(yes).toBeVisible();
  await harness.setDay(DAY.appraisal);
  await yes.click();
  await expect(
    page
      .getByText(/original permission can no longer be used|permission is no longer available/)
      .first(),
  ).toBeVisible();
  await page.reload();
  await expect(grant).toContainText("Withdrawn");
  expect(
    (await harness.members("alex", "alex", "consents/")).filter((x) =>
      x.startsWith("consents/g2-given"),
    ),
  ).toHaveLength(1);
  for (const path of ["credentials/", "credentials/assets"]) {
    expect(await harness.aclAgents(path)).not.toContain(await harness.webid("bank"));
  }
});

test("a second tab declining Juniper while the approval is saving stops every recipient", async ({
  page,
  context,
}) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  const path = "requests?tour=mortgage&step=apply-consent";
  await page.goto(path);
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeVisible();
  const other = await context.newPage();
  await other.goto(path);
  const decline = other.getByRole("button", { name: "Decline", exact: true });
  await expect(decline).toBeVisible();
  const saving = await pauseMortgageWrite(page, "/pods/alex/consents/g4-given");
  await page.evaluate(() =>
    (window as unknown as { __demo: { act(): Promise<string> } }).__demo.act(),
  );
  await saving.paused();
  await decline.click();
  await saving.resume();
  await expect(
    other.getByRole("status").filter({ hasText: /declined|sharing is off/i }),
  ).toBeVisible();
  for (const who of ["lender", "aus"] as const) {
    expect(await harness.status(who, "alex", "credentials/assets")).toBe(403);
  }
  expect(await harness.status("bureau", "alex", "consents/g4-credit-report-authorisation")).toBe(
    403,
  );
  expect(await harness.status("alex", "alex", "consents/g4-credit-report-authorisation")).toBe(404);
  await other.goto("sharing?tour=off");
  await expect(other.locator("article.grant:has(#grant-G1)")).toBeVisible();
  await expect(other.locator("article.grant.state-active:has(#grant-G4)")).toHaveCount(0);
});

test("a second payroll tab can stop a pending approval before Ledgerly sends anything", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  const path = appUrl("payroll", "share", { tour: "mortgage", step: "payroll-share" });
  await page.goto(path);
  const other = await context.newPage();
  await other.goto(path);
  const decline = other.getByRole("button", { name: "Decline", exact: true });
  await expect(decline).toBeVisible();
  const send = page.locator('[data-tour="payroll-sign-send"]');
  await expect(send).toBeEnabled();
  const saving = await pauseMortgageWrite(page, "/pods/alex/consents/g1-given");
  await page.locator("solid-lens").getByRole("button", { name: "Do it for me" }).click();
  await saving.paused();
  await decline.click();
  await saving.resume();
  await expect(send).not.toHaveText(/Signing…/);
  await expect(other.locator("main")).toContainText(/sharing (stays|is) off/i);
  for (const path of ["employment-income", "employment-income-anchor"]) {
    expect(await harness.status("alex", "alex", `credentials/${path}`)).toBe(404);
    expect(await harness.status("payroll", "payroll", `issued/${path}`)).toBe(404);
    expect(await harness.status("payroll", "alex", `credentials/${path}`, "PUT")).toBe(403);
  }
});

test("Keep access off overrides a renewal already waiting for the grant lock", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(["share-assets"]);
  await page.goto("sharing?tour=off");
  await page
    .locator("article.grant:has(#grant-G2)")
    .getByRole("button", { name: "Revoke" })
    .click();
  const other = await context.newPage();
  await other.goto("sharing?tour=off");
  for (const tab of [page, other]) {
    await tab
      .locator("article.grant:has(#grant-G2)")
      .getByRole("button", { name: "Review sharing again" })
      .click();
    await expect(tab.getByRole("button", { name: "Yes, share again" })).toBeVisible();
  }
  await page.evaluate(
    (lock) =>
      new Promise<void>((held) => {
        void navigator.locks.request(
          lock,
          () =>
            new Promise<void>((release) => {
              document.addEventListener("release-grant", () => release(), { once: true });
              held();
            }),
        );
      }),
    ACL_LOCK,
  );
  await page.getByRole("button", { name: "Yes, share again" }).click();
  await expect
    .poll(() =>
      page.evaluate(
        async (lock) => (await navigator.locks.query()).pending?.some((item) => item.name === lock),
        ACL_LOCK,
      ),
    )
    .toBe(true);
  await other.getByRole("button", { name: "Keep access off" }).click();
  await page.evaluate(() => document.dispatchEvent(new Event("release-grant")));
  await expect(other.getByRole("region", { name: "Review sharing again" })).toHaveCount(0);
  await expect(page.getByText(/You declined this request/)).toBeVisible();
  expect(await harness.status("bank", "alex", "credentials/assets", "PUT")).toBe(403);
  expect(
    (await harness.members("alex", "alex", "consents/")).filter((name) =>
      name.startsWith("consents/g2-given"),
    ),
  ).toHaveLength(1);
});

test("reopening Juniper's permission reopens the guide until a new withdrawal", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats([...ISSUED, "approve-application-access"]);
  await page.goto("sharing?tour=mortgage&step=revoke-juniper");
  const grant = page.locator("article.grant:has(#grant-G4)");
  const revoke = grant.getByRole("button", { name: "Revoke", exact: true });
  const guide = page.locator("solid-lens");
  const next = guide.getByRole("button", { name: /^Next/ });
  await revoke.click();
  await expect(next).toBeEnabled({ timeout: 15000 });
  await grant.getByRole("button", { name: "Review sharing again" }).click();
  await page.getByRole("button", { name: "Yes, share again" }).click();
  await expect(grant).toContainText("Active");
  await expect.poll(() => harness.status("lender", "alex", "credentials/assets")).toBe(200);
  await expect(next).toHaveCount(0);
  await expect(guide.getByRole("button", { name: "Do it for me" })).toBeVisible();
  await page.reload();
  await expect(guide.getByRole("button", { name: "Do it for me" })).toBeVisible();
  await revoke.click();
  await expect(next).toBeEnabled({ timeout: 15000 });
  await page.reload();
  await expect(next).toBeEnabled();
  expect(await harness.status("lender", "alex", "credentials/assets")).toBe(403);
  expect(
    (await harness.members("alex", "alex", "consents/")).filter((name) =>
      name.startsWith("consents/g4-withdrawn"),
    ),
  ).toHaveLength(2);
});

for (const [step, code, org, back, setup, paths] of [
  [
    "apply-consent",
    "g4",
    "lender",
    "/application",
    ISSUED,
    ["consents/g4-credit-report-authorisation"],
  ],
  [
    "servicer-connect",
    "g8",
    "servicer",
    "/connect",
    UP_TO_SERVICING,
    ["mortgage/servicing/transfer-notice", "mortgage/servicing/escrow-statement"],
  ],
] as const) {
  test(`a reload on the ${org} approval keeps the guided delivery and Next`, async ({
    context,
    page,
  }) => {
    const harness = await openHarness(context);
    await harness.beats(setup);
    await page.goto(`requests?tour=mortgage&step=${step}`);
    const approve = page.locator(`[data-tour="wallet-approve-${code}"]`);
    await expect(approve).toBeEnabled();
    await page.reload();
    await expect(approve).toBeEnabled();
    await expect(page.locator("article.consent").first()).toContainText(
      "read, add and replace documents in",
    );
    await approve.click();
    await expect(page).toHaveURL((url) => url.pathname === appUrl(org, back), { timeout: 10000 });
    for (const path of paths)
      await expect.poll(() => harness.status("alex", "alex", path), { timeout: 20000 }).toBe(200);
    await expect(page.locator("solid-lens").getByRole("button", { name: /^Next/ })).toBeEnabled({
      timeout: 15000,
    });
    expect(
      (await harness.members("alex", "alex", "consents/")).filter((path) =>
        path.startsWith(`consents/${code}-given`),
      ),
    ).toHaveLength(1);
  });
}

test("a reload during approval offers to finish the original sharing and delivery", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(ISSUED);
  await page.goto("requests?tour=mortgage&step=apply-consent");
  const approve = page.locator('[data-tour="wallet-approve-g4"]');
  await expect(approve).toBeEnabled();
  const saving = await pauseMortgageWrite(page, "/pods/alex/mortgage/juniper/.acl");
  await approve.click();
  await saving.paused();
  await page.reload();
  expect(await harness.status("alex", "alex", "consents/g4-given")).toBe(200);
  expect(await harness.status("alex", "alex", "consents/g4-credit-report-authorisation")).toBe(404);
  const finish = page.getByRole("button", { name: "Finish sharing" });
  await expect(finish).toBeEnabled({ timeout: 6000 });
  await finish.click();
  await expect(page).toHaveURL((url) => url.pathname === appUrl("lender", "/application"));
  await expect
    .poll(() => harness.status("bureau", "alex", "consents/g4-credit-report-authorisation"))
    .toBe(200);
  expect(
    (await harness.members("alex", "alex", "consents/")).filter((path) =>
      path.startsWith("consents/g4-given"),
    ),
  ).toHaveLength(1);
});

for (const [issuer, path, target, name] of [
  ["payroll", "share", "payroll-sign-send", "employment-income"],
  ["bank", "share", "bank-send", "assets"],
  ["bureau", "summary", "bureau-send", "credit-summary"],
] as const) {
  test(`${issuer} can finish filing the first receipt without replacing Alex's copy`, async ({
    context,
    page,
  }) => {
    const harness = await openHarness(context);
    await page.goto(appUrl(issuer, path, { tour: "off" }));
    const send = page.locator(`[data-tour="${target}"]`);
    await expect(send).toBeEnabled();
    const receipt = `issued/${name}`;
    const original = `credentials/${name}`;
    const filing = await pauseMortgageWrite(page, `/pods/${issuer}/${receipt}`);
    await send.click();
    await filing.paused();
    await page.reload();
    expect(await harness.status("alex", "alex", original)).toBe(200);
    expect(await harness.status(issuer, issuer, receipt)).toBe(404);
    const rewrites: string[] = [];
    page.on("request", (request) => {
      if (
        request.method() === "PUT" &&
        new URL(request.url()).pathname === `/pods/alex/${original}`
      )
        rewrites.push(request.url());
    });
    await send.click();
    await expect.poll(() => harness.status(issuer, issuer, receipt)).toBe(200);
    await expect(send).toBeDisabled();
    expect(rewrites).toEqual([]);
    expect(await harness.status(issuer, "alex", original)).toBe(403);
  });
}

for (const [issuer, path, target, name, grant] of [
  ["payroll", "share", "payroll-sign-send", "employment-income", "g1"],
  ["bureau", "summary", "bureau-send", "credit-summary", "g3"],
] as const) {
  test(`${issuer} finishes a paused companion record under the same approval`, async ({
    context,
    page,
  }) => {
    const harness = await openHarness(context);
    await page.goto(appUrl(issuer, path, { tour: "off" }));
    const send = page.locator(`[data-tour="${target}"]`);
    await expect(send).toBeEnabled();
    const anchor = `credentials/${name}-anchor`;
    const saving = await pauseMortgageWrite(page, `/pods/alex/${anchor}`);
    await send.click();
    await saving.paused();
    await page.reload();
    expect(await harness.status(issuer, issuer, `issued/${name}`)).toBe(200);
    expect(await harness.status("alex", "alex", anchor)).toBe(404);
    const inbox = await harness.members("alex", "alex", "inbox/");
    await expect(send).toBeEnabled({ timeout: 5000 });
    await expect(send).toHaveAccessibleName(/finish|resume/i);
    const originals = [`/pods/${issuer}/issued/${name}`, `/pods/alex/credentials/${name}`];
    const rewrites: string[] = [];
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (request.method() === "PUT" && originals.includes(path)) rewrites.push(path);
    });
    const receipt = await pauseMortgageWrite(page, `/pods/${issuer}/issued/${name}-anchor`);
    await send.click();
    await receipt.paused();
    await page.reload();
    expect(await harness.status("alex", "alex", anchor)).toBe(200);
    expect(await harness.status(issuer, issuer, `issued/${name}-anchor`)).toBe(404);
    originals.push(`/pods/alex/${anchor}`);
    await expect(send).toBeEnabled();
    await send.click();
    await expect.poll(() => harness.status(issuer, issuer, `issued/${name}-anchor`)).toBe(200);
    expect(rewrites).toEqual([]);
    for (const suffix of ["", "-anchor"]) {
      expect(await harness.status("alex", "alex", `credentials/${name}${suffix}`)).toBe(200);
      expect(await harness.status(issuer, issuer, `issued/${name}${suffix}`)).toBe(200);
    }
    await expect(send).toBeDisabled();
    expect(await harness.members("alex", "alex", "inbox/")).toEqual(inbox);
    expect(
      (await harness.members("alex", "alex", "consents/")).filter((iri) =>
        iri.startsWith(`consents/${grant}-given`),
      ),
    ).toHaveLength(1);
  });
}

test("all three issuers explain expired write access on read-back after closing", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await harness.beats(UP_TO_SERVICING);
  for (const [issuer, path, code] of [
    ["payroll", "share", "g1"],
    ["bank", "share", "g2"],
    ["bureau", "summary", "g3"],
  ] as const) {
    expect(await harness.status("alex", "alex", `consents/${code}-expired`)).toBe(200);
    await page.goto(appUrl(issuer, path, { tour: "off" }));
    const readBack = page.locator(".readback");
    await readBack.getByRole("button", { name: /Try to read it back/ }).click();
    await expect(readBack.locator(".refusal")).toContainText("403 Forbidden");
    await expect
      .soft(readBack.locator(".refusal"), issuer)
      .toContainText(/expired/i, { timeout: 2000 });
    await expect
      .soft(readBack, issuer)
      .not.toContainText(/can replace|lets us write|may write|can write|is write-only/i, {
        timeout: 1000,
      });
  }
});

test("a queued bureau retry cannot spend the original seven days twice", async ({
  context,
  page,
}) => {
  const harness = await openHarness(context);
  await page.goto(appUrl("bureau", "summary", { tour: "off" }));
  const send = page.locator('[data-tour="bureau-send"]');
  await expect(send).toBeEnabled();
  const saving = await pauseMortgageWrite(page, "/pods/alex/credentials/credit-summary-anchor");
  await send.click();
  await saving.paused();
  await page.reload();
  await expect(send).toBeEnabled({ timeout: 5000 });
  await harness.setDay(DAY.appraisal);
  await send.click();
  await expect(page.getByRole("alert")).toContainText(/expired|no longer available/i);
  expect(await harness.status("alex", "alex", "credentials/credit-summary-anchor")).toBe(404);
  expect(await harness.status("alex", "alex", "consents/g3-expired")).toBe(200);
});
