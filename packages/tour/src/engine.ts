// AUTHORED-BY Claude Opus 5.5
/**
 * The tour engine (design.md §d.6). Holds the current step and the done set, persists them,
 * follows deep links, completes steps from Lens entries first and `data-tour` clicks second,
 * and drives "Do it for me". It never fakes an outcome: a step is done only when the pod (or the
 * app, for an app note) reports what the step names, or the visitor clicks its target (or, with
 * the keyboard, moves focus into it: a "Look" step has no button to press).
 */
import type { LensEntry, TourStep } from "@mortgage/demo-kit/contracts";
import { onDeclineChange, wasDeclined } from "@mortgage/demo-kit/declined";
import type { AppSlug } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { PREPARATION_STEP } from "@mortgage/lens/model";
import { type ActOptions, TourCursor, waitForTarget } from "./cursor.js";
import { completesByEntry, completesStep, matchesExpectation, namedByStep } from "./match.js";
import { memoryStore, type TourMode, type TourState, type TourStore } from "./store.js";

export interface TourOptions {
  demo: string;
  steps: TourStep[];
  /** The app this page belongs to. */
  app: AppSlug;
  store?: TourStore;
  /** Full navigation to another page (default `location.assign`). */
  navigate?: (url: string) => void;
  /** Change the address without loading a page (default: leave it as it is). */
  replaceUrl?: (url: string) => void;
  /** The page URL of a step (default `appUrl(step.app, step.path, params)`). */
  urlFor?: (step: TourStep, params: Record<string, string>) => string;
  /** The current page URL (default `location.href`). */
  href?: () => string;
  doc?: Document;
  /** The steps of the short version, in tour order: the first and the last step included. */
  short?: readonly string[];
  /** Steps whose page must finish saving before the guide can continue. An action on a
   * shared record also needs its own expected events before the final save counts. */
  waitFor?: readonly string[];
  /** Permission codes by step. Review comes before delegated approval. */
  requests?: Readonly<Record<string, readonly string[]>>;
  /** A demo can require several entries for completion or reopen a step. Return only
   * affected step IDs, with true for a final signal and false while incomplete. */
  progress?: (entry: LensEntry) => Readonly<Record<string, boolean>> | undefined;
  /**
   * How to do for real what a step does, without its page: the way the short version gets past the
   * steps it leaves out. No function for a step that nothing later depends on, which is then left
   * undone rather than claimed. Without `runStep` the short version stops at each of them, as the full one does.
   */
  runStep?: (step: TourStep) => (() => Promise<void>) | undefined;
  /**
   * On a step whose earlier ones have not happened, offer to run those `runStep` knows
   * ({@link TourEngine.earlier}). Nothing is run until the visitor asks. A function says which: a
   * step that nothing relies on is not worth offering, though `runStep` can run it.
   */
  offerEarlier?: boolean | ((step: TourStep) => boolean);
  /**
   * How long after its done signal a step may show as still finishing while entries it expects
   * have not arrived (default 8 seconds).
   */
  settleMs?: number;
  /**
   * How long "Do it for me" may go without an answer before the visitor is told it did not work:
   * after its press (default 30 seconds), and after a refusal the step does not expect (default 4).
   */
  answerMs?: { press: number; refusal: number };
}

/**
 * Why "Do it for me" did not do the step: its button was not there to press, the vault refused
 * something the step does not expect to be refused, or nothing came of the press.
 */
export type Stuck = "no-button" | "refused" | "no-answer";

export interface TourChange {
  step: TourStep | undefined;
  index: number;
  done: boolean;
  mode: TourMode;
}

/** URL parameters the tour reads (design.md §d.6). */
export interface TourParams {
  demo?: string;
  step?: string;
  present?: boolean;
  act?: boolean;
  free?: boolean;
  route?: "short" | "full";
}

export function parseTourParams(search: string): TourParams {
  const q = new URLSearchParams(search);
  const out: TourParams = {};
  const tour = q.get("tour");
  if (tour === "off") out.free = true;
  else if (tour) out.demo = tour;
  const step = q.get("step");
  if (step) out.step = step;
  if (q.get("present") === "1") out.present = true;
  if (q.get("act") === "1") out.act = true;
  const route = q.get("route");
  if (route === "short" || route === "full") out.route = route;
  return out;
}

const trim = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

export class TourEngine extends EventTarget {
  readonly demo: string;
  readonly steps: readonly TourStep[];
  readonly app: AppSlug;
  private readonly store: TourStore;
  private readonly navigateTo: (url: string) => void;
  private readonly replaceUrl: (url: string) => void;
  private readonly urlFor: (step: TourStep, params: Record<string, string>) => string;
  private readonly href: () => string;
  private readonly doc: Document;
  private readonly cursor = new TourCursor();
  private state: TourState;
  private readonly settleMs: number;
  private readonly requests: TourOptions["requests"];
  private readonly progress: TourOptions["progress"];
  private readonly incomplete = new Set<string>();
  private readonly stopListening?: () => void;
  private readonly short: readonly string[];
  private readonly waitFor: readonly string[];
  private readonly runStep: TourOptions["runStep"];
  private readonly offerEarlier: ((step: TourStep) => boolean) | undefined;
  private readonly answerMs: { press: number; refusal: number };
  /** A stopped cursor must stay stopped even if the same step resumes before it lands. */
  private clickId = 0;
  /** The visitor's last "Do it for me", until the step is done or left. */
  private attempt:
    | { step: string; stuck?: Stuck; refused?: true; timer?: ReturnType<typeof setTimeout> }
    | undefined;
  /** The step that a request in the replayed log was tagged with, once one was. */
  private replayedInto: string | undefined;
  /** The step being run on the visitor's behalf right now. */
  private running: TourStep | undefined;
  private flight: { done: Promise<TourStep | undefined>; run: { stopped: boolean } } | undefined;
  /** What the current step expects, by index, that has arrived on this page. */
  private seen: { step: string; items: Set<number> } = { step: "", items: new Set() };
  /** The step whose own read the vault refused: what it waits for cannot arrive. */
  private refusedStep: string | undefined;
  private settle: { step: string; timer: ReturnType<typeof setTimeout> } | undefined;
  private clickListener: ((ev: Event) => void) | undefined;

  private constructor(opts: TourOptions, state: TourState) {
    super();
    this.demo = opts.demo;
    this.steps = opts.steps;
    this.app = opts.app;
    this.store = opts.store ?? memoryStore();
    this.replaceUrl = opts.replaceUrl ?? (() => undefined);
    this.navigateTo = opts.navigate ?? ((url) => window.location.assign(url));
    this.urlFor = opts.urlFor ?? ((step, params) => appUrl(step.app, step.path, params));
    this.href = opts.href ?? (() => window.location.href);
    this.doc = opts.doc ?? document;
    this.settleMs = opts.settleMs ?? 8000;
    this.short = opts.short ?? [];
    this.waitFor = opts.waitFor ?? [];
    this.requests = opts.requests;
    this.progress = opts.progress;
    if (opts.requests)
      this.stopListening = onDeclineChange(() => {
        if (this.request === "declined") this.endAttempt();
        this.announceChange();
      });
    this.runStep = opts.runStep;
    const { offerEarlier } = opts;
    this.offerEarlier =
      typeof offerEarlier === "function" ? offerEarlier : offerEarlier ? () => true : undefined;
    this.answerMs = opts.answerMs ?? { press: 30_000, refusal: 4000 };
    this.state = state;
  }

  /** Load saved state, then apply a deep link (`?tour=<demo>&step=<id>`, `?present=1`). */
  static async create(opts: TourOptions, params: TourParams = {}): Promise<TourEngine> {
    if (opts.steps.length === 0) throw new Error("a tour needs at least one step");
    const order = (opts.short ?? []).map((id) => opts.steps.findIndex((s) => s.id === id));
    if (order.some((at, i) => at < 0 || at <= (order[i - 1] ?? -1)))
      throw new Error("the short version names an unknown step, or steps out of order");
    const store = opts.store ?? memoryStore();
    const first = opts.steps[0]?.id ?? "";
    const saved = await store.load(opts.demo);
    const state: TourState =
      saved && opts.steps.some((s) => s.id === saved.stepId)
        ? { ...saved, done: saved.done.filter((id) => opts.steps.some((s) => s.id === id)) }
        : { demo: opts.demo, stepId: first, done: [], mode: "guided" };
    if (params.demo === opts.demo && params.step && opts.steps.some((s) => s.id === params.step)) {
      state.stepId = params.step;
      if (state.mode === "free") state.mode = "guided";
    }
    if (params.route === "short" && order.length > 0) state.route = "short";
    if (params.route === "full") delete state.route;
    if (params.free) state.mode = "free";
    if (params.present) state.mode = "present";
    if (state.mode !== "free") delete state.paused;
    const engine = new TourEngine({ ...opts, store }, state);
    // Opened by a link, a step to look at is reached, not gone to: it is done like any other.
    const { current } = engine;
    if (
      !state.paused &&
      engine.offerEarlier &&
      current &&
      engine.doneOnArrival(current) &&
      !engine.isDone(current.id)
    )
      state.done = [...state.done, current.id];
    await store.save(state);
    return engine;
  }

  // ---- state ---------------------------------------------------------------------------------

  get current(): TourStep | undefined {
    return this.steps.find((s) => s.id === this.state.stepId);
  }

  get index(): number {
    return this.steps.findIndex((s) => s.id === this.state.stepId);
  }

  /**
   * The steps the visitor goes through: all of them, or the short version's. Someone who opens a
   * step the short version leaves out sees the full tour from there.
   */
  get path(): readonly TourStep[] {
    if (this.state.route !== "short" || !this.short.includes(this.state.stepId)) return this.steps;
    return this.steps.filter((s) => this.short.includes(s.id));
  }

  /** The step being run for the visitor, on the way to the next one or before the current one. */
  get runningStep(): TourStep | undefined {
    return this.running;
  }

  private canRunEarlier(step: TourStep): boolean {
    return this.offerEarlier?.(step) === true && this.runStep?.(step) !== undefined;
  }

  /** Would reopening this page after a reset leave it without records it uses? */
  get reliesOnEarlier(): boolean {
    return this.steps.slice(0, this.index).some((step) => this.canRunEarlier(step));
  }

  /**
   * Steps before the current one that have not happened and can be run for the visitor, in order.
   * A step may rely on any of them. Empty on a step that is done, and in free play.
   */
  get earlier(): TourStep[] {
    const { current } = this;
    if (!this.offerEarlier || this.state.mode === "free" || !current || this.isDone(current.id))
      return [];
    return this.steps
      .slice(0, this.index)
      .filter((step) => !this.isDone(step.id) && this.canRunEarlier(step));
  }

  /** How many earlier steps were run for the visitor at this one ({@link runEarlier}). */
  ranEarlierAt(stepId: string): number {
    return Object.values(this.state.ranAt ?? {}).filter((at) => at === stepId).length;
  }

  /** A step with nothing to do or wait for is done when reached, once what it shows has happened. */
  private doneOnArrival(step: TourStep): boolean {
    return (
      step.mode === "summary" &&
      !this.waitFor.includes(step.id) &&
      !step.done.target &&
      !completesByEntry(step) &&
      this.earlier.length === 0
    );
  }

  /** This step was to be run for the visitor and could not be, so they are asked to do it. */
  couldNotRun(stepId: string): boolean {
    return this.state.failed === stepId;
  }

  /** Steps left out between this one and the one before it on the short version, now done. */
  doneForVisitor(step: TourStep): TourStep[] {
    const path = this.path;
    const before = path[path.indexOf(step) - 1];
    if (path === this.steps || before === undefined) return [];
    return this.steps
      .slice(this.steps.indexOf(before) + 1, this.steps.indexOf(step))
      .filter((s) => this.isDone(s.id));
  }

  get request(): "review" | "declined" | undefined {
    const request = this.requests?.[this.state.stepId];
    if (!request?.length) return undefined;
    return request.some(wasDeclined) ? "declined" : "review";
  }

  get mode(): TourMode {
    return this.state.mode;
  }

  isDone(stepId: string): boolean {
    return !this.incomplete.has(stepId) && this.state.done.includes(stepId);
  }

  /**
   * The step is done, and more that it expects is still arriving: an app working through several
   * writes reports the one that completes the step before the last of them. Only shown, never
   * saved: the step is done from its signal, and this ends by itself.
   */
  isSettling(stepId: string): boolean {
    return this.settle?.step === stepId;
  }

  /** What the step expects that has not arrived yet, while it is still finishing. */
  get awaiting(): TourStep["expect"] {
    const { current } = this;
    if (!current || !this.isSettling(current.id)) return [];
    return current.expect.filter((_, i) => !this.seen.items.has(i));
  }

  private endSettling(): void {
    if (!this.settle) return;
    clearTimeout(this.settle.timer);
    this.settle = undefined;
    this.announceChange();
  }

  snapshot(): TourState {
    const state = structuredClone(this.state);
    state.done = state.done.filter((id) => !this.incomplete.has(id));
    return state;
  }

  private async commit(): Promise<void> {
    await this.store.save(this.snapshot());
    this.announceChange();
  }

  private announceChange(): void {
    const step = this.current;
    this.dispatchEvent(
      new CustomEvent<TourChange>("change", {
        detail: {
          step,
          index: this.index,
          done: step ? this.isDone(step.id) : false,
          mode: this.state.mode,
        },
      }),
    );
  }

  // ---- completion ----------------------------------------------------------------------------

  /**
   * Offer a Lens entry. Live entries can complete the current step; replayed ones only when
   * tagged with it, so an old entry never completes a new step. An entry tagged
   * {@link PREPARATION_STEP} completes nothing.
   */
  ingest(entry: LensEntry, opts: { replayed?: boolean } = {}): boolean {
    const step = this.current;
    if (!step || this.state.mode === "free") return false;
    // The page bringing the pods to where the demo starts is nobody doing this step.
    if (entry.source === "pod" && entry.tour?.step === PREPARATION_STEP) return false;
    // Fold the whole history before filtering by step tag. A newer decision in
    // another tab also supersedes progress saved or broadcast by an older page.
    const progress = this.progress?.(entry);
    if (progress) {
      let changed = false;
      for (const [id, done] of Object.entries(progress)) {
        const before = this.isDone(id);
        if (done) this.incomplete.delete(id);
        else this.incomplete.add(id);
        if (before !== this.isDone(id)) changed = true;
      }
      if (changed) {
        if (this.incomplete.has(step.id)) this.endSettling();
        else if (this.attempt?.step === step.id && this.isDone(step.id)) this.endAttempt();
        if (opts.replayed) this.announceChange();
        else void this.commit();
      }
    }
    if (this.seen.step !== step.id) {
      this.seen = { step: step.id, items: new Set() };
      this.refusedStep = undefined;
    }
    if (opts.replayed) {
      const tagged =
        entry.source === "pod" && entry.tour?.demo === this.demo && entry.tour.step === step.id;
      if (tagged) this.replayedInto = step.id;
      // An app's note carries no step. One that follows the step's own first request, just before
      // the step's press moved to another page, is counted as arrived; it never completes a step.
      else if (entry.source !== "app" || this.replayedInto !== step.id) return false;
      else {
        this.countExpected(step, entry);
        return false;
      }
    }
    // An answer to the same read: refused, or (access given back) allowed after all.
    const refused = this.readRefused(step, entry);
    if (refused !== undefined && refused !== (this.refusedStep === step.id)) {
      this.refusedStep = refused ? step.id : undefined;
      this.announceChange();
    }
    this.watchAnswer(step, entry);
    const complete = this.countExpected(step, entry);
    if (
      this.isDone(step.id) ||
      this.incomplete.has(step.id) ||
      !(progress?.[step.id] ?? completesStep(step, entry))
    )
      return false;
    if (this.isOfEarlierRun(step, entry)) return false;
    // More than one action can rewrite the same record. Wait for this action's receipt
    // and then its final save. A summary may just read back an earlier visit's result.
    if (!complete && step.action && this.waitFor.includes(step.id)) return false;
    if (!complete && !opts.replayed && !progress?.[step.id]) {
      if (this.settle) clearTimeout(this.settle.timer);
      this.settle = {
        step: step.id,
        timer: setTimeout(() => this.endSettling(), this.settleMs),
      };
    }
    void this.markDone(step.id);
    return true;
  }

  /**
   * Did the vault refuse a read that this step's page makes by itself? The visitor may have said
   * no to that organisation, or ended its access. The step has not happened, but nothing on its
   * page can make it happen, so it no longer holds the visitor there.
   */
  private readRefused(step: TourStep, entry: LensEntry): boolean | undefined {
    if (step.action || entry.source !== "pod") return undefined;
    if (entry.kind !== "denied" && entry.kind !== "read") return undefined;
    const asked: LensEntry = { ...entry, kind: "read", status: 200 };
    return step.expect.some(
      (pattern) => pattern.kind === "read" && matchesExpectation(asked, pattern),
    )
      ? entry.kind === "denied"
      : undefined;
  }

  /** Note what `entry` brings of what the step expects. Is that now all of it? */
  private countExpected(step: TourStep, entry: LensEntry): boolean {
    const before = this.seen.items.size;
    step.expect.forEach((pattern, i) => {
      if (matchesExpectation(entry, pattern)) this.seen.items.add(i);
    });
    const complete = this.seen.items.size === step.expect.length;
    if (this.isSettling(step.id)) {
      if (complete) this.endSettling();
      else if (this.seen.items.size > before) this.announceChange();
    }
    return complete;
  }

  /**
   * Did this entry come of an earlier step run for the visitor? A step run by {@link runEarlier}
   * can leave what the current one waits for (a second write to the same list), which is not the
   * current step happening. Back offices do not say which step they answer: whatever they do
   * while steps are being run belongs to those.
   */
  private isOfEarlierRun(step: TourStep, entry: LensEntry): boolean {
    if (!this.offerEarlier) return false;
    const tag = entry.source === "pod" ? entry.tour : undefined;
    if (tag?.demo !== this.demo) return this.running !== undefined;
    return (
      tag.step !== step.id &&
      (this.running !== undefined || this.state.ranAt?.[tag.step] !== undefined)
    );
  }

  /**
   * Listen for clicks on `data-tour` targets (the second completion signal), and, for a step with
   * no action, for keyboard focus moving into its target, so a step whose target is a region to
   * look at can be done without a mouse (design.md §c.6: everything is keyboard reachable).
   */
  watchTargets(): void {
    if (this.clickListener) return;
    this.clickListener = (ev: Event) => {
      const step = this.current;
      if (
        this.state.paused ||
        !step ||
        this.isDone(step.id) ||
        completesByEntry(step) ||
        !step.done.target
      )
        return;
      // Focus completes only a step with nothing to press; focusing a button is not pressing it.
      if (ev.type === "focusin" && step.action) return;
      const el = ev.target instanceof Element ? ev.target.closest("[data-tour]") : null;
      if (el?.getAttribute("data-tour") === step.done.target && this.onStepPage(step))
        void this.markDone(step.id);
    };
    this.doc.addEventListener("click", this.clickListener, true);
    this.doc.addEventListener("focusin", this.clickListener, true);
    // A keyboard visitor can reach the region before the tour mounts on this page: focus that is
    // already there counts as arriving now.
    let active: Element | null = this.doc.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    if (active && active !== this.doc.body) {
      this.clickListener({ target: active, type: "focusin" } as unknown as Event);
    }
  }

  /**
   * Take state saved by another window of the same demo (the popped-out Lens). Does not save
   * again, and ignores a state equal to the current one, so two windows never echo each other.
   */
  adopt(state: TourState, { progressOnly = false } = {}): void {
    if (state.demo !== this.demo || !this.steps.some((s) => s.id === state.stepId)) return;
    // Two ordinary tabs can be looking at different pages of the same demo. Neither can
    // safely change the other's instructions, route, mode or in-flight action.
    if (progressOnly) {
      const done = [...new Set([...this.state.done, ...state.done])];
      const shared = { ...this.state, done };
      if (state.ranAt) shared.ranAt = { ...this.state.ranAt, ...state.ranAt };
      if (shared.failed && done.includes(shared.failed)) delete shared.failed;
      if (JSON.stringify(shared) === JSON.stringify(this.state)) return;
      this.state = shared;
      this.announceChange();
      return;
    }
    if (JSON.stringify(state) === JSON.stringify(this.state)) return;
    // The other window has moved on (or restarted): what this one was running is not wanted now.
    if (state.mode === "free" || state.stepId !== this.state.stepId) {
      this.endAttempt();
      if (this.flight) this.flight.run.stopped = true;
    }
    if (state.paused && !this.state.paused) this.leaveStep();
    const ran = Object.keys(state.ranAt ?? {}).some((id) => !this.state.ranAt?.[id]);
    this.state = structuredClone(state);
    this.announceChange();
    // The other window ran earlier steps: this page was drawn before they had happened.
    const { current } = this;
    if (!state.paused && ran && !this.flight && current && this.onStepPage(current))
      this.navigateTo(this.stepUrl(current));
  }

  async markDone(stepId: string): Promise<void> {
    if (this.isDone(stepId)) return;
    if (this.state.failed === stepId) delete this.state.failed;
    if (this.attempt?.step === stepId) this.endAttempt();
    this.state.done = [...this.state.done, stepId];
    await this.commit();
  }

  // ---- navigation ----------------------------------------------------------------------------

  /** Is this page the step's page? */
  onStepPage(step: TourStep): boolean {
    const here = new URL(this.href());
    const there = new URL(this.urlFor(step, {}), here);
    return here.origin === there.origin && trim(here.pathname) === trim(there.pathname);
  }

  stepUrl(step: TourStep, extra: Record<string, string> = {}): string {
    return this.urlFor(step, { tour: this.demo, step: step.id, ...extra });
  }

  /** Make `stepId` current; navigates when the step lives on another page. */
  async goto(stepId: string): Promise<void> {
    const step = this.steps.find((s) => s.id === stepId);
    if (!step) throw new Error(`unknown step: ${stepId}`);
    await this.stopRun();
    if (this.state.failed !== stepId) delete this.state.failed;
    this.state.stepId = stepId;
    if (this.state.mode === "free") this.state.mode = "guided";
    delete this.state.paused;
    await this.commit();
    if (this.doneOnArrival(step)) await this.markDone(step.id);
    if (!this.onStepPage(step)) this.navigateTo(this.stepUrl(step));
    else this.keepStepInUrl(step);
  }

  /** A step on the same page: the address follows it, so a reload does not go back a step. */
  private keepStepInUrl(step: TourStep): void {
    const url = new URL(this.href());
    if (!url.searchParams.has("step") || url.searchParams.get("step") === step.id) return;
    url.searchParams.set("step", step.id);
    this.replaceUrl(url.href);
  }

  /**
   * Has everything the visitor was asked to do been done, by them or for them? Steps to look at
   * are not asked for, and nor is one the short version leaves out because nothing depends on it.
   */
  get allDone(): boolean {
    return this.steps.every(
      (step) =>
        (step.action === undefined && !this.waitFor.includes(step.id)) ||
        this.isDone(step.id) ||
        (this.state.route === "short" &&
          !this.short.includes(step.id) &&
          this.runStep?.(step) === undefined),
    );
  }

  /** Go to the next step of the route. While the short version is running steps, a press does nothing. */
  async next(): Promise<void> {
    if (this.flight || this.mustDo) return;
    const { path, current } = this;
    const step = path[current ? path.indexOf(current) + 1 : 0];
    if (!step) {
      this.dispatchEvent(new CustomEvent("finish"));
      return;
    }
    const toRun = path === this.steps ? [] : this.leftOut(step);
    if (toRun.length === 0) {
      await this.goto(step.id);
      return;
    }
    const run = { stopped: false };
    // Named at once, so the press is answered while the page finishes the step before.
    this.running = toRun[0]?.step;
    const flight = this.fillIn(toRun, run).catch(() => toRun[0]?.step);
    this.flight = { done: flight, run };
    this.announceChange();
    const failed = await flight;
    this.flight = undefined;
    this.running = undefined;
    if (run.stopped) {
      this.announceChange();
      return;
    }
    if (failed) this.state.failed = failed.id;
    await this.goto((failed ?? step).id);
  }

  async back(): Promise<void> {
    if (this.flight) return;
    const { path, current } = this;
    const step = current ? path[path.indexOf(current) - 1] : undefined;
    if (step) await this.goto(step.id);
  }

  /**
   * On the short version, a step later ones depend on is the visitor's to do (or to have done by
   * "Do it for me", in view): it cannot be skipped, because running it out of sight would, say,
   * approve something in their name. On any route, a step that saves required
   * records must finish its work before Next.
   */
  get mustDo(): boolean {
    const step = this.current;
    if (!step || this.isDone(step.id) || this.refusedStep === step.id) return false;
    return (
      this.waitFor.includes(step.id) ||
      (step.action !== undefined && this.path !== this.steps && this.runStep?.(step) !== undefined)
    );
  }

  /**
   * Run steps in the background while the page on screen stays, as the short version does with the
   * ones it leaves out. Throws at a step that cannot be run.
   */
  async runUnseen(ids: readonly string[]): Promise<void> {
    if (this.flight) throw new Error("steps are already being run");
    const toRun = ids.map((id) => {
      const step = this.steps.find((s) => s.id === id);
      const run = step && this.runStep?.(step);
      if (!step || !run) throw new Error(`cannot run step: ${id}`);
      return { step, run };
    });
    const run = { stopped: false };
    const flight = this.fillIn(toRun, run);
    // Whoever stops the run only waits for it to end; a failure is this caller's to hear about.
    this.flight = { done: flight.catch(() => undefined), run };
    const failed = await flight.finally(() => {
      this.flight = undefined;
      this.running = undefined;
      this.announceChange();
    });
    if (failed) throw new Error(`could not run step: ${failed.id}`);
    if (run.stopped) throw new Error("stopped before every step was run");
  }

  /**
   * The visitor asked for the earlier steps to be done for them ({@link earlier}): run them in
   * order, then load the current step's page again, which was drawn before they had happened. With
   * `act`, that page goes on to do the step itself. A step that cannot be run becomes the current
   * one, for the visitor to do. Each step is saved as it is done, so a reload half-way leaves the
   * rest on offer. One run at a time; the Web Lock keeps a second window waiting its turn.
   */
  async runEarlier(opts: { act?: boolean } = {}): Promise<void> {
    const { current: step } = this;
    const toRun = this.earlier.flatMap((earlier) => {
      const run = this.runStep?.(earlier);
      return run ? [{ step: earlier, run }] : [];
    });
    if (this.flight || !step || toRun.length === 0) return;
    const run = { stopped: false };
    this.running = toRun[0]?.step;
    const flight = this.fillIn(toRun, run).catch(() => toRun[0]?.step);
    this.flight = { done: flight, run };
    this.announceChange();
    const failed = await flight;
    this.flight = undefined;
    this.running = undefined;
    if (run.stopped) {
      this.announceChange();
      return;
    }
    const ranAt = { ...this.state.ranAt };
    for (const { step: earlier } of toRun) if (this.isDone(earlier.id)) ranAt[earlier.id] = step.id;
    this.state.ranAt = ranAt;
    if (failed) {
      this.state.failed = failed.id;
      this.state.stepId = failed.id;
    }
    await this.commit();
    const popped = new URL(this.href()).searchParams.get("solidLens");
    this.navigateTo(
      this.stepUrl(failed ?? step, {
        ...(opts.act && !failed ? { act: "1" } : {}),
        ...(popped ? { solidLens: popped } : {}),
      }),
    );
  }

  /**
   * The step card's "Do it for me": what the step relies on first, then the step. One that does
   * not work is the card's to say ({@link stuck}).
   */
  async doIt(): Promise<void> {
    if (this.flight || this.isActing || this.request === "declined") return;
    if (this.earlier.length > 0) await this.runEarlier({ act: true });
    else await this.act().catch((error) => console.warn("[tour] could not act:", error));
  }

  /** The steps between here and `to` that later ones depend on and that are not done yet. */
  private leftOut(to: TourStep): { step: TourStep; run: () => Promise<void> }[] {
    return this.steps.slice(this.index + 1, this.steps.indexOf(to)).flatMap((step) => {
      const run = this.isDone(step.id) ? undefined : this.runStep?.(step);
      return run ? [{ step, run }] : [];
    });
  }

  /** Run `steps` in order. Returns the one that could not be run, for the visitor to do. */
  private async fillIn(
    steps: { step: TourStep; run: () => Promise<void> }[],
    run: { stopped: boolean },
  ): Promise<TourStep | undefined> {
    // The page may still be finishing the step just done: its writes come first.
    while (this.settle && !run.stopped) await new Promise((r) => setTimeout(r, 100));
    return this.alone(async () => {
      for (const { step, run: doStep } of steps) {
        // Another window of this demo may have run it while this one waited.
        const saved = await this.store.load(this.demo);
        if (run.stopped) return undefined;
        if (saved?.done.includes(step.id) && !this.isDone(step.id))
          this.state.done = [...this.state.done, step.id];
        if (this.isDone(step.id)) continue;
        this.running = step;
        this.announceChange();
        try {
          await doStep();
        } catch (error) {
          console.warn("[tour] could not run a step for the visitor:", error);
          return step;
        }
        // A pause keeps successful writes. Resuming must not run the same signing or delivery twice.
        if (run.stopped && !this.paused) return undefined;
        // Its live completion or an update from another tab can arrive during doStep().
        if (this.isDone(step.id)) continue;
        this.state.done = [...this.state.done, step.id];
        await this.store.save(this.snapshot());
      }
      return undefined;
    });
  }

  /** One window of the demo at a time, where the browser has locks. */
  private alone<T>(fn: () => Promise<T>): Promise<T> {
    const locks = globalThis.navigator?.locks;
    return locks ? (locks.request(`solid-demo-tour:${this.demo}`, fn) as Promise<T>) : fn();
  }

  /**
   * Stop the steps being run for the visitor, and wait for the one in progress: its writes must
   * not land after what comes next (a reset of the demo, another step's page).
   */
  async stopRun(): Promise<void> {
    this.endAttempt();
    const { flight } = this;
    if (!flight) return;
    flight.run.stopped = true;
    await flight.done;
  }

  get paused(): boolean {
    return this.state.paused === true;
  }

  /** Keep the app and any handoff parameters open, without replaying the step on reload. */
  private leaveStep(): void {
    this.endAttempt();
    const url = new URL(this.href());
    for (const key of ["tour", "step", "route", "guided", "act"]) url.searchParams.delete(key);
    this.replaceUrl(url.href);
  }

  async pause(): Promise<void> {
    if (this.mode !== "guided") return;
    this.state.paused = true;
    this.state.mode = "free";
    this.leaveStep();
    await this.stopRun();
    await this.commit();
  }

  async setMode(mode: TourMode): Promise<void> {
    delete this.state.paused;
    this.state.mode = mode;
    if (mode === "free") await this.stopRun();
    await this.commit();
  }

  /**
   * Forget progress and return to the first step. The host puts every vault back to its seed
   * first, so progress in the other demos is forgotten with it.
   */
  async restart(): Promise<void> {
    await this.stopRun();
    await this.store.clear();
    this.incomplete.clear();
    const first = this.steps[0];
    const { route } = this.state;
    this.state = {
      demo: this.demo,
      stepId: first?.id ?? "",
      done: [],
      mode: "guided",
      ...(route ? { route } : {}),
    };
    await this.commit();
    if (first) this.navigateTo(this.stepUrl(first));
  }

  // ---- did "Do it for me" work? ----------------------------------------------------------------

  /** "Do it for me" was asked for on the current step, and its answer is still to come. */
  get isActing(): boolean {
    const { attempt } = this;
    return attempt !== undefined && !attempt.stuck && attempt.step === this.current?.id;
  }

  /** Why the current step could not be done for the visitor, when they asked and it did not work. */
  get stuck(): Stuck | undefined {
    return this.attempt?.step === this.current?.id ? this.attempt?.stuck : undefined;
  }

  private endAttempt(): void {
    this.clickId++;
    clearTimeout(this.attempt?.timer);
    this.attempt = undefined;
  }

  private gaveUp(attempt: NonNullable<TourEngine["attempt"]>, stuck: Stuck): void {
    if (this.attempt !== attempt) return;
    clearTimeout(attempt.timer);
    attempt.stuck = stuck;
    this.announceChange();
  }

  /** Give the press until then to bring an answer. */
  private waitForAnswer(attempt: NonNullable<TourEngine["attempt"]>): void {
    clearTimeout(attempt.timer);
    const { press, refusal } = this.answerMs;
    attempt.timer = setTimeout(
      () => this.gaveUp(attempt, attempt.refused ? "refused" : "no-answer"),
      attempt.refused ? refusal : press,
    );
  }

  /** A request while an answer is awaited: work goes on, unless it was refused what it needs. */
  private watchAnswer(step: TourStep, entry: LensEntry): void {
    const { attempt } = this;
    if (!attempt?.timer || attempt.stuck || attempt.step !== step.id) return;
    if (entry.source === "pod" && entry.tour?.demo === this.demo && entry.tour.step !== step.id)
      return;
    if (entry.source === "pod" && entry.kind === "denied" && !namedByStep(step, entry))
      attempt.refused = true;
    this.waitForAnswer(attempt);
  }

  /**
   * "Do it for me": on the step's page, move the cursor to its target and click it; elsewhere,
   * navigate there first (`act=1` resumes on arrival). Resolves when the click has happened.
   */
  async act(opts: ActOptions = {}): Promise<"clicked" | "navigating" | "no-action"> {
    const step = this.current;
    if (!step?.action || this.paused || this.request === "declined") return "no-action";
    if (!this.onStepPage(step)) {
      this.navigateTo(this.stepUrl(step, { act: "1" }));
      return "navigating";
    }
    this.endAttempt();
    const clickId = this.clickId;
    const attempt: NonNullable<TourEngine["attempt"]> = { step: step.id };
    if (!this.isDone(step.id)) {
      this.attempt = attempt;
      this.announceChange();
    }
    const stillHere = () =>
      clickId === this.clickId &&
      !this.paused &&
      this.current === step &&
      this.request !== "declined";
    try {
      const button = () => waitForTarget(step.action?.target ?? "", { doc: this.doc, ...opts });
      let el = await button();
      if (!stillHere()) return "no-action";
      if (this.attempt === attempt) this.waitForAnswer(attempt);
      // A page that has just read the vault again may draw its button afresh while the cursor moves.
      const until = Date.now() + (opts.timeoutMs ?? 10_000);
      while (!(await this.cursor.clickElement(el, this.doc, stillHere))) {
        if (!stillHere()) return "no-action";
        if (Date.now() > until) throw new Error("the page kept drawing its button again");
        el = await button();
      }
    } catch (error) {
      if (!stillHere()) return "no-action";
      this.gaveUp(attempt, "no-button");
      throw error;
    }
    return "clicked";
  }

  dispose(): void {
    this.stopListening?.();
    if (this.flight) this.flight.run.stopped = true;
    if (this.settle) clearTimeout(this.settle.timer);
    this.settle = undefined;
    this.endAttempt();
    if (this.clickListener) {
      this.doc.removeEventListener("click", this.clickListener, true);
      this.doc.removeEventListener("focusin", this.clickListener, true);
    }
    this.clickListener = undefined;
    this.cursor.remove();
  }
}
