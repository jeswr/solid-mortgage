// AUTHORED-BY Claude Opus 5.6
/**
 * What the visitor reads when the pods do not start: a plain notice at the top of whichever app's
 * page is open, so no page waits for ever without a word. It is drawn here, not in the apps,
 * because every app starts the runtime through `ready()` and all of them need it.
 */

/**
 * - `slow`: still starting after `SLOW_START_MS`; it goes away once the pods have started.
 * - `failed`: starting failed; a reload tries again.
 * - `unsupported`: the browser cannot run the pods at all (no WebAssembly).
 * - `limited`: the pods run, but without a service worker, so some steps of a tour cannot work.
 */
export type StartProblem = "slow" | "failed" | "unsupported" | "limited";

/** A slow phone starts the pods in well under this. */
export const SLOW_START_MS = 20_000;

const ID = "pod-runtime-start-notice";

const NORMAL_WINDOW =
  "Please open it in an ordinary (not private) window of an up-to-date Safari, Chrome, Edge or Firefox.";

const TEXT: Record<StartProblem, string> = {
  failed:
    "This demo could not start. Allow this site to save data and check that your device has free space. Reload the page. If that fails, try an ordinary (not private) window in an up-to-date browser.",
  limited: `Some steps of this demo will not work in this window, because the browser is not letting the page run its data vaults in the background. ${NORMAL_WINDOW}`,
  slow: "This demo is taking longer than usual to start. Its data vaults run inside your browser and are still being set up. You can wait, or reload the page to try again.",
  unsupported: `This demo cannot run in this browser, because WebAssembly is turned off or missing (Lockdown Mode turns it off). ${NORMAL_WINDOW}`,
};

/** Take the notice away. */
export function hideStartNotice(): void {
  if (typeof document !== "undefined") document.getElementById(ID)?.remove();
}

/** Show the notice for `problem`, in place of any earlier one. Does nothing outside a page. */
export function showStartNotice(
  problem: StartProblem,
  reload: () => void = () => globalThis.location.reload(),
): void {
  if (typeof document === "undefined" || document.body === null) return;
  hideStartNotice();
  const notice = document.createElement("div");
  notice.id = ID;
  notice.dataset.problem = problem;
  notice.setAttribute("role", problem === "slow" ? "status" : "alert");
  // Set through the style object, so the notice looks the same in every app and needs no CSS file.
  Object.assign(notice.style, {
    background: "#fff4d6",
    borderBottom: "2px solid #7a4b00",
    boxSizing: "border-box",
    color: "#2b1b00",
    font: "16px/1.5 system-ui, sans-serif",
    padding: "12px 16px",
    position: "sticky",
    textAlign: "left",
    top: "0",
    zIndex: "2147483647",
  });
  const words = document.createElement("p");
  words.textContent = TEXT[problem];
  Object.assign(words.style, { margin: "0 0 8px", maxWidth: "70ch" });
  const button = document.createElement("button");
  button.type = "button";
  const closes = problem === "limited";
  button.textContent = closes ? "Close" : "Reload the page";
  button.addEventListener("click", closes ? hideStartNotice : reload);
  Object.assign(button.style, {
    background: "#2b1b00",
    border: "0",
    borderRadius: "4px",
    color: "#ffffff",
    cursor: "pointer",
    font: "inherit",
    minHeight: "44px",
    padding: "8px 16px",
  });
  notice.append(words, button);
  document.body.prepend(notice);
}

/**
 * Watch one start of the runtime and tell the visitor when it is slow, fails, or had to do without
 * a service worker (`limited`).
 */
export function watchStart(start: Promise<{ limited: boolean }>, slowMs = SLOW_START_MS): void {
  const timer = setTimeout(() => showStartNotice("slow"), slowMs);
  start.then(
    ({ limited }) => {
      clearTimeout(timer);
      if (limited) showStartNotice("limited");
      else hideStartNotice();
    },
    () => {
      clearTimeout(timer);
      showStartNotice(typeof WebAssembly === "undefined" ? "unsupported" : "failed");
    },
  );
}
