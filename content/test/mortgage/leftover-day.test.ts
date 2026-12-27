// AUTHORED-BY Claude Opus 5.6
/**
 * The shared day can be left over from a later step. The first records used to take their date
 * from it, and Juniper then refused the application because they were not valid yet.
 */
import { expect, test } from "vitest";
import { CREDENTIALS, JOURNEY } from "../../mortgage/journey.js";
import { applySeed, firstRun, seedRequests } from "../../mortgage/seed.js";
import { podUrl } from "../../mortgage/world.js";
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

test("a first share cut off and pressed again keeps the step's day", async () => {
  const host = await TestHost.create("2026-10-19");
  const { calendar } = host;
  await applySeed(host.world, await seedRequests({ calendar, podOrigin: POD_ORIGIN }));
  await firstRun(host.world);
  let shared = 72;
  for (const [name, credential] of [
    ["share-employment", "employment-income"],
    ["share-assets", "assets"],
  ] as const) {
    shared = 72;
    const beat = JOURNEY.find((entry) => entry.name === name);
    if (beat === undefined) throw new Error(name);
    host.day = beat.day;
    const url = podUrl(host.world, "alex", CREDENTIALS[credential].path);
    const clock = {
      currentDay: async () => shared,
      setCurrentDay: async (day: number) => {
        shared = day;
      },
    };
    const closed: typeof host.world.fetchAs = (owner) => async (input, init) => {
      if (init?.method === "PUT" && String(input) === url) throw new Error("the page closed");
      return host.world.fetchAs(owner)(input, init);
    };
    await expect(beat.run({ ...host.world, ...clock, fetchAs: closed })).rejects.toThrow(
      "the page closed",
    );
    await beat.run({ ...host.world, ...clock });
    const body = await (await host.fetchAs("alex")(url)).text();
    const from = /validFrom"?\s*:?\s*"([^"]+)"/.exec(body)?.[1] ?? body;
    expect(from.slice(0, 10), name).toBe(calendar.date(beat.day));
  }
}, 60_000);
