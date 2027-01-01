// AUTHORED-BY Codex GPT-6
import { HOLDER, PATHS } from "@mortgage/content/business-kyb/facts";
import { PodRequestError, podUrl } from "@mortgage/content/mortgage/world";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

const world = { podOrigin: "https://pods.demo.test" };
const ownership = podUrl(world, HOLDER, PATHS.ownership);
const dealPage = vi.fn();
const keptDeal = vi.fn();

vi.mock("../src/runtime.ts", async (original) => ({
  ...(await original<typeof import("../src/runtime.ts")>()),
  lenderWorld: async () => world,
  proof: async () => ({ readPreDecision: async () => undefined }),
  journey: async () => ({ dealPage }),
  banks: async () => ({ keptDeal }),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

test.each([
  ["GET", ownership, 503],
  ["GET", ownership, 404],
  ["GET", podUrl(world, "business-lender", "kyb/deals/northwind-ownership"), 403],
  ["PUT", podUrl(world, "business-lender", "kyb/deals/northwind-ownership"), 403],
] as const)("a failed %s of %s (%i) does not record a withdrawal", async (method, url, status) => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  dealPage.mockRejectedValue(new PodRequestError(method, url, status));
  render(<App hook={memoryLocation({ path: "/deal" }).hook} />);
  await screen.findByRole("alert");
  expect(keptDeal).not.toHaveBeenCalled();
  expect(screen.queryByTestId("lender-refused")).toBeNull();
  expect(screen.queryByTestId("lender-ended")).toBeNull();
});

test("a refusal to read Northwind's ownership still checks what the bank kept", async () => {
  dealPage.mockRejectedValue(new PodRequestError("GET", ownership, 403));
  render(<App hook={memoryLocation({ path: "/deal" }).hook} />);
  await screen.findByTestId("lender-refused");
  expect(keptDeal).toHaveBeenCalledTimes(1);
});
