// AUTHORED-BY Claude Opus 5.5
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

afterEach(cleanup);

describe("Copperfield shell", () => {
  it("tells applicants what remains in Copperfield’s inbox after pre-qualification", () => {
    render(<App hook={memoryLocation({ path: "/" }).hook} />);
    const page = screen.getByRole("main").textContent;
    expect(page).not.toMatch(/all we learn|keep only the answer|we never see/i);
    expect(page).toMatch(/keep the proofs in our inbox/i);
    expect(page).toMatch(/limits/i);
  });

  it("keeps the trust banner and the fictional-organisation line on a not-found route", () => {
    render(<App hook={memoryLocation({ path: "/nowhere" }).hook} />);
    expect(screen.getByRole("heading", { name: "Nothing here." })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByText(/Copperfield Mortgage is a fictional organization\./)).toBeTruthy();
  });
});
