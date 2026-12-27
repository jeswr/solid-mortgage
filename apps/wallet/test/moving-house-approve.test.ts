// AUTHORED-BY Claude Opus 5.6
/**
 * Alex's approval is finished once the bank, payroll and the servicer have the new address on
 * file. It used to finish as soon as they were told, and a visitor who moved on at once cut the
 * bank off between reading the address and saving it.
 */
import type { World } from "@mortgage/content/mortgage/world";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { beforeEach, expect, it, vi } from "vitest";

const listeners = new Set<(entry: LensEntry) => void>();
const steps: string[] = [];
vi.mock("@mortgage/pod-runtime", () => ({
  onEvent: (listener: (entry: LensEntry) => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
}));
vi.mock("@mortgage/content/moving-house/journey", () => ({
  approveWhoShouldKnow: async (_: World, __: unknown, taken: () => Promise<unknown>) => {
    steps.push("told");
    await taken();
    steps.push("finished");
  },
}));

const { approveAndSettle } = await import("../src/sections/moving-house/approve.ts");
const world = {} as World;
const tick = () => new Promise((resolve) => setTimeout(resolve, 5));
const happens = (kind: string, pod: string, path: string) => {
  for (const listener of listeners)
    listener({ kind, path, pod, source: "pod", status: 200 } as LensEntry);
};

beforeEach(() => {
  steps.length = 0;
});

it("finishes when each one that reads at once has saved its copy", async () => {
  const approved = approveAndSettle(world, ["county", "bank", "payroll"]);
  happens("write", "payroll", "/employees/alex-address");
  happens("read", "alex", "/profile/address");
  happens("write", "bank", "/customers/alex-address-v1");
  await tick();
  expect(steps).toEqual(["told"]);
  happens("write", "bank", "/customers/alex-address");
  await approved;
  expect(steps).toEqual(["told", "finished"]);
  expect(listeners.size).toBe(0);
});

it("does not wait for one that only reads when its page is opened, or for ever", async () => {
  await approveAndSettle(world, ["county", "insurer"], 60_000);
  await approveAndSettle(world, ["bank"], 5);
  expect(steps).toEqual(["told", "finished", "told", "finished"]);
});
