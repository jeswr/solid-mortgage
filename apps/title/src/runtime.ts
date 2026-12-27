// AUTHORED-BY Claude Opus 5.5
/**
 * Sextant's link to the pods: the runtime configured as this app, the demo mounted (Lens, step
 * card, view transitions), a `World` for the journey functions, and the shared hooks
 * (`@mortgage/demo-kit/react`) bound to this runtime: read pod state, run an action that the pod
 * may refuse, and free play's catch-up.
 */
import {
  createBrowserWorld,
  mortgageSeed,
  stepRunner,
  trackTourContext,
} from "@mortgage/content/mortgage/browser";
import { beatsBefore } from "@mortgage/content/mortgage/catch-up";
import { CONFIRMATIONS } from "@mortgage/content/mortgage/facts";
import { decisionAt } from "@mortgage/content/mortgage/history";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import { mortgageProgress } from "@mortgage/content/mortgage/progress";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import type { World } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import {
  createCatchUp,
  createPodHooks,
  createUsePodLog,
  hasWritten,
} from "@mortgage/demo-kit/react";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import {
  configure,
  note,
  onEvent,
  onReset,
  podFetch,
  podUrl,
  ready,
  resetDemo,
  setDay,
  setTourContext,
} from "@mortgage/pod-runtime";
import { mountDemo } from "@mortgage/tour/mount";
import { useEffect, useState } from "react";

export const APP = "title" as const;
export const ACTS_AS: PodOwner = "title";

const runStep = stepRunner({ actsAs: ACTS_AS, note, podFetch, ready, setDay });
export const resumeCommitment = runStep({ id: "title-commitment" });
export const resumeSigning = runStep({ id: "closing-sign" });

const usePodLog = createUsePodLog({ onEvent, onReset });

/** The payment follows the signed copies. Escrow delivery can finish later.
 * Use delivery events because Sextant cannot open Alex's copies. */
export function useClosingDocuments() {
  const log = usePodLog();
  const signed = (path: string) => hasWritten(log, "alex", `/mortgage/closing/${path}`);
  return {
    escrow: hasWritten(log, "alex", "/mortgage/juniper/initial-escrow-statement"),
    funded: signed("settlement-statement"),
    signed,
  };
}

export type ClosingStage = "waiting" | "ready" | "blocked" | "closed";

/** The demo only offers this joint action after Alex's acknowledgment. See the
 * same two milestones in the tour. Sextant never reads the private disclosure.
 * Juniper independently checks its file and the wait before sending funds. */
export function useClosingStage(): ClosingStage {
  const [stage, setStage] = useState<ClosingStage>("waiting");
  useEffect(() => {
    let progress = mortgageProgress();
    let received = false;
    let closed = false;
    const off = new Set<string>();
    const stop = onEvent(
      (entry) => {
        if (
          closed ||
          entry.source !== "pod" ||
          entry.kind !== "write" ||
          entry.status < 200 ||
          entry.status >= 300
        )
          return;
        if (entry.pod === "alex")
          for (const code of ["G4", "G6"] as const) {
            const decision = decisionAt(entry.path, code);
            if (decision === "active") off.delete(code);
            else if (decision) off.add(code);
          }
        if (
          entry.pod === "lender" &&
          entry.path === `/${CONFIRMATIONS["closing-disclosure"]}` &&
          entry.status === 201
        )
          received = true;
        closed = progress(entry)?.["closing-sign"] === true;
        setStage(closed ? "closed" : !received ? "waiting" : off.size ? "blocked" : "ready");
      },
      { replay: true },
    );
    const reset = onReset(() => {
      progress = mortgageProgress();
      received = false;
      closed = false;
      off.clear();
      setStage("waiting");
    });
    return () => {
      stop();
      reset();
    };
  }, []);
  return stage;
}

export { beatsBefore, SKIPPED_IN_CATCH_UP, stepsBefore } from "@mortgage/content/mortgage/catch-up";
export type { CatchUpState, Outcome } from "@mortgage/demo-kit/react";
export { podFetch, podUrl };

let started: Promise<string> | undefined;

/** Configure the runtime and mount the demo, once per page. Resolves with the demo's day 1. */
export function startDemo(): Promise<string> {
  started ??= (async () => {
    configure({ app: APP, registry: ORGS, seed: mortgageSeed() });
    const info = await ready();
    const calendar = createDemoCalendar(info.dayOne);
    await mountDemo({
      app: APP,
      calendar: { dayOf: (date) => calendar.dayOf(date), label: (day) => calendar.label(day) },
      holder: MORTGAGE_HOLDER,
      lens: mortgageLens(),
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
      tour: mortgageTour(runStep),
    });
    return info.dayOne;
  })();
  return started;
}

/** A World on `day`: the demo clock moves there first, so the Lens shows the right date. */
export async function worldOn(day: number): Promise<World> {
  const dayOne = await startDemo();
  await setDay(day);
  return createBrowserWorld({ actsAs: ACTS_AS, day, dayOne, note, podFetch });
}

/** Which pods' changes make a screen read again. */
export type Watch = readonly PodOwner[];

export const { outcomeOf, useAction, usePodState } = createPodHooks<PodOwner>({
  events: { onEvent, onReset },
  refusalOf,
});

/** The journey functions, loaded when an action first needs them (they carry the credential kit). */
export const journey = () => import("@mortgage/content/mortgage/journey");

/** Free play: restart the demo from its seed, then run every earlier beat, in order. */
export const { catchUpTo, useCatchUp } = createCatchUp({
  async beatsBefore(step) {
    return (await beatsBefore(step)).map((beat) => ({
      name: beat.name,
      run: async () => beat.run(await worldOn(beat.day)),
    }));
  },
  reset: resetDemo,
});
