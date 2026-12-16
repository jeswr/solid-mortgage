// AUTHORED-BY Claude Opus 5.5
/**
 * Holder binding for pre-qualification (L12 NEW-5). The presentation's `holder` is a field the
 * presenter writes, and the lender's inbox takes appends from any signed-in agent. The lender
 * therefore binds to the applicant it opened the challenge for, and the pod keeps that challenge's
 * nonce from everyone but the applicant. Real `@sparq-org/solid-server` wasm; the proof gates
 * themselves are covered by vc-kit's Tier A tests and the journey (they need the CRS).
 */

import { beforeEach, describe, expect, test } from "vitest";
import {
  challengeUrl,
  openPrequalification,
  PREQUALIFICATION_BINDING_LIMIT,
  type PrequalifyingLender,
  type ThresholdPresentation,
  verifyPresentation,
} from "../../mortgage/prequalification.js";
import { applySeed, firstRun, seedRequests } from "../../mortgage/seed.js";
import { podUrl, put, readDataset, statusOf, webid } from "../../mortgage/world.js";
import { POD_ORIGIN, TestHost } from "./host.js";

const LENDERS: readonly PrequalifyingLender[] = ["lender", "lender-b"];
let host: TestHost;

beforeEach(async () => {
  host = await TestHost.create();
  await applySeed(
    host.world,
    await seedRequests({ calendar: host.calendar, podOrigin: POD_ORIGIN }),
  );
  await firstRun(host.world);
});

/** Append a presentation to the lender's inbox as `presenter`; returns its URL. */
async function present(
  presenter: Parameters<TestHost["fetchAs"]>[0],
  lender: PrequalifyingLender,
  presentation: ThresholdPresentation,
): Promise<string> {
  const inbox = podUrl(host.world, lender, "inbox/");
  const response = await host.fetchAs(presenter)(inbox, {
    body: JSON.stringify(presentation),
    headers: { "content-type": "application/json", slug: "prequalification" },
    method: "POST",
  });
  expect(response.status).toBe(201);
  return new URL(response.headers.get("location") as string, inbox).href;
}

describe("only the applicant can read a lender's challenge", () => {
  test.each(LENDERS)(
    "%s: Alex reads it; other organisations and anonymous are refused",
    async (lender) => {
      const challenge = await openPrequalification(host.world, lender);
      expect(challenge.applicant).toBe(webid(host.world, "alex"));
      const url = challengeUrl(host.world, lender);
      expect(await statusOf(host.fetchAs("alex"), url)).toBe(200);
      expect(await statusOf(host.fetchAs(lender), url)).toBe(200);
      const other = lender === "lender" ? "lender-b" : "lender";
      for (const reader of [other, "bank", "bureau", "payroll", "aus"] as const) {
        expect(await statusOf(host.fetchAs(reader), url), reader).toBe(403);
      }
      expect(await statusOf(host.fetchAs(null), url)).toBe(401);
      // Nor can anyone else list the drawer to find it.
      expect(
        await statusOf(host.fetchAs(other), podUrl(host.world, lender, "prequalification/")),
      ).toBe(403);
    },
  );
});

describe("the lender never trusts the presentation's holder field", () => {
  test("a presentation naming someone other than the applicant is refused", async () => {
    const challenge = await openPrequalification(host.world, "lender-b");
    // Even with the right nonce (here: copied from the challenge), another holder is refused.
    const url = await present("lender", "lender-b", {
      challenge: challengeUrl(host.world, "lender-b"),
      holder: webid(host.world, "lender"),
      nonce: challenge.nonce,
      statements: [],
      type: "ThresholdPresentation",
    });
    const outcome = await verifyPresentation(host.world, "lender-b", url);
    expect(outcome.qualified).toBe(false);
    expect(outcome.errors).toContain("the presentation names a holder other than the applicant");
    // The challenge is spent whatever happened, and the record says not pre-qualified.
    expect(await statusOf(host.fetchAs("lender-b"), challengeUrl(host.world, "lender-b"))).toBe(
      404,
    );
    await readDataset(host.fetchAs("lender-b"), outcome.result);
  });

  test("claiming to be the applicant without proofs proves nothing", async () => {
    const challenge = await openPrequalification(host.world, "lender");
    const url = await present("bank", "lender", {
      challenge: challengeUrl(host.world, "lender"),
      holder: webid(host.world, "alex"),
      nonce: challenge.nonce,
      statements: [],
      type: "ThresholdPresentation",
    });
    const outcome = await verifyPresentation(host.world, "lender", url);
    expect(outcome.qualified).toBe(false);
    expect(outcome.errors.filter((error) => error.startsWith("no proof for"))).toHaveLength(2);
  });

  test("a challenge that names no applicant fails closed", async () => {
    const challenge = await openPrequalification(host.world, "lender");
    const { applicant: _dropped, ...legacy } = challenge;
    await put(
      host.fetchAs("lender"),
      challengeUrl(host.world, "lender"),
      JSON.stringify(legacy),
      "application/json",
    );
    const url = await present("alex", "lender", {
      challenge: challengeUrl(host.world, "lender"),
      holder: webid(host.world, "alex"),
      nonce: challenge.nonce,
      statements: [],
      type: "ThresholdPresentation",
    });
    const outcome = await verifyPresentation(host.world, "lender", url);
    expect(outcome.qualified).toBe(false);
    expect(outcome.errors).toContain("the challenge names no applicant");
  });

  test("the limit of the binding is stated plainly", () => {
    expect(PREQUALIFICATION_BINDING_LIMIT).toMatch(/simulated/);
    expect(PREQUALIFICATION_BINDING_LIMIT).toMatch(/passes the challenge on/);
  });
});
