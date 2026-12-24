// AUTHORED-BY Claude Opus 5.5
/**
 * Section registry. A demo other than the mortgage adds screens to an existing app only under
 * src/sections/<demo>/ and registers them here (build-plan.md §2).
 */
import { type ComponentType, createElement, lazy, Suspense } from "react";

/**
 * Sections load with their own page, so a demo's section adds nothing to the first load of the
 * app's own screens (acceptance test 15: under 400 kB compressed).
 */
function lazySection(load: () => Promise<ComponentType>): ComponentType {
  const Section = lazy(async () => ({ default: await load() }));
  return function LazySection() {
    return createElement(Suspense, { fallback: null }, createElement(Section));
  };
}

const MovingAddressOnFile = lazySection(
  async () => (await import("./moving-house/MovingHouse.tsx")).MovingAddressOnFile,
);
const LendingIncome = lazySection(
  async () => (await import("./small-dollar-lending/Income.tsx")).LendingIncome,
);

export interface AppSection {
  /** The demo that owns this section, e.g. "moving-house". */
  demo: string;
  /** Path inside the app, without the app's base, e.g. "moving/notify". */
  path: string;
  title: string;
  Component: ComponentType;
}

export const sections: readonly AppSection[] = [
  {
    Component: MovingAddressOnFile,
    demo: "moving-house",
    path: "moving/address",
    title: "Employee address",
  },
  {
    Component: LendingIncome,
    demo: "small-dollar-lending",
    path: "lending",
    title: "Employment verification",
  },
];
