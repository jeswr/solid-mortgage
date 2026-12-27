// AUTHORED-BY GPT-6.3 Astra
/** The file, not the page a visitor opens, determines whether the desk may act. */
import { expect, test } from "vitest";
import { revokeGrant } from "../../mortgage/grants.js";
import { acknowledgeClosingDisclosure, intendToProceed, JOURNEY } from "../../mortgage/journey.js";
import { applySeed, firstRun, seedRequests } from "../../mortgage/seed.js";
import { playBeat } from "../../mortgage/steps.js";
import type { World } from "../../mortgage/world.js";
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

async function orderedFile() {
  const { host, run } = await application();
  for (const action of [
    "pull-credit-and-run-aus",
    "deliver-loan-estimate",
    "intend-to-proceed",
    "order-services",
  ])
    await run(action);

  return { host, run };
}

async function interruptFiling(host: TestHost, name: string, target: string) {
  const beat = JOURNEY.find((entry) => entry.name === name);
  if (!beat) throw new Error(name);
  host.day = beat.day;
  host.step = beat.step;
  const interrupted: World = {
    ...host.world,
    fetchAs: (owner) => {
      const fetcher = host.world.fetchAs(owner);
      return (async (input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "PUT" && String(input).endsWith(`/loans/JHL-1001/${target}`))
          throw new Error("reload");
        return fetcher(input, init);
      }) as typeof fetch;
    },
  };
  await expect(playBeat(beat, interrupted)).rejects.toThrow("reload");
  return beat;
}

test("a withdrawal during a reload holds a signed but undelivered report", async () => {
  const { host, run } = await orderedFile();
  const beat = await interruptFiling(host, "submit-appraisal", "records/appraisal");
  await run("revoke-juniper");
  host.day = beat.day;
  host.step = beat.step;
  const start = host.events.length;
  await expect(playBeat(beat, host.world)).rejects.toThrow(/appraisal.*hold.*Alex/i);
  expect(host.events.slice(start).filter((event) => event.kind === "write")).toEqual([]);
}, 60_000);

test("a reload after issuance finishes the handoff without signing or sending twice", async () => {
  const { host } = await orderedFile();
  const duplicateWrites: string[] = [];
  for (const [name, target] of [
    ["submit-appraisal", "records/appraisal"],
    ["issue-title-commitment", "orders/title"],
    ["bind-insurance", "pointers/evidence-of-insurance"],
  ] as const) {
    const beat = await interruptFiling(host, name, target);
    const start = host.events.length;
    await playBeat(beat, host.world);
    const writes = host.events.slice(start).filter((event) => event.kind === "write");
    expect(writes.some((event) => event.path.endsWith(target))).toBe(true);
    for (const event of writes) {
      if (event.path.startsWith("/issued/") || event.method === "POST")
        duplicateWrites.push(`${event.pod}${event.path}`);
    }
  }
  expect(duplicateWrites).toEqual([]);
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

async function readyToSign(receive = true) {
  const file = await application();
  for (const name of [
    "pull-credit-and-run-aus",
    "deliver-loan-estimate",
    "intend-to-proceed",
    "order-services",
    "submit-appraisal",
    "issue-title-commitment",
    "bind-insurance",
    "refresh-employment-and-clear",
    "deliver-closing-disclosure",
  ])
    await file.run(name);
  if (receive) await file.run("acknowledge-closing-disclosure");
  return file;
}
test.each(["G4", "G6"] as const)(
  "no instructions, signatures or payment with %s withdrawn after disclosure",
  async (code) => {
    const { host, blocked } = await readyToSign();
    await revokeGrant(host.world, code);
    await blocked("sign-at-closing", /closing.*(permission|access)/i);
    await blocked("record-with-county", /signing|settlement/i);
  },
  60_000,
);

test("a missing escrow statement for Alex blocks recording even if the lender filed its copy", async () => {
  const { host, blocked, run } = await readyToSign();
  const beat = JOURNEY.find((item) => item.name === "sign-at-closing");
  if (!beat) throw new Error("sign-at-closing");
  host.day = beat.day;
  host.step = beat.step;
  await expect(
    playBeat(beat, {
      ...host.world,
      fetchAs: (owner) => {
        const fetcher = host.world.fetchAs(owner);
        return (input, init) => {
          if (
            init?.method === "PUT" &&
            String(input).endsWith("/alex/mortgage/juniper/initial-escrow-statement")
          )
            throw new Error("reload");
          return fetcher(input, init);
        };
      },
    }),
  ).rejects.toThrow("reload");
  await blocked("record-with-county", /signing|settlement/i);
  host.day = beat.day;
  host.step = beat.step;
  const before = host.events.length;
  await playBeat(beat, host.world);
  expect(
    host.events
      .slice(before)
      .filter((event) => event.kind === "write" && event.path.endsWith("settlement-statement")),
  ).toEqual([]);
  await run("record-with-county");
}, 60_000);

test("a repeated confirmation on a later day never changes the original intent or receipt", async () => {
  const { host } = await readyToSign();
  host.day++;
  const before = host.events.length;
  await intendToProceed(host.world);
  await acknowledgeClosingDisclosure(host.world);
  expect(host.events.slice(before).filter((e) => e.kind === "write" && e.status < 300)).toEqual([]);
}, 60_000);

test("a lender-only confirmation cannot release a closing and is preserved on retry", async () => {
  const { host, blocked, run } = await readyToSign(false);
  const beat = JOURNEY.find((item) => item.name === "acknowledge-closing-disclosure");
  if (!beat) throw new Error("acknowledge-closing-disclosure");
  host.day = beat.day;
  host.step = beat.step;
  await expect(
    playBeat(beat, {
      ...host.world,
      fetchAs: (owner) => {
        const fetcher = host.world.fetchAs(owner);
        return (input, init) => {
          if (
            init?.method === "PUT" &&
            String(input).endsWith("/alex/mortgage/juniper/closing-disclosure")
          )
            throw new Error("reload");
          return fetcher(input, init);
        };
      },
    }),
  ).rejects.toThrow("reload");
  await blocked("sign-at-closing", /receipt|disclosure/i);
  const before = host.events.length;
  host.day = beat.day;
  host.step = beat.step;
  await playBeat(beat, host.world);
  expect(
    host.events
      .slice(before)
      .filter(
        (e) =>
          e.kind === "write" &&
          e.status < 300 &&
          e.pod === "lender" &&
          e.path.endsWith("/closing-disclosure"),
      ),
  ).toEqual([]);
  await run("sign-at-closing");
}, 60_000);
