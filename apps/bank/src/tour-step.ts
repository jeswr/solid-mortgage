// AUTHORED-BY Claude Opus 5.6
/**
 * Which step of a guided tour the visitor is on, for a page that offers something only from a later
 * step on. main.tsx links the engine once `mountDemo` has mounted it.
 */
import type { TourEngine } from "@mortgage/tour";
import { useSyncExternalStore } from "react";

let engine: TourEngine | undefined;
const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};

export function linkTour(tour: TourEngine): void {
  engine = tour;
  tour.addEventListener("change", notify);
  notify();
}

/** The address names the tour before its engine is up. Later on the engine has the last word. */
const opened = new URLSearchParams(window.location.search);

function currentStepId(): string | undefined {
  if (engine === undefined)
    return opened.get("tour") === "off" ? undefined : (opened.get("step") ?? undefined);
  if (engine.mode === "free") return undefined;
  // Every page starts with the tour's first step on offer. With no tour in the address, someone on
  // that step is looking around by themselves.
  return opened.has("tour") || engine.index > 0 ? engine.current?.id : undefined;
}

/** The guided tour's step, or `undefined` for a visitor who is not taking one. */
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
