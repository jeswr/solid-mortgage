// AUTHORED-BY GPT-6.3 Astra
/** The file, not the page a visitor opens, determines whether the desk may act. */
import { expect, test } from "vitest";
import { revokeGrant } from "../../mortgage/grants.js";
import { JOURNEY } from "../../mortgage/journey.js";
import { applySeed, firstRun, seedRequests } from "../../mortgage/seed.js";
import { POD_ORIGIN, TestHost } from "./host.js";

async function application() {
  const host = await TestHost.create("2026-10-19");
  await applySeed(
    host.world,
    await seedRequests({ calendar: host.calendar, podOrigin: POD_ORIGIN }),
  );
  await firstRun(host.world);
  async function run(name: string) {
    const beat = JOURNEY.find((entry) => entry.name === name);
    if (!beat) throw new Error(name);
    host.day = beat.day;
    host.step = beat.step;
    await beat.run(host.world);
  }
  for (const name of [
    "share-employment",
    "share-assets",
    "share-credit-summary",
    "approve-application-access",
    "submit-application",
  ])
    await run(name);
  async function blocked(name: string, reason: RegExp) {
    const at = host.events.length;
    await expect(run(name)).rejects.toThrow(reason);
    // No service orders, refresh requests, disclosures or decisions as a side effect.
    expect(
      host.events.slice(at).filter((event) => !["HEAD", "GET"].includes(event.method)),
    ).toEqual([]);
  }
  return { blocked, run, host };
}

test("Juniper pauses paid service orders when Alex withdraws in another tab", async () => {
  const { blocked, run } = await application();
  for (const action of [
    "pull-credit-and-run-aus",
    "deliver-loan-estimate",
    "intend-to-proceed",
    "revoke-juniper",
  ])
    await run(action);
  await blocked("order-services", /on hold.*Alex/i);
}, 60_000);

test("Juniper cannot promise Alex an appraisal copy after access ends", async () => {
  const { blocked, run } = await application();
  for (const action of [
    "pull-credit-and-run-aus",
    "deliver-loan-estimate",
    "intend-to-proceed",
    "order-services",
    "revoke-juniper",
  ])
    await run(action);
  await blocked("submit-appraisal", /appraisal.*hold.*Alex/i);
}, 60_000);

test("ordering waits for both the findings and recorded intent, even off the guided path", async () => {
  const { blocked, run } = await application();
  await run("deliver-loan-estimate");
  await run("intend-to-proceed");
  await blocked("order-services", /underwriting findings/i);
}, 60_000);

test("a fresh employment check cannot stand in for other open conditions", async () => {
  const { blocked, run } = await application();
  await run("pull-credit-and-run-aus");
  await run("deliver-loan-estimate");
  await blocked("order-services", /intent to proceed/i);
  await run("intend-to-proceed");
  await run("order-services");
  await blocked("refresh-employment-and-clear", /appraisal/i);
  await run("submit-appraisal");
  await blocked("refresh-employment-and-clear", /title/i);
  await run("issue-title-commitment");
  await blocked("refresh-employment-and-clear", /insurance/i);
  await run("bind-insurance");
  await run("refresh-employment-and-clear");
}, 60_000);

test("an early withdrawal holds the file before contacting payroll again", async () => {
  const { blocked, run } = await application();
  for (const action of [
    "pull-credit-and-run-aus",
    "deliver-loan-estimate",
    "intend-to-proceed",
    "order-services",
    "submit-appraisal",
    "issue-title-commitment",
    "bind-insurance",
    "revoke-juniper",
  ])
    await run(action);
  await blocked("refresh-employment-and-clear", /employment.*permission/i);
}, 60_000);

test("a separate payroll withdrawal holds the file before a refresh request", async () => {
  const { blocked, run, host } = await application();
  for (const action of [
    "pull-credit-and-run-aus",
    "deliver-loan-estimate",
    "intend-to-proceed",
    "order-services",
    "submit-appraisal",
    "issue-title-commitment",
    "bind-insurance",
  ])
    await run(action);
  await revokeGrant(host.world, "G1");
  await blocked("refresh-employment-and-clear", /employment.*hold.*permission/i);
}, 60_000);

test("a title commitment alone cannot authorize signing or public recording", async () => {
  const { blocked, run } = await application();
  for (const action of [
    "pull-credit-and-run-aus",
    "deliver-loan-estimate",
    "intend-to-proceed",
    "order-services",
    "issue-title-commitment",
  ])
    await run(action);
  await blocked("sign-at-closing", /clear to close/i);
  await run("submit-appraisal");
  await run("bind-insurance");
  await run("refresh-employment-and-clear");
  await blocked("sign-at-closing", /Closing Disclosure/i);
  await run("deliver-closing-disclosure");
  await blocked("sign-at-closing", /receipt/i);
  await run("acknowledge-closing-disclosure");
  await blocked("record-with-county", /signing|settlement/i);
  await run("sign-at-closing");
  await run("record-with-county");
}, 60_000);

test("no unsigned transfer to the public register even on a stale county tab", async () => {
  const { blocked } = await application();
  await blocked("record-with-county", /signing|settlement/i);
}, 60_000);
