// AUTHORED-BY Claude Opus 5.6
/**
 * The bottom menu belongs to the demo of the page it is on. It used to be Alex's mortgage menu on
 * every page, which took a visitor out of Maya's, Rosa's or Northwind's demo.
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { currentTab, DEMO_TABS, MORTGAGE_TABS, sections, tabsFor } from "../src/sections/index.ts";
import { openSections } from "./open-sections.tsx";

const never = new Promise<never>(() => undefined);
const HOLDERS = {
  "business-kyb": "northwind",
  "medication-handover": "rosa",
  "small-business-loan": "northwind",
  "small-dollar-lending": "maya",
} as const;
const holderOf = (demo: string) => HOLDERS[demo as keyof typeof HOLDERS] ?? "alex";

beforeAll(() => openSections(), 30_000);
afterEach(cleanup);

describe("the bottom menu", () => {
  it("keeps the mortgage's five entries on the mortgage's own screens", () => {
    for (const path of ["/", "/documents/income", "/requests", "/sharing", "/inbox", "/activity"])
      expect(tabsFor(path, "alex")).toBe(MORTGAGE_TABS);
    expect(MORTGAGE_TABS.map((tab) => tab.label)).toEqual([
      "Home",
      "Documents",
      "Requests",
      "Sharing",
      "Inbox",
    ]);
  });

  it("has a menu for every demo with sections", () => {
    expect(Object.keys(DEMO_TABS).sort()).toEqual(
      [...new Set(sections.map((section) => section.demo))].sort(),
    );
  });

  it.each(Object.entries(DEMO_TABS))(
    "%s: at most five, short, all its own screens",
    (demo, tabs) => {
      expect(tabs.length).toBeLessThanOrEqual(5);
      expect(new Set(tabs.map((tab) => tab.label)).size).toBe(tabs.length);
      const own = sections.filter((s) => s.demo === demo).map((s) => `/${s.path}`);
      for (const tab of tabs) {
        expect(own).toContain(tab.href);
        expect(tab.label.length).toBeLessThanOrEqual(10);
        // Proving pages need a full page load; nothing else does (it would restart the guide).
        expect(tab.load === true).toBe(/^\/(lending\/prove|prove\/)/.test(tab.href));
      }
    },
  );

  it.each(sections.map((section) => [section.path, section.demo] as const))(
    "/%s shows only %s's own links",
    (path, demo) => {
      const holder = path === "health/shared" ? "alex" : holderOf(demo);
      render(
        <App
          hook={memoryLocation({ path: `/${path}` }).hook}
          started={never}
          holder={holder}
          demoHolder={holder}
        />,
      );
      const nav = screen.queryByRole("navigation", { name: "Wallet" });
      if (path === "health/shared") {
        expect(nav).toBeNull();
        return;
      }
      const hrefs = [...(nav?.querySelectorAll("a") ?? [])].map((a) =>
        (a.getAttribute("href") ?? "").replace(/^\/wallet/, ""),
      );
      expect(hrefs).toEqual(DEMO_TABS[demo]?.map((tab) => tab.href));
    },
  );

  it("marks the entry a screen sits under", () => {
    const at = (path: string) => currentTab(tabsFor(path, "alex"), path)?.label;
    expect(at("/moving/address")).toBe("Address");
    expect(at("/moving/sharing")).toBe("Access");
    // Only the insurer closes a claim: Alex's screen is about access.
    expect(at("/claim/sharing")).toBe("Access");
    expect(at("/documents/income")).toBe("Documents");
    expect(at("/activity")).toBeUndefined();
  });
});
