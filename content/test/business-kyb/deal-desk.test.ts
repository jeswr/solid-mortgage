// AUTHORED-BY Claude Opus 5.6
/**
 * Brackenridge's deal page reads its file again whenever Northwind's vault changes, so two of its
 * readings can overlap (always so while the step card does the earlier steps on that very page).
 * The page used to say "No one new at 25% or more. The offer stands." above a table that showed
 * Dana Reyes going from 12% to 30%: one reading compared the new record with itself, because the
 * other had just filed it.
 */
import { beforeEach, describe, expect, test } from "vitest";
import { ENDED_PATH, readDealFile, readEnded } from "../../business-kyb/banks.js";
import { DAY, HOLDER, PATHS } from "../../business-kyb/facts.js";
import { pendingRequest } from "../../business-kyb/grants.js";
import {
  approveCredit,
  dealPage,
  endAccess,
  grantRows,
  recordSale,
  requestsWaiting,
} from "../../business-kyb/journey.js";
import { STEPS } from "../../business-kyb/steps.js";
import { podUrl, type World } from "../../mortgage/world.js";
import { playStep } from "../../steps.js";
import { createHarness, type Harness } from "./harness.js";

let harness: Harness;

const BEFORE_SALE = [
  "org-identity",
  "officer",
  "ownership",
  "onboarding-consent",
  "due-diligence",
  "disclosed-grant",
];

async function play(ids: readonly string[]): Promise<void> {
  for (const id of ids) {
    harness.day = STEPS.steps[id]?.day ?? harness.day;
    await STEPS.prepare(harness.world());
    await playStep(STEPS, id, harness.world());
  }
}

const reading = () => dealPage(harness.world(DAY.sale));

test.each([503, 408, 429, "offline"] as const)(
  "a lender outage (%s) leaves both grants visible and the refusal to be recorded on retry",
  {
    timeout: 60_000,
  },
  async (failure) => {
    harness = await createHarness();
    await play(BEFORE_SALE);
    const world = harness.world();
    const url = podUrl(world, HOLDER, PATHS.ownership);
    const unavailable = (method: string, resource: string, fault: number | "offline"): World => ({
      ...world,
      fetchAs: (owner) => async (input, init) => {
        const request = new Request(input, init);
        if (owner === "business-lender" && request.method === method && request.url === resource) {
          if (fault === "offline") throw new TypeError("Failed to fetch");
          return new Response(null, { status: fault });
        }
        return world.fetchAs(owner)(input, init);
      },
    });
    const outage = unavailable("GET", url, failure);
    const error = (resource: string, method: string) =>
      failure === "offline"
        ? { message: "Failed to fetch" }
        : { status: failure, url: resource, method };
    await expect(endAccess(outage)).rejects.toMatchObject(error(url, "GET"));
    const rows = await grantRows(outage);
    expect(rows.find(({ code }) => code === "K1")?.record?.state).toBe("active");
    expect(rows.find(({ code }) => code === "K2")?.record?.state).toBe("revoked");
    expect(await readEnded(outage)).toBeUndefined();
    expect((await endAccess(outage, "K1")).reread.status).toBe(403);
    expect((await grantRows(outage)).every(({ record }) => record?.state === "revoked")).toBe(true);
    expect(await readEnded(outage)).toBeUndefined();

    const note = podUrl(world, "business-lender", ENDED_PATH);
    await expect(grantRows(unavailable("GET", url, 404))).rejects.toMatchObject({
      status: 404,
      url,
    });
    await expect(grantRows(unavailable("PUT", note, failure))).rejects.toMatchObject(
      error(note, "PUT"),
    );
    expect(await readEnded(world)).toBeUndefined();
    const before = harness.log.length;
    await grantRows(world);
    const denied = harness.log
      .slice(before)
      .filter((e) => e.source === "pod" && e.kind === "denied");
    expect(denied).toMatchObject([{ actor: { org: "business-lender" }, status: 403 }]);
    expect((await readEnded(world))?.name).toBe("Access withdrawn");
  },
);

test("an unanswered repeat request after withdrawal stops being offered at the sale", {
  timeout: 60_000,
}, async () => {
  harness = await createHarness();
  await play(BEFORE_SALE);
  const credit = harness.world(DAY.credit);
  await endAccess(credit, "K2");
  const options = { declined: new Set<never>(), skippedProof: true };
  expect((await requestsWaiting(credit, options)).pending).toEqual(["K2"]);
  const request = await pendingRequest(credit, "K2");
  expect(request).toBeDefined();

  await play(["ownership-change"]);
  const sale = harness.world();
  const { rows, pending } = await requestsWaiting(sale, options);
  expect(rows.find(({ code }) => code === "K2")?.record?.state).toBe("revoked");
  expect(pending).toEqual([]);
  expect(await pendingRequest(sale, "K2")).toBe(request);
});

/** A world in which something else starts just before the first request for `path`. */
function overlapping(
  path: string,
  other: Promise<unknown>[],
  meanwhile: () => Promise<unknown> = reading,
): World {
  const world = harness.world(DAY.sale);
  let ran = false;
  return {
    ...world,
    fetchAs: (owner) => {
      const real = world.fetchAs(owner);
      return (async (input: RequestInfo | URL, init?: RequestInit) => {
        if (!ran && String(input).endsWith(path)) {
          ran = true;
          const started = meanwhile();
          other.push(started);
          // It finishes here, unless it rightly waits its turn.
          await Promise.race([started, new Promise((resolve) => setTimeout(resolve, 3_000))]);
        }
        return real(input, init);
      }) as typeof fetch;
    },
  };
}

describe("Brackenridge's review of the sale, with the proof skipped", () => {
  beforeEach(async () => {
    harness = await createHarness();
    await play([...BEFORE_SALE, "ownership-change"]);
  }, 60_000);

  test.each([
    "business-lender/kyb/deals/northwind-ownership",
    "business-lender/kyb/deals/northwind-ownership-held",
    "business-lender/kyb/reviews/northwind-ownership",
  ])("names the new owner when two readings meet at %s", { timeout: 60_000 }, async (path) => {
    const other: Promise<unknown>[] = [];
    await dealPage(overlapping(path, other));
    expect(other).toHaveLength(1);
    await Promise.all(other);

    const desk = await reading();
    expect(desk.review?.name).toBe("New owner to identify");
    expect(desk.review?.description).toContain("Dana Reyes now holds 30%");
    expect(desk.alderReview?.description).toContain("Dana Reyes, now 30%");
    const { before, held } = await readDealFile(harness.world(DAY.sale));
    expect(before?.owners).toHaveLength(4);
    expect(held?.owners).toHaveLength(3);
  });

  test("names her too when Northwind gave access anew after the sale", {
    timeout: 60_000,
  }, async () => {
    await endAccess(harness.world(DAY.sale), "K2");
    await approveCredit(harness.world(DAY.sale));
    const desk = await reading();
    expect(desk.review?.name).toBe("New owner to identify");
    expect(desk.alderReview?.description).toContain("Dana Reyes, now 30%");
  });
});

test("a reading from before the sale never replaces the one after it", {
  timeout: 60_000,
}, async () => {
  harness = await createHarness();
  await play(BEFORE_SALE);
  const other: Promise<unknown>[] = [];
  const saleThenReading = async () => {
    await recordSale(harness.world(DAY.sale));
    await reading();
  };
  await dealPage(
    overlapping("business-lender/kyb/deals/northwind-ownership", other, saleThenReading),
  );
  await Promise.all(other);
  const { held } = await readDealFile(harness.world(DAY.sale));
  expect(held?.owners).toHaveLength(3);
  expect((await reading()).review?.name).toBe("New owner to identify");
});

test("a bank with nothing on file is not said to keep anything", { timeout: 60_000 }, async () => {
  harness = await createHarness();
  await play(["org-identity", "officer", "ownership", "onboarding-consent"]);
  expect((await endAccess(harness.world(), "K1")).onFile).toBe(false);
  await play(["onboarding-consent", "due-diligence"]);
  expect((await endAccess(harness.world(), "K1")).onFile).toBe(true);
});
