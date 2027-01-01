// AUTHORED-BY GPT-6.3 Astra
/** Interrupt real requests to the service-worker pods. No simulated grants or answers. */
import { expect, type Page, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSideScroll,
  OUTSIDE_LENS,
  open,
  readAs,
} from "../../../test-support/e2e.ts";
import { act, gotoStep, PENNANT, STATEMENT, startTour } from "./demo.ts";

const apply = "./apply?tour=off";
const consent = "./apply?tour=reusable-kyc&step=card-consent";
const copy = "card-issuer/applications/alex-signed-statement";
const check = "card-issuer/applications/alex-identity-check";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const approved = (page: Page) => page.getByTestId("card-approved");
const declined = (page: Page) => page.getByRole("heading", { name: "You declined in your wallet" });
const askButton = (page: Page) => page.locator('[data-tour="card-use-verified-identity"]');
const request = (page: Page) => new URL(page.url()).searchParams.get("request");
const pathOf = (url: string) => new URL(url).pathname.slice("/pods/".length);

async function ask(page: Page) {
  await askButton(page).click();
  await expect(button(page, "Decline")).toBeEnabled();
  const url = request(page);
  if (!url) throw new Error("missing request");
  return url;
}

async function approve(page: Page) {
  await button(page, "Approve once").click();
  await expect(approved(page)).toBeVisible();
}

async function decline(page: Page) {
  await button(page, "Decline").click();
  await expect(declined(page)).toBeVisible();
}

async function holdWriter(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((held) => {
        void navigator.locks.request(
          "mortgage-alex-grants",
          () =>
            new Promise<void>((release) => {
              window.addEventListener("release-writer", () => release(), { once: true });
              held();
            }),
        );
      }),
  );
}

async function closeDuringDecline(page: Page) {
  await button(page, "Decline").click();
  await expect(button(page, "Declining…")).toBeVisible();
  await page.close();
}

/** Stop just before a write, or let the real pod commit it and withhold its reply. */
async function interrupt(page: Page, verb: string, path: string, after = false) {
  await page.evaluate(
    ({ verb, path, after }) => {
      const send = window.fetch;
      window.fetch = async (input, init) => {
        const method = init?.method ?? (input instanceof Request ? input.method : "GET");
        const url = input instanceof Request ? input.url : String(input);
        if (method !== verb || !url.endsWith(path)) return send(input, init);
        if (after) {
          const response = await send(input, init);
          if (!response.ok) throw new Error("write failed");
        }
        document.documentElement.dataset.stopped = path;
        return new Promise<Response>(() => {});
      };
    },
    { verb, path, after },
  );
  return async () => {
    await expect(page.locator("html")).toHaveAttribute("data-stopped", path);
    await page.close();
  };
}

test.beforeEach(async ({ page }) => {
  await startTour(page);
  await act(page, "attestation");
  await gotoStep(page, "card-consent", "/card-issuer/apply");
  await ask(page);
});

for (const prior of [false, true]) {
  test(`an inbox refusal stops the guide${prior ? " and closes the unused read" : ""}`, async ({
    page,
  }) => {
    if (prior) {
      await approve(page);
      await ask(page);
    }
    await open(page, "/wallet/requests?tour=off");
    await page
      .locator("article.consent")
      .filter({ hasText: "Pennant" })
      .getByRole("button", { name: "Decline" })
      .click();
    await expect(page.getByRole("status").filter({ hasText: "Declined" })).toBeVisible();
    if (prior) expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
    await open(page, "./apply?tour=reusable-kyc&step=used-up");
    await Promise.all([
      page.waitForEvent("load"),
      page.locator("solid-lens").getByRole("button", { name: "Do them for me" }).click(),
    ]);
    expect((await readAs(page, "card-issuer", copy)).status).toBe(404);
    expect((await readAs(page, "card-issuer", check)).status).toBe(404);
    await expect(declined(page)).toBeVisible();
    expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
  });
}

test("an earlier queued approval cannot erase a later refusal when the declining tab closes", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await open(other, apply);
  const second = await ask(other);
  expect(second).not.toBe(request(page));
  await holdWriter(page);
  await button(page, "Approve once").click();
  await expect(button(page, "Approving…")).toBeVisible();
  await closeDuringDecline(other);
  await page.evaluate(() => window.dispatchEvent(new Event("release-writer")));
  await expect(button(page, "Approving…")).toHaveCount(0);
  await open(page, apply);
  await expect(askButton(page)).toBeEnabled();
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
  await expect(page.getByRole("main")).toContainText(/decline/i);
  await expect(button(page, "Check identity")).toHaveCount(0);
  expect(await ask(page)).toBe(second);
  await decline(page);
});

test("an accepted identity file still shows a pending refusal and the unused read", async ({
  page,
  context,
}) => {
  await approve(page);
  await button(page, "Check identity").click();
  await expect(page.getByTestId("card-prefilled")).toBeVisible();
  await page.goBack();
  await button(page, "Approve once").click();
  await expect(page.getByTestId("card-prefilled")).toBeVisible();
  await page.goBack();
  await expect(page.getByText(/Already approved/)).toBeVisible();
  const id = request(page);
  await holdWriter(page);
  await closeDuringDecline(page);
  const back = await context.newPage();
  await open(back, apply);
  await expect(back.getByTestId("card-prefilled")).toBeVisible();
  expect((await readAs(back, "alex", `${STATEMENT}.acl`)).body).toContain(PENNANT);
  await expect(back.getByRole("main")).toContainText("Pennant can still read");
  expect(await ask(back)).toBe(id);
  await decline(back);
  await expect(back.getByTestId("card-prefilled")).toBeVisible();
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
});

for (const prior of [false, true]) {
  test(`retry finishes the original decline${prior ? " after closing access" : ""}`, async ({
    page,
    context,
  }) => {
    if (prior) {
      await approve(page);
      await ask(page);
    }
    const id = request(page);
    if (!id) throw new Error("missing request");
    const close = await interrupt(page, "DELETE", pathOf(id));
    await button(page, "Decline").click();
    await close();
    const back = await context.newPage();
    await open(back, apply);
    await expect(button(back, "Ask my wallet again")).toBeEnabled();
    expect((await readAs(back, "alex", pathOf(id))).status).toBe(200);
    expect(await ask(back)).toBe(id);
    await decline(back);
    expect((await readAs(back, "alex", pathOf(id))).status).toBe(404);
    expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
    await open(back, "/wallet/requests?tour=off");
    await expect(back.getByTestId("request-one-time")).toHaveCount(0);
  });
}

test("the Lens in a second tab follows a new approval after ending on a refusal", async ({
  page,
  context,
}) => {
  await approve(page);
  const other = await context.newPage();
  await open(other, consent);
  await expect(approved(other)).toBeVisible();
  const lens = other.locator("solid-lens");
  await ask(page);
  await decline(page);
  await expect(lens).toContainText("Pennant cannot read");
  await ask(page);
  await approve(page);
  await expect(approved(other)).toBeVisible();
  await expect(lens).not.toHaveAttribute("ended", "");
  await expect(lens).not.toContainText("Pennant cannot read");
  await expect(lens.getByRole("button", { name: /^Next/ })).toBeVisible();
  expect((await readAs(other, "card-issuer", STATEMENT)).status).toBe(200);
  expect((await readAs(other, "card-issuer", STATEMENT)).status).toBe(403);
});

for (const after of [false, true]) {
  test(`a yes cut off ${after ? "after" : "before"} the rule is written never looks like a pending no`, async ({
    page,
    context,
  }) => {
    await decline(page);
    const id = await ask(page);
    const close = await interrupt(page, "PUT", `${STATEMENT}.acl`, after);
    await button(page, "Approve once").click();
    await close();
    const back = await context.newPage();
    await open(back, apply);
    await expect(askButton(back)).toBeEnabled();
    await expect(back.getByRole("main")).not.toContainText(/decline/i);
    if (!after) {
      expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
      await expect(back.getByRole("main")).toContainText(/approval/i);
      expect(await ask(back)).toBe(id);
      await approve(back);
    }
    await expect(approved(back)).toBeVisible();
    await expect(button(back, "Check identity")).toBeEnabled();
    expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(200);
    expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
  });
}

test("the Lens acknowledges the copy even if the page closed before the check was filed", async ({
  page,
  context,
}) => {
  await approve(page);
  const close = await interrupt(page, "PUT", check);
  await button(page, "Check identity").click();
  await close();
  const back = await context.newPage();
  await open(back, consent);
  expect((await readAs(back, "card-issuer", copy)).status).toBe(200);
  expect((await readAs(back, "card-issuer", check)).status).toBe(404);
  await ask(back);
  await approve(back);
  await ask(back);
  await decline(back);
  const lens = back.locator("solid-lens");
  await expect(lens).toHaveAttribute("ended", "");
  expect((await readAs(back, "alex", "alex/consents/y1-used")).status).toBe(200);
  await expect(lens).not.toContainText("kept the statement private");
  await expect(lens).toContainText(/already read|earlier read|earlier copy|has a copy/i);
});

test("expiry during a decline leaves a way to finish and no step pointing to a missing check", async ({
  page,
  context,
}) => {
  await approve(page);
  const id = await ask(page);
  await holdWriter(page);
  await closeDuringDecline(page);
  const back = await context.newPage();
  await open(back, "/bank/kyc?tour=off");
  await button(back, "Report ID lost").click();
  await expect(back.getByTestId("bank-kyc-withdrawn")).toBeVisible();
  await expect(back.getByTestId("bank-kyc-withdrawn")).toContainText("Withdrawn.");
  await open(back, consent);
  await expect(button(back, "Ask my wallet again")).toBeEnabled();
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
  const lens = back.locator("solid-lens");
  await expect(lens).toHaveAttribute("ended", "");
  await expect(lens).not.toContainText("Alex allows Pennant one read");
  await expect(lens.getByRole("button", { name: /^Next|Do it for me/ })).toHaveCount(0);
  await expectAccessible(back, OUTSIDE_LENS);
  await expectNoSideScroll(back);
  expect(await ask(back)).toBe(id);
  await expect(button(back, "Approve once")).toBeDisabled();
  await decline(back);
  expect((await readAs(back, "alex", pathOf(id))).status).toBe(404);
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
});

test("when the pod deleted a request before the tab closed, no retry is needed", async ({
  page,
  context,
}) => {
  const id = request(page);
  if (!id) throw new Error("missing request");
  const close = await interrupt(page, "DELETE", pathOf(id), true);
  await button(page, "Decline").click();
  await close();
  const back = await context.newPage();
  await open(back, apply);
  expect((await readAs(back, "alex", pathOf(id))).status).toBe(404);
  await expect(declined(back)).toBeVisible();
  expect(await ask(back)).not.toBe(id);
});

test("a failed rule lookup is not evidence of either a read or a refusal", async ({ page }) => {
  await approve(page);
  await page.addInitScript(() => {
    const send = window.fetch;
    window.fetch = (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      return url.endsWith("/kyc-attestation.acl")
        ? Promise.resolve(new Response(null, { status: 503 }))
        : send(input, init);
    };
  });
  await open(page, consent);
  await expect(page.getByRole("main")).toContainText(
    /could not confirm|cannot confirm|could not check/i,
  );
  await expect(approved(page)).toHaveCount(0);
  await expect(button(page, "Check identity")).toHaveCount(0);
  await expect(page.locator("solid-lens")).not.toContainText("Step done");
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(200);
});

test("the last check before a guided read sees a no from a wallet closed behind the lock", async ({
  page,
  context,
}) => {
  await approve(page);
  await ask(page);
  const guide = await context.newPage();
  await open(guide, "./apply?tour=reusable-kyc&step=used-up");
  await expect(approved(guide)).toBeVisible();
  await guide.evaluate(() => {
    let reads = 0;
    const send = window.fetch;
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.endsWith("kyc-attestation.acl") && ++reads === 3) {
        document.documentElement.dataset.paused = "yes";
        await new Promise<void>((resolve) =>
          window.addEventListener("release-reader", () => resolve(), { once: true }),
        );
      }
      return send(input, init);
    };
  });
  await guide.locator("solid-lens").getByRole("button", { name: "Do them for me" }).click();
  await expect(guide.locator("html")).toHaveAttribute("data-paused", "yes");
  await closeDuringDecline(page);
  await Promise.all([
    guide.waitForEvent("load"),
    guide.evaluate(() => window.dispatchEvent(new Event("release-reader"))),
  ]);
  expect((await readAs(guide, "card-issuer", copy)).status).toBe(404);
  expect((await readAs(guide, "card-issuer", check)).status).toBe(404);
  expect((await readAs(guide, "alex", `${STATEMENT}.acl`)).body).toContain(PENNANT);
  await expect(guide.getByRole("main")).toContainText("Pennant can still read");
});

test("a second grant never turns its predecessor into an unanswered inbox request", async ({
  page,
}) => {
  await approve(page);
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(200);
  await open(page, apply);
  await ask(page);
  await approve(page);
  await open(page, "/wallet/requests?tour=off");
  await expect(page.locator("details.answered-list")).toBeVisible();
  await expect(page.getByTestId("request-one-time")).toHaveCount(0);
  await expect(page.locator("details.answered-list")).toContainText("Answered requests (2)");
});

test("catching up at the ledger leaves the new statement for Check identity", async ({ page }) => {
  await approve(page);
  await button(page, "Check identity").click();
  await expect(page.getByTestId("card-prefilled")).toBeVisible();
  await open(page, "/bank/kyc?tour=off");
  await button(page, "Report ID lost").click();
  await expect(page.getByTestId("bank-kyc-withdrawn")).toBeVisible();
  await expect(page.getByTestId("bank-kyc-withdrawn")).toContainText("Withdrawn.");
  await open(page, apply);
  await expect(page.getByTestId("card-withdrawn")).toBeVisible();
  await ask(page);
  await approve(page);
  await open(page, "/wallet/kyc/ledger?tour=reusable-kyc&step=ledger");
  await Promise.all([
    page.waitForEvent("load"),
    page.locator("solid-lens").getByRole("button", { name: "Do them for me" }).click(),
  ]);
  expect((await readAs(page, "alex", `${STATEMENT}.acl`)).body).toContain(PENNANT);
  await open(page, apply);
  await expect(approved(page)).toBeVisible();
  await button(page, "Check identity").click();
  await expect(page.getByTestId("card-record")).toContainText("Replacement government photo ID");
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
});

test("the wallet can revisit a completed decline from its inbox without offering the deleted request", async ({
  page,
}) => {
  await open(page, "/wallet/requests?tour=off");
  await page.getByTestId("request-one-time").click();
  await button(page, "Decline").click();
  await expect(page.getByRole("status").filter({ hasText: "Declined" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("main")).toContainText(/already declined|declined this request/i);
  await expect(button(page, "Approve once")).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a later explicit yes supersedes the queued no, even if the first wallet outlives it", async ({
  page,
  context,
}) => {
  const newer = await context.newPage();
  await open(newer, apply);
  const id = await ask(newer);
  await holdWriter(page);
  await button(page, "Decline").click();
  await expect(button(page, "Declining…")).toBeVisible();
  await button(newer, "Approve once").click();
  await expect(button(newer, "Approving…")).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("release-writer")));
  await expect(approved(newer)).toBeVisible();
  await open(page, apply);
  await expect(approved(page)).toBeVisible();
  expect((await readAs(page, "alex", pathOf(id))).status).toBe(200);
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(200);
  expect((await readAs(page, "card-issuer", STATEMENT)).status).toBe(403);
});

test("a tab with an old approval hides Check identity while a newer answer waits for the writer", async ({
  page,
  context,
}) => {
  await approve(page);
  await ask(page);
  const other = await context.newPage();
  await open(other, apply);
  await expect(approved(other)).toBeVisible();
  await holdWriter(other);
  await closeDuringDecline(page);
  await expect(button(other, "Check identity")).toHaveCount(0);
  await expect(other.getByRole("main")).toContainText(/checking|waiting/i);
  await other.evaluate(() => window.dispatchEvent(new Event("release-writer")));
  await expect(other.getByRole("main")).toContainText("Pennant can still read");
  expect((await readAs(other, "alex", `${STATEMENT}.acl`)).body).toContain(PENNANT);
});

test("Pennant rechecks its own file if navigation lost the withdrawal notification", async ({
  page,
}) => {
  await approve(page);
  await button(page, "Check identity").click();
  await expect(page.getByTestId("card-prefilled")).toBeVisible();
  // Let the worker receive the change without Pennant finishing its job. If the entire
  // worker were absent the next page would just replay all the unread notifications.
  await page.route("**/site.json", (route) => route.fulfill({ json: { agents: ["bank"] } }));
  await open(page, "/bank/kyc?tour=off");
  await button(page, "Report ID lost").click();
  await expect(page.getByTestId("bank-kyc-withdrawn")).toContainText("Withdrawn.");
  const recheck = "card-issuer/applications/alex-identity-recheck";
  expect((await readAs(page, "card-issuer", recheck)).status).toBe(404);
  await page.unroute("**/site.json");
  await open(page, apply);
  await expect(page.getByTestId("card-withdrawn")).toBeVisible();
  expect((await readAs(page, "card-issuer", recheck)).status).toBe(200);
  await expect(button(page, "Use the new statement")).toBeEnabled();
});

test("a decline interrupted after the rule closes is still a decline in the wallet", async ({
  page,
  context,
}) => {
  await approve(page);
  const id = await ask(page);
  const close = await interrupt(page, "PUT", "alex/consents/y1-withdrawn");
  await button(page, "Decline").click();
  await close();
  const back = await context.newPage();
  await open(back, apply);
  await expect(back.getByRole("main")).toContainText("Your decline is unfinished");
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
  await open(back, "/wallet/kyc?tour=off");
  const access = back.getByTestId("wallet-kyc-sharing");
  await expect(access).toContainText("Cannot read");
  await expect(access).not.toContainText(/approve the request again/i);
  await expectNoSideScroll(back);
  await expectAccessible(back, OUTSIDE_LENS);
  await back.getByRole("link", { name: /finish declining/i }).click();
  expect(request(back)).toBe(id);
  await button(back, "Decline").click();
  await expect(back.getByRole("status").filter({ hasText: "Declined" })).toBeVisible();
  expect((await readAs(back, "alex", pathOf(id))).status).toBe(404);
  expect((await readAs(back, "alex", "alex/consents/y1-withdrawn")).status).toBe(200);
});

for (const choice of ["Decline", "Approve once"]) {
  test(`two tabs choosing ${choice} on the same request do not leave a second answer to finish`, async ({
    page,
    context,
  }) => {
    const id = request(page);
    if (!id) throw new Error("missing request");
    const other = await context.newPage();
    await open(other, page.url());
    await expect(button(other, choice)).toBeEnabled();
    const no = choice === "Decline";
    // Both tabs have the same question. The first write landed, but its reply hasn't
    // arrived. Repeat the same answer in the second tab, then lose both tabs.
    const path = no ? pathOf(id) : `${STATEMENT}.acl`;
    const close = await interrupt(page, no ? "DELETE" : "PUT", path, true);
    await button(page, choice).click();
    await expect(page.locator("html")).toHaveAttribute("data-stopped", path);
    await button(other, choice).click();
    await expect(button(other, no ? "Declining…" : "Approving…")).toBeVisible();
    await other.close();
    await close();
    const back = await context.newPage();
    await open(back, apply);
    await expect(no ? declined(back) : approved(back)).toBeVisible();
    await expect(back.getByRole("main")).not.toContainText(/unfinished/i);
    if (!no) {
      await button(back, "Check identity").click();
      await expect(back.getByTestId("card-prefilled")).toBeVisible();
    }
    expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
  });
}

test("a later yes on a different request can finish while the first read is still open", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await open(other, apply);
  const later = await ask(other);
  expect(later).not.toBe(request(page));
  const path = `${STATEMENT}.acl`;
  const close = await interrupt(page, "PUT", path, true);
  await button(page, "Approve once").click();
  await expect(page.locator("html")).toHaveAttribute("data-stopped", path);
  await button(other, "Approve once").click();
  await expect(button(other, "Approving…")).toBeVisible();
  await other.close();
  await close();

  const back = await context.newPage();
  await open(back, apply);
  await expect(back.getByRole("main")).toContainText("Your approval is unfinished");
  await expect(back.getByRole("main")).toContainText("Pennant can still read");
  expect(await ask(back)).toBe(later);
  await expect(back.getByText(/replaces the earlier permission/)).toBeVisible();
  await expect(button(back, "Approve once")).toBeEnabled();
  await approve(back);
  expect((await readAs(back, "alex", "alex/consents/y1-withdrawn")).status).toBe(200);
  expect((await readAs(back, "alex", "alex/policies/y1")).body).toContain(pathOf(later));
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(200);
  expect((await readAs(back, "card-issuer", STATEMENT)).status).toBe(403);
});
