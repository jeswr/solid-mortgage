// AUTHORED-BY Claude Opus 5.5
/**
 * The one-time payout grant (L2) against the real pod runtime host and wasm, in the window between
 * the runtime closing it (after Swiftline's first read) and Maya's wallet recording it as used.
 * In that window the grant records still say "active"; a recompute of the ACL documents must not
 * put Swiftline's rule back. And a one-time grant ended unused takes its rule with it.
 */

import { buildPayoutInstruction, DPV } from "@mortgage/data-model";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
  at,
  podUrl,
  putResource,
  readText,
  remove,
  statusOf,
  webid,
} from "../../mortgage/world.js";
import { DAY, LOAN, MAYA, PAYOUT } from "../../small-dollar-lending/facts.js";
import {
  applyLendingExpiries,
  askAndApprove,
  DOCUMENT_PATHS,
  endLendingGrant,
  lendingGrantRecords,
  mayaUrl,
  syncLendingAcls,
} from "../../small-dollar-lending/grants.js";
import {
  applyToFinchly,
  authoriseAlderCheck,
  authorisePayout,
  openVault,
  readGrants,
  withdrawFinchly,
} from "../../small-dollar-lending/journey.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;
const instruction = () => mayaUrl(h.world(), DOCUMENT_PATHS.payoutInstruction);
const swiftlineReads = () => statusOf(h.world().fetchAs("payout"), instruction());
const swiftlineRule = async () =>
  (await readText(h.world().fetchAs(MAYA), `${instruction()}.acl`)).includes(
    webid(h.world(), "payout"),
  );
const l2Used = async () => (await readGrants(h.world())).find((g) => g.code === "L2")?.used;
const l2State = async () =>
  (await lendingGrantRecords(h.world())).find((record) => record.code === "L2")?.state;

beforeAll(async () => {
  h = await createHarness();
  const world = h.world();
  // The sharing screen, or the wallet's expiry pass, may come before any page has made the vault's
  // drawers: that is a vault with no permissions, not an error (it was "404 to GET …/consents/").
  expect(await readGrants(world)).toEqual([]);
  expect(await applyLendingExpiries(world, "09:00")).toEqual([]);
  await openVault(world);
  await putResource(
    world.fetchAs(MAYA),
    buildPayoutInstruction({
      accountLast4: PAYOUT.accountLast4,
      amountUsd: LOAN.amountFinancedUsd,
      cardIssuer: PAYOUT.cardIssuer,
      creator: webid(world, MAYA),
      iri: instruction(),
      issued: at(world, "11:40"),
      loanNumber: LOAN.loanNumber,
      name: "Pay my loan to my debit card",
    }),
  );
}, 120_000);

afterAll(() => h?.stop());

describe("the one-time payout grant", () => {
  test("a recompute after the runtime closed it does not reopen it", async () => {
    await askAndApprove(h.world(), "L2", ["11:41", "11:42"]);
    expect(await swiftlineRule()).toBe(true);
    expect(await swiftlineReads()).toBe(200);
    // The runtime closed the grant after that read; the wallet has not yet recorded it as used.
    expect(await swiftlineRule()).toBe(false);
    expect(await l2State()).toBe("active");
    expect(await swiftlineReads()).toBe(403);

    // A recompute of every ACL document from the grant records (nothing assumed written yet).
    const written = await syncLendingAcls(h.world(), [], await lendingGrantRecords(h.world()));
    expect(written).toContain(`${instruction()}.acl`);
    expect(await swiftlineRule()).toBe(false);
    expect(await swiftlineReads()).toBe(403);

    // The wallet records the grant as used; still refused.
    await endLendingGrant(h.world(), "L2", DPV.ConsentExpired, "used", "11:47", false);
    expect(await l2State()).toBe("expired");
    expect(await l2Used()).toBe(true);
    expect(await swiftlineReads()).toBe(403);
  }, 120_000);

  test("a one-time grant withdrawn before its read loses its rule", async () => {
    // A second, unused one-time grant (Swiftline asks again; Maya approves, then withdraws).
    await askAndApprove(h.world(), "L2", ["12:01", "12:02"]);
    expect(await swiftlineRule()).toBe(true);
    const acls = await endLendingGrant(h.world(), "L2", DPV.ConsentWithdrawn, "withdrawn", "12:05");
    expect(acls).toContain(`${instruction()}.acl`);
    expect(await swiftlineRule()).toBe(false);
    expect(await swiftlineReads()).toBe(403);
  }, 120_000);

  test("one that runs out before its read is not said to have been used", async () => {
    await askAndApprove(h.world(), "L2", ["12:10", "12:11"]);
    expect(await applyLendingExpiries(h.world(DAY.apply + 1), "09:00")).toEqual(["L2"]);
    expect(await l2State()).toBe("expired");
    // The first grant's "used" record is still in the vault; it is not this one's.
    expect(await l2Used()).toBe(false);
    expect(await swiftlineRule()).toBe(false);
  }, 120_000);

  test("the next day's expiry pass remembers a read interrupted before the receipt", async () => {
    const today = h.world(DAY.apply + 1);
    await askAndApprove(today, "L2", ["12:20", "12:21"]);
    expect(await swiftlineReads()).toBe(200);
    expect(await swiftlineReads()).toBe(403);
    await applyLendingExpiries(h.world(DAY.apply + 2), "09:00");
    expect(await l2State()).toBe("expired");
    expect(await l2Used()).toBe(true);
    expect(await swiftlineReads()).toBe(403);
  }, 120_000);

  test("a payout whose end was never recorded is recorded when the page is used again", async () => {
    const later = h.world(DAY.apply + 2);
    h.day = DAY.apply + 2;
    await authorisePayout(later);
    expect(await l2Used()).toBe(true);
    // As if the page had closed between the receipt and the wallet's record.
    await remove(h.world().fetchAs(MAYA), mayaUrl(h.world(), "consents/l2-used"));
    expect(await l2State()).toBe("active");
    await authorisePayout(later);
    expect(await l2State()).toBe("expired");
    expect(await l2Used()).toBe(true);
  }, 120_000);
});

test("Maya can stop Finchly reading her records before the 30 days are up", async () => {
  await applyToFinchly(h.world());
  await withdrawFinchly(h.world(), "L1");
  await h.runner.idle();
  expect(h.errors).toEqual([]);
  // Finchly's back office asked for the bank summary, was refused, and kept a note of that.
  const denied = h.log.filter(
    (e) => e.source === "pod" && e.kind === "denied" && e.actor.org === "fintech-lender",
  );
  expect(denied.at(-1)).toMatchObject({ path: "/credentials/cash-flow", status: 403 });
  const finchly = h.world().fetchAs("fintech-lender");
  const note = (name: string) => podUrl(h.world(), "fintech-lender", `loans/${name}`);
  expect(await statusOf(finchly, note("fl-2048-decision-access-ended"))).toBe(200);
  expect(await statusOf(finchly, note("fl-2048-access-ended"))).toBe(404);
}, 120_000);

test("a late answer from the wallet cannot restart an ended Alder check", async () => {
  const world = h.world();
  const authority = mayaUrl(world, "consents/a1-credit-report-authorisation");
  const check = () => statusOf(world.fetchAs("bureau"), authority);
  await authoriseAlderCheck(world);
  expect(await check()).toBe(200);
  await applyLendingExpiries(h.world(world.day + 30), "09:00");
  expect(await check()).toBe(403);
  await authoriseAlderCheck(world);
  expect(await check()).toBe(403);
}, 120_000);
