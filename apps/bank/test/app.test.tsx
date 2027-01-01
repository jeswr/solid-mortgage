// AUTHORED-BY Claude Opus 5.5
import * as loan from "@mortgage/content/small-business-loan/browser";
import { ACCOUNT_OPENED } from "@mortgage/content/small-business-loan/facts";
import { cashFlowScore } from "@mortgage/content/small-dollar-lending/account";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

const at = (path: string) => memoryLocation({ path }).hook;

afterEach(cleanup);

// Sections load on demand. Compiling one for the first time can outlast findBy's second on a
// busy machine, so have them ready before a test starts its clock.
beforeAll(async () => {
  await Promise.all([
    import("../src/sections/business-kyb/BusinessKyb.tsx"),
    import("../src/sections/small-business-loan/SmallBusinessLoan.tsx"),
  ]);
});

describe("Alder Bank before the pods connect", () => {
  it("renders the trust banner and the fictional-organisation line", () => {
    render(<App hook={at("/")} />);
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByText(/Alder Bank is a fictional organization\./)).toBeTruthy();
  });

  it("keeps Send disabled until the pods are there", () => {
    const { container } = render(<App hook={at("/share")} />);
    const button = container.querySelector<HTMLButtonElement>('[data-tour="bank-send"]');
    expect(button?.disabled).toBe(true);
  });

  it("names both checks still needed before Northwind's account opens", async () => {
    const { container } = render(<App hook={at("/kyb")} />);
    await screen.findByRole("heading", { name: "Business onboarding" });
    const steps = container.querySelector(".kyb-steps")?.textContent;
    expect(steps).toMatch(/Northwind certifies the ownership details/);
    expect(steps).toMatch(/verify .*identit/i);
  });

  it("gives the loan its own starting records and states the account year once", async () => {
    const { container } = render(<App hook={at("/business")} />);
    const note = await screen.findByTestId("bank-separate-story");
    expect(container.textContent?.split(ACCOUNT_OPENED)).toHaveLength(2);
    expect(note.textContent).toContain("fresh records");
    expect(note.textContent).toContain(`since ${ACCOUNT_OPENED}`);
  });

  it("waits for the account before offering to publish cash flow", async () => {
    // Hold the first read open. Without a configured runtime it can reject before findByRole.
    const read = vi.spyOn(loan, "loanWorld").mockImplementationOnce(() => new Promise(() => {}));
    render(<App hook={at("/business")} />);
    const publish = await screen.findByRole<HTMLButtonElement>("button", {
      name: "Keep my data vault up to date",
    });
    expect(read).toHaveBeenCalledOnce();
    expect(screen.getByTestId("bank-s1-state").textContent).toContain("checking");
    expect(publish.disabled).toBe(true);
  });

  it("keeps the banner on a not-found route", () => {
    render(<App hook={at("/no-such-page")} />);
    expect(screen.getByRole("heading", { name: "We could not find that page" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });
});

describe("who the bank shows as signed in", () => {
  it("gives the purpose of Alex's address without inventing an account date", async () => {
    const { container } = render(<App hook={at("/moving/address")} />);
    await screen.findByRole("heading", { name: "Address on file" });
    expect(container.textContent).not.toMatch(/customer since \d{4}/i);
    expect(screen.getByText("Alex Rivera · Statements and cards")).toBeTruthy();
  });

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

describe("Maya's bank account summary", () => {
  it("shows thirteen weeks, the parts that add up to the score, and says it is illustrative", async () => {
    const { container } = render(<App hook={at("/lending/cash-flow")} />);
    const score = await screen.findByTestId("bank-lending-score");
    expect(container.querySelectorAll(".sd-plot > .sd-week")).toHaveLength(13);
    expect(score.textContent).toContain(String(cashFlowScore()));
    expect(screen.getByText(/^Illustrative: a simple scorecard/)).toBeTruthy();
  });

  it("keeps every bar and balance inside the chart", async () => {
    const { container } = render(<App hook={at("/lending/cash-flow")} />);
    await screen.findByTestId("bank-lending-score");
    // The balance line once ran above the top of its own axis.
    const points = container.querySelector(".sd-line polyline")?.getAttribute("points") ?? "";
    const heights = points.split(" ").map((point) => Number(point.split(",")[1]));
    expect(heights).toHaveLength(13);
    for (const y of heights) {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
  });
});

/** The page's own links: the visitor stays in the demo the page belongs to. */
const hrefs = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll(`${selector} a`)].map((a) => a.getAttribute("href"));

describe("the header's links", () => {
  // Alex's Accounts, Share and Connected services used to be offered to Jordan and to Maya.
  it.each([
    ["/", ["/", "/", "/share", "/connected"]],
    ["/kyb", ["/kyb"]],
    ["/kyb/due-diligence", ["/kyb"]],
    ["/business", ["/business"]],
    ["/kyc", ["/kyc"]],
    ["/moving/address", ["/moving/address"]],
    ["/lending/loans", ["/lending/cash-flow", "/lending/cash-flow", "/lending/loans"]],
  ])("on %s stay in that page's demo", (path, links) => {
    const { container } = render(<App hook={at(path)} />);
    expect(hrefs(container, ".masthead")).toEqual(links);
  });
});
