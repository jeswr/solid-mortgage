// AUTHORED-BY Claude Opus 5.6
// @vitest-environment jsdom
/** The card the Lens shows after the last step, and the before-and-after card's plain words. */
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { LensEnd, LensStep, SolidLens } from "../src/index.js";
import events from "./fixtures/events.json" with { type: "json" };
import { CONFIG } from "./fixtures/registry.js";

const END: LensEnd = {
  body: "Fernhollow checked one certificate. It asked for nothing else.",
  links: [
    { href: "/next", label: "Next: another trip" },
    { href: "/", label: "All trips" },
  ],
  title: "The trip is over",
};
const STEP = {
  canGoBack: true,
  chapter: "A chapter with quite a long name for a narrow panel",
  chips: [],
  day: 12,
  done: true,
  headline: "The trip ends.",
  id: "retry",
  index: 7,
  realWorld: { stage: "Return" },
  title: "Back home",
  total: 7,
} as unknown as LensStep;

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
  document.body.replaceChildren();
});

function mount(entries: LensEntry[]): { lens: SolidLens; root: ShadowRoot } {
  const lens = document.createElement("solid-lens") as SolidLens;
  document.body.append(lens);
  lens.configure({ ...CONFIG, app: "county" });
  lens.setStep(STEP);
  lens.pushAll(entries, { replayed: true });
  lens.flush();
  return { lens, root: lens.shadowRoot as ShadowRoot };
}
const LOG = events as LensEntry[];

describe("the ending", () => {
  it("takes the step's place: title, what changed, facts from the log, links and Restart", () => {
    const { lens, root } = mount(LOG);
    lens.setMode("free");
    lens.setEnd(END);
    lens.focusEnd();
    const zone = root.querySelector(".step");
    expect(zone?.getAttribute("aria-label")).toBe("End of the demo");
    expect(zone?.querySelector("h3")?.textContent).toBe("The trip is over");
    expect(root.activeElement).toBe(zone?.querySelector("h3"));
    expect(
      [...(zone?.querySelectorAll(".end-facts li") ?? [])].map((li) => li.textContent),
    ).toEqual([
      "5 organizations took part",
      "4 records in Alex's data vault opened by 2 organizations",
      "2 requests Alex's data vault refused",
    ]);
    expect([...(zone?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href"))).toEqual([
      "/next",
      "/",
    ]);
    let restarts = 0;
    lens.addEventListener("lens-restart", () => restarts++);
    zone?.querySelector<HTMLElement>('[data-lens="restart"]')?.click();
    expect(restarts).toBe(1);
  });

  it("leaves out a fact that is nothing, and says one as one", () => {
    const { lens, root } = mount(LOG.filter((e) => e.source === "pod" && e.id === 7));
    lens.setEnd(END);
    lens.flush();
    expect([...root.querySelectorAll(".end-facts li")].map((li) => li.textContent)).toEqual([
      "1 organization took part",
      "1 record in Alex's data vault opened by 1 organization",
    ]);
  });

  it("goes when closed, and when the host clears it", () => {
    const { lens, root } = mount(LOG);
    lens.setEnd(END);
    lens.flush();
    expect(lens.hasAttribute("ended")).toBe(true);
    root.querySelector<HTMLElement>(".end .close")?.click();
    lens.flush();
    expect(root.querySelector(".end")).toBeNull();
    expect(lens.hasAttribute("ended")).toBe(false);
  });

  it("a collapsed phone sheet says it is over and carries the main link", () => {
    wide = false;
    const { lens, root } = mount(LOG);
    lens.setMode("free");
    lens.setEnd(END);
    lens.flush();
    expect(root.querySelector(".peek-title")?.textContent).toContain("The trip is over");
    expect(root.querySelector(".peek-why")?.textContent).toBe(
      "Fernhollow checked one certificate. It asked for nothing else.",
    );
    expect(root.querySelector(".peek a.btn")?.getAttribute("href")).toBe("/next");
    root.querySelector<HTMLElement>('[data-bar="more"]')?.click();
    lens.flush();
    expect(lens.collapsed).toBe(false);
  });
});

describe("the step card", () => {
  it("says the count and the day in full; the chapter is a tooltip and the log's heading", () => {
    const { root } = mount([]);
    const meta = root.querySelector(".step-meta");
    // It used to be cut to "4 When the jo…" between the two.
    expect(meta?.getAttribute("title")).toContain("A chapter with quite");
    expect(meta?.textContent).not.toContain("A chapter with quite");
    expect(meta?.textContent).toContain("Step 7 of 7");
    expect(meta?.querySelector(".day")?.textContent).toContain("(simulated)");
  });

  it("says allowed and refused in words; the status stays in the markup and the Raw tab", () => {
    const { lens, root } = mount(LOG.slice(0, 20));
    lens.push(LOG[20] as LensEntry);
    lens.flush();
    const card = root.querySelector('[data-pinned="compare"]');
    expect(card?.querySelector(".ok")?.textContent).toMatch(/Allowed.*Route plan/);
    expect(card?.querySelector(".no")?.textContent).toMatch(/Refused.*Route plan/);
    expect(card?.querySelector("[data-status='403']")).not.toBeNull();
    expect(card?.textContent).not.toMatch(/\b(200|403)\b|GET|rule-/);
  });
});
