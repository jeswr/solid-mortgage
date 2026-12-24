// AUTHORED-BY Claude Opus 5.5
import "fake-indexeddb/auto";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { PREPARATION_STEP } from "@mortgage/lens/model";
import { describe, expect, it } from "vitest";
import { parseTourParams, TourEngine, type TourOptions } from "../src/engine.js";
import { idbStore, memoryStore } from "../src/store.js";
import { TRAIL_TOUR } from "./fixtures/trail-tour.js";

const BASE = "https://trail.example";

function options(overrides: Partial<TourOptions> = {}): TourOptions & { visits: string[] } {
  const visits: string[] = [];
  let here = `${BASE}/payroll/`;
  return {
    demo: "trail",
    steps: TRAIL_TOUR,
    app: "payroll",
    store: memoryStore(),
    navigate: (url) => {
      visits.push(url);
      here = new URL(url, here).href;
    },
    href: () => here,
    doc: {} as Document,
    visits,
    ...overrides,
  };
}

const write: LensEntry = {
  source: "pod",
  id: 1,
  at: "2026-08-31T09:00:00.000Z",
  tour: { demo: "trail", step: "certify" },
  actor: { org: "payroll", webid: `${BASE}/pods/payroll/profile/card#me`, viaAgent: false },
  pod: "alex",
  path: "/pods/alex/certificates/first-aid",
  method: "PUT",
  status: 201,
  kind: "write",
};

describe("parseTourParams", () => {
  it("reads the deep-link parameters", () => {
    expect(parseTourParams("?tour=trail&step=permit&present=1&act=1")).toEqual({
      demo: "trail",
      step: "permit",
      present: true,
      act: true,
    });
    expect(parseTourParams("?tour=off")).toEqual({ free: true });
  });
});

describe("TourEngine", () => {
  it("starts at the first step and completes it from a live entry", async () => {
    const t = await TourEngine.create(options());
    expect(t.current?.id).toBe("certify");
    expect(t.ingest({ ...write, status: 403, kind: "denied" })).toBe(false);
    expect(t.ingest(write)).toBe(true);
    await new Promise((r) => setTimeout(r));
    expect(t.isDone("certify")).toBe(true);
  });

  // The address kept the old step on the same page, so a reload went back a step.
  it("keeps the step in the address when the next step is on the same page", async () => {
    const [first] = TRAIL_TOUR;
    if (first === undefined) throw new Error("no steps");
    const next = { ...first, id: "certify-again" };
    const replaced: string[] = [];
    const o = options({
      href: () => `${BASE}/payroll/${first.path}?tour=trail&step=certify`,
      replaceUrl: (url) => replaced.push(url),
      steps: [first, next],
    });
    const t = await TourEngine.create(o);
    await t.goto("certify-again");
    expect(o.visits).toEqual([]);
    expect(replaced.map((url) => new URL(url).searchParams.get("step"))).toEqual(["certify-again"]);
  });

  // A step opened by a direct link was ticked off by the page writing the demo's starting records.
  it("is not completed by a request that sets the demo up", async () => {
    const t = await TourEngine.create(options());
    const setUp: LensEntry = { ...write, tour: { demo: "trail", step: PREPARATION_STEP } };
    expect(t.ingest(setUp)).toBe(false);
    expect(t.ingest(setUp, { replayed: true })).toBe(false);
    await new Promise((r) => setTimeout(r));
    expect(t.isDone("certify")).toBe(false);
    expect(t.ingest({ ...write, id: 2 })).toBe(true);
  });

  it("is done from its signal, and settles once everything it expects has arrived", async () => {
    const [first, ...rest] = TRAIL_TOUR;
    if (!first) throw new Error("fixture empty");
    const receipt = { kind: "write", pod: "payroll", path: "/issued/first-aid" } as const;
    const steps = [{ ...first, expect: [...first.expect, receipt] }, ...rest];
    const t = await TourEngine.create(options({ steps }));
    expect(t.ingest(write)).toBe(true);
    expect(t.isSettling("certify")).toBe(true);
    await new Promise((r) => setTimeout(r));
    expect(t.isDone("certify")).toBe(true);
    t.ingest({ ...write, id: 2, pod: "payroll", path: "/pods/payroll/issued/first-aid" });
    expect(t.isSettling("certify")).toBe(false);
  });

  it("stops waiting for an entry that never comes", async () => {
    const [first, ...rest] = TRAIL_TOUR;
    if (!first) throw new Error("fixture empty");
    const never = { kind: "write", pod: "payroll", path: "/never" } as const;
    const t = await TourEngine.create(
      options({ settleMs: 20, steps: [{ ...first, expect: [never] }, ...rest] }),
    );
    let changes = 0;
    t.addEventListener("change", () => changes++);
    t.ingest(write);
    expect(t.isSettling("certify")).toBe(true);
    await new Promise((r) => setTimeout(r, 60));
    expect(t.isSettling("certify")).toBe(false);
    expect(changes).toBe(2);
  });

  it("the short version runs the steps it leaves out, then goes to the next one it keeps", async () => {
    const ran: string[] = [];
    const short = ["certify", "finish"];
    const runStep = (step: { id: string }) => async () => {
      ran.push(step.id);
    };
    const t = await TourEngine.create(options({ short, runStep }), { route: "short" });
    expect(t.path.map((s) => s.id)).toEqual(short);
    t.ingest(write);
    await new Promise((r) => setTimeout(r));
    await t.next();
    expect(ran).toEqual(["permit"]);
    expect(t.current?.id).toBe("finish");
    expect(t.current && t.doneForVisitor(t.current).map((s) => s.id)).toEqual(["permit"]);
    await t.back();
    expect(t.current?.id).toBe("certify");
  });

  it("runs steps unseen while the page and the current step stay, for the video recorder", async () => {
    const ran: string[] = [];
    const runStep = (step: { id: string }) =>
      step.id === "finish"
        ? undefined
        : async () => {
            if (step.id === "certify") throw new Error("refused");
            ran.push(step.id);
          };
    const t = await TourEngine.create(options({ runStep }));
    await t.runUnseen(["permit"]);
    expect(ran).toEqual(["permit"]);
    expect(t.isDone("permit")).toBe(true);
    expect(t.current?.id).toBe("certify");
    await expect(t.runUnseen(["finish"])).rejects.toThrow("cannot run step: finish");
    await expect(t.runUnseen(["certify"])).rejects.toThrow("could not run step: certify");
    expect(t.isDone("certify")).toBe(false);
  });

  it("the short version lets a step with nothing to press be passed", async () => {
    const [first, second, ...rest] = TRAIL_TOUR;
    if (!first || !second) throw new Error("fixture too short");
    const { action: _, ...look } = first;
    const steps = [{ ...look, mode: "summary" as const }, second, ...rest];
    const t = await TourEngine.create(
      options({ steps, short: ["certify", "finish"], runStep: () => async () => {} }),
      { route: "short" },
    );
    expect(t.mustDo).toBe(false);
    await t.next();
    expect(t.current?.id).toBe("finish");
  });

  it("the short version hands the visitor a step it could not run", async () => {
    const runStep = () => async () => {
      throw new Error("refused");
    };
    const t = await TourEngine.create(options({ short: ["certify", "finish"], runStep }), {
      route: "short",
    });
    t.ingest(write);
    await new Promise((r) => setTimeout(r));
    await t.next();
    expect(t.current?.id).toBe("permit");
    expect(t.isDone("permit")).toBe(false);
    expect(t.couldNotRun("permit")).toBe(true);
    expect(t.path).toHaveLength(TRAIL_TOUR.length);
    await t.markDone("permit");
    expect(t.couldNotRun("permit")).toBe(false);
  });

  it("the short version passes a step nothing depends on without claiming it was done", async () => {
    const t = await TourEngine.create(
      options({ short: ["certify", "finish"], runStep: () => undefined }),
      { route: "short" },
    );
    t.ingest(write);
    await new Promise((r) => setTimeout(r));
    await t.next();
    expect(t.current?.id).toBe("finish");
    expect(t.isDone("permit")).toBe(false);
  });

  /** A short run whose left-out step waits until told, to press things in the middle of it. */
  async function midRun() {
    const ran: string[] = [];
    let finish = () => {};
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const runStep = (step: { id: string }) => async () => {
      ran.push(step.id);
      await gate;
    };
    const opts = options({ short: ["certify", "finish"], runStep });
    const t = await TourEngine.create(opts, { route: "short" });
    t.ingest(write);
    await new Promise((r) => setTimeout(r));
    const first = t.next();
    await new Promise((r) => setTimeout(r, 5));
    return { t, ran, finish, first, visits: opts.visits };
  }

  it("runs a left-out step once however often Next is pressed", async () => {
    const { t, ran, finish, first } = await midRun();
    expect(t.runningStep?.id).toBe("permit");
    const second = t.next();
    finish();
    await Promise.all([first, second]);
    expect(ran).toEqual(["permit"]);
    expect(t.snapshot().done.filter((id) => id === "permit")).toHaveLength(1);
    expect(t.current?.id).toBe("finish");
  });

  it("a restart waits for the step being run, then starts clean", async () => {
    const { t, finish, first } = await midRun();
    const restarted = t.restart();
    await new Promise((r) => setTimeout(r, 5));
    // Still the old state: the step in progress has not finished writing.
    expect(t.isDone("certify")).toBe(true);
    finish();
    await Promise.all([first, restarted]);
    expect(t.snapshot()).toMatchObject({ stepId: "certify", done: [] });
    expect(t.runningStep).toBeUndefined();
  });

  it("going to a step ends the run there, not where the run was heading", async () => {
    const { t, finish, first } = await midRun();
    const gone = t.goto("permit");
    finish();
    await Promise.all([first, gone]);
    expect(t.current?.id).toBe("permit");
  });

  it("does not run again what another window already ran", async () => {
    const store = memoryStore();
    const ran: string[] = [];
    const runStep = (step: { id: string }) => async () => void ran.push(step.id);
    const make = () =>
      TourEngine.create(options({ short: ["certify", "finish"], runStep, store }), {
        route: "short",
      });
    const a = await make();
    a.ingest(write);
    await new Promise((r) => setTimeout(r));
    const b = await make();
    await a.next();
    await b.next();
    expect(ran).toEqual(["permit"]);
    expect(b.isDone("permit")).toBe(true);
  });

  it("knows whether everything asked for was done", async () => {
    const t = await TourEngine.create(options());
    for (const id of ["certify", "finish"]) await t.markDone(id);
    expect(t.allDone).toBe(false);
    await t.markDone("permit");
    expect(t.allDone).toBe(true);
    const short = await TourEngine.create(
      options({ short: ["certify", "finish"], runStep: () => undefined }),
      { route: "short" },
    );
    for (const id of ["certify", "finish"]) await short.markDone(id);
    // Nothing depends on the step the short version leaves out, and it does not claim it.
    expect(short.allDone).toBe(true);
    const needed = await TourEngine.create(
      options({ short: ["certify", "finish"], runStep: () => async () => {} }),
      { route: "short" },
    );
    for (const id of ["certify", "finish"]) await needed.markDone(id);
    expect(needed.allDone).toBe(false);
  });

  // Skipping used to run the step out of sight: on a consent step, that approved it for the visitor.
  it("does not skip a step later ones depend on", async () => {
    const ran: string[] = [];
    const runStep = (step: { id: string }) => async () => void ran.push(step.id);
    const t = await TourEngine.create(options({ short: ["certify", "finish"], runStep }), {
      route: "short",
    });
    expect(t.mustDo).toBe(true);
    await t.next();
    expect(t.current?.id).toBe("certify");
    expect(ran).toEqual([]);
  });

  it("refuses a short version that names a step out of order", async () => {
    await expect(TourEngine.create(options({ short: ["finish", "certify"] }))).rejects.toThrow(
      /out of order/,
    );
  });

  it("only lets a replayed entry complete the step it is tagged with", async () => {
    const t = await TourEngine.create(options());
    const untagged = { ...write, tour: undefined };
    expect(t.ingest(untagged, { replayed: true })).toBe(false);
    expect(
      t.ingest({ ...write, tour: { demo: "trail", step: "permit" } }, { replayed: true }),
    ).toBe(false);
    expect(t.ingest(write, { replayed: true })).toBe(true);
  });

  it("navigates to a step on another page with the deep-link parameters", async () => {
    const o = options();
    const t = await TourEngine.create(o);
    await t.next();
    expect(t.current?.id).toBe("permit");
    expect(o.visits).toEqual(["/county/permit?tour=trail&step=permit"]);
    await t.back();
    expect(o.visits.at(-1)).toBe("/payroll/?tour=trail&step=certify");
  });

  it("follows a deep link and switches to present mode", async () => {
    const t = await TourEngine.create(options(), { demo: "trail", step: "finish", present: true });
    expect(t.current?.id).toBe("finish");
    expect(t.mode).toBe("present");
  });

  it("ignores a deep link to another demo or an unknown step", async () => {
    const a = await TourEngine.create(options(), { demo: "other", step: "finish" });
    expect(a.current?.id).toBe("certify");
    const b = await TourEngine.create(options(), { demo: "trail", step: "nope" });
    expect(b.current?.id).toBe("certify");
  });

  it("persists state in IndexedDB and resumes it", async () => {
    const store = idbStore();
    const first = await TourEngine.create(options({ store }));
    first.ingest(write);
    await new Promise((r) => setTimeout(r, 20));
    await first.goto("permit");
    const again = await TourEngine.create(options({ store }));
    expect(again.current?.id).toBe("permit");
    expect(again.isDone("certify")).toBe(true);
    await again.restart();
    const fresh = await TourEngine.create(options({ store }));
    expect(fresh.current?.id).toBe("certify");
    expect(fresh.snapshot().done).toEqual([]);
  });

  it("adopts state from another window without echoing it", async () => {
    const t = await TourEngine.create(options());
    let changes = 0;
    t.addEventListener("change", () => changes++);
    const s = t.snapshot();
    t.adopt(s);
    expect(changes).toBe(0);
    t.adopt({ ...s, stepId: "permit", done: ["certify"] });
    expect(changes).toBe(1);
    expect(t.current?.id).toBe("permit");
  });

  it("asks to navigate when acting on a step from another page", async () => {
    const o = options();
    const t = await TourEngine.create(o, { demo: "trail", step: "permit" });
    expect(await t.act()).toBe("navigating");
    expect(o.visits).toEqual(["/county/permit?tour=trail&step=permit&act=1"]);
  });

  it("free mode never completes a step", async () => {
    const t = await TourEngine.create(options(), { free: true });
    expect(t.ingest(write)).toBe(false);
  });
});
