// AUTHORED-BY Claude Opus 5.6
/**
 * The end dates the wallet shows for Northwind's, Rosa's and Alex's grants are applied when the
 * visitor's clock passes them, headless, against the real pod runtime host and wasm: access works
 * up to the end, the pod refuses after it, nothing else changes, and a pass whose rule change
 * fails leaves the grant on record as active, to be ended by the next one. (Alex's mortgage and
 * motor grants and Maya's lending grants have their own tests beside their journeys.)
 */

import { DPV } from "@mortgage/data-model";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { DAY as KYB_DAY } from "../business-kyb/facts.js";
import {
  approveKybRequest,
  expireKybGrants,
  kybGrantRecords,
  withdrawKybGrant,
} from "../business-kyb/grants.js";
import {
  ensureRequest,
  issueIdentity,
  issueOfficers,
  issueOwnership,
  openVault,
} from "../business-kyb/journey.js";
import { credentialUrl } from "../business-kyb/register.js";
import { DAY as MED_DAY } from "../medication-handover/facts.js";
import { expireMedGrants, medGrants } from "../medication-handover/grants.js";
import { signDischarge, statementUrl } from "../medication-handover/journey.js";
import { prepareMedicationHandover } from "../medication-handover/prepare.js";
import { applyExpiries, endGrant } from "../mortgage/grants.js";
import { statusOf, type World } from "../mortgage/world.js";
import { attestationUrl } from "../reusable-kyc/attestation.js";
import { GRANT_CODE, DAY as KYC_DAY } from "../reusable-kyc/facts.js";
import { oneTimeState, recordOneTimeUsed } from "../reusable-kyc/grants.js";
import {
  applyWithVerifiedIdentity,
  approveOneTimeRead,
  checkVerifiedIdentity,
  getAttestation,
} from "../reusable-kyc/journey.js";
import { createHarness as kybHarness } from "./business-kyb/harness.js";
import { failingAcl } from "./failing-acl.js";
import { createHarness as medHarness } from "./medication-handover/harness.js";
import { createHarness as kycHarness } from "./reusable-kyc/harness.js";

describe("Northwind: Alder Bank for a year, Brackenridge for 90 days", () => {
  let h: Awaited<ReturnType<typeof kybHarness>>;
  const states = async (world: World) =>
    Object.fromEntries((await kybGrantRecords(world)).map((g) => [g.code, g.state]));
  const reads = (world: World, bank: "bank" | "business-lender") =>
    statusOf(world.fetchAs(bank), credentialUrl(world, "beneficial-ownership"));

  beforeAll(async () => {
    h = await kybHarness();
    await openVault(h.world());
    await issueIdentity(h.world());
    await issueOfficers(h.world());
    await issueOwnership(h.world());
    for (const [code, day] of [
      ["K1", KYB_DAY.onboarding],
      ["K2", KYB_DAY.credit],
    ] as const) {
      await approveKybRequest(h.world(day), await ensureRequest(h.world(day), code));
    }
  }, 180_000);

  test("withdrawn and approved again the same day, Alder can read again", async () => {
    const world = h.world(KYB_DAY.onboarding);
    await withdrawKybGrant(world, "K1", "16:00");
    expect(await reads(world, "bank")).toBe(403);
    await approveKybRequest(world, await ensureRequest(world, "K1"));
    expect(await states(world)).toMatchObject({ K1: "active" });
    expect(await reads(world, "bank")).toBe(200);
  }, 60_000);

  test("nothing ends before its last day", async () => {
    const before = h.world(KYB_DAY.credit + 89);
    expect(await expireKybGrants(before)).toEqual([]);
    expect(await reads(before, "business-lender")).toBe(200);
  }, 60_000);

  test("a pass whose rule change fails leaves the grant active", async () => {
    const after = h.world(KYB_DAY.credit + 91);
    const failing = failingAcl(after, "northwind", "PUT");
    await expect(expireKybGrants(failing.world)).rejects.toThrow(/503/);
    expect(failing.failed()).toBe(1);
    expect(await states(after)).toEqual({ K1: "active", K2: "active" });
  }, 60_000);

  test("after 90 days Brackenridge is refused and Alder still reads", async () => {
    const after = h.world(KYB_DAY.credit + 91);
    expect(await expireKybGrants(after)).toEqual(["K2"]);
    expect(await states(after)).toEqual({ K1: "active", K2: "expired" });
    expect(await reads(after, "business-lender")).toBe(403);
    expect(await reads(after, "bank")).toBe(200);
    expect(await expireKybGrants(after)).toEqual([]);
  }, 60_000);

  test("after a year Alder is refused too", async () => {
    const after = h.world(KYB_DAY.onboarding + 366);
    expect(await expireKybGrants(after)).toEqual(["K1"]);
    expect(await reads(after, "bank")).toBe(403);
    expect(await reads(after, "business-lender")).toBe(403);
  }, 60_000);
});

describe("Rosa: the hospital until she goes home", () => {
  let h: Awaited<ReturnType<typeof medHarness>>;
  const hospital = (world: World) =>
    statusOf(world.fetchAs("hospital"), statementUrl(world, "lisinopril"));

  beforeAll(async () => {
    h = await medHarness();
    await prepareMedicationHandover(h.world(MED_DAY.discharge));
  }, 180_000);
  afterAll(() => h?.stop());

  test("the hospital keeps reading until the discharge summary is signed", async () => {
    // A visitor's clock can be days ahead before the ward has discharged her.
    const later = h.world(MED_DAY.discharge + 7);
    expect(await expireMedGrants(later)).toEqual([]);
    expect(await hospital(later)).toBe(200);
  }, 60_000);

  test("signed, it reads for the rest of the day; the next day it is refused", async () => {
    const today = h.world(MED_DAY.discharge);
    await signDischarge(today);
    await h.runner.idle();
    expect(await expireMedGrants(today)).toEqual([]);
    expect(await hospital(today)).toBe(200);
    const tomorrow = h.world(MED_DAY.discharge + 1);
    expect(await expireMedGrants(tomorrow)).toEqual(["M1"]);
    expect((await medGrants(tomorrow)).map((g) => [g.code, g.state])).toEqual([["M1", "expired"]]);
    expect(await hospital(tomorrow)).toBe(403);
  }, 60_000);
});

describe("Alex: one read of the bank's statement, within the hour", () => {
  let h: Awaited<ReturnType<typeof kycHarness>>;
  beforeAll(async () => {
    h = await kycHarness();
    await getAttestation(h.world());
  }, 180_000);
  afterAll(() => h?.stop());

  const approve = async () => {
    const world = h.world(KYC_DAY.apply);
    const request = await applyWithVerifiedIdentity(world);
    await approveOneTimeRead(world, request, h.grantOneTime);
    await h.runner.idle();
    return world;
  };
  const nextDay = async () => {
    const world = h.world(KYC_DAY.apply + 1);
    await recordOneTimeUsed(world, "00:04");
    await applyExpiries(world);
    return world;
  };

  test("never read: it ends as run out, and the wallet does not say it was read", async () => {
    await approve();
    const world = await nextDay();
    expect(await oneTimeState(world)).toBe("ended");
    expect(await statusOf(world.fetchAs("card-issuer"), attestationUrl(world))).toBe(403);
  }, 60_000);

  test("asked and approved again, it is one read again", async () => {
    const world = h.world(KYC_DAY.apply + 1);
    const pennant = () => statusOf(world.fetchAs("card-issuer"), attestationUrl(world));
    await approveOneTimeRead(world, await applyWithVerifiedIdentity(world), h.grantOneTime);
    await h.runner.idle();
    expect(await pennant()).toBe(200);
    await h.runner.idle();
    expect(await pennant()).toBe(403);
  }, 60_000);

  test("withdrawn before it was used, Pennant is refused", async () => {
    const world = h.world(KYC_DAY.apply + 1);
    await approveOneTimeRead(world, await applyWithVerifiedIdentity(world), h.grantOneTime);
    await h.runner.idle();
    await endGrant(world, GRANT_CODE, DPV.ConsentWithdrawn, "withdrawn", "12:00");
    expect(await oneTimeState(world)).toBe("ended");
    expect(await statusOf(world.fetchAs("card-issuer"), attestationUrl(world))).toBe(403);
  }, 60_000);
});

describe("Alex: the one read was made", () => {
  let h: Awaited<ReturnType<typeof kycHarness>>;
  beforeAll(async () => {
    h = await kycHarness();
    await getAttestation(h.world());
  }, 180_000);
  afterAll(() => h?.stop());

  test("a day later the wallet still says it was read, not that it ran out", async () => {
    const world = h.world(KYC_DAY.apply);
    await approveOneTimeRead(world, await applyWithVerifiedIdentity(world), h.grantOneTime);
    await h.runner.idle();
    expect((await checkVerifiedIdentity(world)).result.verified).toBe(true);
    await h.runner.idle();
    const later = h.world(KYC_DAY.apply + 1);
    await recordOneTimeUsed(later, "00:04");
    await applyExpiries(later);
    expect(await oneTimeState(later)).toBe("used");
  }, 60_000);
});
