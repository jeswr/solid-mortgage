// AUTHORED-BY Claude Opus 5.5
/**
 * Acceptance tests 3 and 13 for the demos other than the mortgage (triage NEW-3): the mortgage
 * suite (enforcement.spec.ts, guided-path.spec.ts) proves access control and the no-off-site rule
 * on the mortgage only. Here each other demo in `content/*` walks the opening steps of its own
 * tour with "Do it for me", through the real apps and the real service-worker pods, while the
 * browser context records every request (support/network.ts). Then:
 *
 * - Allowed: the record holds a request one of the demo's organisations sent from its app to the
 *   holder's pod under a grant, answered 2xx. When it is a read, an anonymous read of the same
 *   resource is refused, so the 2xx came from the grant and not from a public resource.
 * - Denied: an organisation's read of a holder resource outside its grant is answered 403, either
 *   as the app itself sent it (`observed`) or sent from the app page as that organisation, and
 *   the holder's own read of the same resource succeeds, so a 403 never stands in for a missing
 *   resource.
 * - Hermetic: nothing left the site origin, while walking and while every app of the demo is
 *   opened once more.
 *
 * Each demo stops at the first step where its grants are in force, to keep the run short.
 */
import { expect, test } from "@playwright/test";
import { DEMO_APPS } from "../content/orgs.ts";
import { isSiteUrl, type ObservedRequest, recordNetwork } from "./support/network.ts";
import { podRelative, podRequest } from "./support/pod.ts";
import {
  type AppSlug,
  appPath,
  openApp,
  type PodOwner,
  requireApps,
  waitForRuntime,
} from "./support/site.ts";
import { loadDemoTour } from "./support/tour-content.ts";
import { tourState, walkTour } from "./support/walk.ts";

type Demo = Exclude<keyof typeof DEMO_APPS, "mortgage">;

interface Probe {
  /** The organisation (its app slug, sent as `X-Demo-Agent`). */
  agent: AppSlug;
  method: "GET" | "PUT";
  /** Pod-relative path on the holder's pod. */
  path: string;
}

interface DemoCase {
  /** Whose pod the demo centres on (`HOLDERS` in demo-kit). */
  holder: PodOwner;
  /** Walk the tour's steps before this index (the grants below are then in force). */
  steps: number;
  /** A request the demo's app sends under a grant, found in the record. */
  allowed: Probe;
  /** A read outside the agent's grant: sent from the page, or found in the record. */
  denied: Probe & { method: "GET"; observed?: boolean };
}

const CASES: Readonly<Record<Demo, DemoCase>> = {
  // H1 to H6 given at "who": Alder Bank's back office reads the new address (H3); the driver
  // licence is the state's alone (H1).
  "moving-house": {
    allowed: { agent: "bank", method: "GET", path: "/profile/address" },
    denied: { agent: "bank", method: "GET", path: "/identity/driver-licence" },
    holder: "alex",
    steps: 3,
  },
  // S1: the identity issuer may write its exact slot and reads nothing; Spruce ID's app tries to
  // read back what it wrote and is refused.
  "small-dollar-lending": {
    allowed: { agent: "idv", method: "PUT", path: "/credentials/identity" },
    denied: { agent: "idv", method: "GET", observed: true, path: "/credentials/identity" },
    holder: "maya",
    steps: 2,
  },
  // K1 given at "onboarding-consent": Alder Bank reads the identity credential for due diligence;
  // Brackenridge has no grant yet (K2 comes later).
  "business-kyb": {
    allowed: { agent: "bank", method: "GET", path: "/credentials/org-identity" },
    denied: { agent: "business-lender", method: "GET", path: "/credentials/org-identity" },
    holder: "northwind",
    steps: 6,
  },
  // M1, given at admission: the hospital reads Rosa's medicines; the pharmacy has no grant
  // until Rosa approves M2 in the next step.
  "medication-handover": {
    allowed: { agent: "hospital", method: "GET", path: "/medications/" },
    denied: { agent: "pharmacy", method: "GET", path: "/medications/" },
    holder: "rosa",
    steps: 2,
  },
  // S1: Alder Bank may write the cash flow record and not read it; its app's read is refused.
  "small-business-loan": {
    allowed: { agent: "bank", method: "PUT", path: "/finance/cash-flow" },
    denied: { agent: "bank", method: "GET", observed: true, path: "/finance/cash-flow" },
    holder: "northwind",
    steps: 1,
  },
  // C1: Wrenfield reads the claim folder; C2 lets Anvil read the damage report and photos only,
  // never the incident report.
  "motor-claim": {
    allowed: { agent: "insurer", method: "GET", path: "/claims/CLM-1/incident" },
    denied: { agent: "repairer", method: "GET", path: "/claims/CLM-1/incident" },
    holder: "alex",
    steps: 4,
  },
  // Y1: Pennant reads the one KYC attestation, once; nothing else in Alex's pod.
  "reusable-kyc": {
    allowed: { agent: "card-issuer", method: "GET", path: "/credentials/kyc-attestation" },
    denied: { agent: "card-issuer", method: "GET", path: "/identity/" },
    holder: "alex",
    steps: 3,
  },
};

const refused = (status: number | undefined) => status === 401 || status === 403;
const isOk = (status: number | undefined) => status !== undefined && status >= 200 && status < 300;

/** Requests in the record that `probe` describes, on the holder's pod. */
function matching(requests: ObservedRequest[], holder: PodOwner, probe: Probe): ObservedRequest[] {
  return requests.filter(
    (r) =>
      r.agent === probe.agent &&
      r.method === probe.method &&
      new URL(r.url).pathname === `/pods/${holder}${probe.path}`,
  );
}

const describe = (r: ObservedRequest) =>
  `${r.agent ?? "anonymous"} ${r.method} ${podRelative(r.url)} → ${r.status ?? r.failure ?? "no answer"}`;

for (const [demo, spec] of Object.entries(CASES) as Array<[Demo, DemoCase]>) {
  test(`3/13 ${demo}: a grant is enforced both ways and nothing leaves the site`, async ({
    context,
    page,
  }) => {
    test.setTimeout(5 * 60_000);
    requireApps([...DEMO_APPS[demo]]);
    const record = await recordNetwork(context);
    const tour = await loadDemoTour(demo);
    expect(tour.steps.length, `${demo} has at least ${spec.steps} steps`).toBeGreaterThanOrEqual(
      spec.steps,
    );

    const walked = await walkTour(page, tour, { to: spec.steps });
    expect(walked.error, `walking ${demo} to step ${spec.steps}`).toBeUndefined();
    await record.podIdle();
    // A request whose body is never read can leave its response pending; what has arrived is
    // enough.
    await Promise.race([record.flush(), page.waitForTimeout(5_000)]);
    const pods = record.podRequests();

    // Allowed: the app itself, under its grant.
    const allowed = matching(pods, spec.holder, spec.allowed);
    expect(
      allowed.some((r) => isOk(r.status)),
      `${spec.allowed.agent} ${spec.allowed.method} ${spec.holder}:${spec.allowed.path} answered 2xx; seen: ${allowed.map(describe).join("; ") || "none"}`,
    ).toBe(true);
    if (spec.allowed.method === "GET") {
      const anonymous = await podRequest(page, null, spec.holder, spec.allowed.path);
      expect(
        refused(anonymous.status),
        `anonymous read of ${spec.holder}:${spec.allowed.path}: ${anonymous.status}`,
      ).toBe(true);
    }

    // Denied: outside the grant, on a resource that exists.
    const own = await podRequest(page, spec.holder as AppSlug, spec.holder, spec.denied.path);
    expect(own.status, `${spec.holder} reads its own ${spec.denied.path}`).toBe(200);
    if (spec.denied.observed) {
      const seen = matching(pods, spec.holder, spec.denied);
      expect(
        seen.length > 0 && seen.every((r) => r.status === 403),
        `${spec.denied.agent}'s app read ${spec.holder}:${spec.denied.path}, refused with 403; seen: ${seen.map(describe).join("; ") || "none"}`,
      ).toBe(true);
    } else {
      const { status } = await podRequest(page, spec.denied.agent, spec.holder, spec.denied.path);
      expect(
        status,
        `${spec.denied.agent} reads ${spec.holder}:${spec.denied.path} outside its grant`,
      ).toBe(403);
    }

    // Hermetic: every app of the demo, once more, with the recorder still running.
    for (const slug of DEMO_APPS[demo]) {
      const response = await page.goto(appPath(slug));
      expect(response?.status(), `GET ${appPath(slug)}`).toBe(200);
      await waitForRuntime(page);
    }
    await record.podIdle();
    expect(
      record.requests.map((r) => r.url).filter((url) => !isSiteUrl(url)),
      "requests to another origin",
    ).toEqual([]);
    expect(record.foreign, "requests the test had to block").toEqual([]);
    expect(
      record.websockets.filter((url) => !isSiteUrl(url)),
      "web sockets to another origin",
    ).toEqual([]);
  });
}

// The wallet's bottom menu. It used to be Alex's mortgage menu in every demo.
for (const demo of Object.keys(CASES) as Demo[]) {
  test(`${demo}: the wallet's menu stays in the demo and keeps the guide on its step`, async ({
    page,
  }) => {
    const tour = await loadDemoTour(demo);
    const step = tour.steps.find((candidate) => candidate.app === "wallet");
    if (step === undefined) throw new Error(`${demo} has no wallet step`);
    await openApp(page, "wallet", step.path, {
      params: { step: step.id, tour: tour.demo },
      tour: true,
    });
    const menu = page.getByRole("navigation", { name: "Wallet" });
    const signedIn = await page.locator("[data-demo-signed-in]").first().textContent();
    const labels = await menu.getByRole("link").allTextContents();
    expect(labels.length).toBeGreaterThan(1);
    expect(labels).not.toContain("Documents");
    // "Prove" is a page load of its own (cross-origin isolated): it has its demo's tests.
    for (const label of labels.filter((name) => name !== "Prove")) {
      await menu.getByRole("link", { exact: true, name: label }).click();
      await expect(menu.locator('[aria-current="page"]')).toHaveText(label);
      await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("Nothing here");
      await expect(menu.getByRole("link")).toHaveText(labels);
      expect(await page.locator("[data-demo-signed-in]").first().textContent()).toBe(signedIn);
      expect((await tourState(page))?.step).toBe(step.id);
    }
  });
}

test("medication-handover: the hospital's access ends by itself once Rosa has gone home", async ({
  page,
}) => {
  test.setTimeout(3 * 60_000);
  const tour = await loadDemoTour("medication-handover");
  // The ward has signed the discharge summary; Rosa has approved nothing.
  const walked = await walkTour(page, tour, { to: 2 });
  expect(walked.error).toBeUndefined();
  const list = "/medications/lisinopril";
  expect((await podRequest(page, "hospital", "rosa", list)).status).toBe(200);
  // Days later, her wallet opens: its end date has passed, so the wallet removes the access.
  await openApp(page, "wallet", "health/sharing", {
    params: { step: "revoke", tour: tour.demo },
    tour: true,
  });
  await expect
    .poll(async () => (await podRequest(page, "hospital", "rosa", list)).status, {
      timeout: 30_000,
    })
    .toBe(403);
});
