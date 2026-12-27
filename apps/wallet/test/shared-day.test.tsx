// AUTHORED-BY Claude Opus 5.6
/**
 * The guide sets its step's day while the wallet may already be reading the shared clock. The
 * answer to that read is the old day; it used to put the wallet back on it, and Sharing then
 * offered to renew permissions whose time had run out.
 */
import { ORGS } from "@mortgage/content/orgs";
import { configure } from "@mortgage/pod-runtime";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const host = { day: 1, reads: [] as Array<() => void> };
vi.mock("@mortgage/pod-runtime", async (original) => ({
  ...(await original<typeof import("@mortgage/pod-runtime")>()),
  getDay: () => {
    const { day } = host;
    return new Promise<number>((resolve) => host.reads.push(() => resolve(day)));
  },
  setDay: async (day: number) => {
    host.day = day;
  },
}));
vi.mock("../src/expiry.ts", async (original) => ({
  ...(await original<typeof import("../src/expiry.ts")>()),
  applyHolderExpiries: async () => undefined,
}));

const { setWalletDay, useWallet, WalletProvider } = await import("../src/runtime.tsx");

configure({ app: "wallet", holder: "alex", registry: ORGS });

let shown: ReturnType<typeof useWallet> | undefined;
function Shown() {
  shown = useWallet();
  return null;
}

afterEach(cleanup);

it("keeps the step's day when it is set while the shared clock is being read", async () => {
  const started = Promise.resolve();
  const never = new Promise<void>(() => undefined);
  render(
    <WalletProvider started={started} settled={never}>
      <Shown />
    </WalletProvider>,
  );
  const acted = shown?.run(async (world) => world.day);
  await waitFor(() => expect(host.reads).toHaveLength(1));
  setWalletDay(12, true);
  host.reads[0]?.();
  await waitFor(() => expect(host.reads).toHaveLength(2));
  host.reads[1]?.();
  expect(await acted).toBe(12);
  await waitFor(() => expect(shown?.day).toBe(12));
});
