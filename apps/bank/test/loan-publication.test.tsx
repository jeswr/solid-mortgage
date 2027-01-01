// AUTHORED-BY GPT-6.3 Astra
import { PodRequestError } from "@mortgage/content/mortgage/world";
import { loanGrantInForce } from "@mortgage/content/small-business-loan/grants";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  loanGrantInForce: vi.fn(async () => false),
}));
vi.mock("@mortgage/content/small-business-loan/journey", () => ({
  publishCashFlowStep: async () => ({ url: "cash-flow" }),
}));
vi.mock("@mortgage/content/mortgage/world", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mortgage/content/mortgage/world")>()),
  statusOf: async () => 403,
}));

afterEach(() => {
  cleanup();
  vi.mocked(loanGrantInForce).mockReset();
});

test.each([
  [new Error("Offline"), /could not check/i],
  [new PodRequestError("GET", "cash-flow", 403), /vault refused/i],
] as const)(
  "blocks publication after a failed first read (%s) until retry succeeds",
  async (error, message) => {
    vi.mocked(loanGrantInForce).mockRejectedValueOnce(error);
    render(<BusinessBanking />);
    const button = screen.getByRole<HTMLButtonElement>("button", {
      name: "Keep my data vault up to date",
    });
    expect((await screen.findByRole("alert")).textContent).toMatch(message);
    expect(button.disabled).toBe(true);
    expect(screen.getByTestId("bank-s1-state").textContent).not.toContain("checking");

    let finish!: (allowed: boolean) => void;
    vi.mocked(loanGrantInForce).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const retry = screen.getByRole("button", { name: "Check again" });
    retry.focus();
    fireEvent.click(retry);
    await waitFor(() => expect(loanGrantInForce).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId("bank-s1-state"));
    expect(screen.getByTestId("bank-s1-state").textContent).toContain("checking");
    expect(button.disabled).toBe(true);
    await act(async () => finish(false));
    await screen.findByText(/not given yet/);
    expect(document.activeElement).toBe(screen.getByTestId("bank-s1-state"));
    expect(button.disabled).toBe(false);
    expect(loanGrantInForce).toHaveBeenCalledTimes(2);
  },
);

test("a signed publication and the permission agree while the next read is pending", async () => {
  vi.mocked(loanGrantInForce)
    .mockResolvedValueOnce(false)
    .mockImplementationOnce(() => new Promise(() => {}));
  render(<BusinessBanking />);
  await screen.findByText(/not given yet/);
  const button = screen.getByRole<HTMLButtonElement>("button", {
    name: "Keep my data vault up to date",
  });
  fireEvent.click(button);
  await screen.findByTestId("bank-read-back");
  await waitFor(() => expect(loanGrantInForce).toHaveBeenCalledTimes(2));
  expect.soft(screen.getByTestId("bank-s1-state").textContent).toContain("active");
  expect(button.disabled).toBe(true);
});
