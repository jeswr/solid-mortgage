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
import { entryOf, lineText, parseCaseLog } from "../../motor-claim/case-log.js";
import { alexUrl, readClaimFile } from "../../motor-claim/claim.js";
import { DAY, INCIDENT, MOTOR_POLICY, PATHS } from "../../motor-claim/facts.js";
import { motorGrant } from "../../motor-claim/grants.js";
import { insurerFileUrl } from "../../motor-claim/insurer.js";
import {
  changeReport,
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

const deskLog = async () => parseCaseLog((await readInsurerCase(h.world()))?.description);
/** The log used to show a report saved at 5:30 PM above an approval that followed it at 3:00 PM. */
const expectInOrder = async () => {
  for (const log of [await deskLog(), parseCaseLog((await readJob(h.world()))?.description)]) {
    const times = log.map((line) => line.at.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
  }
};

beforeAll(async () => {
  h = await createHarness();
  h.day = DAY.incident;
  await STEPS.prepare(h.world());
}, 180_000);

afterAll(() => h?.stop());

describe("the motor claim, from its table", () => {
  // The consent screen promised "its damage report and settlement letter". The access rules let
  // Wrenfield post any new document into the folder, and creating even those two needs that rule.
  test("what the claim grant lets Wrenfield add is new documents, and the folder rule is needed", async () => {
    const other = await createHarness();
    try {
      other.day = DAY.incident;
      await STEPS.prepare(other.world());
      for (const id of ["new-claim", "report"]) await playStep(STEPS, id, other.world());
      const folder = alexUrl(other.world(), PATHS.claim);
      const turtle = { "content-type": "text/turtle" };
      const insurer = other.host.fetchAs("insurer");
      const post = async () =>
        (await insurer(folder, { body: "", headers: turtle, method: "POST" })).status;
      expect(await post()).toBe(201);
      const alex = other.host.fetchAs("alex");
      const rules = await readText(alex, `${folder}.acl`);
      const narrower = rules.replace("acl:Append", "acl:Read");
      expect(narrower).not.toBe(rules);
      await alex(`${folder}.acl`, { body: narrower, headers: turtle, method: "PUT" });
      expect(await post()).toBe(403);
      const report = alexUrl(other.world(), PATHS.damageReport);
      expect((await insurer(report, { body: "", headers: turtle, method: "PUT" })).status).toBe(
        403,
      );
    } finally {
      other.stop();
    }
  }, 60_000);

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
    // Just after the desk's morning, and before what Alex does next that day.
    const savedAt = h.calendar.clock(DAY.desk, "10:27");
    expect(now).toEqual({
      now: "I was in the car.",
      read: INCIDENT.description,
      readAt: h.calendar.clock(DAY.desk, "10:05"),
      savedAt,
      state: "changed",
    });
    // Logged once, however often the desk looks, and once more for each further change.
    await reportNow(h.world());
    const changes = async () => (await deskLog()).filter((line) => line.code === "report-changed");
    expect(await changes()).toHaveLength(1);
    expect((await changes())[0]?.text).toContain("Alex changed the report after we read it.");
    expect((await changes())[0]?.at.getTime()).toBeGreaterThan(savedAt.getTime());
    await changeReport(h.world(), INCIDENT.description);
    expect(await reportNow(h.world())).toEqual({ state: "same" });
    expect((await changes()).map(lineText).at(-1)).toContain("back to what we read");
    await changeReport(h.world(), "I was in the car.");
    expect(await reportNow(h.world())).toMatchObject({ state: "changed" });
    expect(await changes()).toHaveLength(3);
    await expectInOrder();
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
    // Logged once each, whether or not the desk was looking.
    expect((await deskLog()).slice(-2).map((line) => line.code)).toEqual([
      "access-ended",
      "access-restored",
    ]);
    await changeReport(h.world(), "I was sitting in the car.");
    await reportNow(h.world());
    await play("approve-estimate");
    expect(await logged("approved")).toBeDefined();
    await expectInOrder();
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
    await expectInOrder();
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
