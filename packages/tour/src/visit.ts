// AUTHORED-BY Claude Opus 5.6
/**
 * What this browser tab remembers of the visit from one page to the next (`sessionStorage`): the
 * demo under way and the page of its current step, and whether the page now opening was reached
 * from the step card. A same-site link from a tour step can still point to a handoff when the
 * browser did not save this tab's marker.
 */

const DEMO = "solid-demo-tour:under-way";
const ARRIVING = "solid-demo-tour:arriving";
const DONE = "solid-demo-tour:just-done";

function get(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function set(key: string, value: string | null): void {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Storage refused (private mode).
  }
}

function underWay(): { demo: string; href: string } | undefined {
  const raw = get(DEMO);
  return raw === null ? undefined : (JSON.parse(raw) as { demo: string; href: string });
}

/** `demo` is under way, at the step whose page is `href`. */
export const rememberDemo = (demo: string, href: string): void =>
  set(DEMO, JSON.stringify({ demo, href }));

/** `demo` is over, or the visitor has left its tour. */
export function leaveDemo(demo: string): void {
  if (underWay()?.demo === demo) set(DEMO, null);
}

/** The demo under way in this tab, when it is not `demo`. */
export function demoUnderWay(demo: string): { href: string } | undefined {
  const at = underWay();
  return at === undefined || at.demo === demo ? undefined : { href: at.href };
}

/** A page within this demo can be a handoff from the current step. */
export function continuingDemo(demo: string): boolean {
  const visit = underWay();
  if (visit) return visit.demo === demo;
  // A bookmark has no referring step. A handoff can land on an ordinary app URL
  // even though the preceding page was guiding this very demo.
  if (!document.referrer) return false;
  const from = new URL(document.referrer);
  return (
    from.origin === location.origin &&
    from.searchParams.get("tour") === demo &&
    from.searchParams.has("step")
  );
}

/** The step card is about to open another page. */
export const arriveByTour = (): void => set(ARRIVING, "1");

/** Was this page opened from the step card? Asked once, as the page opens. */
export function arrivedByTour(): boolean {
  const yes = get(ARRIVING) !== null;
  set(ARRIVING, null);
  return yes;
}

/** The step just done, until the keyboard has been taken on from it: its press may change page. */
export const justDone = (): string | null => get(DONE);
export const setJustDone = (step: string | null): void => set(DONE, step);
