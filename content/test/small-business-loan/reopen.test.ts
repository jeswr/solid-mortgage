// AUTHORED-BY GPT-6.3 Astra
// AUTHORED-BY Codex GPT-6
import { expect, test } from "vitest";
import { applyHolderExpiries } from "../../../apps/wallet/src/expiry.js";
import { podUrl, statusOf, type World } from "../../mortgage/world.js";
import { DAY, HOLDER, PATHS } from "../../small-business-loan/facts.js";
import {
  APPLICATION_READS,
  DELIVERIES,
  declineLoanRequest,
  loanGrantInForce,
  withdrawLoanGrant,
} from "../../small-business-loan/grants.js";
import {
  approveApplication,
  approveMonitoring,
  assessment,
  decision,
  loanGrantRows,
  publishCashFlowStep,
  quarterArrives,
  repaidStep,
  requestsWaiting,
  taxComplianceStep,
  withdrawMonitoring,
} from "../../small-business-loan/journey.js";
import { accessEndedOn } from "../../small-business-loan/lender.js";
import { createHarness } from "../business-kyb/harness.js";
import { closeBefore } from "../close-before.js";

async function apply() {
  const h = await createHarness();
  const world = h.world(DAY.apply);
  await publishCashFlowStep(world);
  await taxComplianceStep(world);
  return world;
}

async function monitoring() {
  const world = { ...(await apply()), day: DAY.decision };
  await approveApplication(world);
  await assessment(world);
  await decision(world);
  return world;
}

async function checkReads(world: World, application: boolean, quarterly: boolean) {
  for (const path of [...APPLICATION_READS, ...DELIVERIES]) {
    const url = podUrl(world, HOLDER, path);
    const mayRead = application || (quarterly && path === PATHS.cashFlow);
    expect
      .soft(await statusOf(world.fetchAs("business-lender"), url), path)
      .toBe(mayRead ? 200 : 403);
  }
  expect(await statusOf(world.fetchAs("bank"), podUrl(world, HOLDER, PATHS.cashFlow))).toBe(403);
}

test("an interrupted application cannot leave six locations readable while asking again", async () => {
  const world = await apply();
  await expect(
    approveApplication(closeBefore(world, "northwind/loans/brackenridge/terms.acl")),
  ).rejects.toThrow("page closed");
  const { pending, rows } = await requestsWaiting(world, new Set());
  expect(pending).toEqual(["S2"]);
  expect.soft(rows.find((row) => row.code === "S2")?.record?.state).not.toBe("active");
  await checkReads(world, false, false);
  await declineLoanRequest(world, "S2");
  expect((await requestsWaiting(world, new Set(["S2"]))).pending).toEqual([]);
  await checkReads(world, false, false);
  expect((await requestsWaiting(world, new Set())).pending).toEqual(["S2"]);
  await approveApplication(world);
  await checkReads(world, true, false);
}, 60_000);

test("declining an interrupted quarterly approval leaves only the application, until day 30", async () => {
  const world = await monitoring();
  await expect(
    approveMonitoring(closeBefore(world, "northwind/finance/cash-flow.acl")),
  ).rejects.toThrow("page closed");
  const { pending, rows } = await requestsWaiting(world, new Set());
  expect(pending).toEqual(["S3"]);
  expect.soft(rows.find((row) => row.code === "S3")?.record?.state).not.toBe("active");
  await declineLoanRequest(world, "S3");
  await checkReads(world, true, false);
  await quarterArrives(world);
  await checkReads(world, false, false);
}, 60_000);

test.each(["open", "repaid"])(
  "finish a quarterly withdrawal after closing the page while the loan is %s",
  async (stage) => {
    const world = await monitoring();
    await approveMonitoring(world);
    const repaid = stage === "repaid";
    const today = repaid ? { ...world, day: DAY.repaid } : world;
    const stop = closeBefore(today, "northwind/consents/s3-withdrawn");
    await expect(repaid ? repaidStep(stop) : withdrawMonitoring(stop)).rejects.toThrow(
      "page closed",
    );
    const rows = await loanGrantRows(today);
    expect.soft(rows.find((row) => row.code === "S3")?.record?.state).toBe("revoked");
    expect.soft(await loanGrantInForce(today, "S3")).toBe(false);
    expect.soft((await accessEndedOn(today)) !== undefined).toBe(!repaid);
    await checkReads(today, !repaid, false);
    const { pending } = await requestsWaiting(today, new Set());
    expect.soft(pending).toEqual(repaid ? [] : ["S3"]);
    if (!repaid) {
      await quarterArrives(today);
      await checkReads(today, false, false);
      await approveMonitoring({ ...today, day: DAY.quarter });
      expect(await accessEndedOn(today)).toBeUndefined();
      await checkReads(today, false, true);
    }
  },
  60_000,
);

test.each(["withdrawal", "expiry"])(
  "the lender resumes an interrupted %s before updating the quarter",
  async (cut) => {
    const world = await monitoring();
    await approveMonitoring(world);
    if (cut === "withdrawal") {
      const stop = closeBefore(world, "northwind/consents/s3-withdrawn");
      await expect(withdrawMonitoring(stop)).rejects.toThrow("page closed");
    } else {
      const stop = closeBefore(world, "northwind/loans/brackenridge/decision.acl");
      await expect(quarterArrives(stop)).rejects.toThrow("page closed");
    }
    await quarterArrives({ ...world, day: DAY.quarter });
    await checkReads(world, false, cut === "expiry");
    expect(await loanGrantInForce(world, "S3")).toBe(cut === "expiry");
  },
  60_000,
);

test("opening the wallet first finishes an interrupted withdrawal before application expiry", async () => {
  const world = await monitoring();
  await approveMonitoring(world);
  const stop = closeBefore(world, "northwind/consents/s3-withdrawn");
  await expect(withdrawMonitoring(stop)).rejects.toThrow("page closed");
  await applyHolderExpiries("northwind", { ...world, day: DAY.apply + 30 });
  await checkReads(world, false, false);
  expect(await loanGrantInForce(world, "S3")).toBe(false);
}, 60_000);

test("the holder and the lender agree after a close just before recording an early withdrawal", async () => {
  const world = await monitoring();
  await approveMonitoring(world);
  const stop = closeBefore(world, "business-lender/credit/northwind/access-ended");
  await expect(withdrawMonitoring(stop)).rejects.toThrow("page closed");
  await loanGrantRows(world);
  expect(await accessEndedOn(world)).toEqual(world.calendar.clock(DAY.decision, "16:05"));
}, 60_000);

test("a reserved cash flow record is not permission for Alder to publish", async () => {
  const world = (await createHarness()).world(DAY.cashFlow);
  const interrupted = closeBefore(world, "northwind/finance/cash-flow.acl");
  await expect(publishCashFlowStep(interrupted)).rejects.toThrow("page closed");
  const bank = async () => (await loanGrantRows(world)).find((row) => row.code === "S1")?.record;
  expect(await loanGrantInForce(world, "S1")).toBe(false);
  expect.soft((await bank())?.state).not.toBe("active");
  await publishCashFlowStep(world);
  expect((await bank())?.state).toBe("active");
  expect(await statusOf(world.fetchAs("bank"), podUrl(world, HOLDER, PATHS.cashFlow))).toBe(403);
}, 60_000);

test("Alder can write until withdrawal and the existing record remains Northwind's", async () => {
  const world = (await createHarness()).world(DAY.cashFlow);
  await publishCashFlowStep(world);
  const cashFlow = podUrl(world, HOLDER, PATHS.cashFlow);
  await withdrawLoanGrant(world, "S1");
  const bank = (await loanGrantRows(world)).find((row) => row.code === "S1");
  expect(bank?.record?.state).toBe("revoked");
  expect(await loanGrantInForce(world, "S1")).toBe(false);
  await expect(quarterArrives(world)).rejects.toThrow(/403/);
  expect(await statusOf(world.fetchAs("bank"), cashFlow)).toBe(403);
  expect(await statusOf(world.fetchAs(HOLDER), cashFlow)).toBe(200);
}, 60_000);
