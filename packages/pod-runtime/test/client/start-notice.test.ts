// @vitest-environment jsdom
// AUTHORED-BY Claude Opus 5.6
/** What a visitor is told when the pods are slow to start, do not start, or start without a service worker. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  hideStartNotice,
  SLOW_START_MS,
  showStartNotice,
  watchStart,
} from "../../src/client/start-notice.js";

const notice = () => document.getElementById("pod-runtime-start-notice");
const settled = () => vi.advanceTimersByTimeAsync(0);

describe("the start notice", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    hideStartNotice();
  });

  it("says nothing about a normal start", async () => {
    watchStart(Promise.resolve({ limited: false }));
    await vi.advanceTimersByTimeAsync(SLOW_START_MS * 2);
    expect(notice()).toBeNull();
  });

  it("says a start is slow, and stops saying so once the pods have started", async () => {
    let finish: (value: { limited: boolean }) => void = () => undefined;
    watchStart(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await vi.advanceTimersByTimeAsync(SLOW_START_MS - 1);
    expect(notice()).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    expect(notice()?.getAttribute("role")).toBe("status");
    expect(notice()?.textContent).toContain("taking longer than usual to start");
    expect(notice()?.querySelector("button")?.textContent).toBe("Reload the page");
    finish({ limited: false });
    await settled();
    expect(notice()).toBeNull();
  });

  it("says a start failed, in place of the slow notice", async () => {
    let fail: (error: Error) => void = () => undefined;
    watchStart(
      new Promise((_, reject) => {
        fail = reject;
      }),
    );
    await vi.advanceTimersByTimeAsync(SLOW_START_MS);
    fail(new Error("no storage"));
    await settled();
    expect(document.querySelectorAll("#pod-runtime-start-notice")).toHaveLength(1);
    expect(notice()?.getAttribute("role")).toBe("alert");
    expect(notice()?.textContent).toContain("could not start");
    await vi.advanceTimersByTimeAsync(SLOW_START_MS);
    expect(notice()?.dataset.problem).toBe("failed");
  });

  it("names WebAssembly when the browser has none", async () => {
    vi.stubGlobal("WebAssembly", undefined);
    watchStart(Promise.reject(new Error("WebAssembly is not defined")));
    await settled();
    expect(notice()?.textContent).toContain("WebAssembly is turned off or missing");
  });

  it("says what will not work without a service worker, and can be closed", async () => {
    watchStart(Promise.resolve({ limited: true }));
    await settled();
    expect(notice()?.textContent).toContain("Some steps of this demo will not work");
    notice()?.querySelector("button")?.click();
    expect(notice()).toBeNull();
  });

  it("reloads the page on request", () => {
    const reload = vi.fn();
    showStartNotice("failed", reload);
    notice()?.querySelector("button")?.click();
    expect(reload).toHaveBeenCalledOnce();
  });
});
