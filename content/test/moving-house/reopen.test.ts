// AUTHORED-BY GPT-6.3 Astra
// AUTHORED-BY Codex GPT-6
import { afterEach, expect, test } from "vitest";
import { podUrl, type World } from "../../mortgage/world.js";
import { DAY, NEW_ADDRESS } from "../../moving-house/facts.js";
import {
  addressUrl,
  codeOf,
  HOLDERS,
  holderGrants,
  RECEIPT_PATH,
} from "../../moving-house/grants.js";
import { fromVault, readCopy, readFile, takeChange } from "../../moving-house/holders.js";
import {
  approveWhoShouldKnow,
  correctUnit,
  currentAddress,
  holderLooks,
  openAddress,
  productIsCurrent,
  saveNewAddress,
  stateLooks,
  withdrawAddressGrant,
} from "../../moving-house/journey.js";
import { closeBefore } from "../close-before.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;
afterEach(() => h?.stop());

async function moved() {
  h = await createHarness();
  const world = h.world();
  await openAddress(world);
  await saveNewAddress(world);
  return world;
}

async function checkReaders(world: World, expected: readonly string[]) {
  const { product } = await openAddress(world);
  const records = await holderGrants(world);
  for (const holder of HOLDERS) {
    const allowed = expected.includes(holder);
    const record = records.find(({ code }) => code === codeOf(holder));
    expect(record?.state === "active", holder).toBe(allowed);
    expect(product.policies.has(record?.policy ?? ""), holder).toBe(allowed);
    expect((await world.fetchAs(holder)(addressUrl(world))).status, holder).toBe(
      allowed ? 200 : 403,
    );
  }
  const deed = await world.fetchAs("state")(podUrl(world, "alex", RECEIPT_PATH));
  expect(deed.status).toBe(expected.includes("state") ? 200 : 403);
  expect(await productIsCurrent(world)).toBe(true);
}

test.each([
  ["alex/policies/h4", ["state", "county", "bank"]],
  ["alex/profile/address.acl", HOLDERS],
  ["bank/inbox/", HOLDERS],
  ["alex/profile/address.dprod", HOLDERS],
] as const)(
  "reopening after approval stopped at %s finishes only recorded choices",
  async (path, readers) => {
    const world = await moved();
    await expect(approveWhoShouldKnow(closeBefore(world, path))).rejects.toThrow("page closed");
    await h.runner.idle();
    await checkReaders(world, readers);
    await h.runner.idle();
    expect(fromVault(await readCopy(world, "bank"))).toBe(true);
    const writes = () => h.log.filter((e) => e.source === "pod" && e.kind === "write").length;
    const before = writes();
    await openAddress(world);
    expect(writes()).toBe(before);
  },
  60_000,
);

test.each([
  ["alex/consents/h3-withdrawn", "bank"],
  ["alex/mortgage/closing/recording-receipt.acl", "state"],
  ["alex/profile/address.dprod", "payroll"],
] as const)(
  "reopening after withdrawal stopped at %s never restores the old access",
  async (path, holder) => {
    const world = await moved();
    await approveWhoShouldKnow(world);
    await h.runner.idle();
    await expect(withdrawAddressGrant(closeBefore(world, path), holder)).rejects.toThrow(
      "page closed",
    );
    await checkReaders(
      world,
      HOLDERS.filter((h) => h !== holder),
    );
  },
  60_000,
);

test("first sharing after a correction dates each first visit after approval", async () => {
  // The organisations' pages open on the original moving day, even after a correction.
  const page = await moved();
  h.day = DAY.correction;
  const later = h.world();
  await correctUnit(later);
  await h.runner.idle();
  const readers = ["state", "county", "insurer"] as const;
  await approveWhoShouldKnow(later, readers);
  await h.runner.idle();
  const { record } = await openAddress(later);
  const grants = await holderGrants(later);
  for (const holder of readers) {
    expect(fromVault(await readCopy(later, holder))).toBe(false);
    const grant = grants.find(({ code }) => code === codeOf(holder));
    if (!grant) throw new Error(`Missing approval for ${holder}`);
    const issued = grant.agreement.issued.getTime();
    expect(issued).toBeGreaterThan(record.modified.getTime());
    const copy = holder === "state" ? await stateLooks(page) : await holderLooks(page, holder);
    expect(copy?.address).toEqual(NEW_ADDRESS);
    expect.soft(copy?.generatedAt?.getTime(), holder).toBeGreaterThan(issued);
  }
}, 60_000);

test("a first visit before the change notice is processed follows the correction", async () => {
  const world = await moved();
  await approveWhoShouldKnow(world, ["county"]);
  await h.runner.idle();
  h.runner.stop();
  h.day = DAY.correction;
  const later = h.world();
  await correctUnit(later);
  const corrected = await currentAddress(later);
  const copy = await holderLooks(later, "county");
  expect(copy?.address).toEqual(NEW_ADDRESS);
  expect(copy?.generatedAt?.getTime()).toBeGreaterThan(corrected.modified.getTime());
}, 60_000);

test("a first visit without approval still reports the vault's refusal", async () => {
  const world = await moved();
  await expect(stateLooks(world)).rejects.toMatchObject({ status: 403, url: addressUrl(world) });
  expect(fromVault(await readCopy(world, "state"))).toBe(false);
}, 60_000);

test("a first approval notice cannot stand in for a later one after a refused change", async () => {
  const world = await moved();
  await approveWhoShouldKnow(world, ["bank"]);
  await h.runner.idle();
  await withdrawAddressGrant(world, "bank");
  h.day = DAY.correction;
  const later = h.world();
  await correctUnit(later);
  await h.runner.idle();
  expect((await readCopy(later, "bank"))?.invalidatedAt).toBeDefined();
  await expect(approveWhoShouldKnow(closeBefore(later, "bank/inbox/"), ["bank"])).rejects.toThrow(
    "page closed",
  );
  await openAddress(later);
  await h.runner.idle();
  const copy = await readCopy(later, "bank");
  expect(copy?.address).toEqual(NEW_ADDRESS);
  expect(copy?.invalidatedAt).toBeUndefined();
}, 60_000);

test("reopening a correction finishes only the interrupted recipients and preserves a refusal", async () => {
  const world = await moved();
  await approveWhoShouldKnow(world, ["bank", "payroll", "servicer"]);
  await h.runner.idle();
  await withdrawAddressGrant(world, "bank");
  h.day = DAY.correction;
  const later = h.world();
  h.runner.stop();
  await correctUnit(later);
  await takeChange(later, "payroll");
  const before = h.log.length;
  await openAddress(later);
  await openAddress(later);
  expect.soft((await readCopy(later, "bank"))?.invalidatedAt).toBeDefined();
  expect.soft((await readCopy(later, "servicer"))?.address).toEqual(NEW_ADDRESS);
  const reads = h.log
    .slice(before)
    .flatMap((entry) =>
      entry.source === "pod" &&
      entry.pod === "alex" &&
      entry.path === "/profile/address" &&
      entry.actor.org !== "alex"
        ? [[entry.actor.org, entry.status]]
        : [],
    );
  expect(reads).toEqual([
    ["bank", 403],
    ["servicer", 200],
  ]);
}, 60_000);

test("a second tab saving the same correction does not notify everyone twice", async () => {
  await moved();
  h.day = DAY.correction;
  const later = h.world();
  await correctUnit(later);
  const before = h.log.length;
  await correctUnit(later);
  expect(
    h.log
      .slice(before)
      .filter(
        (entry) =>
          entry.source === "pod" && entry.path === "/profile/address" && entry.kind === "write",
      ),
  ).toHaveLength(0);
}, 60_000);

test("a refusal before the first visit does not redate the original form or its archive", async () => {
  const world = await moved();
  const original = (await readFile(world, "county"))?.history[0];
  await approveWhoShouldKnow(world, ["county"]);
  await h.runner.idle();
  await withdrawAddressGrant(world, "county");
  h.day = DAY.correction;
  const later = h.world();
  await correctUnit(later);
  await h.runner.idle();
  const stale = await readFile(later, "county");
  expect(stale?.current.invalidatedAt).toBeDefined();
  expect.soft(stale?.history[0]).toEqual(original);
  await approveWhoShouldKnow(later, ["county"]);
  await h.runner.idle();
  const file = await readFile(later, "county");
  expect(file?.current.address).toEqual(NEW_ADDRESS);
  expect(file?.history[0]).toEqual(original);
}, 60_000);
