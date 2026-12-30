// AUTHORED-BY GPT-6.3 Astra
import { type AddressValue, NEW_ADDRESS } from "@mortgage/content/moving-house/facts";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { MovingAddress } from "../src/sections/moving-house/MovingHouse.tsx";

let address: AddressValue;
let emit: (entry: LensEntry) => void;
vi.mock("../src/runtime.tsx", async (original) => ({
  ...(await original<typeof import("../src/runtime.tsx")>()),
  usePodData: () => ({
    data: {
      product: { policies: new Set<string>() },
      record: { address, correctOnMovingDay: false, derivedFrom: new Set<string>() },
    },
  }),
  useWallet: () => ({ run: async () => undefined }),
}));
vi.mock("@mortgage/pod-runtime", async (original) => ({
  ...(await original<typeof import("@mortgage/pod-runtime")>()),
  onEvent: (notify: typeof emit) => {
    emit = notify;
    return () => undefined;
  },
  onReset: () => () => undefined,
}));

const event = (kind: "write" | "denied" | "read") =>
  emit({
    actor: { org: kind === "write" ? "alex" : "bank" },
    kind,
    method: kind === "write" ? "PUT" : "GET",
    path: "/profile/address",
    pod: "alex",
    source: "pod",
    status: kind === "denied" ? 403 : 200,
  } as LensEntry);

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("the bank's old read never counts as taking the correction, even before the log goes quiet", async () => {
  vi.useFakeTimers();
  address = { ...NEW_ADDRESS, unit: "Apt 9" };
  const page = render(<MovingAddress />);
  act(() => {
    event("write");
    event("read");
    vi.advanceTimersByTime(100);
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Save correction" }));
  });
  act(() => {
    address = NEW_ADDRESS;
    event("write");
    event("denied");
    page.rerender(<MovingAddress />);
  });
  expect.soft(screen.queryByText("Updated")).toBeNull();
  act(() => {
    vi.advanceTimersByTime(100);
  });
  const bank = screen.getByTestId("mh-reach-bank").textContent;
  expect(bank).toContain("Refused");
  expect(bank).toContain("14 Larch Lane, Apt 9");
});

test("a fresh page with only the log never guesses a refused reader's old unit", () => {
  vi.useFakeTimers();
  address = NEW_ADDRESS;
  render(<MovingAddress />);
  act(() => {
    event("read");
    event("write");
    event("denied");
    vi.advanceTimersByTime(100);
  });
  const bank = screen.getByTestId("mh-reach-bank").textContent;
  expect(bank).toContain("Refused");
  expect(bank).not.toContain("Apt 3");
});
