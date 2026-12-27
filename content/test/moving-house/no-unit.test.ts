// AUTHORED-BY GPT-6.3 Astra
import { expect, test } from "vitest";
import { DAY, NEW_ADDRESS } from "../../moving-house/facts.js";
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
