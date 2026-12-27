// AUTHORED-BY Claude Opus 5.6
import { expect, it, vi } from "vitest";
import { single } from "../src/sections/business-kyb/single.ts";

it("shares a run about the same thing", async () => {
  const run = vi.fn(async () => "once");
  expect(await Promise.all([single("a", run), single("a", run)])).toEqual(["once", "once"]);
  expect(run).toHaveBeenCalledTimes(1);
  await single("a", run);
  expect(run).toHaveBeenCalledTimes(2);
});

// "Let it ask again" got the inbox read that still held the no, so no request came back.
it("reads again, after the first run, when the answer has changed", async () => {
  const order: string[] = [];
  let finish = () => {};
  const first = single(
    "b",
    () =>
      new Promise<string>((resolve) => {
        finish = () => {
          order.push("first");
          resolve("declined");
        };
      }),
    "S3",
  );
  const second = single("b", async () => {
    order.push("second");
    return "asked again";
  });
  finish();
  expect(await first).toBe("declined");
  expect(await second).toBe("asked again");
  expect(order).toEqual(["first", "second"]);
});

it("still runs when the run before it failed", async () => {
  const failed = single("c", () => Promise.reject(new Error("offline")), "K1");
  const next = single("c", async () => "read");
  await expect(failed).rejects.toThrow("offline");
  expect(await next).toBe("read");
});
