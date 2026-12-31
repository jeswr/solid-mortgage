// AUTHORED-BY Claude Opus 5.5
import "fake-indexeddb/auto";
import type { LensEntry, TourStep } from "@mortgage/demo-kit/contracts";
import { PREPARATION_STEP } from "@mortgage/lens/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as cursor from "../src/cursor.js";
import { parseTourParams, TourEngine, type TourOptions } from "../src/engine.js";
import { idbStore, memoryStore } from "../src/store.js";
import { TRAIL_TOUR } from "./fixtures/trail-tour.js";

// Node has the browser's Web Locks from version 24, for the whole process: a test that leaves a step
// running would hold up every later one. The test of the locks brings its own.
beforeEach(() => {
  vi.stubGlobal("navigator", {});
});

const settle = () => new Promise((r) => setTimeout(r));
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
  it("requires the requested action's receipt before accepting a shared list update", async () => {
    const [first, ...rest] = TRAIL_TOUR;
    if (!first) throw new Error("missing step");
    const index = { kind: "write" as const, path: "/certificates/index" };
    const steps = [
      {
        ...first,
        done: { event: index },
        expect: [{ kind: "write" as const, path: "/certificates/first-aid" }, index],
      },
      ...rest,
    ];
    const engine = await TourEngine.create(options({ steps, waitFor: [first.id] }));
    const list = { ...write, path: index.path };
    expect(engine.ingest(list)).toBe(false);
    expect(engine.mustDo).toBe(true);
    expect(engine.ingest({ ...write, id: 2 })).toBe(false);
    expect(engine.mustDo).toBe(true);
    expect(engine.ingest({ ...list, id: 3 })).toBe(true);
    expect(engine.mustDo).toBe(false);
  });

  it("does not pass a required automatic step until its record arrives", async () => {
    const [first, ...rest] = TRAIL_TOUR;
    if (!first) throw new Error("missing step");
    const { action: _, ...summary } = first;
    const steps = [{ ...summary, mode: "summary" as const }, ...rest];
    const engine = await TourEngine.create(options({ steps, waitFor: [first.id] }));
    expect(engine.mustDo).toBe(true);
    await engine.next();
    expect(engine.current?.id).toBe(first.id);
    expect(engine.ingest({ ...write, path: "/other" })).toBe(false);
    await engine.next();
    expect(engine.current?.id).toBe(first.id);
    expect(engine.ingest(write)).toBe(true);
    expect(engine.mustDo).toBe(false);
    await engine.next();
    expect(engine.current?.id).toBe("permit");
  });

  // Alex may refuse an organisation, or end its access. Next used to stay blocked for good.
  it("lets the visitor past an automatic step whose own read the vault refused", async () => {
    const [first, ...rest] = TRAIL_TOUR;
    if (!first) throw new Error("missing step");
    const { action: _, ...summary } = first;
    const read = { kind: "read" as const, path: "/profile/address", status: 200 };
    const steps = [
      { ...summary, expect: [read, ...summary.expect], mode: "summary" as const },
      ...rest,
    ];
    const engine = await TourEngine.create(options({ steps, waitFor: [first.id] }));
    const refused = { ...write, kind: "denied" as const, status: 403 };
    engine.ingest({ ...refused, path: "/pods/alex/other" });
    expect(engine.mustDo).toBe(true);
    engine.ingest({ ...refused, id: 2, path: "/pods/alex/profile/address" });
    expect(engine.mustDo).toBe(false);
    expect(engine.isDone(first.id)).toBe(false);
    // Given back from another tab: the page is saving again, so Next waits again.
    engine.ingest({ ...write, id: 3, kind: "read", path: read.path, status: 200 });
    expect(engine.mustDo).toBe(true);
    engine.ingest({ ...refused, id: 4, path: "/pods/alex/profile/address" });
    await engine.next();
    expect(engine.current?.id).toBe("permit");
  });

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

  it("leaving during a short run remembers the write already in progress and stops there", async () => {
    const { t, finish, first, visits } = await midRun();
    const leaving = t.pause();
    finish();
    await Promise.all([first, leaving]);
    expect(t.snapshot()).toMatchObject({
      mode: "free",
      paused: true,
      route: "short",
      stepId: "certify",
      done: ["certify", "permit"],
    });
    expect(visits).toEqual([]);
    expect(await t.act()).toBe("no-action");
  });

  it("pause preserves the current step, progress and handoff on reload, then resumes or restarts", async () => {
    let url = `${BASE}/payroll/?tour=trail&step=certify&route=short&act=1&request=file#here`;
    const opts = options({
      href: () => url,
      replaceUrl: (next) => {
        url = next;
      },
      short: ["certify", "finish"],
    });
    const t = await TourEngine.create(opts, parseTourParams(new URL(url).search));
    await t.markDone("certify");
    await t.pause();
    expect(url).toBe(`${BASE}/payroll/?request=file#here`);
    const saved = await TourEngine.create(opts);
    expect(saved.paused).toBe(true);
    expect(saved.mode).toBe("free");
    const back = await TourEngine.create(opts, { demo: "trail", step: "certify" });
    expect(back.paused).toBe(false);
    expect(back.mode).toBe("guided");
    expect(back.path).toHaveLength(2);
    expect(back.isDone("certify")).toBe(true);
    await back.pause();
    await back.restart();
    expect(back.paused).toBe(false);
    expect(back.isDone("certify")).toBe(false);
    await back.setMode("free");
    expect(back.paused).toBe(false);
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

  it("ignores a match from a different step even on first sight in this tab", async () => {
    const t = await TourEngine.create(options());
    expect(t.ingest({ ...write, tour: { demo: "trail", step: "permit" } })).toBe(false);
    expect(t.isDone("certify")).toBe(false);
    expect(t.ingest({ ...write, id: 2 })).toBe(true);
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

  it("counts a live completion during a background action only once", async () => {
    const t: TourEngine = await TourEngine.create(
      options({
        runStep: (step) => async () => t.markDone(step.id),
      }),
    );
    await t.runUnseen(["certify"]);
    expect(t.snapshot().done).toEqual(["certify"]);
  });

  it("shares progress between ordinary tabs without moving their step, mode or route", async () => {
    const o = options();
    const current = await TourEngine.create(o);
    const remote = await TourEngine.create(options(), {
      demo: "trail",
      step: "permit",
      present: true,
    });
    await current.markDone("certify");
    await remote.markDone("permit");
    const other = { ...remote.snapshot(), route: "short" as const, ranAt: { permit: "permit" } };
    current.adopt(other, { progressOnly: true });
    expect(current.snapshot()).toEqual({
      demo: "trail",
      stepId: "certify",
      mode: "guided",
      done: ["certify", "permit"],
      ranAt: { permit: "permit" },
    });
    expect(o.visits).toEqual([]);
    let echoes = 0;
    current.addEventListener("change", () => echoes++);
    current.adopt(other, { progressOnly: true });
    expect(echoes).toBe(0);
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

describe("earlier steps that have not happened", () => {
  /** The last step opened by a link; `certify` and `permit` can be run, unless `runs` says not. */
  async function late(
    overrides: Partial<TourOptions> = {},
    runs: Record<string, () => Promise<void>> = {},
    step = "finish",
  ) {
    const ran: string[] = [];
    const o = options({
      app: "welcome",
      href: () => `${BASE}/welcome/ledger?tour=trail&step=${step}`,
      offerEarlier: true,
      runStep: ({ id }) =>
        id === "finish"
          ? undefined
          : async () => {
              await runs[id]?.();
              ran.push(id);
            },
      ...overrides,
    });
    return { o, ran, t: await TourEngine.create(o, { demo: "trail", step }) };
  }
  const ids = (t: TourEngine) => t.earlier.map((s) => s.id);

  // A link into the middle of a tour opened a step whose records did not exist.
  it("are offered, not run", async () => {
    const { t, ran, o } = await late();
    expect(ids(t)).toEqual(["certify", "permit"]);
    await settle();
    expect(ran).toEqual([]);
    expect(t.snapshot().done).toEqual([]);
    expect(o.visits).toEqual([]);
  });

  it("are run in order when asked, then the step's page is loaded again", async () => {
    const { t, ran, o } = await late();
    const seen: (string | undefined)[] = [];
    t.addEventListener("change", () => seen.push(t.runningStep?.id));
    await t.runEarlier();
    expect(ran).toEqual(["certify", "permit"]);
    expect(seen).toEqual(["certify", "certify", "permit", undefined]);
    expect(t.current?.id).toBe("finish");
    expect(t.snapshot().done).toEqual(["certify", "permit"]);
    expect(t.ranEarlierAt("finish")).toBe(2);
    expect(o.visits).toEqual(["/welcome/ledger?tour=trail&step=finish"]);
  });

  it("come first when the step itself is asked for, which the next page then does", async () => {
    const { t, ran, o } = await late();
    await t.doIt();
    expect(ran).toEqual(["certify", "permit"]);
    expect(o.visits).toEqual(["/welcome/ledger?tour=trail&step=finish&act=1"]);
  });

  it("are only those not done, and none once the step is done", async () => {
    const { t } = await late();
    await t.markDone("certify");
    expect(ids(t)).toEqual(["permit"]);
    await t.markDone("finish");
    expect(ids(t)).toEqual([]);
  });

  it("are not offered in free play, on the first step, or unless the demo asks for it", async () => {
    const { t } = await late();
    await t.setMode("free");
    expect(ids(t)).toEqual([]);
    expect(ids((await late({}, {}, "certify")).t)).toEqual([]);
    expect(ids((await late({ offerEarlier: false })).t)).toEqual([]);
  });

  it("are only those the demo says are relied on", async () => {
    const { t } = await late({ offerEarlier: ({ id }) => id !== "certify" });
    expect(ids(t)).toEqual(["permit"]);
  });

  it("are not run by opening the page in present mode", async () => {
    const { o, ran } = await late();
    const t = await TourEngine.create(o, { demo: "trail", present: true, step: "finish" });
    await settle();
    expect(t.mode).toBe("present");
    expect(ran).toEqual([]);
  });

  it("can be skipped past", async () => {
    const { t, o } = await late({}, {}, "permit");
    expect(ids(t)).toEqual(["certify"]);
    await t.next();
    expect(t.current?.id).toBe("finish");
    expect(ids(t)).toEqual(["certify", "permit"]);
    expect(o.visits).toEqual([]);
  });

  it("hand the visitor the one that could not be run", async () => {
    const { t, o } = await late({}, { permit: () => Promise.reject(new Error("refused")) });
    await t.doIt();
    expect(t.current?.id).toBe("permit");
    expect(t.couldNotRun("permit")).toBe(true);
    expect(t.isDone("certify")).toBe(true);
    expect(t.isDone("permit")).toBe(false);
    expect(o.visits).toEqual(["/county/permit?tour=trail&step=permit"]);
  });

  it("leave the rest on offer when the page is reloaded half-way", async () => {
    const store = memoryStore();
    const { t } = await late({ store }, { permit: () => new Promise(() => undefined) });
    void t.runEarlier();
    await settle();
    expect(t.runningStep?.id).toBe("permit");
    expect(ids((await late({ store })).t)).toEqual(["permit"]);
  });

  it("are run by one window at a time", async () => {
    // The browser's Web Locks, which this environment lacks.
    let held: Promise<unknown> = Promise.resolve();
    const request = (_: string, fn: () => Promise<unknown>) => {
      const mine = held.then(fn);
      held = mine;
      return mine;
    };
    vi.stubGlobal("navigator", { locks: { request } });
    const store = memoryStore();
    let finish = () => {};
    const slow = { certify: () => new Promise<void>((r) => (finish = r)) };
    const a = await late({ store }, slow);
    const b = await late({ store });
    const first = a.t.runEarlier();
    await settle();
    const second = b.t.runEarlier();
    await settle();
    expect(b.ran).toEqual([]);
    finish();
    await Promise.all([first, second]);
    vi.unstubAllGlobals();
    expect(a.ran).toEqual(["certify", "permit"]);
    expect(b.ran).toEqual([]);
    expect(b.t.isDone("permit")).toBe(true);
  });

  it("run once however often the button is pressed", async () => {
    const { t, ran } = await late();
    await Promise.all([t.runEarlier(), t.runEarlier(), t.doIt()]);
    expect(ran).toEqual(["certify", "permit"]);
  });

  // An earlier step can write the very record the current one waits for.
  it("do not complete the current step with what they do", async () => {
    const again: TourStep = {
      ...(TRAIL_TOUR[0] as TourStep),
      id: "renew",
      title: "Renew the certificate",
    };
    const steps = [...TRAIL_TOUR.slice(0, 2), again];
    let t: TourEngine | undefined;
    const made = await late(
      { steps, href: () => `${BASE}/payroll/?tour=trail&step=renew` },
      {
        certify: async () => {
          expect(t?.ingest(write)).toBe(false);
          // A back office's answer, which names no step.
          const { tour: _, ...untagged } = write;
          expect(t?.ingest({ ...untagged, id: 2 })).toBe(false);
        },
      },
      "renew",
    );
    t = made.t;
    await t.runEarlier();
    // Late, or replayed on the next page.
    expect(t.ingest({ ...write, id: 3 })).toBe(false);
    expect(t.isDone("renew")).toBe(false);
    expect(t.ingest({ ...write, id: 4, tour: { demo: "trail", step: "renew" } })).toBe(true);
  });

  it("keep a step to look at from being done until they have happened", async () => {
    const [certify, permit, finish] = TRAIL_TOUR as [TourStep, TourStep, TourStep];
    const { action: _, ...rest } = finish;
    const look: TourStep = { ...rest, done: {}, mode: "summary" };
    const store = memoryStore();
    const steps = [certify, permit, look];
    const { t } = await late({ steps, store });
    expect(t.isDone("finish")).toBe(false);
    await t.goto("finish");
    expect(t.isDone("finish")).toBe(false);
    await t.runEarlier();
    // The page loaded again: reached by its address, with everything it shows in place.
    expect((await late({ steps, store })).t.isDone("finish")).toBe(true);
  });

  it("reload a window that shows the step when another window ran them", async () => {
    const { t } = await late();
    const other = await late();
    await t.runEarlier();
    other.t.adopt(t.snapshot());
    expect(other.o.visits).toEqual(["/welcome/ledger?tour=trail&step=finish"]);
    other.t.adopt(t.snapshot());
    expect(other.o.visits).toHaveLength(1);
  });

  // Restarting one demo clears every vault: another demo's finished steps are then not so.
  it("are known to be missing after another demo was restarted", async () => {
    for (const store of [memoryStore(), idbStore()]) {
      await store.save({ demo: "other", done: ["a"], mode: "guided", stepId: "b" });
      const { t } = await late({ store });
      await t.restart();
      expect(await store.load("other")).toBeUndefined();
      expect((await store.load("trail"))?.stepId).toBe("certify");
    }
  });
});

describe("an app note that comes just before the page changes", () => {
  const readIt: LensEntry = {
    ...write,
    kind: "read",
    method: "GET",
    status: 200,
    tour: { demo: "trail", step: "permit" },
  };
  const note = (kind: "verified" | "proof-verified", id: number) =>
    ({
      source: "app",
      id,
      at: "2026-08-31T09:00:00.000Z",
      kind,
      org: "county",
      text: "Checked.",
    }) as LensEntry;
  /** A step that is done by its write, and also expects a read and the note. */
  const at = async () => {
    const [first, permit, last] = TRAIL_TOUR as [TourStep, TourStep, TourStep];
    const steps = [
      first,
      { ...permit, done: { event: { kind: "write", pod: "alex" } } } as TourStep,
      last,
    ];
    return TourEngine.create(options({ steps, settleMs: 60_000 }), {
      demo: "trail",
      step: "permit",
    });
  };
  const done: LensEntry = { ...write, tour: { demo: "trail", step: "permit" } };

  // Its replay carries no step, so it was never counted, and Next stayed grey for eight seconds.
  it("counts when replayed after the step's first request", async () => {
    const t = await at();
    t.ingest(readIt, { replayed: true });
    t.ingest(note("verified", 7), { replayed: true });
    expect(t.ingest(done)).toBe(true);
    await settle();
    expect(t.isDone("permit")).toBe(true);
    expect(t.isSettling("permit")).toBe(false);
    t.dispose();
  });

  it("does not count when it is older than the step, which then says what it awaits", async () => {
    const t = await at();
    t.ingest(note("verified", 7), { replayed: true });
    t.ingest(readIt, { replayed: true });
    t.ingest(done);
    expect(t.isSettling("permit")).toBe(true);
    expect(t.awaiting).toEqual([{ kind: "verified", org: "county" }]);
    t.ingest(note("verified", 8));
    expect(t.isSettling("permit")).toBe(false);
    expect(t.awaiting).toEqual([]);
    t.dispose();
  });

  it("never completes a step", async () => {
    const t = await TourEngine.create(options(), { demo: "trail", step: "permit" });
    t.ingest(readIt, { replayed: true });
    expect(t.ingest(note("verified", 7), { replayed: true })).toBe(false);
    await settle();
    expect(t.isDone("permit")).toBe(false);
  });
});

describe("“Do it for me” that does not work", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  /** A page with the step's button on it, or without. */
  async function page(button: boolean) {
    const el = {
      click: () => undefined,
      getAttribute: () => null,
      hasAttribute: () => false,
      matches: () => false,
    } as unknown as HTMLElement;
    const t = await TourEngine.create(options({ answerMs: { press: 60, refusal: 20 } }));
    vi.spyOn(cursor.TourCursor.prototype, "clickElement").mockResolvedValue(true);
    const wait = vi.spyOn(cursor, "waitForTarget");
    if (button) wait.mockResolvedValue(el as never);
    else wait.mockRejectedValue(new Error("no such button"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    return t;
  }

  it.each(["end", "stop", "dispose"] as const)(
    "cancels a waiting cursor on %s, even without a request map",
    async (how) => {
      const t = await page(true);
      const press = vi.fn();
      vi.spyOn(cursor.TourCursor.prototype, "clickElement").mockImplementation(
        async (_, __, stillHere) => {
          if (how === "end") {
            // endOnDecision switches to free play. A later resume is a new decision.
            await t.setMode("free");
            await t.setMode("guided");
          } else if (how === "stop") await t.stopRun();
          else t.dispose();
          if (!stillHere?.()) return false;
          press();
          return true;
        },
      );
      expect(await t.act()).toBe("no-action");
      expect(press).not.toHaveBeenCalled();
      expect(t.isActing).toBe(false);
      t.dispose();
    },
  );

  it("because its button is not there", async () => {
    const t = await page(false);
    await t.doIt();
    expect(t.stuck).toBe("no-button");
    expect(t.isActing).toBe(false);
  });

  // A click on a button the page had just replaced was lost, and the step never happened.
  it("is not said when the page drew its button again before the press", async () => {
    const t = await page(true);
    const click = vi.spyOn(cursor.TourCursor.prototype, "clickElement");
    click.mockResolvedValueOnce(false);
    await t.doIt();
    expect(click).toHaveBeenCalledTimes(2);
    expect(cursor.waitForTarget).toHaveBeenCalledTimes(2);
  });

  it("because nothing came of the press", async () => {
    const t = await page(true);
    await t.doIt();
    expect(t.isActing).toBe(true);
    await vi.waitFor(() => expect(t.stuck).toBe("no-answer"));
    await t.markDone("certify");
    expect(t.stuck).toBeUndefined();
  });

  it("because the vault refused what it needs", async () => {
    const t = await page(true);
    await t.doIt();
    t.ingest({ ...write, kind: "denied", status: 403 });
    await vi.waitFor(() => expect(t.stuck).toBe("refused"));
    await t.goto("permit");
    expect(t.stuck).toBeUndefined();
  });

  it("is not said of one that did", async () => {
    const t = await page(true);
    await t.doIt();
    t.ingest(write);
    await new Promise((r) => setTimeout(r, 90));
    expect(t.isDone("certify")).toBe(true);
    expect(t.stuck).toBeUndefined();
  });
});

it("requires all the evidence a demo names, including after a change in another tab", async () => {
  const store = memoryStore();
  const t = await TourEngine.create(
    options({ store, progress: (entry) => ({ certify: entry.id === 2 || entry.id === 4 }) }),
  );
  expect(t.ingest(write)).toBe(false);
  expect(t.isDone("certify")).toBe(false);
  expect(t.ingest({ ...write, id: 2, path: "/certificates/second" })).toBe(true);
  await settle();
  const stale = t.snapshot();
  expect(stale.done).toContain("certify");
  t.ingest({
    ...write,
    id: 3,
    path: "/certificates/withdrawn",
    tour: { demo: "trail", step: "permit" },
  });
  await settle();
  expect(t.isDone("certify")).toBe(false);
  expect((await store.load("trail"))?.done).not.toContain("certify");
  t.adopt(stale, { progressOnly: true });
  expect(t.snapshot().done).not.toContain("certify");
  t.ingest({ ...write, id: 4, path: "/certificates/reissued" });
  await settle();
  expect(t.isDone("certify")).toBe(true);
  expect((await store.load("trail"))?.done).toContain("certify");
});
