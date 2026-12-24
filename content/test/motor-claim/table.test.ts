// AUTHORED-BY Claude Opus 5.6
/**
 * The motor claim played from its catch-up table (`motor-claim/steps.ts`), against the real pod
 * runtime host and wasm, with the turns a visitor can take that the tour does not: Alex changes
 * the report after the desk has read it, and ends Wrenfield's access before the claim is settled.
 */
import { verifyCredential } from "@mortgage/vc-kit";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { digestOf } from "../../mortgage/issuers.js";
import { podUrl, readText } from "../../mortgage/world.js";
import { entryOf, parseCaseLog } from "../../motor-claim/case-log.js";
import { alexUrl, changeReport, readClaimFile } from "../../motor-claim/claim.js";
import { DAY, MOTOR_POLICY, PATHS } from "../../motor-claim/facts.js";
import { motorGrant } from "../../motor-claim/grants.js";
import { insurerFileUrl } from "../../motor-claim/insurer.js";
import {
  closeClaim,
  lookAtEstimate,
  readInsurerCase,
  readJob,
  reportNow,
  shareAgain,
} from "../../motor-claim/journey.js";
import { STEPS } from "../../motor-claim/steps.js";
import { playStep } from "../../steps.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;

const play = async (id: string) => {
  h.day = STEPS.steps[id]?.day as number;
  await playStep(STEPS, id, h.world());
  await h.runner.idle();
  expect(h.errors).toEqual([]);
};
const as = (owner: "alex" | "insurer", path: string, init?: RequestInit) =>
  h.host.fetchAs(owner)(alexUrl(h.world(), path), init);
const logged = async (code: string) =>
  entryOf(parseCaseLog((await readInsurerCase(h.world()))?.description), code);

beforeAll(async () => {
  h = await createHarness();
  h.day = DAY.incident;
  await STEPS.prepare(h.world());
}, 180_000);

afterAll(() => h?.stop());

describe("the motor claim, from its table", () => {
  // The policy's signature used to be dated the morning of the loss.
  test("the auto policy is signed for the policy's own dates", async () => {
    const body = await readText(h.host.fetchAs("alex"), alexUrl(h.world(), PATHS.policy));
    const { credential, verified } = await verifyCredential(body, {
      expectShape: "motor-policy-credential",
      now: h.calendar.clock(DAY.incident, "12:00"),
      statusFetch: h.host.fetchAs("lender"),
      trustedIssuers: [`${podUrl(h.world(), "insurer", "profile/card")}#me`],
      webIdFetch: h.host.fetchAs("lender"),
    });
    expect(verified).toBe(true);
    expect(String(credential?.validFrom).slice(0, 10)).toBe(h.calendar.date(MOTOR_POLICY.startDay));
  });

  test("the desk assesses the claim", async () => {
    for (const id of ["new-claim", "report", "claims-desk"]) await play(id);
    expect(await reportNow(h.world())).toEqual({ state: "same" });
    const read = await readText(h.host.fetchAs("insurer"), alexUrl(h.world(), PATHS.incident));
    expect((await logged("report-read"))?.text).toContain(digestOf(read));
  }, 120_000);

  // Wrenfield used to hold Write on the whole claim folder, so it could rewrite the statement.
  test("Wrenfield adds its own documents, and cannot change Alex's report", async () => {
    const before = await (await as("alex", PATHS.incident)).text();
    const turtle = { "content-type": "text/turtle" };
    for (const path of [PATHS.incident, PATHS.otherParty, `${PATHS.photos}rear-bumper.svg`]) {
      for (const init of [
        { body: "", headers: turtle, method: "PUT" },
        { method: "DELETE" },
        {
          body: '@prefix solid: <http://www.w3.org/ns/solid/terms#>. _:p a solid:InsertDeletePatch; solid:inserts { <#x> <http://purl.org/dc/terms/title> "changed" }.',
          headers: { "content-type": "text/n3" },
          method: "PATCH",
        },
      ])
        expect((await as("insurer", path, init)).status, `${init.method} ${path}`).toBe(403);
    }
    expect(await (await as("alex", PATHS.incident)).text()).toBe(before);
    expect((await readClaimFile(h.world())).damageReport).toBeDefined();
  }, 60_000);

  test("Alex changes the report afterwards: the desk sees that, and keeps the version it read", async () => {
    const asRead = await (await as("alex", PATHS.incident)).text();
    await changeReport(h.world(), "I was in the car.");
    const now = await reportNow(h.world());
    expect(now).toEqual({
      readAt: h.calendar.clock(DAY.desk, "10:05"),
      savedAt: h.calendar.clock(DAY.desk, "17:30"),
      state: "changed",
    });
    const copy = insurerFileUrl(h.world(), PATHS.incident);
    expect(await readText(h.host.fetchAs("insurer"), copy)).toBe(asRead);
  }, 60_000);

  test("Alex ends the access before the estimate is approved, and gives it again", async () => {
    for (const id of ["repairer-consent", "job-card"]) await play(id);
    await closeClaim(h.world());
    expect(await reportNow(h.world())).toEqual({ state: "ended" });
    await expect(lookAtEstimate(h.world(), false)).rejects.toMatchObject({ status: 403 });
    await shareAgain(h.world());
    expect((await motorGrant(h.world(), "C1"))?.state).toBe("active");
    await play("approve-estimate");
    expect(await logged("approved")).toBeDefined();
  }, 120_000);

  test("the invoice arrives while the access is ended: nothing is paid until Alex shares again", async () => {
    await closeClaim(h.world());
    await play("complete");
    expect((await readJob(h.world()))?.completed).toBe(true);
    expect((await motorGrant(h.world(), "C2"))?.state).toBe("expired");
    expect(await logged("paid")).toBeUndefined();
    expect((await readJob(h.world()))?.description).toContain("[unpaid]");
    expect((await readClaimFile(h.world())).settlement).toBeUndefined();
    await shareAgain(h.world());
    expect(await logged("paid")).toBeDefined();
    expect((await readJob(h.world()))?.description).toContain("[paid]");
    expect((await readClaimFile(h.world())).settlement?.description).toContain("Pellmore");
    // Paid on the version the desk assessed, whatever the report says by then.
    const copy = insurerFileUrl(h.world(), PATHS.incident);
    expect(await readText(h.host.fetchAs("insurer"), copy)).not.toContain("I was in the car.");
    expect(await reportNow(h.world())).toBeUndefined();
  }, 120_000);

  test("after the whole story, playing it again changes nothing", async () => {
    await play("refused");
    h.day = DAY.close;
    await closeClaim(h.world());
    const from = h.log.length;
    for (const id of Object.keys(STEPS.steps)) await play(id);
    const changes = h.log
      .slice(from)
      .filter((e) => e.source === "pod" && !["read", "denied"].includes(e.kind));
    expect(changes).toEqual([]);
    expect((await motorGrant(h.world(), "C1"))?.state).toBe("revoked");
  }, 120_000);
});
