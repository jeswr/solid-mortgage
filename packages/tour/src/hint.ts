// AUTHORED-BY Claude Opus 5.6
/**
 * A pill that says where the current step's button is when it is off the screen, and goes there.
 * The page is not scrolled for the visitor: on many steps what they should read is at the top.
 */
const HOST = "data-tour-hint";

export interface TargetHint {
  /** Point at `[data-tour="<target>"]`, or at nothing. */
  show(target: string | undefined): void;
  /** Room taken at the bottom of the page (the Lens's sheet on a phone). */
  inset(bottom: number): void;
  /** Look again now, not at the next tick. */
  refresh(): void;
  remove(): void;
}

/** "below" or "above" the part of the page that can be seen; nothing when it is on screen. */
export function whereIs(
  rect: { top: number; bottom: number; height: number },
  viewport: number,
): "above" | "below" | undefined {
  if (rect.height === 0) return undefined;
  // Keep a partly covered action reachable. For a panel taller than the available
  // space, centering it is as close as the shortcut can get.
  if (rect.height <= viewport) {
    if (rect.bottom > viewport) return "below";
    return rect.top < 0 ? "above" : undefined;
  }
  const middle = (rect.top + rect.bottom) / 2;
  if (middle > viewport) return "below";
  return middle < 0 ? "above" : undefined;
}

export function targetHint(
  doc: Document = document,
  /** Something is over the page (the Lens's open sheet on a phone): there is nothing to go to. */
  covered: () => boolean = () => false,
): TargetHint {
  const view = doc.defaultView ?? window;
  const host = doc.createElement("div");
  host.setAttribute(HOST, "");
  const root = host.attachShadow({ mode: "open" });
  const style = doc.createElement("style");
  style.textContent = `
    :host { all: initial; }
    button {
      position: fixed; left: 50%; transform: translateX(-50%); z-index: 2147483000;
      min-height: 44px; padding: 0 18px; border: 0; border-radius: 22px; cursor: pointer;
      background: #4f3a8f; color: #fff; font: 600 15px/1.2 system-ui, sans-serif;
      box-shadow: 0 2px 10px rgb(0 0 0 / 0.3); white-space: nowrap;
    }
    button:focus-visible { outline: 3px solid #fff; box-shadow: 0 0 0 6px #4f3a8f; }
    button[hidden] { display: none; }
  `;
  const pill = doc.createElement("button");
  pill.type = "button";
  pill.hidden = true;
  root.append(style, pill);
  doc.body.append(host);

  let target: string | undefined;
  let bottom = 0;
  const find = () =>
    target === undefined
      ? null
      : doc.querySelector<HTMLElement>(`[data-tour="${CSS.escape(target)}"]`);

  const update = () => {
    const el = covered() ? null : find();
    // A pinned app menu also covers the page. Keep the hint and its destination above it.
    const menu = el && doc.querySelector("[data-tour-footer]")?.getBoundingClientRect();
    const edge = Math.min(view.innerHeight - bottom, menu && menu.top > 0 ? menu.top : Infinity);
    // Some screens already link to the action so a floating hint won't cover another choice.
    const where =
      el && !el.hasAttribute("data-tour-inline-hint")
        ? whereIs(el.getBoundingClientRect(), edge)
        : undefined;
    pill.hidden = where === undefined;
    if (where !== undefined) {
      const text = `This step's button is ${where} ${where === "below" ? "↓" : "↑"}`;
      if (pill.textContent !== text) pill.textContent = text;
      pill.style.bottom = `${view.innerHeight - edge + 12}px`;
    }
  };
  pill.addEventListener("click", () => {
    const el = find();
    if (!el) return;
    const still = view.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    el.focus({ preventScroll: true });
  });
  // The page renders and scrolls on its own time; a look twice a second is enough for a hint.
  const timer = view.setInterval(update, 500);
  view.addEventListener("scroll", update, { passive: true });
  view.addEventListener("resize", update);

  return {
    inset(value) {
      bottom = value;
      update();
    },
    refresh: update,
    remove() {
      view.clearInterval(timer);
      view.removeEventListener("scroll", update);
      view.removeEventListener("resize", update);
      host.remove();
    },
    show(next) {
      target = next;
      update();
    },
  };
}
