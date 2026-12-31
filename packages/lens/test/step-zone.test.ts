// AUTHORED-BY Claude Opus 5.6
// @vitest-environment jsdom
/** What the Lens says beside a step: practice and its source, chips, the log and the phone bar. */
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { beforeAll, describe, expect, it } from "vitest";
import type { LensConfig, LensStep, SolidLens } from "../src/index.js";
import events from "./fixtures/events.json" with { type: "json" };
import { CONFIG, webid } from "./fixtures/registry.js";

const STEP: LensStep = {
  actionLabel: "Send",
  canGoBack: true,
  chapter: "Permits",
  chips: [{ kind: "pod read", label: "Fernhollow" }],
  done: false,
  headline: "Fernhollow reads only what the permit needs.",
  id: "permit",
  index: 3,
  realWorld: {
    rule: "A ranger checks the certificate before a permit is issued.",
    source: { href: "https://trail.example/rules", label: "Trail rules, 4" },
    stage: "Permit",
  },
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
  // jsdom has no CSS.escape; the map looks drawers up by path with it.
  globalThis.CSS ??= { escape: (text: string) => text.replace(/[^\w-]/g, "\\$&") } as typeof CSS;
  await import("../src/index.js");
});

function mount(
  step: LensStep = STEP,
  config: Omit<LensConfig, "app"> = CONFIG,
): { lens: SolidLens; root: ShadowRoot } {
  const lens = document.createElement("solid-lens") as SolidLens;
  document.body.append(lens);
  lens.configure({ ...config, app: "county" });
  lens.setStep(step);
  lens.flush();
  return { lens, root: lens.shadowRoot as ShadowRoot };
}

type PodLensEntry = Extract<LensEntry, { source: "pod" }>;

it("keeps Next unavailable while a required summary is saving", () => {
  const { actionLabel: _, ...summary } = STEP;
  const step = { ...summary, summary: true, mustDo: true };
  const { lens, root } = mount(step);
  const forward = () => root.querySelector('[data-lens="next"]');
  expect(forward()?.textContent).toMatch(/^Next/);
  expect(forward()?.getAttribute("aria-disabled")).toBe("true");
  lens.setStep({ ...step, done: true, mustDo: false });
  lens.flush();
  expect(forward()?.hasAttribute("aria-disabled")).toBe(false);
  lens.remove();
});

const read = (id: number, org: "alex" | "county", path: string): PodLensEntry => ({
  actor: { org, viaAgent: false, webid: webid(org) },
  at: "2026-08-31T09:00:00.000Z",
  id,
  kind: "read",
  method: "GET",
  path: `/pods/alex${path}`,
  pod: "alex",
  source: "pod",
  status: 200,
  tour: { demo: "trail", step: "permit" },
});

describe("the step card", () => {
  it.each(["data-lens", "data-bar"])(
    "moves just once on a double-click and still accepts a keyboard press (%s)",
    (attribute) => {
      wide = attribute === "data-lens";
      const { lens, root } = mount({ ...STEP, done: true });
      try {
        let moves = 0;
        lens.addEventListener("lens-next", () => moves++);
        const next = root.querySelector<HTMLButtonElement>(`[${attribute}="next"]`);
        next?.dispatchEvent(new MouseEvent("click", { detail: 1 }));
        next?.dispatchEvent(new MouseEvent("click", { detail: 2 }));
        expect(moves).toBe(1);
        next?.click();
        expect(moves).toBe(2);
      } finally {
        lens.remove();
        wide = true;
      }
    },
  );

  it.each(["data-lens", "data-bar"])(
    "keeps Leave tour in place across a background read (%s)",
    (attribute) => {
      wide = attribute === "data-lens";
      const { lens, root } = mount();
      try {
        lens.setAttribute("pausable", "");
        lens.setStep({ ...STEP, request: "declined" });
        lens.flush();
        const leave = () => root.querySelector<HTMLButtonElement>(`[${attribute}="leave"]`);
        const pressed = leave();
        expect(pressed).toBeInstanceOf(HTMLButtonElement);
        lens.push(read(931, "alex", "/profile/card"));
        lens.flush();
        expect(leave()).toBe(pressed);
      } finally {
        lens.remove();
        wide = true;
      }
    },
  );

  it("shows the rule as practised and links its source", () => {
    const { lens, root } = mount();
    const practice = root.querySelector(".practice");
    expect(practice?.textContent).toContain("In practice: Permit");
    expect(practice?.textContent).toContain("A ranger checks the certificate");
    expect(practice?.querySelector("a")?.getAttribute("href")).toBe("https://trail.example/rules");
    lens.remove();
  });

  it("does not say done, or lead with Next, while the step is still finishing", () => {
    const { lens, root } = mount({ ...STEP, done: true, settling: true });
    expect(root.querySelector(".step")?.textContent).toContain("Finishing this step");
    expect(root.querySelector(".step")?.textContent).not.toContain("Step done");
    expect(root.querySelector('[data-lens="next"]')?.className).toBe("btn");
    lens.remove();
  });

  it("treats a looking-back step's chips as seen from the earlier steps", () => {
    const { lens, root } = mount({ ...STEP, id: "ledger", summary: true });
    lens.pushAll(events as LensEntry[], { replayed: true });
    lens.flush();
    expect(root.querySelector(".chip")?.getAttribute("data-seen")).toBe("true");
    expect(root.querySelector(".chip")?.textContent).toContain("data vault read: Fernhollow");
    lens.remove();
  });
});

/** The step is waiting for the ranger to read the certificate. */
const WAITING: LensStep = {
  ...STEP,
  expects: (e) => e.source === "pod" && e.kind === "read" && e.actor.org === "county",
  expectsKind: (kind) => kind === "pod read",
};
const seen = (root: ShadowRoot) =>
  [...root.querySelectorAll(".chip")].map((c) => c.getAttribute("data-seen") === "true");

describe("the chips of a step", () => {
  // The page's own reads as it opened lit "vault read: Fernhollow" before anything was pressed.
  it("light only for the entry the step waits for", () => {
    const { lens, root } = mount(WAITING);
    lens.push(read(931, "alex", "/certificates/first-aid"));
    lens.flush();
    expect(seen(root)).toEqual([false]);
    lens.push(read(932, "county", "/certificates/first-aid"));
    lens.flush();
    expect(seen(root)).toEqual([true]);
    lens.remove();
  });

  it("stay lit when a reload replays the log", () => {
    const { lens, root } = mount({ ...WAITING, done: true });
    lens.push(read(933, "county", "/certificates/first-aid"), { replayed: true });
    lens.flush();
    expect(seen(root)).toEqual([true]);
    lens.remove();
  });

  it("of one kind, or of a kind the step names no entry for, wait until the step is done", () => {
    const step: LensStep = {
      ...WAITING,
      chips: [
        { kind: "pod read", label: "Certificate" },
        { kind: "pod read", label: "Route" },
        { kind: "pod write", label: "Permit" },
      ],
    };
    const { lens, root } = mount(step);
    lens.push(read(934, "county", "/certificates/first-aid"));
    lens.push({ ...read(935, "county", "/permits/1"), kind: "write", method: "PUT" });
    lens.flush();
    expect(seen(root)).toEqual([false, false, false]);
    lens.setStep({ ...step, done: true });
    lens.flush();
    expect(seen(root)).toEqual([true, true, true]);
    lens.remove();
  });
});

describe("the access withdrawn card", () => {
  const rule = {
    agent: webid("county"),
    inherited: false,
    modes: ["Read" as const],
    resource: "/certificates/first-aid",
  };
  const change = (id: number, granted: (typeof rule)[], revoked: (typeof rule)[]) =>
    ({
      ...read(id, "alex", "/certificates/first-aid.acl"),
      acl: { granted, revoked },
      kind: granted.length > 0 ? "grant" : "revoke",
      method: "PUT",
    }) as PodLensEntry;

  it("shows in its own step only, and promises a refusal only when one comes next", () => {
    const { lens, root } = mount({ ...STEP, refusedNext: ["county"] });
    lens.push(change(941, [rule], []));
    lens.push(change(942, [], [rule]));
    lens.flush();
    const card = () => root.querySelector('[data-pinned="revoked"]');
    expect(card()?.textContent).toContain("Next: see what Fernhollow gets now.");
    lens.setStep(STEP);
    lens.flush();
    expect(card()?.textContent).toContain("Access withdrawn");
    expect(card()?.textContent).not.toContain("Next:");
    // It used to stay, in red, over the next step.
    lens.setStep({ ...STEP, id: "after" });
    lens.flush();
    expect(card()).toBeNull();
    lens.remove();
  });
});

describe("the log of a step", () => {
  it("folds the holder's own reads away and counts a repeated line once", () => {
    const { lens, root } = mount();
    lens.push(read(901, "alex", "/profile/card"));
    lens.push(read(902, "county", "/certificates/first-aid"));
    lens.push(read(903, "county", "/certificates/first-aid"));
    lens.push(read(904, "alex", "/profile/card"));
    lens.flush();
    const panel = root.querySelector(".tabpanel:not([hidden])");
    // Not `:scope > ol.entries`: jsdom finds nothing for it inside a shadow root.
    const main = [...(panel?.children ?? [])].find((el) => el.matches("ol.entries"));
    expect(main?.querySelectorAll("li")).toHaveLength(1);
    expect(main?.textContent).toContain("×2");
    const own = panel?.querySelector("details.own");
    expect(own?.querySelector("summary")?.textContent).toBe("Alex's own app: 2 reads");
    lens.remove();
  });

  it.each([
    ["alex", "HEAD", "Alex"],
    ["county", "GET", "Fernhollow"],
  ] as const)(
    "reports a missing record instead of a successful read by %s",
    (actor, method, name) => {
      const { lens, root } = mount(STEP, {
        ...CONFIG,
        labels: { "/certificates/first-aid": "First-aid certificate" },
      });
      lens.setMode("free");
      lens.push({ ...read(910, actor, "/certificates/first-aid"), method, status: 404 });
      lens.flush();
      expect(root.querySelector(".headline")?.textContent).toBe(
        `${name} looked for First-aid certificate · not found`,
      );
      lens.remove();
    },
  );

  it("calls a resource by the name the host gives it", () => {
    const { lens, root } = mount(STEP, {
      ...CONFIG,
      labels: { "/certificates/first-aid": "First-aid certificate" },
    });
    lens.push(read(911, "county", "/certificates/first-aid"));
    lens.flush();
    expect(root.querySelector("ol.entries")?.textContent).toContain("First-aid certificate");
    lens.remove();
  });
});

describe("the vault map", () => {
  it("names a drawer in full, without a bare number beside it", () => {
    const { lens, root } = mount(STEP, {
      ...CONFIG,
      drawers: [{ label: "Sharing agreements", path: "/policies/" }],
    });
    lens.push(read(920, "county", "/policies/1"));
    lens.flush();
    const drawer = root.querySelector('.drawer[data-path="/policies/"]');
    expect(drawer?.querySelector("text.dl")?.textContent).toBe("Sharing agreements");
    // "Medicines 17" for four medicines: the count was of small records, and did not say so.
    expect(drawer?.textContent).toBe("Sharing agreements");
    expect(drawer?.getAttribute("aria-label")).toContain("1 record seen");
    lens.remove();
  });

  it("shows a drawer the host did not lay out only once something is in it", () => {
    const { lens, root } = mount();
    lens.push({ ...read(921, "county", "/claims/none"), status: 404 });
    lens.flush();
    expect(root.querySelector('.drawer[data-path="/claims/"]')).toBeNull();
    lens.remove();
  });
});

describe("the short version of the tour", () => {
  it("names the step being run, ignores presses meanwhile, then says what was done", () => {
    const { lens, root } = mount({ ...STEP, done: true, running: "Collect the certificate" });
    expect(root.querySelector(".step")?.textContent).toContain("Running: Collect the certificate");
    let presses = 0;
    lens.addEventListener("lens-next", () => presses++);
    // Still there, so a keyboard user keeps their place, but it does nothing.
    root.querySelector<HTMLButtonElement>('[data-lens="next"]')?.click();
    expect(presses).toBe(0);
    lens.setStep({ ...STEP, doneForYou: ["Collect the certificate", "Rent the gear"] });
    lens.flush();
    expect(root.querySelector(".for-you")?.textContent).toBe(
      "Done for you: Collect the certificate; Rent the gear.",
    );
    root.querySelector<HTMLButtonElement>('[data-lens="next"]')?.click();
    expect(presses).toBe(1);
    lens.remove();
  });

  it("offers no Skip on a step later ones depend on, and says when one could not be run", () => {
    const { lens, root } = mount({ ...STEP, mustDo: true, couldNotRun: true });
    expect(root.querySelector('[data-lens="next"]')).toBeNull();
    expect(root.querySelector('[data-lens="act"]')).not.toBeNull();
    expect(root.querySelector(".for-you")?.textContent).toContain("could not be run for you");
    lens.remove();
  });
});

describe("the collapsed sheet on a phone", () => {
  it("carries the whole title and the step's buttons, and asks the page for room", () => {
    wide = false;
    const insets: number[] = [];
    const onInset = (ev: Event) =>
      insets.push((ev as CustomEvent<{ bottom: number }>).detail.bottom);
    document.addEventListener("lens-inset", onInset);
    const { lens, root } = mount({ ...STEP, body: "Press Send. Fernhollow then checks it." });
    expect(root.querySelector(".peek-title")?.textContent).toContain("Apply for a permit");
    // What to do, without opening the sheet: it used to be hidden behind a chevron.
    expect(root.querySelector(".peek-why")?.textContent).toBe(
      "Fernhollow then checks it.Press “Send”.",
    );
    const acted: string[] = [];
    lens.addEventListener("lens-act", () => acted.push("act"));
    root.querySelector<HTMLElement>('[data-bar="act"]')?.click();
    expect(acted).toEqual(["act"]);
    expect(insets.at(-1)).toBeGreaterThan(64);
    document.removeEventListener("lens-inset", onInset);
    lens.remove();
    wide = true;
  });
});

describe("a step whose earlier ones have not happened", () => {
  const LATE: LensStep = { ...STEP, body: "Press Send.", earlier: { left: 4 } };
  const button = (root: ShadowRoot, name: string) =>
    root.querySelector<HTMLButtonElement>(`[data-lens="${name}"]`);

  it("says so before the step's own text, and offers to do them or start over", () => {
    const { lens, root } = mount(LATE);
    const text = root.querySelector(".step")?.textContent ?? "";
    const said = "This step follows on from 4 earlier ones that have not happened yet.";
    expect(text).toContain(said);
    expect(text.indexOf(said)).toBeLessThan(text.indexOf("Press Send."));
    const heard: string[] = [];
    for (const name of ["lens-earlier", "lens-restart", "lens-act", "lens-next"])
      lens.addEventListener(name, () => heard.push(name));
    for (const name of ["earlier", "from-start", "act", "next"]) button(root, name)?.click();
    expect(heard).toEqual(["lens-earlier", "lens-restart", "lens-act", "lens-next"]);
    // One button leads.
    expect([...root.querySelectorAll(".step .primary")].map((b) => b.textContent)).toEqual([
      "Do them for me",
    ]);
    lens.setStep({ ...LATE, earlier: { left: 1 } });
    lens.flush();
    expect(root.querySelector(".earlier")?.textContent).toContain(
      "This step follows on from an earlier one that has not happened yet.",
    );
    lens.remove();
  });

  it("names the one being done, and takes no second press", () => {
    const { lens, root } = mount(LATE);
    button(root, "earlier")?.focus();
    lens.setStep({ ...LATE, earlier: { left: 3, running: "pack" }, running: "Pack the tent" });
    lens.flush();
    expect(root.querySelector('.earlier [role="status"]')?.textContent).toBe(
      "Doing the earlier steps for you: Pack the tent…",
    );
    let heard = 0;
    for (const name of ["lens-earlier", "lens-restart", "lens-act"])
      lens.addEventListener(name, () => heard++);
    for (const name of ["earlier", "from-start", "act"]) button(root, name)?.click();
    expect(heard).toBe(0);
    expect((root.activeElement as HTMLElement)?.dataset.lens).toBe("earlier");
    lens.remove();
  });

  // What the back offices did meanwhile lit the chips of the step on the card.
  it("does not count what arrives meanwhile as the step's own", () => {
    const { lens, root } = mount({
      ...LATE,
      earlier: { left: 3, running: "pack" },
      running: "Pack the tent",
    });
    const { tour: _, ...untagged } = read(951, "county", "/certificates/first-aid");
    lens.push(untagged);
    lens.flush();
    expect(seen(root)).toEqual([false]);
    lens.remove();
  });

  it("then says how many were done", () => {
    const { lens, root } = mount({ ...STEP, ranEarlier: 4 });
    expect(root.querySelector(".for-you")?.textContent).toBe("Done for you: 4 earlier steps.");
    expect(root.querySelector(".earlier")).toBeNull();
    lens.remove();
  });

  it("offers it on a phone's collapsed bar, in place of the step's own button", () => {
    wide = false;
    const { lens, root } = mount(LATE);
    lens.collapsed = true;
    lens.flush();
    expect(root.querySelector(".peek")?.textContent).toContain("follows on from 4 earlier ones");
    // The sentence makes room for it: beside the buttons it squeezed them on a phone.
    lens.setStep({ ...LATE, earlier: { left: 3, running: "pack" }, running: "Pack the tent" });
    lens.flush();
    expect(root.querySelector(".peek-why")?.textContent).toBe(
      "Doing the earlier steps for you: Pack the tent…",
    );
    expect(root.querySelector(".peek-actions")?.textContent).not.toContain("Pack the tent");
    const labels = [...root.querySelectorAll(".peek-actions button")].map((b) => b.textContent);
    expect(labels).toEqual(["Do them for me", "‹ Back", "Skip ›"]);
    wide = true;
    lens.remove();
  });
});
