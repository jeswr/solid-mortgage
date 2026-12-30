// AUTHORED-BY GPT-6.3 Astra
import { NEW_ADDRESS_AS_SAVED } from "@mortgage/content/moving-house/facts";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

vi.mock("../src/runtime.ts", async (original) => ({
  ...(await original<typeof import("../src/runtime.ts")>()),
  usePodState: () => ({
    outcome: {
      state: "ok",
      value: {
        file: {
          current: {
            address: NEW_ADDRESS_AS_SAVED,
            derivedFrom: new Set(["/mortgage/closing/recording-receipt"]),
            generatedAt: new Date("2026-10-22T10:40:00Z"),
            invalidatedAt: new Date("2026-10-29T11:05:00Z"),
          },
        },
        licences: [],
        updatable: true,
      },
    },
  }),
}));

afterEach(cleanup);

test("Driver Services does not present its stale copy as current or offer to sign it", () => {
  render(<App hook={memoryLocation({ path: "/driver-services" }).hook} />);
  expect.soft(screen.getByRole("main").textContent).toMatch(/refused.*out of date/i);
  expect.soft(screen.queryByText("Now")).toBeNull();
  expect.soft(screen.queryByText(/we replace it at once/)).toBeNull();
  expect(screen.queryByRole("button", { name: "Update license" })).toBeNull();
});
