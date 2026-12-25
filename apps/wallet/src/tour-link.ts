// AUTHORED-BY Claude Opus 5.5
/**
 * The wallet's view of the guided tour: which step the visitor is on, and a way to carry on
 * "Do it for me" after a hand-off stand-in (Requests.tsx). main.tsx links the engine once
 * `mountDemo` has mounted it; until then, and outside the guided tour, there is no step.
 */
import type { LensEnd, SolidLens } from "@mortgage/lens";
import type { TourEngine } from "@mortgage/tour";
import { useSyncExternalStore } from "react";

let engine: TourEngine | undefined;
let lens: SolidLens | undefined;
const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};

export function linkTour(tour: TourEngine, view: SolidLens): void {
  engine?.removeEventListener("change", notify);
  engine = tour;
  lens = view;
  tour.addEventListener("change", notify);
  notify();
}

/**
 * A decision can end the story without completing the action it declined. Keep the real done
 * set, just as Finish does. Only an explicit change of answer should resume this step.
 */
export function endOnDecision(end: LensEnd): (() => Promise<void>) | undefined {
  const tour = engine;
  const view = lens;
  if (!tour || !view || tour.mode !== "guided") return;
  const step = tour.current;
  view.setEnd(end);
  void tour.setMode("free").then(() => view.focusEnd());
  return async () => {
    if (tour.current === step && tour.mode === "free") await tour.setMode("guided");
  };
}

/** The id of the step the visitor is on, in guided or present mode; otherwise undefined. */
export function currentStepId(): string | undefined {
  if (engine === undefined || engine.mode === "free") return undefined;
  return engine.current?.id;
}

/**
 * The page was opened by the tour. Every page starts with the tour's first step on offer, so an
 * address with no tour in it, on that first step, is someone looking around by themselves.
 */
const openedByTour = new URLSearchParams(window.location.search).has("tour");

/** The demo whose guided tour the visitor is taking, or undefined when they are not taking one. */
function currentDemo(): string | undefined {
  if (engine === undefined || engine.mode === "free") return undefined;
  return openedByTour || engine.index > 0 ? engine.demo : undefined;
}

export function useTourDemo(): string | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    currentDemo,
    () => undefined,
  );
}

/** Click the current step's target again with the tour's cursor ("Do it for me", continued). */
export function continueTour(): Promise<unknown> {
  return engine === undefined ? Promise.resolve() : engine.act();
}

export function useTourStep(): string | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    currentStepId,
    () => undefined,
  );
}
