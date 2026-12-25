// AUTHORED-BY Claude Opus 5.5
/**
 * The wallet's view of the guided tour: which step the visitor is on, and a way to carry on
 * "Do it for me" after a hand-off stand-in (Requests.tsx). main.tsx links the engine once
 * `mountDemo` has mounted it; until then, and outside the guided tour, there is no step.
 */
import { forgetDeclined } from "@mortgage/demo-kit/declined";
import type { TourEngine } from "@mortgage/tour";
import { useSyncExternalStore } from "react";

let engine: TourEngine | undefined;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const notify = () => {
  if (engine?.index === 0) forgetDeclined();
  for (const listener of listeners) listener();
};

export function linkTour(tour: TourEngine): void {
  engine?.removeEventListener("change", notify);
  engine = tour;
  tour.addEventListener("change", notify);
  notify();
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
  return useSyncExternalStore(subscribe, currentDemo, () => undefined);
}

/** Click the current step's target again with the tour's cursor ("Do it for me", continued). */
export function continueTour(): Promise<unknown> {
  return engine === undefined ? Promise.resolve() : engine.act();
}

export function useTourStep(): string | undefined {
  return useSyncExternalStore(subscribe, currentStepId, () => undefined);
}

/** The short route ran the closing and transfer on the way to Sharing. A direct link
 * or a failed background step must never claim a signature or a grant that didn't happen. */
function closingWasRun(): boolean {
  const step = engine?.current;
  if (!engine || step?.id !== "revoke-juniper" || engine.mode === "free") return false;
  const done = engine.doneForVisitor(step).map(({ id }) => id);
  return ["cd-received", "closing-sign", "deliver-loan", "servicer-connect"].every((id) =>
    done.includes(id),
  );
}

export function useClosingRecap(): boolean {
  return useSyncExternalStore(subscribe, closingWasRun, () => false);
}
