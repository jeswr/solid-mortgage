// AUTHORED-BY Claude Opus 5.5
/**
 * `mountDemo()`: the one call an app makes to get the Solid Lens, the tour's step card, view
 * transitions between apps and `window.__demo`. The runtime is passed in (from
 * `@mortgage/pod-runtime`), so this package depends on its contract, not its code.
 */
import { leavingForRestart, setLeavingForRestart } from "@mortgage/demo-kit";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry, TourStep } from "@mortgage/demo-kit/contracts";
import { forgetDeclined } from "@mortgage/demo-kit/declined";
import type { AppSlug, HolderId, OrgRegistry } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import {
  defineSolidLens,
  type LedgerTotals,
  type LedgerViewOptions,
  type LensCalendar,
  type LensConfig,
  type LensEnd,
  type LensStep,
  type LensView,
  type SolidLens,
} from "@mortgage/lens";
import { waitForTarget } from "./cursor.js";
import { parseTourParams, TourEngine, type TourOptions, type TourParams } from "./engine.js";
import { focusKeeper, focusLost } from "./focus.js";
import { type TargetHint, targetHint } from "./hint.js";
import { demoHolder } from "./holder.js";
import { namedByStep, namesChipKind, refusedIn } from "./match.js";
import { validateTour } from "./schema.js";
import { idbStore, type TourState, type TourStore } from "./store.js";
import {
  arriveByTour,
  arrivedByTour,
  continuingDemo,
  demoUnderWay,
  leaveDemo,
  rememberDemo,
} from "./visit.js";

/** What mount needs from the pod runtime (design.md §d.2 contract names). */
export interface DemoRuntime {
  onEvent(cb: (entry: LensEntry) => void, opts?: { replay?: boolean }): () => void;
  resetDemo?(): Promise<void>;
  /** Optional: lets the runtime tag the events it emits with the current step. */
  setTourContext?(ctx: { demo: string; step: string } | null): void;
}

export interface MountOptions {
  app: AppSlug;
  registry: OrgRegistry;
  runtime: DemoRuntime;
  /**
   * Whose pod the Lens centres on, and the name it uses. `id` defaults to the tour's `holder`,
   * then `DEFAULT_HOLDER`; `name` to the registered holder's short name.
   */
  holder?: { id?: HolderId; name?: string };
  /** The demo's tour. `holder` names the registered holder the demo is about (default Alex). */
  tour?: {
    demo: string;
    holder?: HolderId;
    steps: TourStep[];
    sources?: Iterable<string>;
    /** The short version: which steps it keeps, and how to run the ones it leaves out. */
    short?: readonly string[];
    waitFor?: TourOptions["waitFor"];
    /** Check a previously saved result when revisiting a page that only writes once. */
    alreadySaved?: (step: TourStep) => Promise<boolean>;
    requests?: TourOptions["requests"];
    progress?: TourOptions["progress"];
    pausable?: boolean;
    runStep?: (step: TourStep) => (() => Promise<void>) | undefined;
    /** On a step whose earlier ones have not happened, offer to run them with `runStep`. */
    offerEarlier?: TourOptions["offerEarlier"];
    /** Where each `realWorld.source` id leads: the step card links it. */
    sourceLinks?: Readonly<Record<string, { label: string; href: string }>>;
    /** What the Lens says once the visitor presses Finish, and where it sends them. */
    end?: LensEnd;
  };
  /** Lens layout and copy: drawers, grant handles, caveat, record drawers, links. */
  lens?: Omit<LensConfig, "registry" | "app" | "holder" | "calendar">;
  ledger?: LedgerViewOptions;
  calendar?: LensCalendar;
  store?: TourStore;
  navigate?: (url: string) => void;
  /** Start with the Lens folded away, on a page that is not about a request yet. */
  folded?: boolean;
  /** Where to put the Lens (default `document.body`). */
  container?: HTMLElement;
  /** URL to parse for tour parameters (default `location.href`). */
  href?: string;
}

export { demoHolder };

export interface MountedDemo {
  lens: SolidLens;
  tour: TourEngine | undefined;
  /** End on an answer without marking a declined action done. Resume only on a new answer. */
  endOnDecision(stepId: string, end: LensEnd): (() => Promise<void>) | undefined;
  unmount(): void;
}

export interface DemoApi {
  goto(stepId: string): Promise<void>;
  act(): Promise<string>;
  /** Run steps without showing them, for the video recorder; throws at one that cannot be run. */
  run(stepIds: readonly string[]): Promise<void>;
  lens(view: LensView): void;
  present(on: boolean): Promise<void>;
  totals(): LedgerTotals;
  state(): { step?: string; done: string[]; mode: string } | undefined;
}

declare global {
  interface Window {
    __demo?: DemoApi;
  }
}

const HOST_STYLE_ID = "solid-lens-host-style";
const HOST_CSS = `
:root { --solid-lens-inset-right: 0px; --solid-lens-inset-bottom: 0px; }
:where(body) { padding-right: var(--solid-lens-inset-right); padding-bottom: var(--solid-lens-inset-bottom); }
@view-transition { navigation: auto; }
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }
`;
/**
 * A page that is left in a hurry aborts its view transition, and the browser then rejects the
 * transition's promises. Nobody waits for them: an aborted animation is not an error to report.
 */
function ignoreAbortedTransitions(): void {
  type Swap = Event & { viewTransition?: { ready: Promise<void>; finished: Promise<void> } | null };
  const quiet = (ev: Event) => {
    const t = (ev as Swap).viewTransition;
    t?.ready.catch(() => undefined);
    t?.finished.catch(() => undefined);
  };
  window.addEventListener("pagereveal", quiet);
  window.addEventListener("pageswap", quiet);
}
if (typeof window !== "undefined") ignoreAbortedTransitions();

const SEEN_KEY = "solid-lens:last-seen";
const RUN_KEY = "solid-lens:run";

type Seen = { pod: number; app: number; run: string | null };

function readSeen(): Seen {
  try {
    const run = localStorage.getItem(RUN_KEY);
    const raw = sessionStorage.getItem(SEEN_KEY);
    const v = raw ? (JSON.parse(raw) as Partial<Seen>) : {};
    if ((v.run ?? null) !== run) return { pod: 0, app: 0, run };
    return { pod: Number(v.pod ?? 0), app: Number(v.app ?? 0), run };
  } catch {
    return { pod: 0, app: 0, run: null };
  }
}

function writeSeen(seen: Seen | null): void {
  try {
    if (seen === null) sessionStorage.removeItem(SEEN_KEY);
    else sessionStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    // Storage refused (private mode): entries simply animate again on the next page.
  }
}

const TOUR_CHANNEL = "solid-lens-tour";

/**
 * An open page can prepare its own starting records as soon as the pods reset. Retire pages of
 * other demos before resetting, even if the starting page hasn't mounted its Lens yet.
 */
export function stopOtherDemos(demo: string): void {
  if (typeof BroadcastChannel !== "function") return;
  const channel = new BroadcastChannel(TOUR_CHANNEL);
  channel.postMessage({ starting: demo });
  channel.close();
}

// Pod log numbers start again at one after a reset, including a fresh start from the site.
const resets = new EventTarget();

function forgetRun(): void {
  writeSeen(null);
  forgetDeclined();
}

/** Call after clearing the shared progress, before leaving the old page. */
export function resetTourSession(): void {
  forgetRun();
  // On returning to a cross-origin isolated page the browser can restore its old
  // sessionStorage. Keep a shared run ID so those event numbers cannot hide new results.
  try {
    localStorage.setItem(RUN_KEY, crypto.randomUUID());
  } catch {
    // Where shared storage is refused the tab still clears its own record above.
  }
  resets.dispatchEvent(new Event("reset"));
}

/** The ending of a tour whose steps were not all done: it may not say what they would have shown. */
export function endingFor(end: LensEnd, allDone: boolean): LensEnd {
  if (allDone) return end;
  return {
    body: "You skipped some steps, so not everything described here has happened.",
    links: end.links,
    title: "You reached the end",
  };
}

/** Is this the app's own front page (`/<app>/`), not a page of any demo in it? */
const isFrontPage = (url: URL, app: AppSlug) =>
  app !== "welcome" &&
  url.pathname.replace(/\/+$/, "") === new URL(appUrl(app), url).pathname.replace(/\/+$/, "");

/** Welcome's Apps list links directly to each home page. Only the guided
 * version of Welcome also has a Start link that hands off to the tour. */
function fromAppList(referrer: string): boolean {
  if (!referrer) return false;
  const from = new URL(referrer);
  const home = new URL(appUrl("welcome"), location.href);
  return (
    from.origin === home.origin &&
    from.pathname.replace(/\/+$/, "") === home.pathname.replace(/\/+$/, "") &&
    !parseTourParams(from.search).demo &&
    (from.searchParams.has("tour") || from.searchParams.get("guided") !== "1")
  );
}

type SourceLinks = NonNullable<NonNullable<MountOptions["tour"]>["sourceLinks"]>;

function toLensStep(tour: TourEngine, step: TourStep, links: SourceLinks = {}): LensStep {
  const { stage, rule, source: sourceId } = step.realWorld;
  const source = sourceId === undefined ? undefined : links[sourceId];
  const index = tour.path.indexOf(step);
  const { earlier, runningStep } = tour;
  const ranEarlier = tour.ranEarlierAt(step.id);
  const request = tour.request;
  const done = tour.isDone(step.id);
  const day = (done ? step.clock?.endDay : undefined) ?? step.clock?.day;
  return {
    id: step.id,
    chapter: step.chapter,
    title: step.title,
    body:
      request === "declined"
        ? "You declined this request. Only you can approve a new one."
        : step.body,
    ...(request ? { request } : {}),
    index: index + 1,
    total: tour.path.length,
    ...(runningStep ? { running: runningStep.title } : {}),
    ...(earlier.length > 0
      ? { earlier: { left: earlier.length, ...(runningStep ? { running: runningStep.id } : {}) } }
      : {}),
    ...(ranEarlier > 0 ? { ranEarlier } : {}),
    doneForYou: tour.doneForVisitor(step).map((s) => s.title),
    ...(tour.mustDo ? { mustDo: true } : {}),
    ...(tour.couldNotRun(step.id) ? { couldNotRun: true } : {}),
    ...(tour.isActing ? { acting: true } : {}),
    ...(tour.stuck ? { stuck: tour.stuck } : {}),
    done,
    settling: tour.isSettling(step.id),
    awaiting: tour.awaiting,
    summary: step.mode === "summary",
    realWorld: { stage, ...(rule ? { rule } : {}), ...(source ? { source } : {}) },
    ...(step.action && request !== "declined" ? { actionLabel: step.action.label } : {}),
    ...(day === undefined ? {} : { day }),
    headline: step.lens.headline,
    chips: step.lens.chips,
    expects: (entry) => namedByStep(step, entry),
    expectsKind: (kind) => namesChipKind(step, kind),
    refusedNext: refusedIn(tour.path[index + 1]),
    canGoBack: index > 0,
  };
}

export async function mountDemo(opts: MountOptions): Promise<MountedDemo> {
  const holder = demoHolder(opts);
  defineSolidLens();
  const doc = document;
  const url = new URL(opts.href ?? window.location.href);
  const params: TourParams = parseTourParams(url.search);
  const windowMode = url.searchParams.get("solidLens") === "window";
  // A bookmark inside an app is not an invitation to start a tour on another page.
  // Keep an existing tour alive across handoffs that do not carry its query parameters.
  const inside =
    !windowMode &&
    opts.app !== "welcome" &&
    !opts.folded &&
    !params.demo &&
    !params.present &&
    !params.act &&
    !isFrontPage(url, opts.app);
  if (inside && opts.tour && !continuingDemo(opts.tour.demo)) params.free = true;
  if (
    !windowMode &&
    !params.demo &&
    !params.present &&
    !params.act &&
    isFrontPage(url, opts.app) &&
    fromAppList(doc.referrer)
  )
    params.free = true;

  if (!doc.getElementById(HOST_STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = HOST_STYLE_ID;
    style.textContent = HOST_CSS;
    doc.head.append(style);
  }

  const lens = doc.createElement("solid-lens");
  if (opts.tour?.pausable) lens.setAttribute("pausable", "");
  if (windowMode) lens.setAttribute("layout", "window");
  else lens.setAttribute("popout", "");
  if ((opts.folded && !windowMode) || (inside && params.free)) lens.setAttribute("collapsed", "");
  let bottomInset = 0;
  let hint: TargetHint | undefined;
  const onInset = (ev: Event) => {
    const { right, bottom } = (ev as CustomEvent<{ right: number; bottom: number }>).detail;
    doc.documentElement.style.setProperty("--solid-lens-inset-right", `${right}px`);
    doc.documentElement.style.setProperty("--solid-lens-inset-bottom", `${bottom}px`);
    bottomInset = bottom;
    hint?.inset(bottom);
  };
  lens.addEventListener("lens-inset", onInset);
  (opts.container ?? doc.body).append(lens);

  const calendar = opts.calendar ?? createDemoCalendar();
  lens.configure({
    ...opts.lens,
    registry: opts.registry,
    app: opts.app,
    calendar,
    holder,
  });
  lens.ledgerOptions = { ...opts.ledger };

  // Tour.
  // The front page of an app opened in the middle of another demo (from a list of the apps, or a
  // link back to the start) starts nothing: the visitor is told where they were, and stays there.
  const elsewhere =
    opts.tour && !windowMode && !params.demo && !params.free && isFrontPage(url, opts.app)
      ? demoUnderWay(opts.tour.demo)
      : undefined;
  if (elsewhere) lens.setUnderWay(elsewhere);
  const arrived = arrivedByTour();
  const store = opts.store ?? idbStore();
  let tour: TourEngine | undefined;
  if (opts.tour && !elsewhere) {
    const steps = validateTour(
      opts.tour.steps,
      opts.tour.sources ? { sources: opts.tour.sources } : {},
    );
    tour = await TourEngine.create(
      {
        demo: opts.tour.demo,
        steps,
        app: opts.app,
        store,
        ...(opts.tour.short ? { short: opts.tour.short } : {}),
        ...(opts.tour.progress ? { progress: opts.tour.progress } : {}),
        ...(opts.tour.waitFor ? { waitFor: opts.tour.waitFor } : {}),
        ...(opts.tour.requests ? { requests: opts.tour.requests } : {}),
        ...(opts.tour.runStep ? { runStep: opts.tour.runStep } : {}),
        ...(opts.tour.offerEarlier ? { offerEarlier: opts.tour.offerEarlier } : {}),
        navigate: (to: string) => {
          if (store.persistenceFailed) return;
          arriveByTour();
          if (opts.navigate) opts.navigate(to);
          else window.location.assign(to);
        },
        ...(opts.href === undefined
          ? { replaceUrl: (next: string) => history.replaceState(history.state, "", next) }
          : {}),
        href: () => opts.href ?? window.location.href,
        doc,
      },
      params,
    );
    // A paused tour has a Resume link in the header, hidden in a folded desktop dock.
    // On the phone that same header stays visible above the collapsed sheet.
    if (inside && params.free && opts.tour.pausable && tour.paused && lens.layout === "dock") {
      lens.collapsed = false;
    }
    lens.setSteps(
      steps.map((s) => ({
        id: s.id,
        chapter: s.chapter,
        title: s.title,
        ...(s.clock ? { day: s.clock.day } : {}),
      })),
    );
    tour.watchTargets();
  }

  if (tour && !windowMode) {
    hint = targetHint(
      doc,
      () => lens.getAttribute("layout") === "sheet" && !lens.hasAttribute("collapsed"),
    );
    lens.addEventListener("lens-toggle", () => hint?.refresh());
    hint.inset(bottomInset);
  }
  const arrivalStep = tour?.current;
  let warned = false;
  const show = () => {
    // Back in the tour (Restart, or a step opened from the page): the ending goes.
    if (tour && tour.mode !== "free") lens.setEnd(null);
    if (!tour || store.persistenceFailed) {
      lens.setMode("free");
      lens.setStep(null);
      if (tour && !warned) {
        warned = true;
        hint?.show(undefined);
        lens.setResume(null);
        lens.setTourProblem("storage");
        if (!opts.folded) lens.collapsed = false;
        opts.runtime.setTourContext?.(null);
      }
      return;
    }
    const step = tour.current;
    if (opts.tour?.pausable) lens.setResume(tour.paused && step ? tour.stepUrl(step) : null);
    // Next saves the destination before it loads. Never show its controls on the
    // outgoing page. A receiving page can offer Next once its handoff completes.
    const away =
      !windowMode &&
      step &&
      !tour.onStepPage(step) &&
      (step !== arrivalStep || (inside && !tour.isDone(step.id)));
    lens.setMode(away ? "free" : tour.mode);
    lens.setStep(
      away || tour.mode === "free" || !step ? null : toLensStep(tour, step, opts.tour?.sourceLinks),
    );
    hint?.show(
      !away &&
        tour.mode !== "free" &&
        step &&
        !tour.isDone(step.id) &&
        !tour.request &&
        !tour.runningStep &&
        tour.earlier.length === 0
        ? step.action?.target
        : undefined,
    );
    if (tour.mode === "free") leaveDemo(tour.demo);
    // A Lens that starts folded away is on a page that has begun no demo.
    else if (step && !windowMode && !opts.folded) rememberDemo(tour.demo, tour.stepUrl(step));
    const tagged = tour.runningStep ?? step;
    opts.runtime.setTourContext?.(
      tagged && tour.mode !== "free" ? { demo: tour.demo, step: tagged.id } : null,
    );
  };
  show();
  tour?.addEventListener("change", show);
  // Past the last step the visitor is on their own: the Lens stays, and its step card gives way to
  // the ending. A reload in free mode does not bring it back.
  tour?.addEventListener("finish", async () => {
    const end = opts.tour?.end;
    if (end) lens.setEnd(endingFor(end, tour?.allDone ?? false));
    await tour?.setMode("free");
    if (end) lens.focusEnd();
  });

  // The keyboard's place on the page: a step's button goes when it has been pressed, and a new page
  // starts at its top. Both would leave a keyboard visitor to find the way on again.
  const keepFocus = tour && !windowMode ? focusKeeper(doc, tour, lens) : undefined;
  if (tour && arrived && !params.act && focusLost(doc)) lens.focusStep();

  // A second window (the popped-out Lens) follows the tour through a broadcast channel.
  const channel =
    typeof BroadcastChannel === "function" ? new BroadcastChannel(TOUR_CHANNEL) : undefined;
  let receiving = false;
  tour?.addEventListener("change", () => {
    if (!receiving && !windowMode && !store.persistenceFailed)
      channel?.postMessage({ demo: tour?.demo, state: tour?.snapshot() });
  });
  const notifyReset = () => channel?.postMessage({ reset: true });
  resets.addEventListener("reset", notifyReset);
  type Update = { starting?: string; reset?: boolean; demo?: string; state?: TourState };
  channel?.addEventListener("message", (ev: MessageEvent<Update>) => {
    // A second tab in this demo may depend on earlier steps. Reopening it
    // would ask the new vault for records that disappeared in the reset.
    if (
      ev.data?.starting &&
      opts.app !== "welcome" &&
      (ev.data.starting !== opts.tour?.demo || (!windowMode && tour?.reliesOnEarlier))
    ) {
      setLeavingForRestart(true);
      unmount();
      if (opts.tour) leaveDemo(opts.tour.demo);
      writeSeen(null);
      window.location.replace(appUrl("welcome", "", { restarted: 1 }));
      return;
    }
    if (ev.data?.reset) {
      // The initiator cleared shared answers. A late message must not erase a new decision.
      writeSeen(null);
      unmount();
      window.location.reload();
      return;
    }
    if (!tour || ev.data?.demo !== tour.demo || !ev.data.state) return;
    receiving = true;
    try {
      tour.adopt(ev.data.state, { progressOnly: !windowMode });
    } finally {
      receiving = false;
    }
  });

  // Entries: replayed ones (already shown on an earlier page) rebuild state silently.
  const seen = readSeen();
  let subscribing = true;
  const stop = opts.runtime.onEvent(
    (entry) => {
      const key = entry.source === "pod" ? "pod" : "app";
      const replayed = subscribing || entry.id <= seen[key];
      if (entry.id > seen[key]) {
        seen[key] = entry.id;
        writeSeen(seen);
      }
      lens.push(entry, { replayed });
      tour?.ingest(entry, { replayed });
    },
    { replay: true },
  );
  subscribing = false;

  // Lens controls.
  const on = (name: string, fn: () => unknown) => {
    const h = () => void fn();
    lens.addEventListener(name, h);
    return () => lens.removeEventListener(name, h);
  };
  // A second click or repeated Enter can reach the old button while the new
  // step is being saved. After that, show() retires the departing page's card.
  let moving = false;
  const move = async (go: () => Promise<void> | undefined) => {
    if (moving || lens.mode === "free") return;
    moving = true;
    const from = tour?.current?.id;
    try {
      await go();
      if (tour?.current && tour.mode !== "free" && tour.current.id !== from) lens.focusStep();
    } finally {
      moving = false;
    }
  };
  const offs = [
    on("lens-review", async () => {
      const step = tour?.current;
      if (!tour?.request || !step?.action) return;
      if (!tour.onStepPage(step)) return tour.goto(step.id);
      if (lens.layout === "sheet") lens.collapsed = true;
      // The request may still be arriving. Never press its answer button.
      const button = await waitForTarget(step.action.target, { doc }).catch(() => undefined);
      if (tour.current !== step) return;
      const card = button?.closest<HTMLElement>("[data-tour-request]");
      const review = card ?? button;
      const rect = card?.getBoundingClientRect();
      const inView = rect && rect.top >= 0 && rect.bottom <= window.innerHeight - bottomInset;
      review?.scrollIntoView({ block: !card ? "center" : inView ? "nearest" : "start" });
      review?.focus({ preventScroll: true });
    }),
    on("lens-leave", async () => {
      if (!opts.tour?.pausable || !tour) return;
      await tour.pause();
      if (lens.layout === "sheet") lens.collapsed = true;
      lens.focusResume();
    }),
    on("lens-act", () => tour?.doIt()),
    on("lens-earlier", () => tour?.runEarlier()),
    on("lens-next", () => move(() => tour?.next())),
    on("lens-back", () => move(() => tour?.back())),
    on("lens-restart", async () => {
      if (leavingForRestart()) return;
      setLeavingForRestart(true);
      lens.setTourProblem(null);
      try {
        // Finish pending work first. Use this page's channel so only peers retire.
        await tour?.stopRun();
        if (tour) channel?.postMessage({ starting: tour.demo });
        await opts.runtime.resetDemo?.();
        await tour?.restart();
        resetTourSession();
      } catch (error) {
        setLeavingForRestart(false);
        lens.setTourProblem("restart");
        console.warn("[tour] could not restart the demo", error);
      }
    }),
    on("lens-popout", () => {
      const u = new URL(window.location.href);
      u.searchParams.set("solidLens", "window");
      window.open(u.href, "solid-lens", "popup,width=420,height=900");
    }),
  ];

  // window.__demo for the video recorder and the end-to-end suite.
  const api: DemoApi = {
    goto: async (id) => tour?.goto(id),
    act: async () => (tour ? tour.act() : "no-action"),
    run: async (ids) => tour?.runUnseen(ids),
    lens: (view) => lens.view(view),
    present: async (onOff) => {
      if (tour) await tour.setMode(onOff ? "present" : "guided");
      else lens.setMode(onOff ? "present" : "free");
    },
    totals: () => lens.totals(),
    state: () => {
      if (!tour) return undefined;
      const s = tour.snapshot();
      return { step: s.stepId, done: s.done, mode: s.mode };
    },
  };
  window.__demo = api;

  // A visit outside the guide can have saved this record already. Subscribe to new writes
  // first, so a save that finishes during the check cannot be missed.
  if (
    tour &&
    !windowMode &&
    tour.mode !== "free" &&
    arrivalStep &&
    opts.tour?.waitFor?.includes(arrivalStep.id) &&
    opts.tour.alreadySaved &&
    tour.onStepPage(arrivalStep) &&
    !tour.isDone(arrivalStep.id)
  ) {
    const guide = tour;
    void opts.tour
      .alreadySaved(arrivalStep)
      .then((saved) => {
        if (
          saved &&
          window.__demo === api &&
          guide.current === arrivalStep &&
          guide.mode !== "free"
        )
          return guide.markDone(arrivalStep.id);
      })
      .catch((err) => console.warn("[tour] could not check the saved record:", err));
  }

  // Resume "Do it for me" after arriving from another page.
  if (tour && params.act && !store.persistenceFailed) {
    const clean = new URL(window.location.href);
    clean.searchParams.delete("act");
    history.replaceState(history.state, "", clean.href);
    void tour.act().catch((err) => console.warn("[tour] could not act:", err));
  }

  function unmount() {
    stop();
    for (const off of offs) off();
    lens.removeEventListener("lens-inset", onInset);
    tour?.dispose();
    hint?.remove();
    keepFocus?.();
    resets.removeEventListener("reset", notifyReset);
    channel?.close();
    lens.remove();
    if (window.__demo === api) delete window.__demo;
  }

  return {
    lens,
    tour,
    endOnDecision(stepId, end) {
      const guide = tour;
      if (guide?.mode !== "guided" || guide.current?.id !== stepId) return;
      lens.setEnd(end);
      void guide.setMode("free").then(() => lens.focusEnd());
      return async () => {
        if (guide.current?.id === stepId && guide.mode === "free") await guide.setMode("guided");
      };
    },
    unmount,
  };
}
