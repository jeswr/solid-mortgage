// AUTHORED-BY Codex GPT-6
import { longDate, PAYMENT_DAYS } from "@mortgage/content/small-dollar-lending/facts";
import { act, cleanup, fireEvent, isInaccessible, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

const bank = vi.hoisted(() => ({
  accepted: true,
  decision: "active",
  paid: false,
  servicing: "active",
  read: vi.fn<() => Promise<number>>(),
}));

vi.mock("../src/runtime.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/runtime.ts")>()),
  appWorld: async () => ({}),
  journey: async () => ({ finchlyTriesBankSummary: bank.read }),
  usePodState: () => ({
    outcome: {
      state: "ok",
      value: bank,
    },
  }),
}));

const servicing = memoryLocation({ path: "/servicing" }).hook;
const check = () =>
  fireEvent.click(screen.getByRole("button", { name: "Let Finchly try your bank summary now" }));

afterEach(() => {
  cleanup();
  bank.accepted = true;
  bank.decision = "active";
  bank.paid = false;
  bank.servicing = "active";
  bank.read.mockReset();
});

describe("Finchly's repayment schedule", () => {
  it.each([
    [false, false, "Sample payment"],
    [true, false, "Scheduled payment"],
    [true, true, "Paid installment"],
  ] as const)("makes every %s/%s date and its status audible", (accepted, paid, label) => {
    bank.accepted = accepted;
    bank.paid = paid;
    render(<App hook={servicing} />);
    for (const [index, day] of PAYMENT_DAYS.entries()) {
      const text = screen.getByText(`${label} ${index + 1}, ${longDate(day)}`);
      expect(isInaccessible(text)).toBe(false);
    }
  });

  it.each([
    ["revoked", "because you ended its access"],
    ["expired", "because its permission expired"],
  ])("explains why the record is missing after servicing was %s", (state, reason) => {
    bank.paid = true;
    bank.servicing = state;
    render(<App hook={servicing} />);
    expect(screen.getByTestId("fintech-paid-not-added").textContent).toContain(reason);
  });
});

describe("Finchly's bank summary check", () => {
  it("drops the previous result when the decision permission ends during servicing", async () => {
    bank.read.mockResolvedValueOnce(200).mockResolvedValueOnce(403);
    const page = render(<App hook={servicing} />);
    check();
    expect(await screen.findByText(/permission still stands/)).toBeTruthy();

    bank.decision = "expired";
    page.rerender(<App hook={servicing} />);
    expect(screen.getByTestId("fintech-permissions").textContent).toContain("Ended");
    expect(screen.queryByTestId("fintech-refresh")).toBeNull();
    check();
    expect((await screen.findByRole("alert")).textContent).toContain("Refused by your data vault");
  });

  it.each([401, 403])("reports a refusal for %i", async (status) => {
    bank.read.mockResolvedValueOnce(status);
    render(<App hook={servicing} />);
    check();
    expect((await screen.findByRole("alert")).textContent).toContain("Refused by your data vault");
  });

  it.each([404, 500])("does not claim the vault refused a failed read (%i)", async (status) => {
    bank.read.mockResolvedValueOnce(status);
    render(<App hook={servicing} />);
    check();
    expect((await screen.findByRole("alert")).textContent).toMatch(/could not check/i);
  });

  it("ignores an old response that arrives after withdrawal and a new check", async () => {
    let finish!: (status: number) => void;
    const pending = new Promise<number>((resolve) => {
      finish = resolve;
    });
    bank.read.mockReturnValueOnce(pending).mockResolvedValueOnce(403);
    const page = render(<App hook={servicing} />);
    await act(async () => {
      check();
    });
    expect(bank.read).toHaveBeenCalledOnce();
    bank.decision = "revoked";
    page.rerender(<App hook={servicing} />);
    check();
    expect(await screen.findByRole("alert")).toBeTruthy();
    await act(async () => finish(200));
    expect(screen.getByRole("alert").textContent).toContain("Refused by your data vault");
    expect(screen.queryByText(/permission still stands/)).toBeNull();
  });

  it("replaces a previous success with a retryable error if a new request fails", async () => {
    const error = new Error("Offline");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    bank.read.mockResolvedValueOnce(200).mockRejectedValueOnce(error).mockResolvedValueOnce(200);
    render(<App hook={servicing} />);
    check();
    expect(await screen.findByText(/permission still stands/)).toBeTruthy();
    check();
    expect((await screen.findByRole("alert")).textContent).toMatch(/try again/i);
    expect(log).toHaveBeenCalledWith(error);
    expect(screen.queryByText(/permission still stands/)).toBeNull();
    check();
    expect(await screen.findByText(/permission still stands/)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
