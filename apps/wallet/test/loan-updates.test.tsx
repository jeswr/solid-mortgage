// AUTHORED-BY GPT-6.3 Astra
import { DAY, LOAN, LOAN_PAYMENT } from "@mortgage/content/small-business-loan/facts";
import { LOAN_GRANTS } from "@mortgage/content/small-business-loan/grants";
import { forgetDeclined, wasDeclined } from "@mortgage/demo-kit/declined";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import {
  LoanHome,
  LoanRequests,
  LoanSharing,
} from "../src/sections/small-business-loan/SmallBusinessLoan.tsx";

type Status = "active" | "revoked" | "expired";
const row = (code: "S1" | "S2" | "S3", state?: Status) => ({
  code,
  record: state ? { state } : undefined,
  spec: LOAN_GRANTS[code],
});
let data: unknown;
let day: number = DAY.decision;
const approve = vi.fn();
let waiting = true;
vi.mock("@mortgage/content/small-business-loan/journey", () => ({
  pendingRequest: async () => (waiting ? "waiting" : undefined),
  approveApplication: async () => approve(),
  approveMonitoring: async () => approve(),
  withdrawMonitoring: async () => ({ reread: { status: 200 } }),
  repaidStep: async () => ({ reread: { status: 403 } }),
}));
vi.mock("@mortgage/content/small-business-loan/grants", async (original) => ({
  ...(await original<typeof import("@mortgage/content/small-business-loan/grants")>()),
  declineLoanRequest: async () => undefined,
}));
vi.mock("../src/runtime.tsx", async (original) => ({
  ...(await original<typeof import("../src/runtime.tsx")>()),
  usePodData: () => ({ data }),
  useWallet: () => ({
    day,
    run: async (action: (world: { day: number }) => Promise<unknown>) => action({ day }),
  }),
}));

afterEach(() => {
  cleanup();
  day = DAY.decision;
  forgetDeclined();
  waiting = true;
  approve.mockClear();
});

test.each(["Approve", "Decline"])(
  "%s in a stale tab cannot change an answered request",
  async (name) => {
    data = { pending: ["S2"], rows: [row("S2")] };
    render(<LoanRequests />);
    waiting = false;
    await act(async () => fireEvent.click(screen.getByRole("button", { name })));
    expect.soft(approve).not.toHaveBeenCalled();
    expect.soft(wasDeclined("S2")).toBe(false);
    expect(screen.queryByText(/already answered/i)).not.toBeNull();
  },
);

test.each(["S2", "S3"] as const)(
  "an approval of %s follows the pod when another tab ends it",
  async (code) => {
    data = { pending: [code], rows: [row(code)] };
    const page = render(<LoanRequests />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Approve" })));
    data = { pending: [], rows: [row(code, "active")] };
    page.rerender(<LoanRequests />);
    await screen.findByTestId("wallet-loan-approved");
    data =
      code === "S3"
        ? { pending: [code], rows: [row(code, "revoked")] }
        : { pending: [], rows: [row(code, "expired")] };
    page.rerender(<LoanRequests />);
    expect.soft(screen.queryByTestId("wallet-loan-approved")).toBeNull();
    expect(screen.queryByRole("button", { name: "Approve" }) !== null).toBe(code === "S3");
  },
);

test("a withdrawal confirmation tracks the separate 30-day permission across tabs", async () => {
  data = [row("S2", "active"), row("S3", "active")];
  const page = render(<LoanSharing />);
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /Withdraw the quarterly/ })),
  );
  data = [row("S2", "active"), row("S3", "revoked")];
  page.rerender(<LoanSharing />);
  expect((await screen.findByTestId("wallet-loan-withdrawn")).textContent).toContain("still runs");
  data = [row("S2", "expired"), row("S3", "revoked")];
  page.rerender(<LoanSharing />);
  expect(screen.getByTestId("wallet-loan-withdrawn").textContent).not.toContain("still runs");
});

test("the application spells out read access to all three delivery locations", () => {
  data = { pending: ["S2"], rows: [row("S2")] };
  const page = render(<LoanRequests />);
  const deliveries = /decision.*terms.*notice|decision.*notice.*terms/i;
  expect
    .soft(screen.queryByText("May read and write")?.nextElementSibling?.textContent)
    .toMatch(deliveries);
  data = [row("S2", "expired")];
  page.rerender(<LoanSharing />);
  expect(screen.queryByText("Could read and write")?.nextElementSibling?.textContent).toMatch(
    deliveries,
  );
});

test("the borrower's monthly payment matches the delivered terms to the cent", () => {
  data = { delivered: { terms: { ...LOAN, monthlyPaymentUsd: LOAN_PAYMENT } } };
  render(<LoanHome />);
  expect(screen.getByTestId("wallet-loan-terms").textContent).toContain("$3,059.44 a month");
});

test("the repayment receipt does not promise future updates from the bank", async () => {
  day = DAY.repaid;
  data = [row("S1", "active"), row("S2", "expired"), row("S3", "active")];
  const page = render(<LoanSharing />);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Loan repaid/ })));
  data = [row("S1", "active"), row("S2", "expired"), row("S3", "revoked")];
  page.rerender(<LoanSharing />);
  const receipt = (await screen.findByTestId("wallet-loan-withdrawn")).textContent;
  expect(receipt).toContain("refused by the vault");
  expect(screen.getByTestId("wallet-loan-grant-s1").textContent).toContain("May write");
  expect(receipt).not.toMatch(/still updates|will update/);
});
