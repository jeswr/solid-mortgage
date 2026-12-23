// AUTHORED-BY Claude Opus 5.5
/**
 * Holder binding for pre-qualification (L12 NEW-5). The presentation's `holder` is a field the
 * presenter writes, and the lender's inbox takes appends from any signed-in agent. The lender
 * therefore binds to the applicant it opened the challenge for, and the pod keeps that challenge's
 * nonce from everyone but the applicant: each challenge carries its own ACL naming the applicant
 * (also when an older seed left the drawer public). Real `@sparq-org/solid-server` wasm. The proof
 * gates are covered by vc-kit's Tier A tests; the one full-presentation case here (an anchor about
 * someone else) proves for real and, like the journey, needs the CRS.
 */

import { beforeEach, describe, expect, test } from "vitest";
import { aclDataset, aclTurtle, PUBLIC_READ } from "../../mortgage/acl.js";
import { JOURNEY } from "../../mortgage/journey.js";
import {
  challengeUrl,
  openPrequalification,
  PREQUALIFICATION_BINDING_LIMIT,
  PREQUALIFICATION_STATEMENTS,
  type PrequalifyingLender,
  presentThresholdProofs,
  STATEMENT_SOURCES,
  type ThresholdPresentation,
  verifyPresentation,
} from "../../mortgage/prequalification.js";
import { applySeed, firstRun, seedRequests } from "../../mortgage/seed.js";
import { podUrl, put, readDataset, readText, statusOf, webid } from "../../mortgage/world.js";
import { resignAbout } from "../rebind.js";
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
      for (const reader of [other, "bank", "bureau", "payroll", "aus", "maya"] as const) {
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

describe("the challenge's own ACL names the applicant it was opened for", () => {
  test("opened for Maya: Maya reads it; Alex and the other lender are refused", async () => {
    const challenge = await openPrequalification(host.world, "lender", "maya");
    expect(challenge.applicant).toBe(webid(host.world, "maya"));
    const url = challengeUrl(host.world, "lender");
    expect(await statusOf(host.fetchAs("maya"), url)).toBe(200);
    expect(await statusOf(host.fetchAs("lender"), url)).toBe(200);
    for (const reader of ["alex", "lender-b", "bank"] as const) {
      expect(await statusOf(host.fetchAs(reader), url), reader).toBe(403);
    }
    // Reopened for Alex, the rule follows the new applicant.
    await openPrequalification(host.world, "lender", "alex");
    expect(await statusOf(host.fetchAs("alex"), url)).toBe(200);
    expect(await statusOf(host.fetchAs("maya"), url)).toBe(403);
  });

  test.each(LENDERS)(
    "%s: a drawer left public by an older seed still keeps the challenge private",
    async (lender) => {
      // The state of a browser seeded before the drawer became owner-only: public read,
      // inherited by everything in the drawer.
      const drawer = podUrl(host.world, lender, "prequalification/");
      await put(
        host.fetchAs(lender),
        `${drawer}.acl`,
        await aclTurtle(aclDataset(webid(host.world, lender), drawer, [PUBLIC_READ])),
        "text/turtle",
      );
      expect(await statusOf(host.fetchAs(null), drawer)).toBe(200);

      await openPrequalification(host.world, lender);
      const url = challengeUrl(host.world, lender);
      expect(await statusOf(host.fetchAs("alex"), url)).toBe(200);
      for (const reader of ["maya", "bank", "aus"] as const) {
        expect(await statusOf(host.fetchAs(reader), url), reader).toBe(403);
      }
      expect(await statusOf(host.fetchAs(null), url)).toBe(401);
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

  test("a stranger's junk does not use up the applicant's challenge", async () => {
    await openPrequalification(host.world, "lender-b");
    const live = challengeUrl(host.world, "lender-b");
    const url = await present("lender", "lender-b", {
      challenge: live,
      holder: webid(host.world, "alex"),
      nonce: "guessed",
      statements: [],
      type: "ThresholdPresentation",
    });
    const outcome = await verifyPresentation(host.world, "lender-b", url);
    expect(outcome.qualified).toBe(false);
    expect(await statusOf(host.fetchAs("lender-b"), live)).toBe(200);
  });

  test("a malformed answer that quotes the nonce still spends the challenge", async () => {
    const nonce = await openPrequalification(host.world, "lender-b").then(async () => {
      const response = await host.fetchAs("lender-b")(challengeUrl(host.world, "lender-b"));
      return ((await response.json()) as { nonce: string }).nonce;
    });
    const live = challengeUrl(host.world, "lender-b");
    const url = await present("lender", "lender-b", {
      challenge: live,
      holder: webid(host.world, "alex"),
      nonce,
      type: "ThresholdPresentation",
    });
    await expect(verifyPresentation(host.world, "lender-b", url)).rejects.toThrow();
    expect(await statusOf(host.fetchAs("lender-b"), live)).toBe(404);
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

  test("a full presentation whose anchor is about someone else is refused", async () => {
    // Alex's credentials and anchors as the journey leaves them before pre-qualification.
    for (const beat of JOURNEY) {
      if (beat.name === "prove-to-lenders") break;
      host.day = beat.day;
      await beat.run(host.world);
    }
    // The payroll provider genuinely re-signs Alex's income anchor about Maya: valid signature,
    // issuer, shape and status; only the subject is wrong. Alex's wallet proves from it.
    const source = STATEMENT_SOURCES[PREQUALIFICATION_STATEMENTS[0]?.field ?? ""];
    if (source === undefined) throw new Error("no income source");
    const anchorUrl = podUrl(host.world, "alex", source.anchor);
    const alex = host.fetchAs("alex");
    const theirs = await resignAbout(
      host.world,
      source.issuer,
      await readText(alex, anchorUrl),
      anchorUrl,
      "zk-operand-anchor",
      webid(host.world, "maya"),
    );
    await put(alex, anchorUrl, theirs.body, "text/turtle");

    await openPrequalification(host.world, "lender");
    const url = await presentThresholdProofs(host.world, "lender");
    const outcome = await verifyPresentation(host.world, "lender", url);
    expect(outcome.qualified).toBe(false);
    expect(outcome.errors).toEqual([
      `${PREQUALIFICATION_STATEMENTS[0]?.field}: ANCHOR_SUBJECT_MISMATCH`,
    ]);
  }, 300_000);
});
