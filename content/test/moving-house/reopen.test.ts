// AUTHORED-BY GPT-6.3 Astra
import { afterEach, expect, test } from "vitest";
import { podUrl, type World } from "../../mortgage/world.js";
import {
  addressUrl,
  codeOf,
  HOLDERS,
  holderGrants,
  RECEIPT_PATH,
} from "../../moving-house/grants.js";
import { fromVault, readCopy } from "../../moving-house/holders.js";
import {
  approveWhoShouldKnow,
  openAddress,
  productIsCurrent,
  saveNewAddress,
  withdrawAddressGrant,
} from "../../moving-house/journey.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;
afterEach(() => h?.stop());

/** Stop the page just before a write. Every other request goes to the real pod. */
function closeBefore(world: World, path: string): World {
  return {
    ...world,
    fetchAs: (owner) => async (input, init) => {
      const request = new Request(input, init);
      if (
        request.method !== "GET" &&
        request.method !== "HEAD" &&
        new URL(request.url).pathname === `/pods/${path}`
      )
        throw new Error("page closed");
      return world.fetchAs(owner)(input, init);
    },
  };
}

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
