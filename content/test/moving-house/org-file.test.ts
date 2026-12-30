// AUTHORED-BY Claude Opus 5.6
/** What each organisation's page shows, from the records in its own pod at each stage. */
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { DAY } from "../../moving-house/facts.js";
import { readFile } from "../../moving-house/holders.js";
import {
  approveWhoShouldKnow,
  correctUnit,
  holderLooks,
  openAddress,
  revokeBank,
  saveNewAddress,
} from "../../moving-house/journey.js";
import {
  describeFile,
  type FileHolder,
  type OrgFile,
  openFile,
} from "../../moving-house/org-file.js";
import { createHarness, DAY_ONE, type Harness } from "./harness.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
  await openAddress(h.world());
}, 180_000);
afterAll(() => h?.stop());

test("the departing insurer and county leave a freshly reset log empty", async () => {
  const fresh = await createHarness();
  try {
    vi.stubGlobal("location", new URL(fresh.world().podOrigin));
    fresh.day = 1;
    for (const holder of ["insurer", "county"] as const) {
      const view = await openFile(
        {
          note: () => undefined,
          podFetch: fresh.world().fetchAs(holder),
          ready: async () => ({ dayOne: DAY_ONE }),
          setDay: async (day) => {
            fresh.day = day;
          },
        },
        holder,
      );
      expect.soft(view).toEqual({ refused: false });
    }
    expect.soft(fresh.day).toBe(1);
    expect(
      fresh.log.filter(
        (entry) =>
          entry.source === "pod" && entry.pod === "alex" && entry.path === "/profile/address",
      ),
    ).toHaveLength(0);
  } finally {
    vi.unstubAllGlobals();
    fresh.stop();
  }
}, 60_000);

async function shown(holder: FileHolder): Promise<OrgFile> {
  const file = await readFile(h.world(), holder);
  if (file === undefined) throw new Error(`${holder} has no file`);
  return describeFile(holder, file);
}
const row = (file: OrgFile, label: RegExp) => file.rows.find((r) => label.test(r.label));

test("before the move every organisation has the old address, from its own form", async () => {
  const servicer = await shown("servicer");
  expect(servicer.now[0]).toBe("208 Fenwick Street, Apt 3");
  expect(servicer.was).toBeUndefined();
  expect(servicer.read).toBe(false);
  expect(servicer.how).toBe("Loan application");
  expect(servicer.check?.ok).toBe(false);
});

test("after the change: old value, new value, when, and what follows", async () => {
  await saveNewAddress(h.world());
  await approveWhoShouldKnow(h.world());
  await h.runner.idle();
  await holderLooks(h.world(), "county");
  await holderLooks(h.world(), "insurer");
  const county = await shown("county");
  expect(county.was?.[0]).toBe("208 Fenwick Street, Apt 3");
  expect(county.now[0]).toBe("14 Larch Lane, Apt 3");
  expect(row(county, /\$2,250/)).toMatchObject({
    // The bill goes to the parcel's address, as the check on the same page says.
    now: "14 Larch Lane",
    was: "208 Fenwick Street, Apt 3",
  });
  // The parcel is a house: the county's own record catches the stray unit.
  expect(county.check).toMatchObject({ ok: false, title: "Check the unit: Apt 3" });
  const insurer = await shown("insurer");
  expect(row(insurer, /Premium/)).toEqual({
    label: "Premium",
    now: "$1,148 a year",
    was: "$1,148 a year",
  });
  expect(row(await shown("payroll"), /W-2/)?.was).toBe("208 Fenwick Street, Apt 3");
  const bank = await shown("bank");
  expect(bank.history).toHaveLength(2);
  // Alex is signed in on the bank's page; the county's is its clerk's.
  expect(bank.history[0]?.how).toBe("Read from your data vault");
  expect(county.history[0]?.how).toBe("Read from Alex's data vault");
}, 60_000);

test("after the correction the county's check clears, and Alder's record is out of date", async () => {
  await revokeBank(h.world());
  h.day = DAY.correction;
  await correctUnit(h.world());
  await h.runner.idle();
  expect((await shown("county")).check?.ok).toBe(true);
  expect((await shown("servicer")).check?.ok).toBe(true);
  const bank = await shown("bank");
  expect(bank.now[0]).toBe("14 Larch Lane, Apt 3");
  expect(bank.staleSince).toMatch(/11:05/);
  expect(row(bank, /Statements/)?.now).toMatch(/Held/);
}, 60_000);
