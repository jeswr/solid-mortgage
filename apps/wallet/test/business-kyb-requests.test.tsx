// AUTHORED-BY Codex GPT-6
import { KYB_GRANTS, type KybGrantCode } from "@mortgage/content/business-kyb/grants";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { KybRequests } from "../src/sections/business-kyb/BusinessKyb.tsx";

const inbox = vi.fn();
vi.mock("../src/runtime.tsx", async (original) => ({
  ...(await original<typeof import("../src/runtime.tsx")>()),
  usePodData: () => ({ data: inbox() }),
  useWallet: () => ({}),
}));

afterEach(cleanup);

const row = (code: KybGrantCode, state: "active" | "revoked") => ({
  code,
  record: { code, state },
  spec: KYB_GRANTS[code],
});

test("after approval, withdrawal and approval again, the older request needs no answer", () => {
  // On reload the earlier request is still in the inbox, but the current agreement
  // names the newer request as its source.
  inbox.mockReturnValue({ pending: ["K1"], rows: [row("K1", "active")] });
  render(<KybRequests />);
  expect(screen.getByText(/Alder Bank \(can read\)/)).toBeTruthy();
  expect(screen.getByText("No request is waiting.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Decline" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
});

test("only the bank whose permission ended can ask again", () => {
  inbox.mockReturnValue({
    pending: ["K1", "K2"],
    rows: [row("K1", "revoked"), row("K2", "active")],
  });
  render(<KybRequests />);
  const alder = within(screen.getByTestId("kyb-request-k1"));
  expect(alder.getByRole("button", { name: "Approve" })).toBeTruthy();
  expect(alder.getByRole("button", { name: "Decline" })).toBeTruthy();
  expect(screen.queryByTestId("kyb-request-k2")).toBeNull();
  expect(screen.queryByText("No request is waiting.")).toBeNull();
});
