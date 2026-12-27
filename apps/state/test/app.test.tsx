// AUTHORED-BY Claude Opus 5.5
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { org } from "../src/org.ts";

const at = (path: string) => memoryLocation({ path }).hook;

afterEach(cleanup);

describe("State Online Services", () => {
  it("is the registry's state record, a fictional agency", () => {
    expect(org.slug).toBe("state");
    expect(org.actsAs).toBe("state");
    expect(org.themeColor).toBe("#17375E");
  });

  it("renders the home page with the band, the trust banner and the fictional line", () => {
    render(<App hook={at("/")} />);
    expect(screen.getByRole("heading", { level: 1, name: "Online services" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "State services" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByText(/State Online Services is a fictional organization\./)).toBeTruthy();
  });

  it("shows Driver Services with three numbered steps and the tour's action target", () => {
    const { container } = render(<App hook={at("/driver-services")} />);
    expect(screen.getByRole("heading", { level: 1, name: "Driver Services" })).toBeTruthy();
    expect(container.querySelectorAll("ol.steps > li")).toHaveLength(3);
    const button = container.querySelector<HTMLButtonElement>('[data-tour="state-update-licence"]');
    expect(button?.textContent).toBe("Update license");
    // Nothing is read yet in a test without pods, so there is nothing to update.
    expect(button?.disabled).toBe(true);
  });

  // It used to say "No address on file" and "No licence on record" while the record was opening.
  it("claims nothing about the record until it has been read", () => {
    render(<App hook={at("/driver-services")} />);
    expect(screen.getByRole("status").textContent).toBe("Opening your record…");
    expect(screen.queryByText(/No address on file|No licen[cs]e on record/)).toBeNull();
  });

  it("keeps the banner on a not-found route", () => {
    render(<App hook={at("/no-such-page")} />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });
});

describe("the Department of Revenue's business page", () => {
  const signedIn = (container: HTMLElement) =>
    container.querySelector("[data-demo-signed-in]")?.textContent ?? "";

  it("names Jordan Blake for Northwind in the trust banner, with the issue button", () => {
    const { container } = render(<App hook={at("/revenue")} />);
    expect(screen.getByRole("heading", { level: 1, name: "Department of Revenue" })).toBeTruthy();
    expect(signedIn(container)).toContain("Jordan Blake");
    expect(signedIn(container)).toContain("Northwind Logistics LLC");
    expect(signedIn(container)).not.toContain("Alex");
    const button = container.querySelector<HTMLButtonElement>(
      '[data-tour="state-revenue-issue-tax"]',
    );
    expect(button?.disabled).toBe(true);
  });

  it("keeps Alex on Driver Services", () => {
    const { container } = render(<App hook={at("/driver-services")} />);
    expect(signedIn(container)).not.toContain("Jordan Blake");
  });
});

describe("the band's links", () => {
  it.each([
    ["/", ["/", "/driver-services"]],
    ["/driver-services", ["/", "/driver-services"]],
    ["/revenue", ["/revenue"]],
  ])("on %s lead only to pages for whoever is signed in", (path, links) => {
    const { container } = render(<App hook={at(path)} />);
    const nav = container.querySelectorAll(".band-nav a");
    expect([...nav].map((a) => a.getAttribute("href"))).toEqual(links);
  });

  it("does not send Alex to Northwind's page from the list of services", () => {
    const { container } = render(<App hook={at("/")} />);
    expect(container.querySelector('a[href="/revenue"]')).toBeNull();
  });
});
