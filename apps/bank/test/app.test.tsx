// AUTHORED-BY Claude Opus 5.5
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

const at = (path: string) => memoryLocation({ path }).hook;

afterEach(cleanup);

describe("Alder Bank before the pods connect", () => {
  it("renders the trust banner and the fictional-organisation line", () => {
    render(<App hook={at("/")} />);
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByText(/Alder Bank is a fictional organisation\./)).toBeTruthy();
  });

  it("keeps Send disabled until the pods are there", () => {
    const { container } = render(<App hook={at("/share")} />);
    const button = container.querySelector<HTMLButtonElement>('[data-tour="bank-send"]');
    expect(button?.disabled).toBe(true);
  });

  it("keeps the banner on a not-found route", () => {
    render(<App hook={at("/no-such-page")} />);
    expect(screen.getByRole("heading", { name: "We could not find that page" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });
});

describe("who the bank shows as signed in", () => {
  const signedIn = (container: HTMLElement) =>
    container.querySelector("[data-demo-signed-in]")?.textContent ?? "";

  it("names Alex on the mortgage pages", () => {
    const { container } = render(<App hook={at("/share")} />);
    expect(signedIn(container)).toContain("Alex");
    expect(signedIn(container)).not.toContain("Jordan Blake");
    expect(container.querySelector(".masthead .signed-in")?.textContent).toContain("Alex");
  });

  it("names Jordan Blake for Northwind on the business banking page", () => {
    const { container } = render(<App hook={at("/business")} />);
    expect(signedIn(container)).toContain("Jordan Blake");
    expect(signedIn(container)).toContain("Northwind Logistics LLC");
    expect(signedIn(container)).not.toContain("Alex");
    const masthead = container.querySelector(".masthead .signed-in")?.textContent ?? "";
    expect(masthead).toContain("Jordan Blake");
    expect(masthead).not.toContain("Alex");
  });

  it("names the bank's own analyst on the staff page, never the customer", () => {
    const { container } = render(<App hook={at("/kyb/due-diligence")} />);
    const masthead = container.querySelector(".masthead .signed-in")?.textContent ?? "";
    for (const shown of [signedIn(container), masthead]) {
      expect(shown).toContain("Ruth Adeyemi");
      expect(shown).not.toContain("Jordan Blake");
      expect(shown).not.toContain("Alex");
    }
    // Staff have no online banking menu.
    expect(screen.queryByRole("link", { name: "Accounts" })).toBeNull();
  });

  it("names Maya on the small-dollar lending pages", () => {
    const { container } = render(<App hook={at("/lending/cash-flow")} />);
    expect(signedIn(container)).toContain("Maya");
    expect(signedIn(container)).not.toContain("Jordan Blake");
    expect(container.querySelector(".masthead .signed-in")?.textContent).toContain("Maya");
  });
});
