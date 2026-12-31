// AUTHORED-BY Claude Opus 5.6
// @vitest-environment jsdom
/** The keyboard's place once a step is done, and what a tab remembers of the demo under way. */
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TourEngine } from "../src/engine.js";
import { focusKeeper, focusLost } from "../src/focus.js";
import { mountDemo } from "../src/mount.js";
import { memoryStore } from "../src/store.js";
import {
  arriveByTour,
  arrivedByTour,
  continuingDemo,
  demoUnderWay,
  leaveDemo,
  rememberDemo,
} from "../src/visit.js";
import { REGISTRY } from "./fixtures/registry.js";
import { TRAIL_TOUR } from "./fixtures/trail-tour.js";

const SENT = {
  source: "pod",
  id: 1,
  at: "2026-08-31T09:00:00.000Z",
  tour: { demo: "trail", step: "certify" },
  actor: { org: "payroll", webid: "https://trail.example/p#me", viaAgent: false },
  pod: "alex",
  path: "/pods/alex/certificates/first-aid",
  method: "PUT",
  status: 201,
  kind: "write",
} as LensEntry;

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  document.body.innerHTML = '<button id="send">Send</button><input id="name">';
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const el = (id: string) => document.getElementById(id) as HTMLElement;

async function keeper() {
  const tour = await TourEngine.create({
    app: "payroll",
    demo: "trail",
    href: () => "https://trail.example/payroll/",
    steps: TRAIL_TOUR,
    store: memoryStore(),
  });
  const focusNext = vi.fn(() => true);
  const stop = focusKeeper(document, tour, { focusNext });
  return { focusNext, stop, tour };
}

function mountTrail(
  app: "payroll" | "county",
  href: string,
  navigate = vi.fn(),
  store = memoryStore(),
) {
  vi.stubGlobal("CSS", { escape: (name: string) => name });
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  return mountDemo({
    app,
    href,
    navigate,
    registry: REGISTRY,
    runtime: { onEvent: () => () => {} },
    tour: { demo: "trail", steps: TRAIL_TOUR, sources: ["T-1"], pausable: true },
    store,
  });
}

describe("when a step is done", () => {
  it.each([false, true])(
    "shows a return link on a desktop bookmark only for a paused tour (%s)",
    async (paused) => {
      const store = memoryStore();
      if (paused)
        await store.save({
          demo: "trail",
          stepId: "permit",
          done: ["certify"],
          mode: "free",
          paused,
        });
      const mounted = await mountTrail(
        "county",
        "https://trail.example/county/receipt",
        vi.fn(),
        store,
      );
      try {
        expect(mounted.lens.mode).toBe("free");
        expect(mounted.lens.layout).toBe("dock");
        expect(mounted.lens.collapsed).toBe(!paused);
        const link =
          mounted.lens.shadowRoot?.querySelector<HTMLAnchorElement>('a[href*="step=permit"]');
        if (paused) expect(link?.textContent).toBe("Resume tour");
        else expect(link).toBeNull();
      } finally {
        mounted.unmount();
      }
    },
  );

  it("takes one move while saving, then ignores presses on the outgoing step", async () => {
    const navigate = vi.fn();
    const mounted = await mountTrail("payroll", "https://trail.example/payroll/", navigate);
    try {
      await mounted.tour?.markDone("certify");
      await vi.advanceTimersByTimeAsync(600);
      const next = () => mounted.lens.dispatchEvent(new CustomEvent("lens-next"));
      next();
      next();
      await vi.advanceTimersByTimeAsync(50);
      next();
      await vi.advanceTimersByTimeAsync(50);
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(expect.stringContaining("step=permit"));
      expect(mounted.tour?.current?.id).toBe("permit");
    } finally {
      mounted.unmount();
    }
  });

  it("waits for the destination page before offering its action", async () => {
    const navigate = vi.fn();
    const mounted = await mountTrail("payroll", "https://trail.example/payroll/", navigate);
    try {
      const action = () => mounted.lens.shadowRoot?.querySelector('section.step [data-lens="act"]');
      await vi.advanceTimersByTimeAsync(100);
      expect(action()).toBeInstanceOf(HTMLButtonElement);
      await mounted.tour?.markDone("certify");
      await vi.advanceTimersByTimeAsync(600);
      expect(action()).toBeNull();
      await mounted.tour?.next();
      await vi.advanceTimersByTimeAsync(100);
      expect(navigate).toHaveBeenCalledWith(expect.stringContaining("step=permit"));
      expect(action()).toBeNull();
    } finally {
      mounted.unmount();
    }
  });

  it("offers Next on the receiving page only after the handoff completes", async () => {
    rememberDemo("trail", "/payroll/?tour=trail&step=certify");
    const mounted = await mountTrail("county", "https://trail.example/county/receipt");
    try {
      const next = () => mounted.lens.shadowRoot?.querySelector('section.step [data-lens="next"]');
      expect(mounted.lens.mode).toBe("free");
      expect(next()).toBeNull();
      mounted.tour?.ingest(SENT);
      await vi.advanceTimersByTimeAsync(600);
      expect(mounted.tour?.isDone("certify")).toBe(true);
      expect(mounted.lens.mode).toBe("guided");
      expect(next()).toBeInstanceOf(HTMLButtonElement);
    } finally {
      mounted.unmount();
    }
  });

  // Focus fell to the top of the page with every button the visitor pressed.
  it("the keyboard goes on to Next once the pressed button has gone", async () => {
    const { focusNext, tour } = await keeper();
    el("send").focus();
    tour.ingest(SENT);
    await vi.advanceTimersByTimeAsync(300);
    expect(focusNext).not.toHaveBeenCalled();
    el("send").remove();
    await vi.advanceTimersByTimeAsync(300);
    expect(focusNext).toHaveBeenCalledTimes(1);
  });

  it("nobody who is typing is interrupted", async () => {
    const { focusNext, tour } = await keeper();
    el("name").focus();
    tour.ingest(SENT);
    await vi.advanceTimersByTimeAsync(5000);
    expect(focusNext).not.toHaveBeenCalled();
    // Long after, leaving the field is no reason to move them either.
    el("name").blur();
    await vi.advanceTimersByTimeAsync(5000);
    expect(focusNext).not.toHaveBeenCalled();
  });

  it("the page its press opened takes the keyboard on", async () => {
    const first = await keeper();
    el("name").focus();
    first.tour.ingest(SENT);
    await vi.advanceTimersByTimeAsync(0);
    first.stop();
    el("name").blur();
    const tour = await TourEngine.create({
      app: "payroll",
      demo: "trail",
      href: () => "https://trail.example/payroll/sent",
      steps: TRAIL_TOUR,
      store: { ...memoryStore(), load: async () => first.tour.snapshot() },
    });
    const focusNext = vi.fn(() => true);
    focusKeeper(document, tour, { focusNext });
    await vi.advanceTimersByTimeAsync(300);
    expect(focusNext).toHaveBeenCalledTimes(1);
  });

  it("a control that can no longer be used counts as lost", () => {
    el("send").focus();
    expect(focusLost(document)).toBe(false);
    (el("send") as HTMLButtonElement).disabled = true;
    expect(focusLost(document)).toBe(true);
  });
});

describe("what a tab remembers", () => {
  it("is the demo under way, for the pages of any other", () => {
    expect(demoUnderWay("trail")).toBeUndefined();
    expect(continuingDemo("trail")).toBe(false);
    rememberDemo("trail", "/payroll/?tour=trail&step=certify");
    expect(demoUnderWay("trail")).toBeUndefined();
    expect(continuingDemo("trail")).toBe(true);
    expect(continuingDemo("sailing")).toBe(false);
    expect(demoUnderWay("sailing")).toEqual({ href: "/payroll/?tour=trail&step=certify" });
    leaveDemo("sailing");
    expect(demoUnderWay("sailing")).toBeDefined();
    leaveDemo("trail");
    expect(continuingDemo("trail")).toBe(false);
    expect(demoUnderWay("sailing")).toBeUndefined();
  });

  it("is once whether the step card opened the page", () => {
    expect(arrivedByTour()).toBe(false);
    arriveByTour();
    expect(arrivedByTour()).toBe(true);
    expect(arrivedByTour()).toBe(false);
  });
});
