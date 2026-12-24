// AUTHORED-BY Claude Opus 5.5
import { screenName } from "@mortgage/content/reusable-kyc/facts";
import { ACTION_TARGETS, TOUR } from "@mortgage/content/reusable-kyc/tour";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { IdentityFile } from "../src/IdentityFile.tsx";
import { org } from "../src/org.ts";

const at = (path: string) => memoryLocation({ path }).hook;

afterEach(cleanup);

describe("Pennant Card", () => {
  it("is the registry's card-issuer record, a fictional card issuer", () => {
    expect(org.slug).toBe("card-issuer");
    expect(org.actsAs).toBe("card-issuer");
    expect(org.themeColor).toBe("#B3122B");
    expect(org.organisation).toBe("Pennant Card");
  });

  it("renders the offer page with the trust banner and the fictional line", () => {
    render(<App hook={at("/")} />);
    expect(screen.getByRole("heading", { level: 1, name: /Pennant Everyday Card/ })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Pennant" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByText(/Pennant Card is a fictional organisation\./)).toBeTruthy();
  });

  it("offers one main way, keeps the long form folded, and has the buttons the tour presses", () => {
    const { container } = render(<App hook={at("/apply")} />);
    expect(screen.getByRole("heading", { level: 1, name: /Apply for/ })).toBeTruthy();
    const form = screen.getByText("Or fill in the form and send photos of your ID");
    expect(form.closest("details")?.open).toBe(false);
    expect(container.querySelectorAll(".button.primary")).toHaveLength(1);
    const use = container.querySelector('[data-tour="card-use-verified-identity"]');
    const check = container.querySelector('[data-tour="card-check-identity"]');
    expect(use?.textContent).toBe("Use verified identity");
    expect(check?.textContent).toBe("Check identity");
    // "Ask again" appears only once Pennant has a record of a check, which needs the pods.
    expect(container.querySelector('[data-tour="card-refresh-identity"]')).toBeNull();
  });

  describe("Pennant's identity file", () => {
    const file = (withdrawnAt?: Date) =>
      render(
        <IdentityFile
          claims={{
            address: "14 Larch Lane, Marlow, OH 43004",
            birthDate: "1991-04-12",
            checks: [
              { date: "2019-03-14", description: "Photo ID inspected", method: "Documentary" },
            ],
            name: "Alex Rivera",
          }}
          checkedAt={new Date("2026-09-17T10:22:00Z")}
          certifiedOn="2026-08-14"
          screening={screenName("Alex Rivera")}
          {...(withdrawnAt === undefined ? {} : { withdrawnAt })}
        >
          <p>Ask</p>
        </IdentityFile>,
      ).container;

    it("answers a compliance head: how fresh, who screens, what is kept, who is liable", () => {
      const container = file();
      expect(container.querySelectorAll(".gates .pass")).toHaveLength(4);
      expect(screen.getByText(/Photo ID, Mar 14, 2019/)).toBeTruthy();
      expect(screen.getByTestId("card-screening").textContent).toContain("simulated list");
      expect(screen.getByText(/5 years after the account closes or goes dormant/)).toBeTruthy();
      const liability = screen.getByTestId("card-liability").textContent;
      // The answer itself is not folded away: it was the last thing a visitor thought to open.
      const answer = screen.getByText(/^Alder answers for its own checks/);
      expect(answer.closest("details")).toBeNull();
      expect(liability).toContain("KRS-RA-0042");
      expect(liability).toContain("31 CFR 1020.220(a)(6)");
    });

    it("shows a withdrawn statement as failed, with when Pennant found out", () => {
      const container = file(new Date("2026-09-18T09:35:00Z"));
      expect(container.querySelector('[data-gate="status"]')?.className).toBe("fail");
      expect(container.querySelector('[data-gate="status"]')?.textContent).toContain(
        "Sep 18, 2026, 9:35 AM",
      );
      expect(container.querySelectorAll(".gates .pass")).toHaveLength(3);
    });
  });

  it("owns the tour's card-issuer steps, all on the apply page", () => {
    const owned = TOUR.filter((step) => step.app === "card-issuer");
    expect(owned.map((step) => step.id)).toEqual([
      "card-consent",
      "card-verify",
      "not-shared",
      "used-up",
    ]);
    expect(new Set(owned.map((step) => step.path))).toEqual(new Set(["apply"]));
    for (const target of ["card-use-verified-identity", "card-check-identity"]) {
      expect(ACTION_TARGETS).toContain(target);
    }
    expect(ACTION_TARGETS).toContain("card-refresh-identity");
  });

  it("keeps the banner on a not-found route", () => {
    render(<App hook={at("/no-such-page")} />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });
});
