// AUTHORED-BY GPT-6.3 Astra
import {
  type AddressValue,
  DAY,
  NEW_ADDRESS,
  NEW_ADDRESS_AS_SAVED,
  OLD_ADDRESS,
} from "@mortgage/content/moving-house/facts";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { MovingAddress } from "../src/sections/moving-house/MovingHouse.tsx";

let address: AddressValue;
let day = 1;
const written = vi.fn();
let emit: (entry: LensEntry) => void;
vi.mock("@mortgage/content/moving-house/journey", () => ({
  correctUnit: async (world: { day: number }) => written(world.day),
  saveNewAddress: async (world: { day: number }) => written(world.day),
}));
vi.mock("../src/runtime.tsx", async (original) => ({
  ...(await original<typeof import("../src/runtime.tsx")>()),
  usePodData: () => ({
    data: {
      product: { policies: new Set<string>() },
      record: { address, correctOnMovingDay: false, derivedFrom: new Set<string>() },
    },
  }),
  setWalletDay: (next: number) => {
    day = next;
  },
  useWallet: () => ({
    run: async (action: (world: { day: number }) => Promise<void>) => action({ day }),
  }),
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
  day = 1;
  written.mockClear();
  vi.useRealTimers();
});

test("outside the guide a move follows closing, and the correction comes a week later", async () => {
  address = OLD_ADDRESS;
  const page = render(<MovingAddress />);
  fireEvent.click(screen.getByRole("button", { name: "Save address" }));
  await screen.findByText("Saved once, in your data vault");
  expect.soft(written).toHaveBeenLastCalledWith(DAY.moved);
  expect.soft(day).toBe(DAY.moved);
  address = NEW_ADDRESS_AS_SAVED;
  page.rerender(<MovingAddress />);
  expect.soft(screen.queryByText(/address you shared/i)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Save correction" }));
  await screen.findByRole("button", { name: "Save correction" });
  expect.soft(written).toHaveBeenLastCalledWith(DAY.correction);
  expect(day).toBe(DAY.correction);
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
