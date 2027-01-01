// AUTHORED-BY GPT-6.3 Astra
import { PodRequestError } from "@mortgage/content/mortgage/world";
import { monthsUpTo } from "@mortgage/content/small-business-loan/cash-flow";
import { DAY } from "@mortgage/content/small-business-loan/facts";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LoanCovenants } from "../src/sections/small-business-loan/Loan.tsx";

const assessment = { averageBalanceUsd: 75000, debtServiceCoverageRatio: 1.76 };
const calendar = createDemoCalendar("2026-01-05");
const months = monthsUpTo({ calendar }, DAY.cashFlow, DAY.quarter, DAY.decision).slice(-3);
const saved = {
  ...assessment,
  checkedAt: calendar.clock(DAY.quarter),
  debtServiceCoverageRatio: 1.52,
};
const readTest = vi.fn(async (): Promise<typeof saved | undefined> => undefined);
const readAgain = vi.fn(async () => ({ status: 200 }));
const ended = vi.fn(async (): Promise<Date | undefined> => undefined);
const refresh = vi.fn();
const testQuarter = vi.fn(async () => ({ months }));
const listeners = vi.hoisted(() => new Set<(event: object) => void>());
vi.mock("@mortgage/pod-runtime", async (original) => ({
  ...(await original<typeof import("@mortgage/pod-runtime")>()),
  onEvent: (listener: (event: object) => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
}));
vi.mock("@mortgage/content/small-business-loan/browser", () => ({
  loanWorld: async () => ({}),
}));
vi.mock("@mortgage/content/small-business-loan/journey", () => ({
  quarterArrives: () => refresh(),
  loanIsOpen: async () => true,
}));
vi.mock("@mortgage/content/small-business-loan/lender", () => ({
  accessEndedOn: () => ended(),
  readAgain: () => readAgain(),
  readAssessment: async () => assessment,
  readCovenantTest: () => readTest(),
  readKeptCopies: async () => ({ notice: {} }),
  testQuarter: () => testQuarter(),
}));
vi.mock("../src/runtime.ts", async (original) => ({
  ...(await original<typeof import("../src/runtime.ts")>()),
  startDemo: async () => undefined,
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

test("the quarter can be requested while the bank refreshes, but waits for expiry before reading", async () => {
  let finish = () => {};
  refresh.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  render(<LoanCovenants />);
  await waitFor(() => expect(refresh).toHaveBeenCalled());
  const button = screen.getByRole<HTMLButtonElement>("button", { name: "Run the quarter's test" });
  expect(button.disabled).toBe(false);
  expect(screen.queryByTestId("lender-covenant-table")).toBeNull();
  readTest.mockResolvedValue(saved);
  await act(async () => {
    fireEvent.click(button);
    await vi.dynamicImportSettled();
  });
  expect(button.disabled).toBe(true);
  expect(testQuarter).not.toHaveBeenCalled();
  await act(async () => finish());
  await screen.findByText("The result is in our credit file.");
  expect(testQuarter).toHaveBeenCalledTimes(1);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId("lender-covenant-table").textContent).toContain("1.52x");
  expect(screen.getByTestId("lender-quarter-months").querySelectorAll("tbody tr")).toHaveLength(3);
  expect(screen.queryByText("Not tested yet")).toBeNull();
});

test("a missing result in the credit file cannot appear as a successful quarterly test", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  render(<LoanCovenants />);
  await screen.findByTestId("lender-covenant-table");
  const button = screen.getByRole<HTMLButtonElement>("button", { name: "Run the quarter's test" });
  fireEvent.click(button);
  expect((await screen.findByRole("alert")).textContent).toMatch(/could not read the result/);
  expect(screen.queryByText("The result is in our credit file.")).toBeNull();
  expect(screen.queryByTestId("lender-quarter-months")).toBeNull();
  expect(button.disabled).toBe(false);

  readTest.mockResolvedValue(saved);
  fireEvent.click(button);
  await screen.findByText("The result is in our credit file.");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByTestId("lender-quarter-months").querySelectorAll("tbody tr")).toHaveLength(3);
  expect(button.disabled).toBe(true);
});

test("a refused bank update ends the wait without testing the old record", async () => {
  refresh.mockRejectedValueOnce(
    new PodRequestError("PUT", "https://northwind.example/finance/cash-flow", 403),
  );
  render(<LoanCovenants />);
  expect((await screen.findByRole("alert")).textContent).toMatch(/refused the quarterly update/);
  expect(screen.queryByText(/Checking the cash flow/)).toBeNull();
  expect(testQuarter).not.toHaveBeenCalled();

  readTest.mockResolvedValue(saved);
  fireEvent.click(screen.getByRole("button", { name: "Run the quarter's test" }));
  await screen.findByText("The result is in our credit file.");
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(testQuarter).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a previous read does not promise continued permission after a withdrawal", async () => {
  readTest.mockResolvedValue(saved);
  render(<LoanCovenants />);
  fireEvent.click(await screen.findByTestId("lender-read-again"));
  await screen.findByRole("status");
  ended.mockResolvedValue(calendar.clock(DAY.quarter + 1));
  for (const emit of listeners) emit({ source: "pod", pod: "business-lender", kind: "write" });
  await screen.findByTestId("lender-monitoring-ended");
  expect(screen.queryByText(/permission lasts/)).toBeNull();
});

test("a failed reread does not imply repayment or withdrawal", async () => {
  readTest.mockResolvedValue(saved);
  readAgain.mockResolvedValue({ status: 500 });
  render(<LoanCovenants />);
  fireEvent.click(await screen.findByTestId("lender-read-again"));
  expect((await screen.findByRole("alert")).textContent).toMatch(/could not read/);
  expect(screen.queryByTestId("lender-refused")).toBeNull();
});
