// AUTHORED-BY Claude Opus 5.5
/**
 * Pennant Card's link to the pods: the runtime configured as this app, the reusable-KYC demo
 * mounted (Lens, step card), a `World` acting as Pennant on the step's day, and the shared pod
 * hooks. Every page of this app belongs to the reusable-KYC demo.
 */
import { mortgageSeed, trackTourContext } from "@mortgage/content/mortgage/browser";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import type { World } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { reusableKycWorld } from "@mortgage/content/reusable-kyc/browser";
import { DAY } from "@mortgage/content/reusable-kyc/facts";
import {
  REUSABLE_KYC_HOLDER,
  reusableKycLens,
  reusableKycTour,
} from "@mortgage/content/reusable-kyc/mount";
import { TOUR } from "@mortgage/content/reusable-kyc/tour";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { createPodHooks } from "@mortgage/demo-kit/react";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import {
  actingAs,
  configure,
  note,
  onEvent,
  onReset,
  podFetch,
  ready,
  resetDemo,
  setDay,
  setTourContext,
  watch,
} from "@mortgage/pod-runtime";
import { type MountedDemo, mountDemo } from "@mortgage/tour/mount";
import { useSyncExternalStore } from "react";

/** What the step card needs to do missed steps for the visitor. */
const STEP_RUNTIME = { actingAs, note, podFetch, ready, setDay };

export const APP = "card-issuer" as const;
export const ACTS_AS: PodOwner = "card-issuer";

export type { Outcome } from "@mortgage/demo-kit/react";

let started: Promise<string> | undefined;
let guide: MountedDemo | undefined;
export const endOnDecision: MountedDemo["endOnDecision"] = (step, end) =>
  guide?.endOnDecision(step, end);
export const updateEnding: MountedDemo["lens"]["setEnd"] = (end) => guide?.lens.setEnd(end);
/** A wallet in another tab, or opened while the tour was stopped, may have approved without
 * a tour tag on its write. The application has now confirmed the live rule for this step. */
export function confirmConsent(): void {
  const tour = guide?.tour;
  if (tour?.mode === "guided" && tour.current?.id === "card-consent")
    void tour.markDone("card-consent");
}

let openedOn = 1;
let tourMode: () => string | undefined = () => undefined;
let tourStep: () => string | undefined = () => undefined;
let tourFollow: (step: string) => Promise<void> = async () => undefined;
const stepListeners = new Set<() => void>();

/** Configure the runtime and mount the demo, once per page. Resolves with the demo's day 1. */
export function startDemo(): Promise<string> {
  started ??= (async () => {
    configure({ app: APP, registry: ORGS, seed: mortgageSeed() });
    const info = await ready();
    openedOn = info.day;
    const calendar = createDemoCalendar(info.dayOne);
    guide = await mountDemo({
      app: APP,
      calendar,
      holder: REUSABLE_KYC_HOLDER,
      lens: reusableKycLens(),
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
      tour: reusableKycTour(STEP_RUNTIME),
    });
    const { tour } = guide;
    if (tour !== undefined) {
      tourMode = () => tour.mode;
      tourStep = () => (tour.mode === "free" ? undefined : tour.current?.id);
      tourFollow = async (id) => {
        const { current, steps } = tour;
        if (current === undefined || tour.mode === "free") return;
        const from = steps.indexOf(current);
        const to = steps.findIndex((step) => step.id === id);
        if (from < to && (current.action === undefined || tour.isDone(current.id)))
          await tour.goto(id);
      };
      const tell = () => {
        for (const listener of stepListeners) listener();
      };
      tour.addEventListener("change", tell);
      tell();
    }
    return info.dayOne;
  })();
  return started;
}

/** The guided tour's step, or `undefined` outside it. */
export function useTourStep(): string | undefined {
  return useSyncExternalStore(
    (listener) => {
      stepListeners.add(listener);
      return () => stepListeners.delete(listener);
    },
    () => tourStep(),
    () => undefined,
  );
}

/**
 * The visitor pressed the page's own button for `step`, with the step card still on one before it
 * that is finished. The engine marks only the step it is on, and does not go back over the log,
 * so the card has to move first or the step can never be done.
 */
export function followTo(step: string): Promise<void> {
  return tourFollow(step);
}

/**
 * The day of the application. The tour's steps have their own. For someone looking around, who may
 * have reported the ID lost before coming here, it is the day the story had reached.
 */
export function applicationDay(): number {
  const step = tourStep();
  const onTour = step !== undefined && step !== TOUR[0]?.id;
  return !onTour && openedOn >= DAY.lost ? DAY.lost : DAY.apply;
}

/** Is the tour presenting (the recorder's mode)? Then the wallet hand-off approves by itself. */
export function presenting(): boolean {
  return tourMode() === "present";
}

/**
 * A World acting as Pennant on `day`. Without one (reading Pennant's own records) the demo clock
 * stays where it is.
 */
export async function cardWorld(day?: number): Promise<World> {
  await startDemo();
  return reusableKycWorld({ note, podFetch, ready, setDay }, ACTS_AS, day);
}

export const { useAction, usePodState } = createPodHooks<PodOwner>({
  events: { onEvent, onReset },
  refusalOf,
});

export { onReset, watch };

/** The journey functions, loaded when a screen first needs them (they carry the credential kit). */
export const journey = () => import("@mortgage/content/reusable-kyc/journey");
