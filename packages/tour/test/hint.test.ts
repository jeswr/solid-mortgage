// AUTHORED-BY Claude Opus 5.6
// @vitest-environment jsdom
/** The pill that points at a step's button when it is off the screen. */
import { afterEach, describe, expect, it } from "vitest";
import { targetHint, whereIs } from "../src/hint.js";

// jsdom has no CSS.escape; the names in these tests need no escaping.
globalThis.CSS ??= { escape: (value: string) => value } as typeof CSS;

afterEach(() => document.body.replaceChildren());

describe("whereIs", () => {
  const at = (top: number, height = 40) => ({ bottom: top + height, height, top });
  it("says below, above, or nothing when the button can be seen", () => {
    expect(whereIs(at(900), 800)).toBe("below");
    expect(whereIs(at(-200), 800)).toBe("above");
    expect(whereIs(at(400), 800)).toBeUndefined();
  });
  it("says nothing for a button that is not laid out", () => {
    expect(whereIs(at(900, 0), 800)).toBeUndefined();
  });
  it("keeps the shortcut until both edges clear the projector's bottom panel", () => {
    expect(whereIs(at(371, 32), 392)).toBe("below");
    expect(whereIs(at(360, 32), 392)).toBeUndefined();
    expect(whereIs(at(-5, 32), 392)).toBe("above");
    // A target taller than the visible region cannot fit even when centered.
    expect(whereIs(at(-54, 500), 392)).toBeUndefined();
  });
});

describe("targetHint", () => {
  it("points at an off-screen button above the Lens's sheet, and goes there when pressed", () => {
    const button = document.createElement("button");
    button.setAttribute("data-tour", "send");
    let scrolled = false;
    button.scrollIntoView = () => {
      scrolled = true;
    };
    // In a 768 px window, 700 is on screen until the sheet covers the bottom of the page.
    button.getBoundingClientRect = () => ({ bottom: 720, height: 40, top: 680 }) as DOMRect;
    document.body.append(button);
    let sheetOpen = false;
    const hint = targetHint(document, () => sheetOpen);
    const pill = document
      .querySelector("[data-tour-hint]")
      ?.shadowRoot?.querySelector("button") as HTMLButtonElement;
    hint.show("send");
    expect(pill.hidden).toBe(true);
    hint.inset(158);
    expect(pill.hidden).toBe(false);
    expect(pill.textContent).toContain("below");
    // A link on the page already leads to this action. A floating hint would cover the app.
    button.setAttribute("data-tour-inline-hint", "");
    hint.refresh();
    expect(pill.hidden).toBe(true);
    button.removeAttribute("data-tour-inline-hint");
    hint.refresh();
    expect(pill.hidden).toBe(false);
    // An open sheet hides the page, so it used to sit on the Lens and lead under it.
    sheetOpen = true;
    hint.refresh();
    expect(pill.hidden).toBe(true);
    sheetOpen = false;
    hint.refresh();
    pill.click();
    expect(scrolled).toBe(true);
    expect(document.activeElement).toBe(button);
    hint.show(undefined);
    expect(pill.hidden).toBe(true);
    hint.remove();
    expect(document.querySelector("[data-tour-hint]")).toBeNull();
  });
});
