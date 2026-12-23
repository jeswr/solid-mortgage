// AUTHORED-BY Claude Opus 5.5
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { sections } from "../src/sections/index.ts";
import { openSections } from "./open-sections.tsx";

const at = (path: string) => memoryLocation({ path }).hook;
/** The pods never start in jsdom: screens render their frame and wait, reading nothing. */
const never = new Promise<never>(() => undefined);

beforeAll(() => openSections("motor-claim"), 30_000);
afterEach(cleanup);

describe("Cairn's motor-claim screens", () => {
  it("registers four motor-claim sections under claim/", () => {
    expect(sections.filter((section) => section.demo === "motor-claim").map((s) => s.path)).toEqual(
      ["claim", "claim/requests", "claim/seen", "claim/sharing"],
    );
  });

  it.each([
    ["/claim", "Car claim"],
    ["/claim/requests", "Requests"],
    ["/claim/seen", "Who saw what"],
    ["/claim/sharing", "Who can open your claim"],
  ])("renders %s with its heading and the trust banner", (path, heading) => {
    render(<App hook={at(path)} started={never} />);
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Wallet" })).toBeTruthy();
  });

  it("shows what Alex entered before anything is saved, and lets Alex change it", () => {
    const { container } = render(<App hook={at("/claim")} started={never} />);
    const what = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "What happened" });
    expect(what.value).toContain("Another car backed out of the space");
    fireEvent.change(what, { target: { value: "It was raining." } });
    expect(what.value).toBe("It was raining.");
    expect(screen.getByText("Draft, not saved")).toBeTruthy();
    expect(screen.getAllByRole("img", { name: /bumper|tail light/ })).toHaveLength(2);
    const start = container.querySelector<HTMLButtonElement>('[data-tour="wallet-mc-start"]');
    expect(start?.disabled).toBe(true);
  });

  it("lists what the workshop did not see, from an empty log", () => {
    render(<App hook={at("/claim/seen")} started={never} />);
    const list = screen.getByTestId("mc-not-seen");
    expect(list.textContent).toContain("Driver's licence");
    expect(list.textContent).toContain("Other driver's details");
  });
});
