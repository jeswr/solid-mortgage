// AUTHORED-BY Claude Opus 5.5
import { ORGS } from "@mortgage/content/orgs";
import { configure } from "@mortgage/pod-runtime";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { sections } from "../src/sections/index.ts";
import { openSections } from "./open-sections.tsx";

const at = (path: string) => memoryLocation({ path }).hook;
/** The pods never start in jsdom: screens render their frame and wait, reading nothing. */
const never = new Promise<never>(() => undefined);

configure({ app: "wallet", holder: "rosa", registry: ORGS });

beforeAll(() => openSections("medication-handover"), 30_000);
afterEach(cleanup);

describe("Cairn's medication-handover screens", () => {
  it("registers five health sections for the medication handover", () => {
    expect(sections.filter((s) => s.demo === "medication-handover").map((s) => s.path)).toEqual([
      "health",
      "health/requests",
      "health/sharing",
      "health/shared",
      "health/ledger",
    ]);
  });

  it("shows Rosa's Health screen with the not-clinical-guidance line", () => {
    render(<App hook={at("/health")} started={never} holder="rosa" demoHolder="rosa" />);
    expect(screen.getByRole("heading", { level: 1, name: "Health" })).toBeTruthy();
    expect(screen.getByText(/Not clinical guidance\./)).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Wallet" })).toBeTruthy();
  });

  it("sends another holder to Rosa's own view", () => {
    render(<App hook={at("/health/requests")} started={never} holder="alex" demoHolder="rosa" />);
    // Rosa's menu is not Alex's, so he is shown none.
    expect(screen.queryByRole("navigation", { name: "Wallet" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open it as Rosa" }));
    expect(screen.getByText(/Signed in as Rosa/)).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Wallet" })).toBeTruthy();
  });

  it("shows Alex's Shared with me only to Alex", () => {
    render(<App hook={at("/health/shared")} started={never} holder="alex" demoHolder="rosa" />);
    expect(screen.getByRole("heading", { level: 1, name: "Shared with me" })).toBeTruthy();
    expect(screen.getByText(/you cannot change them/)).toBeTruthy();
    cleanup();
    render(<App hook={at("/health/shared")} started={never} holder="rosa" demoHolder="rosa" />);
    expect(screen.getByRole("button", { name: "Open it as Alex" })).toBeTruthy();
  });

  it("renders the ledger's totals, counted from an empty log", () => {
    const { container } = render(
      <App hook={at("/health/ledger")} started={never} holder="rosa" demoHolder="rosa" />,
    );
    const metrics = [...container.querySelectorAll("[data-metric]")].map((li) =>
      li.getAttribute("data-metric"),
    );
    expect(metrics).toEqual([
      "medication-handover.lists",
      "medication-handover.writers",
      "medication-handover.readers",
      "medication-handover.changes",
      "medication-handover.attributed",
      "medication-handover.denied",
    ]);
  });
});
