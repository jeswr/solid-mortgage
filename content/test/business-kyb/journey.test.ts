// AUTHORED-BY Claude Opus 5.5
/**
 * The business KYB journey, headless, against the real pod runtime host and wasm: the twelve
 * steps' pod effects in order. Credentials signed by the register into Northwind's pod; grants
 * K1 and K2 written as real ACLs the pod enforces; Alder Bank's due diligence checking each
 * credential at source and keeping its own record; a real Tier B completeness proof and Tier A
 * share proofs, verified by Brackenridge; the re-issue revoking the old credential at source;
 * a new 25 percent owner whom both banks must identify; Brackenridge refused after the withdrawal.
 * The steps with an entry in `STEPS` are played from that table. Nothing is mocked.
 */

import { verifyCredential } from "@mortgage/vc-kit";
import { beforeAll, describe, expect, test } from "vitest";
import { type EvidencePattern, matchesEvidence } from "../../../packages/lens/src/examiner.js";
import { completesStep, matchesExpectation } from "../../../packages/tour/src/match.js";
import {
  cddUrl,
  ENDED_PATH,
  keptDeal,
  readCddRecord,
  readDealFile,
  readRating,
  runDueDiligence,
} from "../../business-kyb/banks.js";
import { DAY, ENTITY, HOLDER, PATHS, shareAnchorPath } from "../../business-kyb/facts.js";
import {
  declineKybRequest,
  KYB_GRANTS,
  kybGrantRecords,
  pendingRequest,
  withdrawKybGrant,
} from "../../business-kyb/grants.js";
import {
  dealPage,
  endAccess,
  ensureChallenge,
  ensureRequest,
  issueIdentity,
  issueOwnership,
  openVault,
  proveOwnership,
  readHeld,
  recordSale,
  requestsWaiting,
} from "../../business-kyb/journey.js";
import { KYB_COMPLIANCE, onBanksFile } from "../../business-kyb/mount.js";
import { challengeIsLive, resultUrl } from "../../business-kyb/proof.js";
import { credentialUrl, holderUrl, issuedVersions } from "../../business-kyb/register.js";
import { STEPS } from "../../business-kyb/steps.js";
import { TOUR } from "../../business-kyb/tour.js";
import { podUrl, readText, statusOf } from "../../mortgage/world.js";
import { playStep } from "../../steps.js";
import { failingAcl } from "../failing-acl.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;
let ownershipV1 = "";
/** The log entries each tour step produced: [first, end). */
const slices = new Map<string, [number, number]>();
const credentials = ["org-identity", "officer-authorisation", "beneficial-ownership"] as const;

const verifyOptions = (day: number) => ({
  expectShape: "beneficial-ownership-credential" as const,
  now: h.calendar.clock(day, "12:00"),
  statusFetch: h.host.fetchAs("lender"),
  trustedIssuers: [`${podUrl(h.world(), "registry", "profile/card")}#me`],
  webIdFetch: h.host.fetchAs("lender"),
});

/** A step as the tour does it for a visitor: this test and `runStep` play the same table. */
const play = (id: string, on = h) => playStep(STEPS, id, on.world());

/** A probe the test makes, kept out of the journey's log. */
async function probe<T>(run: () => Promise<T>): Promise<T> {
  const before = h.log.length;
  const result = await run();
  h.log.splice(before);
  return result;
}

beforeAll(async () => {
  h = await createHarness();
}, 180_000);

test("the wallet and catch-up can open the same empty company vault at once", async () => {
  const cold = await createHarness();
  const [held] = await Promise.all([openVault(cold.world()), STEPS.prepare(cold.world())]);
  expect(held).toEqual({});
  expect(await STEPS.prepare(cold.world())).toBe(false);
}, 60_000);

describe("business KYB, step by step", () => {
  test("1. Northwind's pod starts with an empty credentials drawer", async () => {
    const start = h.log.length;
    const held = await openVault(h.world());
    expect(held).toEqual({});
    // Opening again writes nothing.
    const writes = h.log.filter((e) => e.source === "pod" && e.kind === "write").length;
    await openVault(h.world());
    expect(h.log.filter((e) => e.source === "pod" && e.kind === "write").length).toBe(writes);
    slices.set("vault", [start, h.log.length]);
  }, 120_000);

  test("before any grant, neither bank can read the drawer (the pod refuses)", async () => {
    for (const bank of ["bank", "business-lender"] as const) {
      expect(
        await probe(() => statusOf(h.host.fetchAs(bank), holderUrl(h.world(), PATHS.credentials))),
      ).toBe(403);
    }
    expect(
      await probe(() => statusOf(h.host.fetchAs(null), holderUrl(h.world(), PATHS.credentials))),
    ).toBe(401);
  });

  test("2. the register issues the organisational identity, with an illustrative LEI", async () => {
    const start = h.log.length;
    await play("org-identity");
    const held = await readHeld(h.world());
    expect(held.identity?.credentialSubject.legalName).toBe(ENTITY.legalName);
    expect(held.identity?.credentialSubject.lei.text).toBe(ENTITY.lei);
    expect(held.identity?.credentialSubject.lei.illustrative).toBe(true);
    expect(ENTITY.lei.startsWith("9999")).toBe(true);
    // Pressing again issues nothing new.
    const again = await issueIdentity(h.world());
    expect(again).toEqual({ version: 1 });
    slices.set("org-identity", [start, h.log.length]);
  });

  test("3. the officer authorisation names the managing member", async () => {
    const start = h.log.length;
    await play("officer");
    const held = await readHeld(h.world());
    expect(held.officers?.credentialSubject.officers.map((o) => o.personName)).toEqual([
      "Jordan Blake",
    ]);
    slices.set("officer", [start, h.log.length]);
  });

  test("4. the ownership credential and its anchors (array, and the two owners at 25%+)", async () => {
    const start = h.log.length;
    const issued = await issueOwnership(h.world());
    expect(issued.version).toBe(1);
    expect(issued.issue?.unanchored).toEqual([]);
    expect(issued.issue?.anchors).toEqual([
      holderUrl(h.world(), PATHS.arrayAnchor),
      holderUrl(h.world(), shareAnchorPath(1)),
      holderUrl(h.world(), shareAnchorPath(2)),
    ]);
    const held = await readHeld(h.world());
    expect(
      held.ownership?.credentialSubject.ownerships.map((o) => [o.owner.personName, o.bps]),
    ).toEqual([
      ["Jordan Blake", 4200],
      ["Priya Nandakumar", 2800],
      ["Marcus Webb", 1800],
      ["Dana Reyes", 1200],
    ]);
    ownershipV1 = await readText(
      h.host.fetchAs("northwind"),
      credentialUrl(h.world(), "beneficial-ownership"),
    );
    expect((await verifyCredential(ownershipV1, verifyOptions(DAY.register))).verified).toBe(true);
    expect(
      await probe(() =>
        statusOf(h.host.fetchAs("northwind"), holderUrl(h.world(), shareAnchorPath(3))),
      ),
    ).toBe(404);
    slices.set("ownership", [start, h.log.length]);
  }, 60_000);

  test("5. Alder Bank's request arrives; Northwind approves K1 (three ACLs)", async () => {
    const start = h.log.length;
    h.day = DAY.onboarding;
    const request = await ensureRequest(h.world(), "K1");
    expect(await ensureRequest(h.world(), "K1")).toBe(request);
    await play("onboarding-consent");
    // Asked for again once approved (a page reloading as the approval lands): no second request.
    expect(await probe(() => ensureRequest(h.world(), "K1"))).toBe(request);
    expect(await pendingRequest(h.world(), "K1")).toBeUndefined();
    const k1 = (await kybGrantRecords(h.world())).find((g) => g.code === "K1");
    expect(k1?.state).toBe("active");
    // The grant is scoped: the three credentials, not the anchors or the rest of the pod.
    for (const name of credentials) {
      expect(
        await probe(() => statusOf(h.host.fetchAs("bank"), credentialUrl(h.world(), name))),
      ).toBe(200);
    }
    expect(
      await probe(() => statusOf(h.host.fetchAs("bank"), holderUrl(h.world(), PATHS.arrayAnchor))),
    ).toBe(403);
    expect(
      await probe(() =>
        statusOf(h.host.fetchAs("business-lender"), credentialUrl(h.world(), "org-identity")),
      ),
    ).toBe(403);
    slices.set("onboarding-consent", [start, h.log.length]);
  });

  test("a request can be declined: nothing is shared, and the bank can ask again later", async () => {
    await probe(async () => {
      const none = new Set<never>();
      await ensureRequest(h.world(), "K2");
      await declineKybRequest(h.world(), "K2");
      expect(await pendingRequest(h.world(), "K2")).toBeUndefined();
      expect((await kybGrantRecords(h.world())).map((g) => g.code)).toEqual(["K1"]);
      // Just declined: the page does not bring it straight back. Opened again, it does.
      const declined = new Set(["K2"] as const);
      const still = await requestsWaiting(h.world(), { declined, skippedProof: true });
      expect(still.pending).toEqual([]);
      const again = await requestsWaiting(h.world(), { declined: none, skippedProof: true });
      expect(again.pending).toEqual(["K2"]);
      await declineKybRequest(h.world(), "K2");
      // Before Brackenridge has its answer, it does not ask on its own.
      const early = await requestsWaiting(h.world(), { declined: none, skippedProof: false });
      expect(early.pending).toEqual([]);
    });
  });

  test("6. due diligence checks at source and keeps Alder's own record", async () => {
    const start = h.log.length;
    const result = await runDueDiligence(h.world());
    expect(result.checks.map((c) => [c.name, c.verified, c.errors])).toEqual(
      credentials.map((name) => [name, true, []]),
    );
    // Not "opened": each person's own identity is still to be verified, which is not shown.
    expect(result.decision).toBe("pending-review");
    expect(result.beneficialOwners).toEqual(["Jordan Blake", "Priya Nandakumar"]);
    expect(result.controlPerson).toBe("Jordan Blake");
    expect(result.record).toBe(cddUrl(h.world()));
    const record = await readCddRecord(h.world());
    expect(record?.decision).toBeDefined();
    // What the analyst sees: all four owners, the screening and the rating the bank kept.
    expect(result.owners.map((o) => [o.name, o.bps])).toEqual([
      ["Jordan Blake", 4200],
      ["Priya Nandakumar", 2800],
      ["Marcus Webb", 1800],
      ["Dana Reyes", 1200],
    ]);
    // Screened: the company and the people the bank must identify, not the smaller owners.
    expect(result.screened.map((s) => [s.name, s.outcome])).toEqual([
      ["Northwind Logistics LLC", "cleared"],
      ["Jordan Blake", "clear"],
      ["Priya Nandakumar", "clear"],
    ]);
    expect(result.rating.rating).toBe("low");
    const rating = (await probe(() => readRating(h.world())))?.description;
    // The review is three years off and the access one: the bank says how it bridges them.
    expect(rating).toMatch(/Next review \w+ \d+, 2029/);
    expect(rating).toMatch(
      /access runs to \w+ \d+, 2027 unless Northwind ends it sooner, and we ask to renew it/,
    );
    slices.set("due-diligence", [start, h.log.length]);
  }, 60_000);

  test("7. a live Tier B and Tier A proof; Brackenridge verifies and learns only two names", async () => {
    const start = h.log.length;
    h.day = DAY.credit;
    const challenge = await ensureChallenge(h.world());
    expect(challenge?.threshold).toBe(2500);
    expect(await challengeIsLive(h.world())).toBe(true);
    const stages: string[] = [];
    const { decision, presentation, request } = await proveOwnership(h.world(), (s) =>
      stages.push(s),
    );
    expect(request).toBeDefined();
    expect(await pendingRequest(h.world(), "K2")).toBe(request);
    expect(decision.errors).toEqual([]);
    expect(decision.passed).toBe(true);
    expect(decision.disclosed).toEqual(["Jordan Blake", "Priya Nandakumar"]);
    expect(stages).toEqual(["completeness", "share:Jordan Blake", "share:Priya Nandakumar"]);
    expect(presentation.provedMs).toBeGreaterThan(0);
    // The presentation carries no share: neither 4200 nor 2800 nor the other owners' names.
    const sent = JSON.stringify(presentation);
    for (const secret of ["Marcus Webb", "Dana Reyes", 'ownershipPercentageBps":']) {
      expect(sent).not.toContain(secret);
    }
    // What the Lens says Brackenridge was given: two of the owners are named, so not "no data".
    expect(h.log).toContainEqual(
      expect.objectContaining({
        kind: "proof-verified",
        learned: "3 proofs: learned the names Jordan Blake and Priya Nandakumar, no percentages",
        org: "business-lender",
      }),
    );
    // The challenge was burned: it is gone at Brackenridge.
    expect(await challengeIsLive(h.world())).toBe(false);
    const result = await readText(h.host.fetchAs("business-lender"), resultUrl(h.world()));
    expect(result).toContain("Pre-decision: proceed");
    // Brackenridge still cannot read the credentials themselves.
    expect(
      await probe(() =>
        statusOf(
          h.host.fetchAs("business-lender"),
          credentialUrl(h.world(), "beneficial-ownership"),
        ),
      ),
    ).toBe(403);
    slices.set("proof", [start, h.log.length]);
  }, 180_000);

  test("8. K2 approved; Brackenridge's deal sheet reads and checks the credentials", async () => {
    const start = h.log.length;
    await play("disclosed-grant");
    const { sheet } = await probe(() => dealPage(h.world()));
    expect(sheet.verified).toBe(true);
    expect(sheet.legalName).toBe(ENTITY.legalName);
    expect(sheet.ownership.beneficialOwners).toEqual(["Jordan Blake", "Priya Nandakumar"]);
    // The signed ownership record itself is on Brackenridge's file, as its request says.
    const { held } = await probe(() => readDealFile(h.world()));
    expect(held?.owners.map((o) => o.bps)).toEqual([4200, 2800, 1800, 1200]);
    slices.set("disclosed-grant", [start, h.log.length]);
  }, 60_000);

  test("access withdrawn before the sale and given again: the file is current, not 'ended'", async () => {
    await probe(async () => {
      const { kept } = await endAccess(h.world(), "K2");
      expect(kept?.ended.name).toBe("Access withdrawn");
      await play("disclosed-grant");
      const desk = await dealPage(h.world());
      expect(desk.sheet.verified).toBe(true);
      expect(desk.before).toBeUndefined();
      const ended = podUrl(h.world(), "business-lender", ENDED_PATH);
      expect(await statusOf(h.host.fetchAs("business-lender"), ended)).toBe(404);
    });
  }, 60_000);

  test("9. the sale: version 2 issued, version 1 fails its status check", async () => {
    const start = h.log.length;
    h.day = DAY.sale;
    const issued = await recordSale(h.world());
    expect(issued.version).toBe(2);
    expect(issued.issue?.revoked).toBe(1);
    // Dana's 30% has no captured encoding: she gets no share anchor, never a guessed one.
    expect(issued.issue?.unanchored).toEqual(["Dana Reyes"]);
    expect(await recordSale(h.world())).toEqual({ version: 2 });
    expect(await issuedVersions(h.world(), "beneficial-ownership")).toEqual([1, 2]);
    expect((await verifyCredential(ownershipV1, verifyOptions(DAY.sale))).verified).toBe(false);
    const v2 = await readText(
      h.host.fetchAs("northwind"),
      credentialUrl(h.world(), "beneficial-ownership"),
    );
    expect((await verifyCredential(v2, verifyOptions(DAY.sale))).verified).toBe(true);
    slices.set("ownership-change", [start, h.log.length]);
  }, 60_000);

  test("10. the deal page: Brackenridge and Alder's monitoring read the new record", async () => {
    const start = h.log.length;
    const desk = await dealPage(h.world());
    expect(desk.changed).toBe(true);
    expect(desk.sheet.verified).toBe(true);
    const { owners } = desk.sheet.ownership;
    expect(owners.map((o) => [o.name, o.bps])).toEqual([
      ["Jordan Blake", 4200],
      ["Dana Reyes", 3000],
      ["Priya Nandakumar", 2800],
    ]);
    expect(owners.reduce((sum, o) => sum + o.bps, 0)).toBe(10_000);
    expect(desk.alder?.status).toBe(200);
    expect(desk.alder?.verified).toBe(true);
    // Brackenridge kept the signed record it first relied on, so it can show the change.
    expect(desk.before?.owners.find((o) => o.name === "Dana Reyes")?.bps).toBe(1200);
    // Each bank, in its own store: Dana is new at 25% or more, and must be identified.
    expect(desk.alderReview?.description).toContain(
      "New owner at 25% or more: Dana Reyes, now 30%",
    );
    expect(desk.alderReview?.description).toContain("Name screened: no match");
    expect(desk.review?.name).toBe("New owner to identify");
    expect(desk.review?.description).toContain("Dana Reyes now holds 30%");
    expect(desk.review?.description).toContain("The offer is on hold");
    for (const review of [desk.review, desk.alderReview]) {
      expect(review?.description).toMatch(/Northwind.*certif/i);
      expect(review?.description).toContain("verify");
    }
    // Opening the page again reads, but finds nothing new: no second monitoring read.
    const again = await dealPage(h.world());
    expect(again.changed).toBe(false);
    expect(again.alder).toBeUndefined();
    slices.set("both-banks", [start, h.log.length]);
  }, 60_000);

  test("a withdrawal whose ACL write fails leaves K2 active, to be withdrawn again", async () => {
    const failing = failingAcl(h.world(), HOLDER, "PUT");
    await probe(() =>
      expect(withdrawKybGrant(failing.world, "K2", "16:00")).rejects.toThrow(/503/),
    );
    expect(failing.failed()).toBe(1);
    const k2 = (await probe(() => kybGrantRecords(h.world()))).find((g) => g.code === "K2");
    expect(k2?.state).toBe("active");
  }, 60_000);

  test("11. withdrawing K2 ends Brackenridge's access; what it relied on stays, and so does Alder", async () => {
    const start = h.log.length;
    await play("revoke");
    const k2 = (await kybGrantRecords(h.world())).find((g) => g.code === "K2");
    expect(k2?.state).toBe("revoked");
    for (const name of credentials) {
      expect(
        await probe(() =>
          statusOf(h.host.fetchAs("business-lender"), credentialUrl(h.world(), name)),
        ),
      ).toBe(403);
    }
    // Brackenridge still has the signed records it relied on, and says when its access ended.
    const kept = await probe(() => keptDeal(h.world()));
    expect(kept?.ended.name).toBe("Access withdrawn");
    expect(kept?.ended.issued).toEqual(h.calendar.clock(DAY.sale, "16:05"));
    expect(kept?.held.owners.find((o) => o.name === "Dana Reyes")?.bps).toBe(3000);
    expect(kept?.before?.owners.find((o) => o.name === "Marcus Webb")?.bps).toBe(1800);
    // Alder's K1 still works, and it keeps its own record in its own pod.
    expect(
      await probe(() =>
        statusOf(h.host.fetchAs("bank"), credentialUrl(h.world(), "beneficial-ownership")),
      ),
    ).toBe(200);
    expect(await readCddRecord(h.world())).toBeDefined();
    const denied = h.log.filter((e) => e.source === "pod" && e.kind === "denied");
    expect(denied).toHaveLength(1);
    expect(denied[0]).toMatchObject({ actor: { org: "business-lender" }, status: 403 });
    slices.set("revoke", [start, h.log.length]);
  }, 60_000);

  test("12. Alder's examiner view: its own entries show every duty but the one left open", () => {
    slices.set("examiner", [h.log.length, h.log.length]);
    expect(
      h.log.some((e) => e.source === "app" && e.text.includes("The account opens once their own")),
    ).toBe(true);
    expect(
      h.log.some((e) => e.source === "app" && /account opens.*Northwind certifies/.test(e.text)),
    ).toBe(true);
    const own = h.log.filter((entry) => onBanksFile(entry, "bank"));
    expect(own.length).toBeGreaterThan(0);
    expect(own.length).toBeLessThan(h.log.length);
    // Northwind's permission to Alder is there; nothing about Brackenridge is.
    const paths = own.flatMap((e) => (e.source === "pod" ? [e.path] : []));
    expect(paths).toContain("/policies/k1");
    expect(paths).toContain("/credentials/beneficial-ownership.acl");
    expect(JSON.stringify(own)).not.toMatch(/business-lender|k2/);
    const received = own.map((entry) => ({ entry }) as Parameters<typeof matchesEvidence>[0]);
    const met = KYB_COMPLIANCE.filter((item) =>
      item.evidence.every((pattern) =>
        received.some((rec) => matchesEvidence(rec, pattern as EvidencePattern)),
      ),
    );
    expect(KYB_COMPLIANCE.filter((item) => !met.includes(item)).map((item) => item.id)).toEqual([
      "verify-people",
    ]);
  });

  test("every step again, as the step card would: nothing is written, granted or refused", async () => {
    const counted = () =>
      h.log.filter((e) => e.source === "app" || !["read", "deliver"].includes(e.kind)).length;
    const before = counted();
    for (const step of TOUR) {
      const own = STEPS.steps[step.id];
      if (own === undefined) continue;
      h.day = own.day;
      await play(step.id);
    }
    h.day = DAY.sale;
    expect(counted()).toBe(before);
  }, 60_000);

  test("the tour's done and expect patterns match what each step really produced", () => {
    for (const step of TOUR) {
      const slice = slices.get(step.id);
      expect(slice, step.id).toBeDefined();
      const [first, end] = slice as [number, number];
      const own = h.log.slice(first, end);
      const sofar = h.log.slice(0, end);
      if (step.done.event !== undefined) {
        expect(
          own.some((entry) => completesStep(step, entry)),
          `${step.id} completes`,
        ).toBe(true);
      }
      for (const pattern of step.expect) {
        expect(
          sofar.some((entry) => matchesExpectation(entry, pattern)),
          `${step.id} expects ${JSON.stringify(pattern)}`,
        ).toBe(true);
      }
    }
  });

  test("Next waits for the final record, even if an earlier read or write succeeds", () => {
    for (const [id, pod, path] of [
      ["org-identity", "registry", "/issued/org-identity-v1"],
      ["officer", "registry", "/issued/officer-authorisation-v1"],
      ["ownership", "registry", "/issued/beneficial-ownership-v1"],
      ["due-diligence", "bank", "/kyb/rating/northwind"],
      ["disclosed-grant", "business-lender", "/kyb/deals/northwind-ownership"],
      ["ownership-change", "registry", "/issued/beneficial-ownership-v2"],
      ["both-banks", "business-lender", "/kyb/deals/northwind-ownership"],
      ["revoke", "business-lender", "/kyb/deals/northwind-access-ended"],
    ] as const) {
      const step = TOUR.find((candidate) => candidate.id === id);
      const range = slices.get(id);
      if (!step || !range) throw new Error(id);
      const entries = h.log.slice(...range);
      const saved = entries.findIndex(
        (e) => e.source === "pod" && e.kind === "write" && e.pod === pod && e.path === path,
      );
      expect(saved, id).toBeGreaterThan(-1);
      expect
        .soft(
          entries.findIndex((e) => completesStep(step, e)),
          id,
        )
        .toBeGreaterThanOrEqual(saved);
    }
  });

  test("the grants as written: K1 for a year, K2 for 90 days", () => {
    expect(KYB_GRANTS.K1.validDays).toBe(365);
    expect(KYB_GRANTS.K2.validDays).toBe(90);
  });
});

describe("the step card, for a visitor who opens the last page first", () => {
  test("a fresh browser: every step it can do, in order, with the proof skipped", async () => {
    const fresh = await createHarness();
    for (const { id } of TOUR) {
      const step = STEPS.steps[id];
      if (step === undefined) continue;
      fresh.day = step.day;
      await play(id, fresh);
    }
    const kept = await keptDeal(fresh.world());
    expect(kept?.held.owners.map((o) => o.name)).toContain("Dana Reyes");
    expect(kept?.before?.owners.map((o) => o.name)).toContain("Marcus Webb");
    expect(await readCddRecord(fresh.world())).toBeDefined();
  }, 180_000);
});
