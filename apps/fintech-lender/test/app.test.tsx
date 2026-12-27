// AUTHORED-BY Claude Opus 5.5
import { LOAN } from "@mortgage/content/small-dollar-lending/facts";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { org } from "../src/org.ts";

const at = (path: string) => memoryLocation({ path }).hook;

afterEach(cleanup);

describe("Finchly Loans", () => {
  it("is the registry's fintech-lender record, a fictional organisation", () => {
    expect(org.slug).toBe("fintech-lender");
    expect(org.actsAs).toBe("fintech-lender");
    expect(org.themeColor).toBe("#5B3FD1");
  });

  it("renders the home page with the big number, the trust banner and the fictional line", () => {
    render(<App hook={at("/")} />);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.getByText("$2,000")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Your loan" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByText(/Finchly Loans is a fictional organization\./)).toBeTruthy();
  });

  it("lists what Finchly asks to read, in plain words, with the tour's action target", () => {
    const { container } = render(<App hook={at("/apply")} />);
    expect(
      screen.getByRole("heading", { level: 2, name: "What Finchly asks to read" }),
    ).toBeTruthy();
    expect(container.querySelectorAll('[data-testid="fintech-access"] > li')).toHaveLength(4);
    expect(container.textContent).not.toMatch(/\bL1\b|\b40[13]\b|anchor/);
    const button = container.querySelector<HTMLButtonElement>('[data-tour="fintech-apply"]');
    expect(button?.textContent).toBe("Apply and share");
  });

  it("does not promise a quote or let Maya apply while her records are still loading", () => {
    render(<App hook={at("/apply")} />);
    const page = screen.getByRole("main");
    expect(page.textContent).not.toMatch(/Your quote|Pre-qualified|\$2,000/);
    expect(screen.getByRole("button", { name: "Apply and share" }).hasAttribute("disabled")).toBe(
      true,
    );
  });

  it("shows the servicing page's payments and the pay target", () => {
    const { container } = render(<App hook={at("/servicing")} />);
    expect(container.querySelectorAll(".schedule > li")).toHaveLength(LOAN.numberOfPayments);
    expect(container.querySelector('[data-tour="fintech-pay"]')?.textContent).toBe(
      "Make the payments",
    );
  });

  it("says who is using each page: Maya on her account, a named credit officer at the desk", () => {
    const signedIn = (path: string) => {
      const { container } = render(<App hook={at(path)} />);
      const text = container.querySelector("[data-demo-signed-in]")?.textContent ?? "";
      cleanup();
      return text;
    };
    expect(signedIn("/apply")).toContain("Maya Torres");
    expect(signedIn("/servicing")).toContain("Maya Torres");
    expect(signedIn("/decision")).toContain("Renata Osei, credit risk at Finchly");
  });

  it("keeps the banner on a not-found route", () => {
    render(<App hook={at("/no-such-page")} />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });
});
