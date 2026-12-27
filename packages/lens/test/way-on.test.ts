// AUTHORED-BY Claude Opus 5.6
// @vitest-environment jsdom
/** What a visitor needs to get on with a step: what to press, what is awaited, what went wrong. */
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { barText } from "../src/element.js";
import type { LensStep, SolidLens } from "../src/index.js";
import { LensModel } from "../src/model.js";
import { CONFIG, webid } from "./fixtures/registry.js";

const STEP: LensStep = {
  actionLabel: "Send",
  body: "A ranger is on duty. Press Send. The ranger then checks it.",
  canGoBack: true,
  chapter: "Permits",
  chips: [],
  done: false,
  headline: "Fernhollow reads only what the permit needs.",
  id: "permit",
  index: 3,
  realWorld: { stage: "Permit" },
  title: "Apply for a permit",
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
});
afterEach(() => document.body.replaceChildren());

function mount(step: LensStep | null = STEP): { lens: SolidLens; root: ShadowRoot } {
  const lens = document.createElement("solid-lens") as SolidLens;
  document.body.append(lens);
  lens.configure({ ...CONFIG, app: "county" });
  lens.setStep(step);
  lens.flush();
  return { lens, root: lens.shadowRoot as ShadowRoot };
}

type PodEntry = Extract<LensEntry, { source: "pod" }>;
type Party = "alex" | "bank" | "county" | "insurer" | "payroll";
let id = 2000;
const entry = (org: Party, pod: string, path: string, over: Partial<PodEntry> = {}): PodEntry => ({
  actor: { org, viaAgent: false, webid: webid(org) },
  at: "2026-08-31T09:00:00.000Z",
  id: id++,
  kind: "read",
  method: "GET",
  path: `/pods/${pod}${path}`,
  pod: pod as PodEntry["pod"],
  source: "pod",
  status: 200,
  tour: { demo: "trail", step: "permit" },
  ...over,
});
const write = (org: Party, pod: string, path: string, over: Partial<PodEntry> = {}) =>
  entry(org, pod, path, { kind: "write", method: "PUT", status: 201, ...over });

describe("the text of a phone's bar", () => {
  it("names the button to press apart from the story, once", () => {
    expect(barText(STEP)).toEqual({
      story: "A ranger is on duty. The ranger then checks it.",
      todo: "Press “Send”.",
    });
  });

  it("keeps the whole permission explanation when a tour needs it on the phone", () => {
    wide = false;
    const body = "A ranger asks for your permit. The shortcut approves. Press Send.";
    const { lens, root } = mount({ ...STEP, body, request: "review" });
    lens.configure({ ...CONFIG, app: "county", fullPhoneStory: true });
    lens.flush();
    expect(root.querySelector(".peek-story")?.textContent).toBe(
      "A ranger asks for your permit. The shortcut approves.",
    );
    expect(root.querySelector(".peek-todo")?.textContent).toBe("Press “Send”.");
  });

  it("shows one lead sentence and one instruction even when the step starts with the button", () => {
    wide = false;
    const body = "Press Send: the ranger checks your permit. A record stays in your vault.";
    const { root } = mount({ ...STEP, body });
    expect(root.querySelector(".peek-story")?.textContent).toBe("The ranger checks your permit.");
    expect(root.querySelector(".peek-todo")?.textContent).toBe("Press “Send”.");
    expect(root.querySelector("section.step")?.textContent).toContain(body);
  });

  it("does not echo a longer instruction or leave it cut in half above the button", () => {
    wide = false;
    const body = "A ranger is on duty. Press Send to ask the ranger for a permit.";
    const { root } = mount({ ...STEP, body });
    expect(root.querySelector(".peek-story")?.textContent).toBe("A ranger is on duty.");
    expect(root.querySelector(".peek-todo")?.textContent).toBe("Press “Send”.");
    expect(root.querySelector("section.step")?.textContent).toContain(body);
  });

  it("keeps what to look at on a step with nothing to press", () => {
    const look = { body: "The permit is out. It took a day. Look at who signed it." };
    expect(barText(look)).toEqual({
      story: "The permit is out. It took a day.",
      todo: "Look at who signed it.",
    });
  });

  // The bar cut the text at four lines, and what to press was often on the fifth.
  it("shows the instruction in an element that is never cut short", () => {
    wide = false;
    const { root } = mount({ ...STEP, body: `${"The ranger waits. ".repeat(30)}Press Send.` });
    expect(root.querySelector(".peek-todo")?.textContent).toBe("Press “Send”.");
    expect(root.querySelector(".peek-story")?.textContent).not.toContain("Press");
  });
});

describe("a step that is finishing", () => {
  const FINISHING: LensStep = {
    ...STEP,
    awaiting: [
      { kind: "write", path: "/certificates/first-aid", pod: "alex" },
      { kind: "verified", org: "county" },
    ],
    done: true,
    settling: true,
  };

  // Next stayed grey with nothing to say why.
  it("says what it is waiting for, on the card and on a phone's bar", () => {
    const { root } = mount(FINISHING);
    const said = root.querySelector(".step-settling")?.textContent;
    expect(said).toMatch(
      /^Finishing this step\. Still to arrive: .*first.aid.* and word from Fernhollow\.$/i,
    );
    wide = false;
    const phone = mount(FINISHING);
    expect(phone.root.querySelector('.peek-why[role="status"]')?.textContent).toBe(said);
  });
});

describe("“Do it for me”", () => {
  it("says it is at work", () => {
    wide = false;
    const { root } = mount({ ...STEP, acting: true });
    expect(root.querySelector(".peek-todo")?.textContent).toBe("Doing it for you…");
  });

  // It used to do nothing the visitor could see.
  it.each([
    ["no-button", "This step's button is not on the page"],
    ["refused", "The data vault refused a request that this step needs."],
    ["no-answer", "the step has not happened"],
  ] as const)("that did not work (%s) says so and offers to restart", (stuck, text) => {
    const { lens, root } = mount({ ...STEP, stuck });
    const card = root.querySelector('.step [role="status"]');
    expect(card?.textContent).toContain(text);
    let restarts = 0;
    lens.addEventListener("lens-restart", () => restarts++);
    root.querySelector<HTMLElement>('[data-lens="stuck-restart"]')?.click();
    expect(restarts).toBe(1);
    expect(root.querySelector('[data-lens="act"]')?.textContent).toBe("Try again");
    wide = false;
    expect(mount({ ...STEP, stuck }).root.querySelector(".peek-why")?.textContent).toContain(text);
  });
});

describe("the keyboard", () => {
  const at = (root: ShadowRoot) => {
    const active = root.activeElement as HTMLElement | null;
    return active?.dataset.lens ?? active?.dataset.bar;
  };
  it.each([
    ["the card", true],
    ["a phone's bar", false],
  ])("can be taken to Next and to the step's title on %s", (_, isWide) => {
    wide = isWide;
    const { lens, root } = mount({ ...STEP, done: true });
    expect(lens.focusNext()).toBe(true);
    expect(at(root)).toBe("next");
    lens.focusStep();
    expect(at(root)).toBe("title");
  });
});

describe("another demo under way", () => {
  it("is named in the step's place, with the way back", () => {
    const { lens, root } = mount(null);
    lens.setMode("free");
    lens.setUnderWay({ href: "/payroll/?tour=trail&step=certify" });
    lens.flush();
    expect(root.textContent).toContain("You are in the middle of a demo");
    expect(root.querySelector('[data-lens="under-way"]')?.getAttribute("href")).toBe(
      "/payroll/?tour=trail&step=certify",
    );
  });
});

describe("what each organisation did with the records", () => {
  const signedBy = (org: Party) => ({
    resource: { credential: { issuer: webid(org) }, types: [] } as unknown as PodEntry["resource"],
  });
  const model = (...entries: PodEntry[]) => {
    const m = new LensModel(CONFIG);
    for (const e of entries) m.push(e);
    return (org: Party) => m.notShared().find((p) => p.org.key === org);
  };

  // "Read: Permits / Did not see: Permits": it was worked out by drawer.
  it("never lists as unopened what it read, wrote or signed", () => {
    const of = model(
      write("payroll", "alex", "/certificates/first-aid"),
      write("alex", "alex", "/certificates/rope", signedBy("insurer")),
      write("county", "alex", "/permits/one"),
      entry("county", "alex", "/certificates/first-aid"),
      entry("insurer", "alex", "/profile/card"),
    );
    const county = of("county");
    expect(county?.read).toHaveLength(1);
    expect(county?.wrote).toHaveLength(1);
    expect(county?.notOpened).toHaveLength(2);
    for (const party of ["payroll", "county", "insurer"] as const) {
      const p = of(party);
      const touched = [...(p?.read ?? []), ...(p?.wrote ?? []), ...(p?.signed ?? [])];
      expect(p?.notOpened.filter((label) => touched.includes(label))).toEqual([]);
    }
    expect(of("insurer")?.signed).toHaveLength(1);
  });

  // "Did not open: Permit", two steps before there was one.
  it("does not name a record before anyone has written it", () => {
    const empty = { resource: { types: [] } as unknown as PodEntry["resource"] };
    const made = [
      write("alex", "alex", "/permits/one", empty),
      entry("alex", "alex", "/permits/one"),
      entry("county", "alex", "/certificates/first-aid"),
      entry("bank", "alex", "/certificates/first-aid"),
    ];
    expect(model(...made)("bank")?.notOpened).toEqual([]);
    const of = model(...made, write("county", "alex", "/permits/one"));
    expect(of("bank")?.notOpened).toHaveLength(1);
  });

  it("does not count a refused request as reading", () => {
    const of = model(
      write("payroll", "alex", "/certificates/first-aid"),
      entry("county", "alex", "/certificates/first-aid", { kind: "denied", status: 403 }),
    );
    expect(of("county")?.read).toEqual([]);
    expect(of("county")?.refused).toHaveLength(1);
    expect(of("county")?.notOpened).toHaveLength(1);
  });
});

describe("the detail of a step", () => {
  // It began with a screen of the organisations' own requests.
  it("folds organisations' own files into one line with a count", () => {
    const { lens, root } = mount();
    lens.push(entry("county", "county", "/cases/one"));
    lens.push(entry("county", "county", "/cases/two"));
    lens.push(entry("county", "alex", "/certificates/first-aid"));
    lens.flush();
    const panel = root.querySelector(".tabpanel:not([hidden])");
    const main = [...(panel?.children ?? [])].find((el) => el.matches("ol.entries"));
    expect(main?.querySelectorAll("li")).toHaveLength(1);
    expect(panel?.querySelector("details.behind summary")?.textContent).toBe(
      "Organizations’ own files and set-up: 2 requests",
    );
  });

  it("keeps what an organisation writes for others in view", () => {
    const m = new LensModel(CONFIG);
    const kept = m.push(write("county", "county", "/decisions/one"));
    const refused = m.push(entry("bank", "county", "/cases/one", { kind: "denied", status: 403 }));
    expect(kept && m.isHousekeeping(kept)).toBe(false);
    expect(refused && m.isHousekeeping(refused)).toBe(false);
  });
});
