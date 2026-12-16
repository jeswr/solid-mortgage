// AUTHORED-BY Claude Opus 5.5
/**
 * Holder binding at Finchly's decision (L12 NEW-2, sm-f70c394e). Finchly reads three credentials
 * from Maya's pod under L1 and checks each at source. Here the cash-flow credential is swapped,
 * before the decision, for one the real bank signed about someone else: valid signature, issuer,
 * shape and status, the wrong subject. The decision must throw and write no decision record.
 * Real pod runtime host and wasm, real vc-kit. The proof step (6) is not needed and is skipped.
 *
 * Also the pre-qualification holder binding (L12 NEW-5): only Maya can read a lender's
 * challenge, and the lender refuses a presentation whose self-written holder is not Maya.
 */

import { verifyCredential } from "@mortgage/vc-kit";
import { afterAll, beforeAll, expect, test } from "vitest";
import { aclDataset, aclTurtle, PUBLIC_READ } from "../../mortgage/acl.js";
import { podUrl, put, readText, statusOf, webid } from "../../mortgage/world.js";
import { DAY, MAYA } from "../../small-dollar-lending/facts.js";
import { CREDENTIAL_PATHS, mayaUrl } from "../../small-dollar-lending/grants.js";
import {
  applyToFinchly,
  finchlyDecides,
  openVault,
  shareCashFlow,
  shareCreditSummary,
  shareIncome,
  verifyIdentity,
} from "../../small-dollar-lending/journey.js";
import {
  challengeUrl,
  type LendingPresentation,
  openChallenge,
  PREQUALIFYING_LENDERS,
  verifyQuote,
} from "../../small-dollar-lending/prequalification.js";
import { resignAbout } from "../rebind.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;

beforeAll(async () => {
  h = await createHarness();
}, 180_000);

afterAll(() => h?.stop());

test("Finchly refuses a genuinely signed cash-flow credential that is not Maya's", async () => {
  await openVault(h.world());
  for (const run of [verifyIdentity, shareIncome, shareCashFlow, shareCreditSummary]) {
    await run(h.world());
    await h.runner.idle();
  }
  await applyToFinchly(h.world());
  await h.runner.idle();
  expect(h.errors).toEqual([]);

  const world = h.world();
  const url = mayaUrl(world, CREDENTIAL_PATHS.cashFlow);
  const maya = h.host.fetchAs("maya");
  const theirs = await resignAbout(
    world,
    "bank",
    await readText(maya, url),
    url,
    "cash-flow-credential",
    webid(world, "alex"),
  );
  const unbound = await verifyCredential(theirs.body, {
    expectShape: "cash-flow-credential",
    now: h.calendar.clock(DAY.apply, "11:00"),
    statusFetch: maya,
    trustedIssuers: [webid(world, "bank")],
    webIdFetch: maya,
  });
  expect(unbound.errors).toEqual([]); // every other gate passes
  await put(maya, url, theirs.body, "text/turtle");

  await expect(finchlyDecides(world)).rejects.toThrow(
    /failed its check at source: SUBJECT_MISMATCH/,
  );
  expect(
    await statusOf(
      h.host.fetchAs("fintech-lender"),
      podUrl(world, "fintech-lender", "loans/fl-2048-decision"),
    ),
  ).toBe(404);
}, 180_000);

test("only Maya can read a lender's challenge, and a presentation naming someone else is refused", async () => {
  const world = h.world();
  for (const lender of PREQUALIFYING_LENDERS) {
    const challenge = await openChallenge(world, lender);
    expect(challenge.applicant).toBe(webid(world, MAYA));
    const url = challengeUrl(world, lender);
    expect(await statusOf(h.host.fetchAs(MAYA), url)).toBe(200);
    const other = lender === "bank" ? "fintech-lender" : "bank";
    for (const reader of [other, "bureau", "payroll", "alex"] as const) {
      expect(await statusOf(h.host.fetchAs(reader), url), reader).toBe(403);
    }
  }
  // A signed-in organisation that somehow had the nonce still cannot answer as itself.
  const lender = "fintech-lender";
  const challenge = JSON.parse(
    await readText(h.host.fetchAs(lender), challengeUrl(world, lender), "application/json"),
  ) as { nonce: string };
  const presentation: LendingPresentation = {
    challenge: challengeUrl(world, lender),
    holder: webid(world, "bank"),
    nonce: challenge.nonce,
    statements: [],
    type: "ThresholdPresentation",
  };
  const inbox = podUrl(world, lender, "inbox/");
  const response = await h.host.fetchAs("bank")(inbox, {
    body: JSON.stringify(presentation),
    headers: { "content-type": "application/json", slug: "prequalification" },
    method: "POST",
  });
  expect(response.status).toBe(201);
  const quote = await verifyQuote(
    world,
    lender,
    new URL(response.headers.get("location") as string, inbox).href,
    "10:30",
  );
  expect(quote.qualified).toBe(false);
  expect(quote.errors).toContain("the presentation names a holder other than the applicant");
}, 120_000);

test("a drawer left public by an older preparation still keeps a new challenge private", async () => {
  const world = h.world();
  for (const lender of PREQUALIFYING_LENDERS) {
    const drawer = podUrl(world, lender, "prequalification/");
    await put(
      h.host.fetchAs(lender),
      `${drawer}.acl`,
      await aclTurtle(aclDataset(webid(world, lender), drawer, [PUBLIC_READ])),
      "text/turtle",
    );
    await openChallenge(world, lender);
    const url = challengeUrl(world, lender);
    expect(await statusOf(h.host.fetchAs(MAYA), url)).toBe(200);
    for (const reader of ["bureau", "payroll", "alex"] as const) {
      expect(await statusOf(h.host.fetchAs(reader), url), reader).toBe(403);
    }
    expect(await statusOf(h.host.fetchAs(null), url)).toBe(401);
  }
}, 120_000);
