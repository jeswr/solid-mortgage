// AUTHORED-BY Claude Opus 5.6
/**
 * "Do them for me" over what is already there. It used to run a step's beats whatever had happened:
 * a second run was refused, or sent every message twice. A visitor got there by reloading between a
 * step's last write and its save, or by doing a step outside the tour.
 */
import { afterAll, beforeAll, expect, test } from "vitest";
import { memoryStorage, type PodHost } from "../../../packages/pod-runtime/dist/node.js";
import { memoryKeyStore } from "../../mortgage/browser.js";
import { SKIPPED_IN_CATCH_UP } from "../../mortgage/catch-up.js";
import { DAY } from "../../mortgage/facts.js";
import { membersOf } from "../../mortgage/grants.js";
import { orderCreditReport, requestApplicationAccess } from "../../mortgage/journey.js";
import { STEPS } from "../../mortgage/steps.js";
import { TOUR } from "../../mortgage/tour.js";
import { podUrl } from "../../mortgage/world.js";
import { playStep } from "../../steps.js";
import { createHarness, type Harness } from "./harness.js";

const ids = Object.keys(STEPS.steps);
const writes: string[] = [];
let harness: Harness;

/** `host`, with every request that is not a read put in `writes`. */
const counted = (host: PodHost): PodHost => ({
  ...host,
  fetchAs: (identity, extra) => {
    const real = host.fetchAs(identity, extra);
    return (async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      if (method !== "GET" && method !== "HEAD") writes.push(`${method} ${input}`);
      return real(input, init);
    }) as typeof fetch;
  },
});

async function play(id: string): Promise<string[]> {
  writes.length = 0;
  harness.day = STEPS.steps[id]?.day ?? harness.day;
  await playStep(STEPS, id, harness.world());
  await harness.runner.idle();
  return [...writes];
}

const inbox = async (owner: "alex" | "bureau", slug: string) =>
  (
    await membersOf(harness.world().fetchAs(owner), podUrl(harness.world(), owner, "inbox/"))
  ).filter((url) => url.includes(`/inbox/${slug}-`));

beforeAll(async () => {
  harness = await createHarness({
    keys: memoryKeyStore(),
    storage: memoryStorage(),
    wrap: counted,
  });
}, 60_000);
afterAll(() => harness.runner.stop());

test("the table has every step but the two the runner leaves out", () => {
  expect(ids).toEqual(TOUR.map(({ id }) => id).filter((id) => !SKIPPED_IN_CATCH_UP.has(id)));
});

test("what the visitor did on the pages is taken up, not done again", async () => {
  for (const id of ["payroll-share", "bank-share", "bureau-share"]) await play(id);
  harness.day = DAY.application;
  // Juniper's Start screen has asked, and Alex has not answered yet.
  await requestApplicationAccess(harness.world());
  await play("apply-consent");
  expect(await inbox("alex", "request-g4")).toHaveLength(1);
  await play("apply-submit");
  // The desk has its credit report, and has not sent the file for underwriting.
  await orderCreditReport(harness.world());
  await play("desk-credit-aus");
  expect(await inbox("bureau", "creditreportorder")).toHaveLength(1);
}, 60_000);

test("a step played again changes nothing, at once or at the end of the story", async () => {
  for (const id of ids) {
    await play(id);
    expect(await play(id), `${id}, straight away`).toEqual([]);
  }
  for (const id of ids) expect(await play(id), `${id}, at the end`).toEqual([]);
  expect(harness.errors).toEqual([]);
}, 120_000);
