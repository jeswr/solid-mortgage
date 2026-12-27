// AUTHORED-BY Claude Opus 5.5
import { EMPLOYMENT } from "@mortgage/content/small-dollar-lending/facts";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

const at = (path: string) => memoryLocation({ path }).hook;

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

// The section loads on demand. Compiling it for the first time can outlast findBy's second on a
// busy machine, so have it ready before a test starts its clock.
beforeAll(async () => {
  await import("../src/sections/small-dollar-lending/Income.tsx");
});

describe("Ledgerly before the pods connect", () => {
  it("uses Maya's employment record for the start date on her income statement", async () => {
    const { container } = render(<App hook={at("/lending")} />);
    await screen.findByRole("heading", { name: "Income statement" });
    const date = container.querySelector(".sd-lede time");
    expect(date?.getAttribute("datetime")).toBe(EMPLOYMENT.startDate);
    expect(date?.textContent).toBe(
      new Date(EMPLOYMENT.startDate).toLocaleDateString("en-US", {
        dateStyle: "long",
        timeZone: "UTC",
      }),
    );
  });

  it("renders the trust banner and the fictional-organisation line", () => {
    render(<App hook={at("/")} />);
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByText(/Ledgerly Payroll is a fictional organization\./)).toBeTruthy();
  });

  it("keeps Sign and send disabled until the pods are there", () => {
    const { container } = render(<App hook={at("/share")} />);
    const button = container.querySelector<HTMLButtonElement>('[data-tour="payroll-sign-send"]');
    expect(button?.disabled).toBe(true);
  });

  it.each([
    ["/lending", "Brightline Staffing", "Northfield"],
    ["/share", "Northfield", "Brightline Staffing"],
  ])("names the employer the page is about on %s", (path, employer, other) => {
    window.history.replaceState(null, "", `/payroll${path}`);
    const { container } = render(<App hook={at(path)} />);
    // The employer line used to name Alex's employer on Maya's pages too.
    expect(container.querySelector("header")?.textContent).toContain(employer);
    expect(container.querySelector("header")?.textContent).not.toContain(other);
  });

  it("keeps the banner on a not-found route", () => {
    render(<App hook={at("/no-such-page")} />);
    expect(screen.getByRole("heading", { name: "We could not find that page" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });
});

describe("the rail", () => {
  it.each([
    ["/", ["/", "/pay", "/share", "/verifications"]],
    ["/lending", ["/lending"]],
    ["/moving/address", ["/moving/address"]],
  ])("on %s shows only that demo's screens", (path, links) => {
    const { container } = render(<App hook={at(path)} />);
    const rail = container.querySelectorAll(".rail a");
    expect([...rail].map((a) => a.getAttribute("href"))).toEqual(links);
    expect(container.querySelector('.rail [aria-current="page"]')).not.toBeNull();
  });
});
