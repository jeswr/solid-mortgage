// AUTHORED-BY GPT-6.3 Astra
import { expect, test } from "vitest";
import { DAY, NEW_ADDRESS, NEW_ADDRESS_AS_SAVED } from "../../moving-house/facts.js";
import { correctUnit, openAddress, saveNewAddress } from "../../moving-house/journey.js";
import { STEPS } from "../../moving-house/steps.js";
import { playStep } from "../../steps.js";
import { createHarness } from "./harness.js";

test("an address saved without a unit stays as originally recorded", async () => {
  const h = await createHarness();
  try {
    const moved = h.world(DAY.moved);
    await STEPS.prepare(moved);
    await saveNewAddress(moved, NEW_ADDRESS);
    const saved = (await openAddress(moved)).record;
    h.day = DAY.correction;
    const later = h.world();
    const before = h.log.length;
    await playStep(STEPS, "correction", later, "guide");
    await correctUnit(later);
    expect((await openAddress(later)).record.modified).toEqual(saved.modified);
    expect(
      h.log
        .slice(before)
        .filter((e) => e.source === "pod" && e.kind === "write" && e.path === "/profile/address"),
    ).toHaveLength(0);
  } finally {
    h.stop();
  }
}, 60_000);

test("a ZIP error is actionable and removing the unit preserves the ZIP+4", async () => {
  const h = await createHarness();
  try {
    const world = h.world(DAY.moved);
    await openAddress(world);
    const zip = NEW_ADDRESS.postalCode;
    await expect
      .soft(saveNewAddress(world, { ...NEW_ADDRESS, postalCode: `${zip}XYZ` }))
      .rejects.toThrow(/ZIP code/);
    const address = { ...NEW_ADDRESS_AS_SAVED, postalCode: `${zip}-1234` };
    await saveNewAddress(world, address);
    expect((await openAddress(world)).record.address).toEqual(address);
    const later = h.world(DAY.correction);
    await correctUnit(later);
    expect((await openAddress(later)).record.address).toEqual({
      ...NEW_ADDRESS,
      postalCode: address.postalCode,
    });
  } finally {
    h.stop();
  }
}, 60_000);
