// AUTHORED-BY GPT-6.3 Astra
import { afterEach, beforeEach, expect, test } from "vitest";
import { readIdentityFile } from "../../reusable-kyc/card.js";
import { DAY } from "../../reusable-kyc/facts.js";
import { oneTimeRecord, oneTimeState } from "../../reusable-kyc/grants.js";
import {
  applyWithVerifiedIdentity,
  approveOneTimeRead,
  askAgain,
  checkVerifiedIdentity,
  getAttestation,
  reportDocumentLost,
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
