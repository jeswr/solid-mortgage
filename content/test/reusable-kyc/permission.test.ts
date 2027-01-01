// AUTHORED-BY GPT-6.3 Astra
// AUTHORED-BY Codex GPT-6
import { rememberDeclined, takeBackDeclined } from "@mortgage/demo-kit/declined";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { readIdentityFile, recheckStatement } from "../../reusable-kyc/card.js";
import { queueAnswer, queuedAnswer, receipts } from "../../reusable-kyc/decisions.js";
import { DAY } from "../../reusable-kyc/facts.js";
import { ONE_TIME_READ, oneTimeRecord, oneTimeState } from "../../reusable-kyc/grants.js";
import {
  applyWithVerifiedIdentity,
  approveOneTimeRead,
  askAgain,
  checkVerifiedIdentity,
  declineOneTimeRead,
  getAttestation,
  permission,
  reportDocumentLost,
  reviewOneTimeRead,
} from "../../reusable-kyc/journey.js";
import { STEPS } from "../../reusable-kyc/steps.js";
import { playStep } from "../../steps.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;
beforeEach(async () => {
  h = await createHarness();
  const world = h.world(DAY.apply);
  await getAttestation(world);
  const request = await applyWithVerifiedIdentity(world, "10:20");
  await approveOneTimeRead(world, request, h.grantOneTime);
  await h.runner.idle();
}, 60_000);
afterEach(() => h?.stop());

test("the last minute of the hour still allows exactly one read", async () => {
  const world = h.world(DAY.apply);
  expect((await checkVerifiedIdentity(world, "11:19")).result.verified).toBe(true);
  expect(await askAgain(world)).toBe(403);
  await reportDocumentLost(h.world(DAY.lost));
  expect(await oneTimeState(h.world(DAY.lost))).toBe("used");
}, 60_000);

test("at the end of its hour the vault refuses the first read, even on the same day", async () => {
  const world = h.world(DAY.apply);
  await expect(checkVerifiedIdentity(world, "11:20")).rejects.toMatchObject({ status: 403 });
  expect(await askAgain(world)).toBe(403);
  expect(await oneTimeState(world)).toBe("ended");
  expect((await readIdentityFile(world)).claims).toBeUndefined();
}, 60_000);

test("a replacement is private before a new decision, including when running earlier steps", async () => {
  const later = h.world(DAY.lost);
  await reportDocumentLost(later);
  expect(await askAgain(later)).toBe(403);
  expect(await oneTimeState(later)).toBe("ended");
  expect((await oneTimeRecord(later))?.since).toEqual(h.calendar.clock(DAY.apply, "11:20"));
  await expect(playStep(STEPS, "card-consent", h.world(DAY.apply))).rejects.toThrow(/approv/i);
  expect(await askAgain(later)).toBe(403);
  await approveOneTimeRead(later, await applyWithVerifiedIdentity(later), h.grantOneTime);
  expect((await checkVerifiedIdentity(later)).result.verified).toBe(true);
  expect(await askAgain(later)).toBe(403);
}, 60_000);

test("a wallet tab left on yesterday’s request cannot reopen it on the replacement", async () => {
  const world = h.world(DAY.apply);
  const stale = await applyWithVerifiedIdentity(world);
  await reportDocumentLost(h.world(DAY.lost));
  await expect(approveOneTimeRead(world, stale, h.grantOneTime)).rejects.toThrow(/expired/i);
  expect(await askAgain(h.world(DAY.lost))).toBe(403);
}, 60_000);

test("only the applicant can ask to replace a lost read", async () => {
  const world = h.world(DAY.apply);
  expect(await askAgain(world)).toBe(200);
  await expect(playStep(STEPS, "card-verify", world, "guide")).rejects.toThrow(/approv/i);
  expect((await readIdentityFile(world)).claims).toBeUndefined();
  expect(await askAgain(world)).toBe(403);
}, 60_000);

test("the log dates the unread expiry before the bank replaces the statement", async () => {
  h.day = DAY.lost;
  const later = {
    ...h.world(DAY.lost),
    setDay: async (day: number) => {
      h.day = day;
    },
  };
  await reportDocumentLost(later);
  const writes = h.log
    .filter((entry) => entry.source === "pod")
    .filter((entry) => entry.kind === "write");
  const expired = writes.find((entry) => entry.path === "/consents/y1-expired");
  expect(expired && h.calendar.dayOf(expired.at)).toBe(DAY.apply);
  expect(h.day).toBe(DAY.lost);
}, 60_000);

test("yes, no, then yes closes the earlier read and grants just one new read", async () => {
  const world = h.world();
  const no = await applyWithVerifiedIdentity(world);
  await declineOneTimeRead(world, no);
  expect((await world.fetchAs("alex")(no)).status).toBe(404);
  expect((await oneTimeRecord(world))?.state).toBe("revoked");
  expect(await oneTimeState(world)).toBe("ended");
  expect(await askAgain(world)).toBe(403);

  await approveOneTimeRead(world, await applyWithVerifiedIdentity(world), h.grantOneTime);
  expect(await oneTimeState(world)).toBe("open");
  expect(await askAgain(world)).toBe(200);
  await declineOneTimeRead(world, await applyWithVerifiedIdentity(world));
  expect(await oneTimeState(world)).toBe("used");
  expect(await askAgain(world)).toBe(403);
}, 60_000);

test("an approval queued in another tab cannot revive a deleted request or block a fresh one", async () => {
  const world = h.world();
  const request = await applyWithVerifiedIdentity(world);
  await declineOneTimeRead(world, request);
  const answers = await receipts(world);
  const storage = new Map<string, string>();
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  try {
    // The decline landed, but a second tab still displayed the old Approve button.
    queueAnswer(request, "approve");
    const view = await permission(world);
    expect(view.answer).toBe("decline");
    expect(view.retry).toBeUndefined();
    expect(queuedAnswer()).toBeNull();
    expect(await receipts(world)).toEqual(answers);
    expect(await askAgain(world)).toBe(403);

    const fresh = await applyWithVerifiedIdentity(world);
    expect(fresh).not.toBe(request);
    const ticket = queueAnswer(fresh, "approve");
    await reviewOneTimeRead(world, request);
    expect(queuedAnswer()).toBe(ticket);
    expect(await permission(world)).toMatchObject({ answer: "approve", retry: fresh });
  } finally {
    vi.unstubAllGlobals();
  }
}, 60_000);

test("a cut-off decline blocks tour reads while the vault still allows one", async () => {
  const world = h.world();
  const no = await applyWithVerifiedIdentity(world);
  rememberDeclined(ONE_TIME_READ);
  try {
    expect(await oneTimeState(world)).toBe("open");
    await expect(playStep(STEPS, "card-verify", world, "guide")).rejects.toThrow(/declined/);
    await expect(playStep(STEPS, "used-up", world, "guide")).rejects.toThrow(/declined/);
    expect(await oneTimeState(world)).toBe("open");
    await declineOneTimeRead(world, no);
    expect(await askAgain(world)).toBe(403);
  } finally {
    takeBackDeclined([ONE_TIME_READ]);
  }
}, 60_000);

test("a later no after the original hour leaves the first read expired, not used", async () => {
  const world = h.world();
  const later = await applyWithVerifiedIdentity(world, "11:10");
  await declineOneTimeRead(world, later, "11:20");
  expect((await oneTimeRecord(world))?.state).toBe("expired");
  expect(await oneTimeState(world)).toBe("ended");
  expect(await askAgain(world)).toBe(403);
  expect((await world.fetchAs("alex")(later)).status).toBe(404);
}, 60_000);

test("the guide notices a decline during the final access check before a read", async () => {
  const world = h.world();
  let reads = 0;
  const paused: typeof world = {
    ...world,
    fetchAs(owner) {
      const send = world.fetchAs(owner);
      return (input, init) => {
        const { pathname } = new URL(new Request(input, init).url);
        // The guide checks the rule, then the wallet checks it again before the actual read.
        if (pathname.endsWith("kyc-attestation.acl") && ++reads === 3)
          rememberDeclined(ONE_TIME_READ);
        return send(input, init);
      };
    },
  };
  try {
    await expect(playStep(STEPS, "card-verify", paused, "guide")).rejects.toThrow(/declined/);
    expect(reads).toBeGreaterThanOrEqual(3);
    expect((await readIdentityFile(world)).check).toBeUndefined();
    expect(await oneTimeState(world)).toBe("open");
  } finally {
    takeBackDeclined([ONE_TIME_READ]);
  }
}, 60_000);

test("catching up to the ledger never uses a replacement read to demonstrate a refusal", async () => {
  const world = h.world();
  expect((await checkVerifiedIdentity(world)).result.verified).toBe(true);
  const later = h.world(DAY.lost);
  await reportDocumentLost(later);
  await approveOneTimeRead(later, await applyWithVerifiedIdentity(later), h.grantOneTime);
  // The guide plays earlier steps on their original day. Leave the new Check identity to Alex.
  await expect(playStep(STEPS, "used-up", world, "guide")).rejects.toThrow(/used permission/);
  expect(await oneTimeState(later)).toBe("open");
  expect((await checkVerifiedIdentity(later)).result.verified).toBe(true);
  expect(await askAgain(later)).toBe(403);
}, 60_000);

test("a refusal from an older wallet still requires an explicit answer to a fresh request", async () => {
  const first = await createHarness();
  try {
    const world = first.world();
    await getAttestation(world);
    // Earlier wallets remembered the refusal without issuing a receipt.
    rememberDeclined(ONE_TIME_READ);
    expect(await receipts(world)).toEqual([]);
    expect(await permission(world)).toEqual({ answer: "decline", sharing: "none", read: false });
    await expect(playStep(STEPS, "card-consent", world, "guide")).rejects.toThrow(/declined/);
    expect(await askAgain(world)).toBe(403);
    const fresh = await applyWithVerifiedIdentity(world);
    expect((await reviewOneTimeRead(world, fresh)).auto).toBe(false);
    await approveOneTimeRead(world, fresh, first.grantOneTime);
    expect(await permission(world)).toMatchObject({ answer: "approve", sharing: "open" });
  } finally {
    takeBackDeclined([ONE_TIME_READ]);
    first.stop();
  }
}, 60_000);

test("the wallet's first refusal also stops a headless guide with no tab storage", async () => {
  const first = await createHarness();
  try {
    const world = first.world();
    await getAttestation(world);
    const request = await applyWithVerifiedIdentity(world);
    await declineOneTimeRead(world, request);
    await expect(playStep(STEPS, "card-consent", world, "guide")).rejects.toThrow(/declined/);
    expect(await oneTimeState(world)).toBe("none");
    expect(await askAgain(world)).toBe(403);
  } finally {
    first.stop();
  }
}, 60_000);

function cutApproval(path: string) {
  const world = h.world();
  const broken: typeof world = {
    ...world,
    fetchAs(owner) {
      const send = world.fetchAs(owner);
      return (input, init) =>
        init?.method === "PUT" && String(input).endsWith(path)
          ? Promise.resolve(new Response(null, { status: 507 }))
          : send(input, init);
    },
  };
  return broken;
}

test.each(["/consents/y1-withdrawn", "/policies/y1", "/consents/y1-given"])(
  "a replacement yes interrupted at %s resumes its own request and leaves one read",
  async (path) => {
    const world = h.world();
    const request = await applyWithVerifiedIdentity(world);
    await expect(approveOneTimeRead(cutApproval(path), request, h.grantOneTime)).rejects.toThrow(
      /507/,
    );
    expect(await askAgain(world)).toBe(403);
    const answers = await receipts(world);
    expect(answers).toHaveLength(2);
    expect(await permission(world)).toMatchObject({ answer: "approve", retry: request });
    await approveOneTimeRead(world, request, h.grantOneTime);
    expect(await receipts(world)).toEqual(answers);
    expect((await oneTimeRecord(world))?.agreement.sourceIri).toBe(request);
    expect(await askAgain(world)).toBe(200);
    expect(await askAgain(world)).toBe(403);
  },
  60_000,
);

test("an earlier use receipt cannot finish the next yes if only the new agreement landed", async () => {
  const world = h.world();
  expect(await askAgain(world)).toBe(200);
  const request = await applyWithVerifiedIdentity(world);
  await expect(
    approveOneTimeRead(cutApproval("/consents/y1-given"), request, h.grantOneTime),
  ).rejects.toThrow(/507/);
  const chosen = await receipts(world);
  expect(await permission(world)).toMatchObject({ answer: "approve", retry: request, read: true });
  await approveOneTimeRead(world, request, h.grantOneTime);
  expect(await receipts(world)).toEqual(chosen);
  expect(await oneTimeState(world)).toBe("open");
  expect(await askAgain(world)).toBe(200);
  expect(await askAgain(world)).toBe(403);
}, 60_000);

test("a yes cut before its agreement cannot offer approval of an expired request", async () => {
  const world = h.world();
  await declineOneTimeRead(world, await applyWithVerifiedIdentity(world));
  const request = await applyWithVerifiedIdentity(world);
  await expect(
    approveOneTimeRead(cutApproval("/policies/y1"), request, h.grantOneTime),
  ).rejects.toThrow(/507/);
  expect(await permission(world)).toMatchObject({ answer: "approve", retry: request });
  const later = h.world(DAY.lost);
  await reportDocumentLost(later);
  const view = await permission(world);
  expect(view.retry).toBeUndefined();
  expect(view.sharing).toBe("ended");
  expect(await askAgain(later)).toBe(403);
}, 60_000);

test("a failed lookup of the filed copy cannot support a claim that nothing was disclosed", async () => {
  const world = h.world();
  await declineOneTimeRead(world, await applyWithVerifiedIdentity(world));
  const failed: typeof world = {
    ...world,
    fetchAs(owner) {
      const send = world.fetchAs(owner);
      return (input, init) =>
        String(input).endsWith("/alex-signed-statement")
          ? Promise.resolve(new Response(null, { status: 503 }))
          : send(input, init);
    },
  };
  await expect(permission(failed)).rejects.toMatchObject({ status: 503 });
}, 60_000);

test("a status lookup failure is not a withdrawal of Pennant's saved copy", async () => {
  await checkVerifiedIdentity(h.world());
  const world = h.world(DAY.lost);
  const offline: typeof world = {
    ...world,
    fetchAs(owner) {
      const send = world.fetchAs(owner);
      return (input, init) =>
        String(input).endsWith("/status/list")
          ? Promise.resolve(new Response(null, { status: 503 }))
          : send(input, init);
    },
  };
  await expect(recheckStatement(offline, "09:35")).rejects.toThrow(/status/i);
  expect((await readIdentityFile(world)).recheck).toBeUndefined();
}, 60_000);
