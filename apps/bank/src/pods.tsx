// AUTHORED-BY Claude Opus 5.5
/**
 * Alder Bank's connection to the pods: the runtime started once with the shared mortgage seed, a
 * `World` acting as Alder Bank for the journey functions, and a hook that re-reads a screen's data
 * whenever the pods report a change (the shared provider in `@mortgage/demo-kit/react`).
 */
import { createBrowserWorld, mortgageSeed } from "@mortgage/content/mortgage/browser";
import { DAY } from "@mortgage/content/mortgage/facts";
import type { World } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import {
  createPodsContext,
  createUsePodLog,
  hasWritten,
  type Pods as SharedPods,
} from "@mortgage/demo-kit/react";
import type { AppSlug } from "@mortgage/demo-kit/registry";
import {
  configure,
  getDay,
  note,
  onEvent,
  onReset,
  podFetch,
  type RuntimeInfo,
  ready,
  setDay,
} from "@mortgage/pod-runtime";

import { shareAssets } from "./data.ts";
import { closingWire } from "./view.ts";

export type { Loaded } from "@mortgage/demo-kit/react";
export type Pods = SharedPods<World>;

/** Start the pod runtime for `app` with the seed every mortgage app passes. */
export function startPods(app: AppSlug): Promise<RuntimeInfo> {
  configure({ app, registry: ORGS, seed: mortgageSeed() });
  return ready();
}

export const { PodsProvider, usePodData, usePods } = createPodsContext<World, RuntimeInfo>({
  beatDayOf: (run) => (run === shareAssets ? DAY.credentials : undefined),
  createWorld(app, day, info) {
    const actsAs = ORGS[app as keyof typeof ORGS]?.actsAs;
    if (actsAs === undefined) throw new Error(`${app} is not an organization app`);
    return {
      ...createBrowserWorld({ actsAs, day, dayOne: info.dayOne, note, podFetch }),
      currentDay: getDay,
      setCurrentDay: setDay,
    };
  },
  events: { onEvent, onReset },
  setDay,
});

export const usePodLog = createUsePodLog({ onEvent, onReset });

/** Only the demo's settlement event triggers the bank-side wire. The bank never opens
 * the settlement statement and never writes its transaction history to Alex's data vault. */
export function useClosingWire() {
  const pods = usePods();
  const settled = hasWritten(usePodLog(), "alex", "/mortgage/closing/settlement-statement");
  return settled && pods ? closingWire(pods.world().calendar) : undefined;
}
