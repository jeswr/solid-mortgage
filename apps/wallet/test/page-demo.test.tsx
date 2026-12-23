// AUTHORED-BY Claude Opus 5.6
import { cleanup, render, screen } from "@testing-library/react";
import { lazy, type ReactNode, Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StartFailed } from "../src/App.tsx";
import { ScreenBoundary } from "../src/components/Trouble.tsx";
import { DEMO_HOLDERS, demoOfPage, leavesDemo } from "../src/page-demo.ts";
import { DEMO_TABS, sections } from "../src/sections/index.ts";

const site = "https://site.test/wallet/";

afterEach(cleanup);

describe("the demo a page belongs to", () => {
  it.each(sections.map((s) => [s.path, s.demo] as const))("/%s is %s's", (path, demo) => {
    expect(demoOfPage(`${site}${path}`)).toBe(demo);
  });

  it("is the mortgage for the wallet's own screens, and the tour's wherever one is named", () => {
    for (const path of ["", "documents", "requests", "sharing", "inbox", "prove"])
      expect(demoOfPage(`${site}${path}`)).toBe("mortgage");
    expect(demoOfPage(`${site}requests?tour=reusable-kyc`)).toBe("reusable-kyc");
  });

  it("names someone for every demo", () => {
    expect(Object.keys(DEMO_HOLDERS).sort()).toEqual(
      ["mortgage", ...Object.keys(DEMO_TABS)].sort(),
    );
  });

  // The menu and the screens moved to the other demo; the guide, the Lens and the holder did not.
  it("is left by a link to another demo's page only", () => {
    expect(leavesDemo("/wallet/kyb", "mortgage")).toBe(true);
    expect(leavesDemo("/wallet/", "small-dollar-lending")).toBe(true);
    expect(leavesDemo("/wallet/requests", "mortgage")).toBe(false);
    expect(leavesDemo("/wallet/lending/ledger", "small-dollar-lending")).toBe(false);
  });
});

describe("a screen that does not open", () => {
  it("says so with a Reload button, and moving to another screen tries again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const Broken = lazy(() => Promise.reject(new TypeError("Failed to fetch")));
    const at = (path: string, child: ReactNode) => (
      <ScreenBoundary at={path}>
        <Suspense fallback={null}>{child}</Suspense>
      </ScreenBoundary>
    );
    const { rerender } = render(at("/kyb", <Broken />));
    expect(await screen.findByRole("button", { name: "Reload" })).toBeTruthy();
    rerender(at("/kyb", <Broken />));
    expect(screen.getByRole("alert").textContent).toContain("This screen did not open");
    rerender(at("/requests", <p>Requests</p>));
    expect(screen.queryByRole("button", { name: "Reload" })).toBeNull();
    expect(screen.getByText("Requests")).toBeTruthy();
  });

  it("keeps the banner, as the demo's own holder, when the wallet cannot start", () => {
    render(<StartFailed holder="maya" />);
    expect(screen.getByText(/Signed in as Maya Torres/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
  });
});
