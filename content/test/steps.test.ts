// AUTHORED-BY Claude Opus 5.6
/** The shared way of doing a demo's steps for the visitor (`../steps.ts`), and every demo's table. */
import type { TourStep } from "@mortgage/demo-kit/contracts";
import { rememberDeclined, takeBackDeclined } from "@mortgage/demo-kit/declined";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { businessKybTour } from "../business-kyb/mount.js";
import { STEPS as KYB } from "../business-kyb/steps.js";
import { TOUR as KYB_TOUR } from "../business-kyb/tour.js";
import { medicationTour } from "../medication-handover/mount.js";
import { STEPS as MEDICATION } from "../medication-handover/steps.js";
import { TOUR as MEDICATION_TOUR } from "../medication-handover/tour.js";
import { motorClaimTour } from "../motor-claim/mount.js";
import { STEPS as MOTOR } from "../motor-claim/steps.js";
import { TOUR as MOTOR_TOUR } from "../motor-claim/tour.js";
import { movingHouseTour } from "../moving-house/mount.js";
import { STEPS as MOVING } from "../moving-house/steps.js";
import { TOUR as MOVING_TOUR } from "../moving-house/tour.js";
import { reusableKycTour } from "../reusable-kyc/mount.js";
import { STEPS as KYC } from "../reusable-kyc/steps.js";
import { TOUR as KYC_TOUR } from "../reusable-kyc/tour.js";
import { smallBusinessLoanTour } from "../small-business-loan/mount.js";
import { STEPS as LOAN } from "../small-business-loan/steps.js";
import { TOUR as LOAN_TOUR } from "../small-business-loan/tour.js";
import { smallDollarTour } from "../small-dollar-lending/mount.js";
import { STEPS as LENDING } from "../small-dollar-lending/steps.js";
import { TOUR as LENDING_TOUR } from "../small-dollar-lending/tour.js";
import {
  type DemoSteps,
  playStep,
  type StepRuntime,
  stillWaiting,
  type TourSteps,
  tourSteps,
} from "../steps.js";

type DemoTour = (runtime?: StepRuntime) => TourSteps;

const TABLES: [DemoSteps, readonly TourStep[], DemoTour][] = [
  [KYB, KYB_TOUR, businessKybTour],
  [KYC, KYC_TOUR, reusableKycTour],
  [LENDING, LENDING_TOUR, smallDollarTour],
  [LOAN, LOAN_TOUR, smallBusinessLoanTour],
  [MEDICATION, MEDICATION_TOUR, medicationTour],
  [MOTOR, MOTOR_TOUR, motorClaimTour],
  [MOVING, MOVING_TOUR, movingHouseTour],
];

describe.each(TABLES)("the table of $demo", (table, tour, mount) => {
  test("names steps of its tour, in the tour's order, each on the step's day", () => {
    const inTour = tour.filter((s) => table.steps[s.id]).map((s) => [s.id, s.clock?.day]);
    expect(Object.entries(table.steps).map(([id, step]) => [id, step.day])).toEqual(inTour);
  });

  test("is what the tour's own list (DOABLE in mount.ts) says it can do", () => {
    const { runStep } = mount(page().runtime);
    vi.unstubAllGlobals();
    const doable = tour.filter((step) => runStep?.(step) !== undefined).map(({ id }) => id);
    expect(doable).toEqual(Object.keys(table.steps));
  });
});

/** A page of the insurer's, whose requests are recorded. */
function page() {
  vi.stubGlobal("location", new URL("https://site.example/insurer/moving"));
  const sent: string[] = [];
  const record =
    (how: string): typeof fetch =>
    async (input, init) => {
      const { headers, url } = new Request(input, init);
      const agent = headers.get("x-demo-agent");
      const back = headers.get("x-demo-via-agent");
      sent.push([how, agent, headers.get("x-demo-tour"), back, new URL(url).pathname].join(" "));
      return new Response(null, { status: 200 });
    };
  vi.stubGlobal("fetch", record("site"));
  const days: number[] = [];
  const runtime: StepRuntime = {
    actingAs: () => "insurer",
    note: () => undefined,
    podFetch: record("page"),
    ready: async () => ({ dayOne: "2026-07-06" }),
    setDay: async (day) => void days.push(day),
  };
  return { days, runtime, sent };
}

describe("doing a step from a page", () => {
  afterEach(() => vi.unstubAllGlobals());

  const table = (over: Partial<DemoSteps["steps"][string]> = {}): DemoSteps => ({
    demo: "a-demo",
    prepare: (world) => world.fetchAs("county")(`${world.podOrigin}/start`),
    steps: {
      sign: {
        day: 4,
        run: async (world) => {
          for (const owner of ["alex", "insurer"] as const)
            await world.fetchAs(owner)(`${world.podOrigin}/day-${world.day}`, { method: "PUT" });
        },
        ...over,
      },
    },
  });
  const step = (id: string) => ({ id }) as TourStep;
  const steps = (runtime: StepRuntime | undefined, STEPS = table()) =>
    tourSteps(["sign"], async () => ({ STEPS }), runtime);

  test("acts for each owner as a press on its own page would, under the step's name", async () => {
    const { days, runtime, sent } = page();
    const { offerEarlier, runStep } = steps(runtime);
    expect(offerEarlier).toBe(true);
    await runStep?.(step("sign"))?.();
    expect(days).toEqual([4]);
    expect(sent).toEqual([
      // Preparing the story is no step's doing.
      "site county a-demo:preparation 1 /start",
      // Not marked as a back office: the Lens would call Alex's withdrawal an expiry.
      "site alex a-demo:sign  /day-4",
      "page    /day-4",
    ]);
  });

  test("leaves a step that has happened as it is", async () => {
    const { runtime, sent } = page();
    await steps(runtime, table({ done: async () => true })).runStep?.(step("sign"))?.();
    expect(sent.filter((line) => !line.includes("preparation"))).toEqual([]);
  });

  test("has nothing to run for a step the table leaves out, or without a page", async () => {
    const { runtime } = page();
    expect(steps(runtime).runStep?.(step("look"))).toBeUndefined();
    expect(steps(undefined)).toEqual({});
    expect(movingHouseTour().offerEarlier).toBeUndefined();
    expect(movingHouseTour(runtime).offerEarlier).toBe(true);
    const world = {} as Parameters<typeof playStep>[2];
    await expect(playStep(table(), "look", world)).rejects.toThrow("no way to do step look");
  });

  test("waits for back offices, and names those that never answer", async () => {
    let asked = 0;
    const answer = async (who: string) => who === "quick" || (who === "slow" && ++asked > 2);
    expect(await stillWaiting(["quick", "slow", "never"], answer, 600)).toEqual(["never"]);
  });
});

describe("a permission the visitor declined", () => {
  const stored = new Map<string, string>();
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => stored.get(key) ?? null,
      removeItem: (key: string) => stored.delete(key),
      setItem: (key: string, value: string) => stored.set(key, value),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    stored.clear();
  });

  // "Do them for me" used to approve all three of the medication requests Rosa had just declined.
  test("is not given for them, until they change their mind", async () => {
    const run = vi.fn(async () => undefined);
    const table = { demo: "x", prepare: run, steps: { grants: { day: 1, gives: ["M2"], run } } };
    rememberDeclined("M2");
    await expect(playStep(table, "grants", {} as Parameters<typeof playStep>[2])).rejects.toThrow(
      "declined M2",
    );
    expect(run).not.toHaveBeenCalled();
    takeBackDeclined(["M2"]);
    await playStep(table, "grants", {} as Parameters<typeof playStep>[2]);
    expect(run).toHaveBeenCalledOnce();
  });

  test("is named by every step that gives one the wallet lets them decline", () => {
    const gives = [MEDICATION, KYB, LOAN, MOTOR, LENDING, KYC].map(({ demo, steps }) => [
      demo,
      Object.values(steps).flatMap((step) => step.gives ?? []),
    ]);
    expect(Object.fromEntries(gives)).toEqual({
      "business-kyb": ["K1", "K2"],
      "medication-handover": ["M2", "M3", "M4"],
      "motor-claim": ["C2"],
      "reusable-kyc": ["one-time-identity"],
      "small-business-loan": ["S2", "S3"],
      "small-dollar-lending": ["L1"],
    });
  });
});
