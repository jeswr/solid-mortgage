// AUTHORED-BY Claude Opus 5.5
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

afterEach(cleanup);

describe("Marlow County Recorder", () => {
  it("renders the home page with the trust banner", () => {
    render(<App hook={memoryLocation({ path: "/" }).hook} />);
    expect(screen.getByRole("heading", { level: 1, name: "Recorder's Office" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });

  it("keeps the trust banner on a not-found route", () => {
    render(<App hook={memoryLocation({ path: "/no-such-page" }).hook} />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });
});

describe("the Treasurer's page", () => {
  it("is the Treasurer's office throughout, with its own clerk", () => {
    const { container } = render(<App hook={memoryLocation({ path: "/moving/treasurer" }).hook} />);
    const signedIn = container.querySelector("[data-demo-signed-in]")?.textContent;
    expect(signedIn).toContain("Denise Falk");
    expect(container.querySelector(".gov-office")?.textContent).toBe(
      "Office of the County Treasurer",
    );
    expect(container.querySelector(".gov-footer")?.textContent).toContain(
      "Marlow County Treasurer",
    );
    expect(document.title).toContain("Marlow County Treasurer");
    // It used to be signed in as the Recorder's clerk, under the Recorder's name and links.
    expect(container.textContent).not.toContain("Recorder");
  });
});
