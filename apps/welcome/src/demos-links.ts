// AUTHORED-BY Claude Opus 5.5
import { appUrl } from "@mortgage/demo-kit/urls";
import type { MouseEvent } from "react";
import type { DemoTour } from "./demos.ts";

/**
 * "Try it yourself": the tour's first step, deep-linked (design.md §d.6,
 * `?tour=<demo>&step=<id>`). The tour engine starts the guided path from there.
 */
export function tourUrl(tour: DemoTour): string {
  return appUrl(tour.app, tour.path, { tour: tour.demo, step: tour.step });
}

/** The same, for the short version (`SHORT_TOUR` in content/mortgage/tour.ts). */
export function shortTourUrl(tour: DemoTour): string {
  return `${tourUrl(tour)}&route=short`;
}

/**
 * The demo a `?tour=<demo>` URL guides, or `undefined` (no tour, or `tour=off`). `?guided=1` is
 * the short link people share: it opens the mortgage tour at its Start button.
 */
export function guidedDemo(search: string): string | undefined {
  const query = new URLSearchParams(search);
  const demo = query.get("tour");
  if (demo === null && query.get("guided") === "1") return "mortgage";
  return demo === null || demo === "" || demo === "off" ? undefined : demo;
}

/**
 * Click handler for a "Try it yourself" link: the guided tour starts with fresh data
 * (design.md §e), so the demo restarts from its seed before the link is followed. A failed
 * restart stays here so nobody begins a new example with records from a previous one.
 */
export function startTourFresh(event: MouseEvent<HTMLAnchorElement>): void {
  openDemo(event, "startFresh");
}

/** A question can take someone back into the example they were already exploring. */
export function seeTourStep(event: MouseEvent<HTMLAnchorElement>): void {
  openDemo(event, "openStep");
}

/**
 * The hero's Start button. It opens Alex's wallet, which completes step 1. Someone who comes back
 * by the shared link part-way through a tour gets a fresh start too: without it, Start would drop
 * them into the wallet with the tour still on the step they left.
 */
export function startFromFrontDoor(event: MouseEvent<HTMLAnchorElement>): void {
  openDemo(event, "openWallet");
}

function openDemo(
  event: MouseEvent<HTMLAnchorElement>,
  action: "startFresh" | "openStep" | "openWallet",
): void {
  if (event.defaultPrevented || event.altKey || event.button > 1) return;
  event.preventDefault();
  const link = event.currentTarget;
  if (link.getAttribute("aria-busy") === "true") return;
  if (link.nextElementSibling?.hasAttribute("data-restart-error")) link.nextElementSibling.remove();
  const fail = (text: string) => {
    link.removeAttribute("aria-busy");
    const message = document.createElement("span");
    message.setAttribute("role", "alert");
    message.setAttribute("data-restart-error", "");
    message.textContent = text;
    link.after(message);
  };
  // Open while the user gesture is live, but only load the app once its records are ready.
  const separate = event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1;
  const target = separate ? window.open() : window;
  if (!target) {
    fail("Your browser blocked the new tab. Open the demo in this tab instead.");
    return;
  }
  if (separate) {
    target.opener = null;
    target.document.body.textContent = "Opening the demo…";
  }
  link.setAttribute("aria-busy", "true");
  const href = link.href;
  import("./guided-tour.ts")
    .then((tour) => tour[action](href, target))
    .then(() => {
      if (separate) link.removeAttribute("aria-busy");
    })
    .catch((error: unknown) => {
      if (separate) target.close();
      console.error("welcome: could not open the demo", error);
      fail(
        action === "openWallet"
          ? "We couldn’t start the tour. Allow this site to save data and make sure you have space. Reload this page to try again."
          : "We couldn’t load fresh records. Check your connection, allow this site to save data and make sure you have space. Reload this page to try again.",
      );
    });
}
