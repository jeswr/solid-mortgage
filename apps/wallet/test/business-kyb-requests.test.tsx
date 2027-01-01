// AUTHORED-BY Codex GPT-6
import { HOLDER, PATHS } from "@mortgage/content/business-kyb/facts";
import { KYB_GRANTS, type KybGrantCode } from "@mortgage/content/business-kyb/grants";
import { PodRequestError, podUrl } from "@mortgage/content/mortgage/world";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { KybRequests, KybSharing } from "../src/sections/business-kyb/BusinessKyb.tsx";

const inbox = vi.fn();
const run = vi.fn();
vi.mock("../src/runtime.tsx", async (original) => ({
  ...(await original<typeof import("../src/runtime.tsx")>()),
  usePodData: () => ({ data: inbox() }),
  useWallet: () => ({ run }),
}));

afterEach(cleanup);

const row = (code: KybGrantCode, state: "active" | "revoked") => ({
  code,
  record: { agreement: { permissions: [] }, code, state },
  spec: KYB_GRANTS[code],
});

test("a failed follow-up leaves Alder available without claiming the bank was refused", async () => {
  inbox.mockReturnValue([row("K1", "active"), row("K2", "active")]);
  render(<KybSharing />);
  const url = podUrl({ podOrigin: "https://pods.demo.test" }, HOLDER, PATHS.ownership);
  run.mockRejectedValueOnce(new PodRequestError("GET", url, 503));
  inbox.mockReturnValue([row("K1", "active"), row("K2", "revoked")]);
  fireEvent.click(screen.getByRole("button", { name: "Withdraw Brackenridge" }));
  expect((await screen.findByRole("alert")).textContent).toContain("503");
  expect(screen.getByTestId("kyb-grant-k2").textContent).toContain("Withdrawn");
  expect(screen.queryByTestId("kyb-withdrawn")).toBeNull();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Withdraw Alder" }).disabled).toBe(
    false,
  );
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
