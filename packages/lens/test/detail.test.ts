// AUTHORED-BY Claude Opus 5.6
// @vitest-environment jsdom
/**
 * What the Lens shows without being asked: the step, its buttons and one line on what Solid does.
 * Everything else is under "Show the detail", which stays as the visitor left it.
 */
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { LensStep, SolidLens } from "../src/index.js";
import { PREPARATION_STEP } from "../src/model-index.js";
import events from "./fixtures/events.json" with { type: "json" };
import { CONFIG } from "./fixtures/registry.js";

const LOG = events as LensEntry[];
const STEP: LensStep = {
  actionLabel: "Send",
  body: "Press Send.",
  canGoBack: true,
  chapter: "After the trip",
  chips: [{ kind: "denied", label: "Fernhollow" }],
  done: false,
  headline: "The ranger's access has ended.",
  id: "retry",
  index: 7,
  realWorld: { rule: "A ranger keeps the permit file.", stage: "Return" },
  title: "Try again",
  total: 7,
};

let wide = true;
beforeAll(async () => {
  window.matchMedia = ((query: string) => ({
    addEventListener: () => {},
    matches: query.includes("min-width") ? wide : false,
    media: query,
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  Element.prototype.animate = (() => ({
    cancel: () => {},
    finished: Promise.resolve(),
  })) as unknown as typeof Element.prototype.animate;
  globalThis.CSS ??= { escape: (text: string) => text.replace(/[^\w-]/g, "\\$&") } as typeof CSS;
  await import("../src/index.js");
});
beforeEach(() => {
  wide = true;
  localStorage.clear();
  document.body.replaceChildren();
});

function mount(step: LensStep | null = STEP, entries: LensEntry[] = []) {
  const lens = document.createElement("solid-lens") as SolidLens;
  document.body.append(lens);
  lens.configure({ ...CONFIG, app: "county" });
  if (step === null) lens.setMode("free");
  lens.setStep(step);
  lens.pushAll(entries, { replayed: true });
  lens.flush();
  const root = lens.shadowRoot as ShadowRoot;
  const toggle = root.querySelector(".detail-toggle") as HTMLButtonElement;
  const detail = root.getElementById(toggle.getAttribute("aria-controls") ?? "") as HTMLElement;
  return { detail, lens, root, toggle };
}
const where = (root: ShadowRoot) => root.querySelector(".where") as HTMLElement;

describe("the detail", () => {
  it("is closed beside a step, and holds the practice note, chips, map and log", () => {
    const { detail, root, toggle } = mount();
    expect(toggle.textContent).toBe("Show the detail");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(detail.hidden).toBe(true);
    for (const part of [".practice", ".chips", ".map", "[role=tablist]", ".ledger-link"])
      expect(detail.querySelector(part), part).not.toBeNull();
    expect(where(root).textContent).toBe(
      "What Solid does here once this step is doneThe ranger's access has ended.",
    );
  });

  it("stays as the visitor left it, on the next step and the next page", () => {
    const first = mount();
    first.toggle.click();
    expect(first.detail.hidden).toBe(false);
    expect(first.toggle.textContent).toBe("Hide the detail");
    first.lens.setStep({ ...STEP, id: "after" });
    first.lens.flush();
    expect(first.detail.hidden).toBe(false);
    const second = mount();
    expect(second.detail.hidden).toBe(false);
    second.toggle.click();
    expect(mount().detail.hidden).toBe(true);
    // The choice holds in free play too.
    expect(mount(null, LOG).detail.hidden).toBe(true);
  });

  it("is open in free play once there is something in the log, and shut beside the ending", () => {
    expect(mount(null).detail.hidden).toBe(true);
    const { detail, lens, root } = mount(null, LOG);
    expect(detail.hidden).toBe(false);
    lens.setEnd({ body: "Done.", links: [], title: "The trip is over" });
    lens.flush();
    expect(detail.hidden).toBe(true);
    expect(where(root).hidden).toBe(true);
  });

  it("opens for a view asked for by name, without making that the visitor's choice", () => {
    const { detail, lens, root } = mount();
    lens.view("not-shared");
    lens.flush();
    expect(detail.hidden).toBe(false);
    expect(root.querySelector("[aria-selected=true]")?.textContent).toBe("Not shared");
    expect(mount().detail.hidden).toBe(true);
  });

  it("is always open in present mode, with nothing to press", () => {
    localStorage.setItem("solid-lens:detail", "closed");
    const { detail, lens, toggle } = mount();
    lens.setMode("present");
    lens.flush();
    expect(detail.hidden).toBe(false);
    expect(toggle.parentElement?.hidden).toBe(true);
  });
});

describe("a refusal", () => {
  const denied = LOG[20] as LensEntry;

  it("is said beside the step, with who, what and why, while the detail is closed", () => {
    const { detail, lens, root } = mount(STEP, LOG.slice(0, 20));
    expect(where(root).querySelector(".lens-refusal")).toBeNull();
    lens.push(denied);
    lens.setStep({ ...STEP, done: true });
    lens.flush();
    expect(detail.hidden).toBe(true);
    expect(where(root).querySelector(".lens-refusal")?.textContent).toMatch(
      /^Refused\. Fernhollow tried to read Route plan \(grant withdrawn/,
    );
    // Beside the refusal, not in the detail: without it "refused" would claim too much.
    expect(where(root).querySelector("[data-caveat]")?.textContent).toMatch(
      /^Fernhollow still holds/,
    );
    expect(detail.querySelector("[data-caveat]")).toBeNull();
    // The next step has its own news.
    lens.setStep({ ...STEP, id: "after" });
    lens.flush();
    expect(where(root).querySelector(".lens-refusal")).toBeNull();
  });

  it("that the step does not wait for is left to the log", () => {
    const { lens, root } = mount({ ...STEP, expects: () => false });
    lens.push(denied);
    lens.flush();
    expect(where(root).querySelector(".lens-refusal")).toBeNull();
    expect(root.querySelector("ol.entries")?.textContent).toContain("refused");
  });

  it("is on a phone's collapsed sheet, which says what Solid does once a step is done", () => {
    wide = false;
    const { lens, root } = mount(STEP, LOG.slice(0, 20));
    const why = () => root.querySelector(".peek-why")?.textContent;
    expect(why()).toBe("Press “Send”.");
    lens.setStep({ ...STEP, done: true });
    lens.flush();
    expect(why()).toBe("What Solid does here: The ranger's access has ended.");
    lens.push(denied);
    lens.flush();
    expect(why()).toContain("Refused. Fernhollow tried to read Route plan");
  });
});

describe("requests that bring the pods to where a demo starts", () => {
  // A page opened by a direct link prepared the demo, and its writes read as the step's own.
  it("belong to no step: no chip, no news, no line in the step's log", () => {
    const write = LOG.find((e) => e.source === "pod" && e.kind === "write" && e.status < 300);
    if (write?.source !== "pod") throw new Error("the fixture log has no write");
    const step: LensStep = { ...STEP, chips: [{ kind: "pod write" }], done: true, id: "permit" };
    const seen = (root: ShadowRoot) => root.querySelector(".chip")?.getAttribute("data-seen");
    const prepared = {
      ...write,
      id: 9001,
      tour: { demo: "trail", step: PREPARATION_STEP },
    } as LensEntry;
    const { lens, root } = mount(step);
    lens.push(prepared);
    lens.flush();
    expect(seen(root)).toBe("false");
    expect(root.querySelector("ol.entries")).toBeNull();
    lens.setStep({ ...step, summary: true });
    lens.flush();
    expect(seen(root)).toBe("false");
    expect(where(mount(null, [prepared]).root).textContent).toContain("Nothing has reached");
    // The same write by the visitor counts.
    lens.push({ ...prepared, id: 9002, tour: { demo: "trail", step: "permit" } } as LensEntry);
    lens.flush();
    expect(seen(root)).toBe("true");
  });
});
