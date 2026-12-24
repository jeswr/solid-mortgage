// AUTHORED-BY Claude Opus 5.6
/**
 * The keyboard's place on the page once a step is done. The button that did the step usually goes
 * (or the page does), and the browser then puts focus back at the top of the page, far from the
 * way on. Focus is only ever picked up where it was dropped: it is never taken from an element.
 */
import type { SolidLens } from "@mortgage/lens";
import type { TourEngine } from "./engine.js";
import { justDone, setJustDone } from "./visit.js";

/** Is the keyboard nowhere: on the page itself, or on a control that can no longer be used? */
export function focusLost(doc: Document): boolean {
  const { activeElement: active } = doc;
  if (active === null || active === doc.body || active === doc.documentElement) return true;
  return active.matches(":disabled");
}

/** How long after a step has settled its button may still go. */
const LINGER_MS = 2000;
const LOOK_MS = 100;

/**
 * When the current step is done and focus has been lost with its button, move it to Next. Returns
 * a function that stops watching.
 */
export function focusKeeper(
  doc: Document,
  tour: TourEngine,
  lens: Pick<SolidLens, "focusNext">,
): () => void {
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const watch = (step: string) => {
    stop();
    let until = Date.now() + LINGER_MS;
    timer = setInterval(() => {
      if (tour.current?.id !== step) return stop();
      if (tour.isSettling(step)) until = Date.now() + LINGER_MS;
      if (focusLost(doc) && lens.focusNext()) setJustDone(null);
      else if (Date.now() < until) return;
      stop();
    }, LOOK_MS);
  };
  const { current } = tour;
  let open = current && !tour.isDone(current.id) ? current.id : undefined;
  if (current && open === undefined && justDone() === current.id) watch(current.id);
  const onChange = () => {
    const step = tour.current;
    if (!step) return;
    if (!tour.isDone(step.id)) {
      open = step.id;
      return;
    }
    // A step to look at had no button to lose.
    if (open === step.id && step.action) {
      setJustDone(step.id);
      watch(step.id);
    }
    open = undefined;
  };
  tour.addEventListener("change", onChange);
  return () => {
    stop();
    tour.removeEventListener("change", onChange);
  };
}
