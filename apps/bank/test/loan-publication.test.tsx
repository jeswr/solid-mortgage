// AUTHORED-BY GPT-6.3 Astra
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { BusinessBanking } from "../src/sections/small-business-loan/SmallBusinessLoan.tsx";

vi.mock("@mortgage/content/small-business-loan/browser", () => ({
  loanWorld: async () => ({ fetchAs: () => vi.fn() }),
}));
vi.mock("@mortgage/content/small-business-loan/cash-flow", () => ({
  cashFlowVersions: async () => [],
  monthsUpTo: () => [],
}));
vi.mock("@mortgage/content/small-business-loan/grants", () => ({
  loanGrantInForce: vi
    .fn()
    .mockResolvedValueOnce(false)
    .mockImplementation(() => new Promise(() => {})),
}));
vi.mock("@mortgage/content/small-business-loan/journey", () => ({
  publishCashFlowStep: async () => ({ url: "cash-flow" }),
}));
vi.mock("@mortgage/content/mortgage/world", () => ({ statusOf: async () => 403 }));

afterEach(cleanup);

test("a signed publication and the permission agree while the next read is pending", async () => {
  render(<BusinessBanking />);
  await screen.findByText(/not given yet/);
  const button = screen.getByRole<HTMLButtonElement>("button", {
    name: "Keep my data vault up to date",
  });
  fireEvent.click(button);
  await screen.findByTestId("bank-read-back");
  expect.soft(screen.getByTestId("bank-s1-state").textContent).toContain("active");
  expect(button.disabled).toBe(true);
});
