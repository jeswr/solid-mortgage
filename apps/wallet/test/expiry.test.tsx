// AUTHORED-BY Claude Opus 5.6
/**
 * When the wallet applies end dates: for Alex and for the holder it shows, on the day the demo is
 * on, and never on a day left over from another demo. What each pass ends is tested against the
 * real pod server in content/test/expiry.test.ts and beside each journey.
 */
import { ORGS } from "@mortgage/content/orgs";
import { HOLDER_IDS, type HolderId } from "@mortgage/demo-kit/registry";
import { configure } from "@mortgage/pod-runtime";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const passes: Array<[HolderId, number]> = [];
const failOnce = { on: false };
vi.mock("../src/expiry.ts", async (original) => ({
  ...(await original<typeof import("../src/expiry.ts")>()),
  applyHolderExpiries: async (holder: HolderId, world: { day: number }) => {
    if (failOnce.on) {
      failOnce.on = false;
      throw new Error("the pod did not answer");
    }
    passes.push([holder, world.day]);
  },
}));

const { EXPIRY_HOLDERS } = await import("../src/expiry.ts");
const { setWalletDay, useWallet, WalletProvider } = await import("../src/runtime.tsx");

configure({ app: "wallet", holder: "alex", registry: ORGS });

let shown: ReturnType<typeof useWallet> | undefined;
function Shown() {
  shown = useWallet();
  return null;
}

beforeEach(() => {
  passes.length = 0;
  localStorage.clear();
});
afterEach(cleanup);

const started = Promise.resolve();

describe("applying end dates", () => {
  it("has a pass for every holder", () => {
    expect([...EXPIRY_HOLDERS].sort()).toEqual([...HOLDER_IDS].sort());
  });

  it("runs once a day, for Alex and for the holder shown", async () => {
    setWalletDay(80, false);
    render(
      <WalletProvider started={started} holder="northwind">
        <Shown />
      </WalletProvider>,
    );
    await waitFor(() => expect(passes).toHaveLength(2));
    expect(passes).toEqual([
      ["alex", 80],
      ["northwind", 80],
    ]);
    act(() => setWalletDay(180, false));
    await waitFor(() => expect(passes).toHaveLength(4));
    expect(passes.slice(2)).toEqual([
      ["alex", 180],
      ["northwind", 180],
    ]);
    // Another holder's vault, opened on the same day: hers has not been done yet.
    act(() => shown?.switchHolder("maya"));
    await waitFor(() => expect(passes).toHaveLength(5));
    expect(passes[4]).toEqual(["maya", 180]);
    act(() => shown?.switchHolder("northwind"));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(passes).toHaveLength(5);
  });

  it("waits until the demo has set its day: a later day left over ends nothing", async () => {
    setWalletDay(300, false);
    let settle: () => void = () => undefined;
    const settled = new Promise<void>((resolve) => {
      settle = resolve;
    });
    render(
      <WalletProvider started={started} settled={settled} holder="maya">
        <Shown />
      </WalletProvider>,
    );
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(passes).toEqual([]);
    await act(async () => {
      setWalletDay(1, false);
      settle();
    });
    await waitFor(() => expect(passes).toHaveLength(2));
    expect(passes.map(([, day]) => day)).toEqual([1, 1]);
  });

  it("tries again next time after a pass that failed", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    setWalletDay(40, false);
    failOnce.on = true;
    const page = () =>
      render(
        <WalletProvider started={started}>
          <Shown />
        </WalletProvider>,
      );
    page();
    await waitFor(() => expect(failOnce.on).toBe(false));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(passes).toEqual([]);
    cleanup();
    page();
    await waitFor(() => expect(passes).toEqual([["alex", 40]]));
  });
});
