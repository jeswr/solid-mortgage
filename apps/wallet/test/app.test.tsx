// AUTHORED-BY Codex GPT-6
// AUTHORED-BY Claude Opus 5.5
import { forgetDeclined, rememberDeclined } from "@mortgage/demo-kit/declined";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { openSections } from "./open-sections.tsx";

const at = (path: string) => memoryLocation({ path }).hook;
/** The pods never start in jsdom: screens render their frame and wait, reading nothing. */
const never = new Promise<never>(() => undefined);

beforeAll(() => openSections(), 30_000);
afterEach(cleanup);

describe("Cairn shell", () => {
  it("renders the trust banner and the fictional-organisation line", () => {
    render(<App hook={at("/")} started={never} />);
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByText(/Cairn is a fictional organization\./)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Your data vault" })).toBeTruthy();
  });

  it("has a bottom tab bar with the current screen marked", () => {
    render(<App hook={at("/sharing")} started={never} />);
    const nav = screen.getByRole("navigation", { name: "Wallet" });
    const current = nav.querySelector('[aria-current="page"]');
    expect(current?.textContent).toBe("Sharing");
    expect(nav.querySelectorAll("a")).toHaveLength(5);
  });

  it("links to Prove with a full navigation, never a client-side route change", () => {
    const { container } = render(<App hook={at("/")} started={never} />);
    const link = container.querySelector<HTMLAnchorElement>('a[href="/wallet/prove"]');
    expect(link).not.toBeNull();
  });

  it("distinguishes shopping privately from sharing figures for the application", () => {
    render(<App hook={at("/")} started={never} />);
    const card = screen.getByRole("region", { name: /Prove without sharing/ });
    expect(card.textContent).not.toMatch(/never sees/);
    expect(card.textContent).toContain("without showing your exact figures");
    expect(card.textContent).toMatch(/apply.*permission.*see/i);
  });

  it("keeps the banner on a not-found route", () => {
    render(<App hook={at("/no-such-page")} started={never} />);
    expect(screen.getByRole("heading", { name: "Nothing here" })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
  });
});

describe("Northwind's decisions while the inbox loads", () => {
  afterEach(forgetDeclined);

  it.each([
    ["/kyb/requests", "K1"],
    ["/loan/requests", "S3"],
  ])("updates an open %s when another page answers %s", (path, code) => {
    render(<App hook={at(path)} started={never} holder="northwind" demoHolder="northwind" />);
    expect(screen.queryByTestId("wallet-declined")).toBeNull();
    act(() => rememberDeclined(code));
    expect(screen.getByTestId("wallet-declined").textContent).toContain("Declined");
    act(forgetDeclined);
    expect(screen.queryByTestId("wallet-declined")).toBeNull();
  });

  it.each([
    ["/kyb/requests", "K1"],
    ["/kyb/requests", "K2"],
    ["/loan/requests", "S2"],
    ["/loan/requests", "S3"],
  ])("keeps %s refusal %s visible without asking again", (path, code) => {
    rememberDeclined(code);
    render(<App hook={at(path)} started={never} holder="northwind" demoHolder="northwind" />);
    expect(screen.getByText(/Reading Northwind's inbox/)).toBeTruthy();
    const notice = screen.getByTestId("wallet-declined").textContent;
    expect(notice).toContain("Declined");
    expect(notice).toContain("saved answer");
    expect(notice).not.toContain("Nothing was shared");
    const again = screen.getByRole<HTMLButtonElement>("button", { name: "Let it ask again" });
    expect(again.disabled).toBe(true);
  });
});

describe("the small business loan screens", () => {
  it.each([
    ["/loan", "Northwind's loan"],
    ["/loan/requests", "Requests"],
    ["/loan/sharing", "Who has access"],
    ["/loan/ledger", "Access log"],
  ])("%s renders its frame and the trust banner", (path, title) => {
    render(<App hook={at(path)} started={never} holder="northwind" demoHolder="northwind" />);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeTruthy();
    expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Wallet" })).toBeTruthy();
  });

  it("starts the ledger's totals at zero, from the log and nothing else", () => {
    render(
      <App hook={at("/loan/ledger")} started={never} holder="northwind" demoHolder="northwind" />,
    );
    expect(screen.getByTestId("wallet-loan-issuers").textContent).toBe("0");
    expect(screen.getByTestId("wallet-loan-lenders").textContent).toBe("0");
    expect(screen.getByTestId("wallet-loan-decisions").textContent).toBe("0");
  });
});
