// AUTHORED-BY Claude Opus 5.6
/**
 * The shared day can be left over from a later step. The first records used to take their date
 * from it, and Juniper then refused the application because they were not valid yet.
 */
import { expect, test } from "vitest";
import { JOURNEY } from "../../mortgage/journey.js";
import { applySeed, firstRun, seedRequests } from "../../mortgage/seed.js";
import { POD_ORIGIN, TestHost } from "./host.js";

test("records signed for the first time carry the step's day, not a later one left over", async () => {
  const host = await TestHost.create("2026-10-19");
  const { calendar } = host;
  await applySeed(host.world, await seedRequests({ calendar, podOrigin: POD_ORIGIN }));
  await firstRun(host.world);
  for (const name of [
    "share-employment",
    "share-assets",
    "share-credit-summary",
    "approve-application-access",
    "submit-application",
  ]) {
    const beat = JOURNEY.find((entry) => entry.name === name);
    if (beat === undefined) throw new Error(name);
    host.day = beat.day;
    const run = beat.run({ ...host.world, currentDay: async () => 72 });
    await expect(run, name).resolves.not.toThrow();
  }
}, 60_000);
