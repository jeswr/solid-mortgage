// AUTHORED-BY GPT-6.3 Astra
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LoanCovenants } from "../src/sections/small-business-loan/Loan.tsx";

const assessment = { averageBalanceUsd: 75000, debtServiceCoverageRatio: 1.76 };
const refresh = vi.fn();
const testQuarter = vi.fn(async () => ({ months: [] }));
vi.mock("@mortgage/content/small-business-loan/browser", () => ({
  loanWorld: async () => ({}),
}));
vi.mock("@mortgage/content/small-business-loan/journey", () => ({
  quarterArrives: () => refresh(),
  loanIsOpen: async () => true,
}));
vi.mock("@mortgage/content/small-business-loan/lender", () => ({
  accessEndedOn: async () => undefined,
  readAssessment: async () => assessment,
  readCovenantTest: async () => undefined,
  readKeptCopies: async () => ({ notice: {} }),
  testQuarter: () => testQuarter(),
}));
vi.mock("../src/runtime.ts", async (original) => ({
  ...(await original<typeof import("../src/runtime.ts")>()),
  startDemo: async () => undefined,
}));

afterEach(cleanup);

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
  expect.soft(button.disabled).toBe(false);
  expect(screen.queryByTestId("lender-covenant-table")).toBeNull();
  fireEvent.click(button);
  expect(testQuarter).not.toHaveBeenCalled();
  await act(async () => finish());
  await waitFor(() => expect(testQuarter).toHaveBeenCalledTimes(1));
  expect(refresh).toHaveBeenCalledTimes(1);
});
