// AUTHORED-BY Claude Opus 5.5
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

const at = (path: string) => memoryLocation({ path }).hook;

afterEach(cleanup);
// No pod runtime in jsdom: the runtime logs that it was not configured, and screens show what
// they show before anything has been read.
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("Wrenfield app", () => {
  it.each(["/", "/property", "/quote", "/evidence", "/no-such-page"])(
    "renders the trust banner and the fictional-organisation line on %s",
    (path) => {
      render(<App hook={at(path)} />);
      expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
      expect(screen.getByText(/Wrenfield Mutual is a fictional organization\./)).toBeTruthy();
    },
  );

  it("offers to skip the form with the pod", () => {
    render(<App hook={at("/")} />);
    expect(screen.getByRole("link", { name: "Use my data vault to skip the form" })).toBeTruthy();
  });

  it("explains that only binding gives Wrenfield the records", () => {
    render(<App hook={at("/")} />);
    const intro = screen.getByRole("main").textContent;
    expect(intro).toMatch(/only when you bind coverage/i);
    expect(intro).not.toMatch(/see every fact/i);
  });

  it("does not ask the buyer to confirm a home that has not been shown", () => {
    render(<App hook={at("/property")} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/records/i);
    expect(screen.getByRole("link", { name: "Show my quote" }).getAttribute("href")).toBe("/quote");
  });

  it("labels the dwelling coverage and distinguishes a quote from binding", () => {
    render(<App hook={at("/quote")} />);
    expect(screen.getByText("Dwelling coverage")).toBeTruthy();
    expect(screen.getByRole("main").textContent).not.toMatch(/the quote uses your copy/i);
  });

  it("puts the Bind target on the quote screen, disabled until the pod allows it", () => {
    const { container } = render(<App hook={at("/quote")} />);
    const bind = container.querySelector<HTMLButtonElement>('[data-tour="insurer-bind"]');
    expect(bind?.textContent).toBe("Bind coverage");
    expect(bind?.disabled).toBe(true);
  });

  it("lists what the pod will share before anything is shared", () => {
    render(<App hook={at("/property")} />);
    expect(screen.getByText("Your property record")).toBeTruthy();
    expect(screen.getByText("Your copy of the appraisal")).toBeTruthy();
  });
});

describe("the frame of the car insurance pages", () => {
  // The claim pages used to say "Homeowner's insurance" at the foot.
  it.each([
    ["/", "Homeowner's insurance", "/"],
    ["/moving/policies", "Car insurance", "/moving/policies"],
    ["/claims", "Car insurance", "/claims"],
  ])("on %s names %s, and the wordmark stays there", (path, line, home) => {
    const { container } = render(<App hook={at(path)} />);
    expect(container.querySelector(".fineprint")?.textContent).toContain(line);
    expect(container.querySelector(".wordmark")?.getAttribute("href")).toBe(home);
  });
});
