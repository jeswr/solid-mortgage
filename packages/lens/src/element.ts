// AUTHORED-BY Claude Opus 5.5
/**
 * `<solid-lens>`: the Solid Lens dock (design.md §c). Shadow DOM, no framework. Its only inputs
 * are `push()`ed `LensEntry` values and the configuration (registry, layout, copy); it never
 * creates an entry. What a visitor needs is always there: the step card and one line on what
 * Solid does in it. The chips, the map and the log are one press away, under "Show the detail".
 */
import type { Chip, ChipKind, LensEntry } from "@mortgage/demo-kit/contracts";
import { holdersActedFor, isHolderId } from "@mortgage/demo-kit/registry";
import { dateText, dayText } from "./day.js";
import {
  COUNTED_FROM,
  describe,
  describeRules,
  listWords,
  possessive,
  refusalReason,
  revokeCaveat,
  type Sentence,
} from "./describe.js";
import { type Child, h, replace } from "./dom.js";
import { resourceHistory } from "./history.js";
import { chipIcon, icon } from "./icons.js";
import { computeTotals, endFacts, type LedgerTotals } from "./ledger.js";
import { LEDGER_CSS, type LedgerTab, type LedgerViewOptions, renderLedger } from "./ledger-view.js";
import { LensMap } from "./map.js";
import { isDenied, isOk, isPod, LensModel, type PartyView, type Received } from "./model.js";
import { isAclPath, localName, nodeOf, podRelative } from "./paths.js";
import { LENS_CSS } from "./styles.js";
import type {
  LensConfig,
  LensEnd,
  LensLayout,
  LensMode,
  LensStep,
  LensView,
  TimelineStep,
} from "./types.js";
import { PREPARATION_STEP } from "./types.js";

/** A read can arrive between pointer down and up. Replacing an unchanged button
 * then would lose the click, even when its replacement gets the keyboard focus. */
function updateStepContent(zone: HTMLElement, ...children: (HTMLElement | null)[]): void {
  const next = children.filter((child) => child !== null);
  if (
    next.length === zone.childNodes.length &&
    next.every((child, i) => child.isEqualNode(zone.childNodes.item(i)))
  )
    return;
  zone.replaceChildren(...next);
}

const TABS: Array<{ id: Exclude<LensView, "ledger" | "examiner">; label: string }> = [
  { id: "step", label: "This step" },
  { id: "grants", label: "Grants" },
  { id: "not-shared", label: "Not shared" },
  { id: "raw", label: "Raw" },
];

type Pinned =
  | { type: "revoked"; rec: Received; org: string; sentence: Sentence }
  | {
      type: "compare";
      rec: Received;
      prev: Received | undefined;
      org: string;
      step: string | undefined;
    };

type Selection = { type: "entry"; rec: Received } | { type: "drawer"; path: string } | null;

let uid = 0;

/** Notes the demo runtime emits itself (not an organisation's app). */
const RUNTIME_NOTES = new Set(["notified", "grant-used"]);
const NOTE_SOURCE: Record<string, string> = {
  default: "The data vault cannot show this; the app reports it.",
  "grant-used":
    "Web Access Control has no one-time rule. The demo runtime closes the grant for the holder's wallet; the rule's removal is the data vault request that follows.",
  notified:
    "The Solid server in this demo has no Solid Notifications, so the demo runtime sends the notice. It says only that the resource changed; reading it is an ordinary request the data vault decides.",
};

/** What a chip says: the kinds keep their protocol names; visitors read "vault". */
const CHIP_TEXT: Partial<Record<ChipKind, string>> = {
  "pod read": "data vault read",
  "pod write": "data vault write",
  denied: "refused",
};

/** Does an entry show the involvement a chip names? */
export function chipSeen(kind: ChipKind, rec: Received): boolean {
  const e = rec.entry;
  if (!isPod(e)) {
    if (kind === "proof") return e.kind === "proof-verified";
    if (kind === "credential") return e.kind === "verified";
    // Work between organisations that never touches a vault is reported either way.
    if (kind === "no Solid in this step") return e.kind === "no-solid" || e.kind === "org-to-org";
    return false;
  }
  if (kind === "denied") return isDenied(e);
  if (isDenied(e) || !isOk(e.status)) return false;
  switch (kind) {
    case "pod read":
      return e.kind === "read";
    case "pod write":
      return e.kind === "write" || e.kind === "delete";
    case "grant":
      return e.kind === "grant" || e.kind === "revoke" || e.acl !== undefined;
    case "credential":
      return e.kind === "write" && e.resource?.credential !== undefined;
    default:
      return false;
  }
}

/** An entry's sentence as one line, to fold repeats of the same thing together. */
function sentenceKey(s: Sentence): string {
  return `${s.kind}|${s.source}|${s.text}|${s.meta.join("|")}`;
}

function chipsOf(rec: Received): ChipKind[] {
  const all: ChipKind[] = [
    "pod read",
    "pod write",
    "grant",
    "credential",
    "proof",
    "denied",
    "no Solid in this step",
  ];
  return all.filter((k) => chipSeen(k, rec));
}

/** Initial room for the phone guide before the browser measures its text. */
const GUIDED_BAR_PX = 184;

/** Where the visitor's choice to show the detail is kept: one choice for every demo and page. */
const DETAIL_KEY = "solid-lens:detail";

function readDetailChoice(): boolean | undefined {
  try {
    const saved = localStorage.getItem(DETAIL_KEY);
    return saved === null ? undefined : saved === "open";
  } catch {
    return undefined;
  }
}

function saveDetailChoice(open: boolean): void {
  try {
    localStorage.setItem(DETAIL_KEY, open ? "open" : "closed");
  } catch {
    // Storage refused (private mode): the choice holds for this page only.
  }
}

const DO_THEM = "Do them for me";
const RESTART = "Restart the demo";
/** Why "Do it for me" did not work, in plain words. Each is followed by the way on. */
const STUCK_TEXT: Record<NonNullable<LensStep["stuck"]>, string> = {
  "no-answer": "The button was pressed, but the step has not happened.",
  "no-button": "This step's button is not on the page, or cannot be pressed.",
  refused: "The data vault refused a request that this step needs.",
};
const STUCK_WHY =
  "Something it relies on may have changed: a permission withdrawn, for example. Restart the demo to put everything back.";
const UNDER_WAY = {
  body: "This page belongs to a different one, so your place is kept.",
  link: "Back to your step",
  title: "You are in the middle of a demo",
};
const doingEarlier = (title: string) => [
  h("b", {}, "Doing the earlier steps for you: "),
  `${title}…`,
];
const earlierText = (left: number) =>
  left === 1
    ? "This step follows on from an earlier one that has not happened yet."
    : `This step follows on from ${left} earlier ones that have not happened yet.`;
/** How many of the records an organisation did not open are named at once. */
const NOT_OPENED = 5;
const ACTING = "Doing it for you…";
/** What to press in this step, by the name its button has. */
const pressText = (label: string) => `Press “${label}”.`;

const sentencesOf = (body: string) => body.split(/(?<=[.?!])\s+(?=[A-Z])/);

/** Keep the action separate so the phone can always show it, even on a long step. */
export function barText(st: Pick<LensStep, "actionLabel" | "body">): {
  story: string;
  todo: string;
} {
  const sentences = sentencesOf(st.body ?? "");
  if (st.actionLabel !== undefined) {
    const prefix = `Press ${st.actionLabel}: `;
    const told = sentences
      .filter((text) => !/^Press [^,;:]+\.$/.test(text))
      .map((text) => {
        if (!text.startsWith(prefix)) return text;
        const story = text.slice(prefix.length);
        return story.charAt(0).toUpperCase() + story.slice(1);
      });
    return { story: told.join(" "), todo: pressText(st.actionLabel) };
  }
  const last = sentences.at(-1) ?? "";
  return /^(Look|Open|Compare|Read) /.test(last)
    ? { story: sentences.slice(0, -1).join(" "), todo: last }
    : { story: sentences.join(" "), todo: "" };
}

/** Said beside the links to other demos: they tell one story, but nothing passes between them. */
const FRESH_START = "Each demo starts from its own fresh copy of the records.";

export class SolidLens extends HTMLElement {
  private root: ShadowRoot;
  private _model: LensModel | undefined;
  private lensMap: LensMap | undefined;
  private step: LensStep | null = null;
  private steps: TimelineStep[] = [];
  /** The tour is over and this stands where its steps were. */
  private end: LensEnd | null = null;
  /** Another demo is under way, and this page is not in it: where to go back to. */
  private underWay: { href: string } | null = null;
  private tab: Exclude<LensView, "ledger" | "examiner"> = "step";
  private pinned: Pinned | null = null;
  private selection: Selection = null;
  private dirty = false;
  /** One presentation is scheduled (see {@link schedule}). */
  private scheduled = false;
  /** The map needs drawing again before the next presentation. */
  private mapDirty = false;
  /** Live entries received since the last presentation, to announce and animate in order. */
  private livePending: { rec: Received; sentence: Sentence }[] = [];
  private sheetSize: ResizeObserver | undefined;
  private dockCollapsed = false;
  private mql: MediaQueryList | undefined;
  private reducedMql: MediaQueryList | undefined;
  /** The folded entries the visitor opened ({@link fold}): keep them open as entries arrive. */
  private readonly opened = new Set<string>();
  /** The visitor's own choice to show the detail; nothing until they make one. */
  private detailChoice: boolean | undefined;
  /** A view was asked for by name ({@link view}): shown on this page, not kept as a choice. */
  private detailAsked = false;
  private readonly n = ++uid;
  ledgerOptions: LedgerViewOptions = {};

  // Elements built once.
  private els!: {
    aside: HTMLElement;
    toggle: HTMLButtonElement;
    railToggle: HTMLButtonElement;
    resume: HTMLAnchorElement;
    railCount: HTMLElement;
    pulse: HTMLElement;
    peek: HTMLElement;
    popout: HTMLButtonElement;
    tourProblem: HTMLElement;
    stepZone: HTMLElement;
    whereZone: HTMLElement;
    detailToggle: HTMLButtonElement;
    detail: HTMLElement;
    practice: HTMLElement;
    involved: HTMLElement;
    mapWrap: HTMLElement;
    mapCaption: HTMLElement;
    tabs: Map<string, HTMLButtonElement>;
    panels: Map<string, HTMLElement>;
    card: HTMLElement;
    foot: HTMLElement;
    live: HTMLElement;
    dialog: HTMLDialogElement;
    dialogBody: HTMLElement;
  };

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
  }

  connectedCallback(): void {
    if (!this.els) this.build();
    this.detailChoice = readDetailChoice();
    if (!this.hasAttribute("mode")) this.setAttribute("mode", "guided");
    if (this.getAttribute("layout") !== "window") {
      this.mql = window.matchMedia("(min-width: 1180px)");
      this.mql.addEventListener("change", this.onMedia);
      this.onMedia();
      if (typeof ResizeObserver !== "undefined") {
        this.sheetSize = new ResizeObserver(() => {
          if (this.guidedBar && this.collapsed) this.emitInset();
        });
        this.sheetSize.observe(this);
      }
    } else {
      this.emitInset();
    }
    this.reducedMql = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.addEventListener("keydown", this.onKey);
  }

  disconnectedCallback(): void {
    this.sheetSize?.disconnect();
    this.mql?.removeEventListener("change", this.onMedia);
    this.removeEventListener("keydown", this.onKey);
  }

  // ---- public API ----------------------------------------------------------------------------

  /** Set the registry and layout. Resets the log. */
  configure(config: LensConfig): void {
    if (!this.els) this.build();
    this._model = new LensModel(config);
    const holder = this._model.holder;
    // The holder's own app (the wallet) is the holder on the map, whichever holder it shows.
    const current =
      config.app === undefined
        ? undefined
        : isHolderId(holder) && holdersActedFor(config.registry, config.app).includes(holder)
          ? holder
          : nodeOf(config.registry, config.app);
    this.lensMap = new LensMap(this._model, {
      ...(current === undefined ? {} : { currentNode: current }),
      reducedMotion: () => this.reducedMotion,
      onSelectDrawer: (path) => this.select({ type: "drawer", path }),
      onCaption: (text, kind) => this.setCaption(text, kind),
    });
    replace(this.els.mapWrap, this.lensMap.svg);
    this.pinned = null;
    this.selection = null;
    // Entries of the previous log are not drawn on the new one.
    this.livePending = [];
    this.mapDirty = true;
    this.renderFoot();
    this.invalidate();
  }

  get model(): LensModel {
    if (!this._model) throw new Error("<solid-lens>: call configure() first");
    return this._model;
  }

  get configured(): boolean {
    return this._model !== undefined;
  }

  /**
   * Feed one entry. Live entries animate and are announced; replayed ones only update state.
   *
   * The model takes the entry at once; what is drawn (map, announcement, motion, panels) is drawn
   * once per frame for everything pushed since the last frame (see {@link present}). Entries arrive
   * one message at a time, and while the agents work that is hundreds a second: drawing each one
   * (a full panel and map, and a forced layout for the pulse) took the page's main thread for
   * minutes. `flush()` draws what is pending at once.
   */
  push(entry: LensEntry, opts: { replayed?: boolean } = {}): Received | undefined {
    const rec = this.model.push(entry, opts);
    if (!rec) return undefined;
    const sentence = describe(this.model, rec);
    this.trackPinned(rec, sentence);
    this.mapDirty = true;
    if (!rec.replayed) {
      this.livePending.push({ rec, sentence });
    } else if (!isPod(entry) && entry.kind === "no-solid" && rec.step === this.step?.id) {
      // Replays rebuild state silently; a replayed "no Solid" note in this step still dims.
      this.lensMap?.dim(entry.text);
    }
    this.invalidate();
    return rec;
  }

  pushAll(entries: LensEntry[], opts: { replayed?: boolean } = {}): void {
    for (const e of entries) this.push(e, opts);
  }

  /** Show a tour step, or none in free play. */
  setStep(step: LensStep | null): void {
    const changed = step?.id !== this.step?.id;
    this.step = step;
    // While earlier steps are run for the visitor, what arrives belongs to the one being run.
    this.model.setCurrentStep(step?.earlier?.running ?? step?.id);
    if (changed) {
      this.lensMap?.dim(null);
      this.setCaption("", "");
      if (this.pinned?.type === "compare" && this.pinned.step !== step?.id) this.pinned = null;
      this.selection = null;
      const noSolid = this.model
        .entriesForStep(step?.id)
        .find((r) => !isPod(r.entry) && r.entry.kind === "no-solid");
      if (noSolid && !isPod(noSolid.entry)) this.lensMap?.dim(noSolid.entry.text);
    }
    this.invalidate();
  }

  /** Keep a way back in the small header while the visitor explores the apps. */
  setResume(href: string | null): void {
    const { resume } = this.els;
    resume.hidden = href === null;
    if (href) resume.href = href;
    else resume.removeAttribute("href");
    this.toggleAttribute("paused", href !== null);
  }

  focusResume(): void {
    this.els.resume.focus();
  }

  private leaveButton(attr: "data-bar" | "data-lens"): HTMLButtonElement | null {
    if (!this.hasAttribute("pausable")) return null;
    const leave = h(
      "button",
      { type: "button", class: "restart leave", [attr]: "leave" },
      "Leave tour",
    );
    leave.addEventListener("click", () => this.emit("lens-leave"));
    return leave;
  }

  /** Put the end of the tour in the step's place (`null` takes it away). */
  setEnd(end: LensEnd | null): void {
    if (end === this.end) return;
    this.end = end;
    this.toggleAttribute("ended", end !== null);
    if (this._model) this.invalidate();
  }

  /** Keep the warning visible even if the step's contents change. */
  setTourProblem(problem: "storage" | "restart" | null): void {
    const { tourProblem } = this.els;
    tourProblem.hidden = !problem;
    tourProblem.textContent =
      problem === "storage"
        ? "This browser couldn’t save your place in the tour. Allow this site to save data, check for free space and reload this page."
        : problem === "restart"
          ? "This demo could not restart. Check your connection, allow this site to save data and make sure you have space. Try again."
          : "";
  }

  /** Say that another demo is under way, with the way back to its step, in the step's place. */
  setUnderWay(at: { href: string } | null): void {
    this.underWay = at;
    this.toggleAttribute("under-way", at !== null);
    if (this._model) this.invalidate();
  }

  /** Where the step stands now: a phone's folded bar, or the panel. Nothing when folded away. */
  private get stepPlace(): HTMLElement | undefined {
    if (this.guidedBar && this.collapsed) return this.els.peek;
    return this.collapsed ? undefined : this.els.stepZone;
  }

  /** Take the keyboard to Next. False when there is no Next to go to yet. */
  focusNext(): boolean {
    this.flush();
    const next = this.stepPlace?.querySelector<HTMLElement>(
      '[data-lens="next"]:not([aria-disabled="true"]), [data-bar="next"]:not([aria-disabled="true"])',
    );
    next?.focus({ preventScroll: true });
    return next !== null && next !== undefined;
  }

  /** Take the keyboard (and a screen reader) to the step's title: a new page has opened for it. */
  focusStep(): void {
    this.flush();
    this.stepPlace
      ?.querySelector<HTMLElement>('[data-lens="title"], [data-bar="title"]')
      ?.focus({ preventScroll: true });
  }

  /** Take the keyboard (and a screen reader) to the ending: the button pressed to get here is gone. */
  focusEnd(): void {
    this.flush();
    const zone = this.guidedBar && this.collapsed ? this.els.peek : this.els.stepZone;
    zone.querySelector<HTMLElement>('[data-end="title"]')?.focus();
  }

  /** Step outlines for the ledger's timeline. */
  setSteps(steps: TimelineStep[]): void {
    this.steps = steps;
  }

  setMode(mode: LensMode): void {
    this.setAttribute("mode", mode);
    this.invalidate();
  }

  get mode(): LensMode {
    return (this.getAttribute("mode") as LensMode | null) ?? "guided";
  }

  get layout(): LensLayout {
    return (this.getAttribute("layout") as LensLayout | null) ?? "dock";
  }

  get collapsed(): boolean {
    return this.hasAttribute("collapsed");
  }

  set collapsed(value: boolean) {
    this.toggleAttribute("collapsed", value);
    this.renderToggle();
    this.emitInset();
    if (this._model) this.invalidate();
    this.dispatchEvent(
      new CustomEvent("lens-toggle", {
        detail: { collapsed: value },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Is the detail (chips, map, log) showing? The visitor's choice decides, wherever they made it.
   * Until they make one: closed beside a tour step and its ending, which say what to read; open in
   * free play, where the log is what the Lens is for, once there is something in it, and in the
   * Lens's own window. Always open in present mode, which has no step card.
   */
  get detailOpen(): boolean {
    if (this.mode === "present" || this.detailAsked) return true;
    if (this.detailChoice !== undefined) return this.detailChoice;
    if (this.layout === "window") return true;
    return this.mode === "free" && this.end === null && (this._model?.received.length ?? 0) > 0;
  }

  /** The visitor's choice, kept across steps, demos and page loads. */
  set detailOpen(open: boolean) {
    this.detailAsked = false;
    this.detailChoice = open;
    saveDetailChoice(open);
    if (this._model) this.invalidate();
  }

  /** Switch the inspector tab (which opens the detail), or open the access log. */
  view(v: LensView): void {
    if (v === "ledger" || v === "examiner") {
      this.openLedger(v === "examiner" ? "examiner" : "journey");
      return;
    }
    this.tab = v;
    if (!this.detailOpen) this.detailAsked = true;
    if (this.collapsed) this.collapsed = false;
    this.invalidate();
  }

  totals(): LedgerTotals {
    return computeTotals(this.model);
  }

  /** Draw everything pending now (normally batched to the next frame). */
  flush(): void {
    this.present();
  }

  // ---- building ------------------------------------------------------------------------------

  private build(): void {
    const style = h("style", {}, LENS_CSS + LEDGER_CSS);
    const bodyId = `lens-body-${this.n}`;
    const toggle = h("button", {
      class: "icon-btn",
      type: "button",
      "aria-controls": bodyId,
      "aria-expanded": "true",
    });
    const railToggle = h(
      "button",
      {
        class: "icon-btn",
        type: "button",
        "aria-controls": bodyId,
        "aria-expanded": "true",
        "aria-label": "Expand the Solid Lens",
      },
      icon("expand"),
    );
    const popout = h(
      "button",
      {
        class: "icon-btn",
        type: "button",
        "aria-label": "Open the Lens in its own window",
        title: "Pop out",
      },
      icon("popout"),
    );
    const pulse = h("span", { class: "pulse", "aria-hidden": "true" });
    const railCount = h("span", { class: "rail-count" });
    const peek = h("div", { class: "peek" });
    const stepZone = h("section", { class: "zone step", "aria-label": "Tour step" });
    const whereZone = h("section", { class: "zone where", "aria-labelledby": `where-${this.n}` });
    const detailId = `lens-detail-${this.n}`;
    const detailToggle = h("button", {
      class: "detail-toggle",
      type: "button",
      "aria-controls": detailId,
      "aria-expanded": "false",
    });
    detailToggle.addEventListener("click", () => {
      this.detailOpen = !this.detailOpen;
      this.flush();
    });
    const practice = h("section", { class: "zone practice", "aria-label": "In practice" });
    const involved = h("section", { class: "zone involved", "aria-label": "Solid in this step" });
    const mapWrap = h("div", { class: "map-wrap" });
    const mapCaption = h("p", { class: "map-caption", "aria-hidden": "true" });
    const tabs = new Map<string, HTMLButtonElement>();
    const panels = new Map<string, HTMLElement>();
    const tablist = h("div", { class: "tabs", role: "tablist", "aria-label": "Inspector views" });
    for (const t of TABS) {
      const tabId = `tab-${t.id}-${this.n}`;
      const panelId = `panel-${t.id}-${this.n}`;
      const b = h(
        "button",
        {
          class: "tab",
          type: "button",
          role: "tab",
          id: tabId,
          "aria-controls": panelId,
          "aria-selected": "false",
          tabindex: -1,
        },
        t.label,
      );
      b.addEventListener("click", () => this.view(t.id));
      tabs.set(t.id, b);
      tablist.append(b);
      panels.set(
        t.id,
        h("div", {
          class: "tabpanel",
          role: "tabpanel",
          id: panelId,
          "aria-labelledby": tabId,
          tabindex: 0,
        }),
      );
    }
    tablist.addEventListener("keydown", (ev) => {
      const order = TABS.map((t) => t.id);
      const i = order.indexOf(this.tab);
      let next = i;
      if (ev.key === "ArrowRight") next = (i + 1) % order.length;
      else if (ev.key === "ArrowLeft") next = (i - 1 + order.length) % order.length;
      else if (ev.key === "Home") next = 0;
      else if (ev.key === "End") next = order.length - 1;
      else return;
      ev.preventDefault();
      const id = order[next];
      if (id) {
        this.view(id);
        this.flush();
        tabs.get(id)?.focus();
      }
    });
    const card = h("div", { class: "card-wrap" });
    const foot = h("div", { class: "foot" });
    const live = h("div", {
      class: "sr-only",
      "aria-live": "polite",
      "aria-relevant": "additions",
    });
    const dialogBody = h("div", {});
    const closeDialog = h("button", { class: "btn", type: "button" }, "Close the log");
    const dialog = h(
      "dialog",
      { class: "ledger-dialog", "aria-label": "Access log" },
      h("div", { class: "dialog-bar" }, closeDialog),
      dialogBody,
    );
    closeDialog.addEventListener("click", () => dialog.close());

    toggle.addEventListener("click", () => this.toggleCollapsed());
    railToggle.addEventListener("click", () => this.toggleCollapsed());
    popout.addEventListener("click", () =>
      this.dispatchEvent(new CustomEvent("lens-popout", { bubbles: true, composed: true })),
    );

    const brand = h(
      "div",
      { class: "brand" },
      h("span", { style: "color: var(--brand)" }, icon("cabinet", 20)),
      h(
        "span",
        {},
        h("span", { class: "brand-name" }, "Solid Lens"),
        " ",
        h("span", { class: "brand-sub" }, "where Solid is involved"),
      ),
    );
    const resume = h("a", { class: "btn", hidden: true }, "Resume tour");
    const bar = h("div", { class: "bar" }, brand, peek, resume, pulse, popout, toggle);
    const inspector = h(
      "section",
      { class: "zone inspector", "aria-labelledby": `insp-${this.n}` },
      h("h2", { class: "zone-title", id: `insp-${this.n}` }, "What happened"),
      card,
      tablist,
      ...panels.values(),
    );
    const mapZone = h(
      "section",
      { class: "zone map-zone", "aria-labelledby": `map-${this.n}` },
      h("h2", { class: "zone-title", id: `map-${this.n}` }, "Map"),
      mapWrap,
      mapCaption,
      h(
        "details",
        { class: "legend-box" },
        h("summary", {}, "What the lines and colors mean"),
        h(
          "ul",
          { class: "legend" },
          h("li", {}, legendLine("var(--grant)", ""), "access granted"),
          h("li", {}, legendLine("var(--expired)", "5 5"), "expired"),
          h("li", {}, legendLine("var(--denied)", "1 5"), "withdrawn"),
          h("li", {}, legendDot("var(--read)"), "read"),
          h("li", {}, legendDot("var(--write)"), "write"),
          h("li", {}, legendArc(), "not through the data vault"),
          h("li", {}, legendKey(), "shared now"),
          h("li", {}, legendDot("var(--seal)"), "signed credential"),
          h("li", {}, legendBar(), "drawers the highlighted organization reaches (in its color)"),
        ),
      ),
      (() => {
        const b = h(
          "button",
          { class: "linkish", type: "button" },
          "Show the map as a table (Grants)",
        );
        b.addEventListener("click", () => {
          this.view("grants");
          this.flush();
          this.els.tabs.get("grants")?.focus();
        });
        return h("p", { class: "map-alt" }, b);
      })(),
    );
    const detail = h(
      "div",
      { class: "detail", id: detailId, role: "group", "aria-label": "Detail", hidden: true },
      practice,
      involved,
      mapZone,
      inspector,
      foot,
    );
    const body = h(
      "div",
      { class: "body", id: bodyId },
      stepZone,
      whereZone,
      h("div", { class: "detail-bar" }, detailToggle),
      detail,
    );
    const tourProblem = h("div", { class: "zone", role: "alert", hidden: true });
    const panel = h("div", { class: "panel" }, bar, tourProblem, body);
    const rail = h(
      "div",
      { class: "rail" },
      railToggle,
      railCount,
      h("span", { class: "pulse", "aria-hidden": "true" }),
      h("span", { class: "rail-label", "aria-hidden": "true" }, "SOLID LENS"),
    );
    const aside = h(
      "aside",
      { class: "lens", "aria-label": "Solid Lens" },
      rail,
      panel,
      live,
      dialog,
    );
    this.root.replaceChildren(style, aside);
    this.els = {
      aside,
      toggle,
      resume,
      railToggle,
      railCount,
      pulse,
      peek,
      popout,
      tourProblem,
      stepZone,
      whereZone,
      detailToggle,
      detail,
      practice,
      involved,
      mapWrap,
      mapCaption,
      tabs,
      panels,
      card,
      foot,
      live,
      dialog,
      dialogBody,
    };
    this.renderToggle();
  }

  // ---- events --------------------------------------------------------------------------------

  private onMedia = (): void => {
    if (this.getAttribute("layout") === "window") return;
    const wide = this.mql?.matches ?? true;
    const before = this.getAttribute("layout");
    this.setAttribute("layout", wide ? "dock" : "sheet");
    if (!wide && before !== "sheet") {
      // The sheet covers the app. Fold it without changing the visitor's choice for the dock.
      this.dockCollapsed = this.collapsed;
      this.toggleAttribute("collapsed", true);
    } else if (wide && before === "sheet") {
      this.toggleAttribute("collapsed", this.dockCollapsed);
    }
    this.renderToggle();
    this.emitInset();
    // The folded sheet has its own step controls, even when no new entry arrives.
    if (this._model) this.invalidate();
  };

  private onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== "Escape" || this.collapsed || this.layout === "window") return;
    if (this.els.dialog.open) return;
    ev.preventDefault();
    this.collapsed = true;
    (this.layout === "dock" ? this.els.railToggle : this.els.toggle).focus();
  };

  private toggleCollapsed(): void {
    const next = !this.collapsed;
    this.collapsed = next;
    if (!next) this.flush();
    queueMicrotask(() =>
      (next && this.layout === "dock" ? this.els.railToggle : this.els.toggle).focus(),
    );
  }

  private emitInset(): void {
    const layout = this.layout;
    const right = layout === "dock" ? (this.collapsed ? 52 : 376) : 0;
    const measured = this.guidedBar && this.collapsed ? this.offsetHeight : 0;
    const bottom = layout === "sheet" ? (this.guidedBar ? measured || GUIDED_BAR_PX : 64) : 0;
    this.dispatchEvent(
      new CustomEvent("lens-inset", { detail: { right, bottom }, bubbles: true, composed: true }),
    );
  }

  /**
   * A phone's collapsed sheet carries the step's title and its buttons, so the guided path can be
   * followed without opening the sheet over the app.
   */
  private get guidedBar(): boolean {
    if (this.layout !== "sheet") return false;
    if (this.underWay && !this.end) return true;
    return this.end !== null || (this.step !== null && this.mode !== "free");
  }

  private get reducedMotion(): boolean {
    return this.reducedMql?.matches ?? false;
  }

  private announce(text: string): void {
    this.els.live.append(h("p", {}, text));
    while (this.els.live.childElementCount > 3) this.els.live.firstElementChild?.remove();
  }

  private setCaption(text: string, kind: string): void {
    this.els.mapCaption.textContent = text;
    this.els.mapCaption.setAttribute("data-kind", kind);
  }

  private trackPinned(rec: Received, sentence: Sentence): void {
    const e = rec.entry;
    if (!isPod(e)) return;
    if (sentence.kind === "revoke" && e.acl) {
      const org = e.acl.revoked
        .map((r) => this.model.orgOfAgent(r.agent))
        .find((o) => o !== undefined);
      if (org !== undefined) this.pinned = { type: "revoked", rec, org, sentence };
    } else if (isDenied(e)) {
      const org = nodeOf(this.model.registry, e.actor.org);
      const g = this.model.grant(org);
      if (g && g.state !== "active" && g.endedSeq !== undefined && g.endedSeq < rec.seq) {
        this.pinned = {
          type: "compare",
          rec,
          prev: this.model.previousSuccess(rec),
          org,
          step: rec.step,
        };
      }
    }
  }

  private select(sel: Selection): void {
    this.selection = sel;
    this.invalidate();
    this.flush();
    this.els.card.querySelector<HTMLElement>(".card")?.focus();
  }

  private invalidate(): void {
    this.dirty = true;
    this.schedule();
  }

  /**
   * Present once at the next frame, however many changes arrive before it. A hidden page gets no
   * animation frames, so there a short timer stands in.
   */
  private schedule(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    const run = () => {
      if (!this.scheduled) return;
      this.scheduled = false;
      this.present();
    };
    const visible = typeof document === "undefined" || document.visibilityState !== "hidden";
    if (visible && typeof requestAnimationFrame === "function") requestAnimationFrame(run);
    else setTimeout(run, 50);
  }

  /** Draw what changed since the last presentation: the map, then live entries, then the panels. */
  private present(): void {
    this.scheduled = false;
    if (!this.els || !this._model) return;
    if (this.mapDirty) {
      this.mapDirty = false;
      this.lensMap?.render();
    }
    const live = this.livePending;
    if (live.length > 0) {
      this.livePending = [];
      // The live region keeps the last three sentences: announcing only those leaves it the same.
      for (const { sentence } of live.slice(-3)) this.announce(sentence.text);
      // The map queues each motion, and shortens them itself when a burst backs up.
      for (const { rec, sentence } of live) void this.lensMap?.play(rec, sentence);
      this.els.pulse.classList.remove("on");
      void this.els.pulse.offsetWidth;
      this.els.pulse.classList.add("on");
    }
    if (this.dirty) this.renderAll();
  }

  // ---- rendering -----------------------------------------------------------------------------

  private renderAll(): void {
    this.dirty = false;
    if (!this._model) return;
    this.renderStep();
    this.renderWhere();
    this.renderDetailToggle();
    this.renderPractice();
    this.renderInvolved();
    this.renderRail();
    this.renderCard();
    for (const t of TABS) {
      const selected = t.id === this.tab;
      const b = this.els.tabs.get(t.id);
      b?.setAttribute("aria-selected", String(selected));
      b?.setAttribute("tabindex", selected ? "0" : "-1");
      const panel = this.els.panels.get(t.id);
      if (!panel) continue;
      panel.hidden = !selected;
      if (selected) this.renderPanel(t.id, panel);
    }
  }

  private renderToggle(): void {
    if (!this.els) return;
    const c = this.collapsed;
    const sheet = this.layout === "sheet";
    for (const b of [this.els.toggle, this.els.railToggle])
      b.setAttribute("aria-expanded", String(!c));
    replace(this.els.toggle, icon(sheet ? (c ? "up" : "down") : "collapse"));
    this.els.toggle.setAttribute(
      "aria-label",
      c ? "Expand the Solid Lens: what is happening" : "Collapse the Solid Lens (Escape)",
    );
    this.els.popout.hidden = this.layout !== "dock" || !this.hasAttribute("popout");
    this.els.toggle.hidden = this.layout === "window";
  }

  private renderRail(): void {
    const n = this.model.orgs().length;
    replace(this.els.railCount, h("strong", {}, n), n === 1 ? "org" : "orgs");
    this.els.railCount.setAttribute("aria-label", `${n} organization${n === 1 ? "" : "s"} so far`);
    const bar = this.guidedBar;
    if (bar !== this.hasAttribute("guided-bar")) {
      this.toggleAttribute("guided-bar", bar);
      this.emitInset();
    }
    const { end } = this;
    if (bar && end) {
      const main = end.links[0];
      const more = h("button", { class: "btn", type: "button", "data-bar": "more" }, "More");
      more.addEventListener("click", () => {
        this.collapsed = false;
        this.focusEnd();
      });
      this.keepFocus(this.els.peek, () =>
        replace(
          this.els.peek,
          h(
            "div",
            { class: "peek-title", tabindex: -1, "data-end": "title", "data-bar": "end-title" },
            end.title,
          ),
          h("div", { class: "peek-why" }, end.body),
          this.collapsed
            ? h(
                "div",
                { class: "peek-actions" },
                main
                  ? h(
                      "a",
                      { class: "btn primary", href: main.href, "data-bar": "end-0" },
                      main.label,
                    )
                  : null,
                more,
              )
            : null,
        ),
      );
      return;
    }
    if (bar && this.underWay) {
      const { href } = this.underWay;
      this.keepFocus(this.els.peek, () =>
        replace(
          this.els.peek,
          h("div", { class: "peek-title" }, UNDER_WAY.title),
          h("div", { class: "peek-why" }, h("p", { class: "peek-story" }, UNDER_WAY.body)),
          this.collapsed
            ? h(
                "div",
                { class: "peek-actions" },
                h("a", { class: "btn primary", href, "data-bar": "under-way" }, UNDER_WAY.link),
              )
            : null,
        ),
      );
      return;
    }
    const st = this.step;
    if (bar && st) {
      this.keepFocus(this.els.peek, () =>
        updateStepContent(
          this.els.peek,
          this.collapsed ? this.leaveButton("data-bar") : null,
          h(
            "div",
            { class: "peek-title", tabindex: -1, "data-bar": "title" },
            h("span", { class: "peek-count" }, `Step ${st.index} of ${st.total}`),
            " ",
            st.title,
          ),
          this.peekWhy(st),
          h(
            "div",
            { class: "peek-actions" },
            this.collapsed && st.running !== undefined && !st.earlier
              ? h("span", { role: "status" }, `Running: ${st.running}…`)
              : null,
            ...(this.collapsed ? this.stepButtons(st, "data-bar") : []),
          ),
        ),
      );
      return;
    }
    const latest = this.model.latest();
    const peekText = latest ? describe(this.model, latest).text : "Waiting for the first request";
    replace(this.els.peek, h("div", { class: "peek-title" }, peekText));
  }

  /**
   * Under the title on a phone's collapsed sheet: what to do, and once it is done what Solid does here,
   * a refusal first. The open sheet says all of it. What to do is never cut short.
   */
  private peekWhy(st: LensStep): HTMLElement | null {
    const story = (...text: Child[]) =>
      h("div", { class: "peek-why" }, h("p", { class: "peek-story" }, ...text));
    const status = (...text: Child[]) =>
      h("div", { class: "peek-why", role: "status" }, h("p", { class: "peek-todo" }, ...text));
    if (st.request === "declined") return status(st.body);
    if (st.settling) return status(this.settlingText(st));
    if (st.stuck && !st.done) return status(h("b", {}, STUCK_TEXT[st.stuck]), " ", STUCK_WHY);
    // Refused because what it relies on has not happened: that comes first, and has a button.
    const refused = st.earlier ? undefined : this.refusal();
    if (refused) return h("div", { class: "peek-why" }, this.refusalLine(refused));
    if (st.done && !st.summary && st.actionLabel !== undefined)
      return story(h("b", {}, "What Solid does here: "), st.headline);
    if (st.earlier) {
      // In place of the sentence, not beside the buttons: they need the width of a phone.
      return st.running === undefined
        ? story(earlierText(st.earlier.left))
        : status(...doingEarlier(st.running));
    }
    const { story: told, todo } = barText(st);
    const lead = this.model.config.fullPhoneStory ? told : sentencesOf(told)[0];
    return h(
      "div",
      { class: "peek-why" },
      lead ? h("p", { class: "peek-story" }, lead) : null,
      st.acting
        ? h("p", { class: "peek-todo", role: "status" }, ACTING)
        : todo
          ? h("p", { class: "peek-todo" }, h("b", {}, todo))
          : null,
    );
  }

  /** The step is done and more that it expects is on its way: say what. */
  private settlingText(st: LensStep): string {
    const m = this.model;
    const what = [
      ...new Set(
        (st.awaiting ?? []).map((p) => {
          if (!("path" in p) || p.path === undefined || p.pod === undefined)
            return "org" in p && p.org ? `word from ${m.nameOf(m.speaker({ org: p.org }))}` : "";
          if (isAclPath(p.path)) return "the access rules";
          return p.path.endsWith("/")
            ? `a message to ${m.nameOf(p.pod)}`
            : m.labelOf(p.path, p.pod);
        }),
      ),
    ].filter(Boolean);
    const more = what.length - 2;
    const list = more > 0 ? [...what.slice(0, 2), `${more} more`] : what;
    return list.length === 0
      ? "Finishing this step…"
      : `Finishing this step. Still to arrive: ${listWords(list)}.`;
  }

  /**
   * Every arriving request re-renders the zone `z`; a keyboard user on one of its buttons keeps
   * focus on that button's replacement, or their Enter would land on the page body.
   */
  private keepFocus(z: HTMLElement, render: () => void): void {
    const active = this.root.activeElement;
    const name =
      active instanceof HTMLElement && z.contains(active)
        ? (active.dataset.lens ?? active.dataset.bar)
        : undefined;
    render();
    if (name === undefined) return;
    const at = (n: string) =>
      z.querySelector<HTMLElement>(
        `[data-lens="${n}"]:not([disabled]), [data-bar="${n}"]:not([disabled])`,
      );
    // "Do it for me" goes once the step is done: Next takes its place.
    (at(name) ?? at("next"))?.focus();
  }

  /**
   * Review leads on a request. A no leaves no delegated approval button. Once done, Next leads.
   */
  private stepButtons(st: LensStep, attr: "data-lens" | "data-bar"): HTMLButtonElement[] {
    const button = (name: string, label: string, primary: boolean, props = {}) => {
      const b = h(
        "button",
        { class: primary ? "btn primary" : "btn", type: "button", [attr]: name, ...props },
        label,
      );
      b.addEventListener("click", (event) => {
        // The second click can land on the next step before its page opens. Keyboard clicks have detail 0.
        if (event.detail > 1) return;
        if (b.getAttribute("aria-disabled") !== "true") this.emit(`lens-${name}`);
      });
      return b;
    };
    // Waiting, not gone: a button that is removed takes the keyboard's place on the page with it.
    const saving = st.summary && st.mustDo && !st.done;
    const wait = st.running !== undefined || st.settling === true || saving;
    const over = st.done || st.settling === true || saving;
    const last = st.index === st.total;
    const next = button(
      "next",
      !over ? "Skip ›" : last ? "Finish ›" : "Next ›",
      st.done && !wait,
      wait ? { "aria-disabled": "true" } : {},
    );
    const back = button("back", "‹ Back", false, {
      disabled: !st.canGoBack,
      ...(st.running === undefined ? {} : { "aria-disabled": "true" }),
    });
    if (st.done) return [next, back];
    if (st.request === "declined")
      return [button("review", "Review my choice", true), back, ...(st.mustDo ? [] : [next])];
    if (st.stuck && attr === "data-bar")
      return [button("restart", RESTART, true), back, ...(st.mustDo ? [] : [next])];
    // The bar has room for one way on, and this step cannot work before the earlier ones have.
    if (st.earlier && attr === "data-bar")
      return [
        button("earlier", DO_THEM, true, wait ? { "aria-disabled": "true" } : {}),
        back,
        next,
      ];
    return st.actionLabel
      ? [
          ...(st.request && !st.earlier ? [button("review", st.actionLabel, true)] : []),
          button(
            "act",
            st.stuck ? "Try again" : "Do it for me",
            !st.request && !st.earlier && !st.stuck,
            {
              title: st.request ? "Approve this request for me" : st.actionLabel,
              ...((st.earlier && wait) || st.acting ? { "aria-disabled": "true" } : {}),
            },
          ),
          back,
          ...(st.mustDo ? [] : [next]),
        ]
      : [back, next];
  }

  /** What this step relies on has not happened: say so, and offer to do it or to start over. */
  private renderEarlier(st: LensStep): HTMLElement | null {
    if (!st.earlier) return null;
    const waiting = st.running !== undefined;
    const button = (name: string, label: string, primary: boolean, event: string) => {
      const b = h(
        "button",
        {
          class: primary ? "btn primary" : "btn",
          type: "button",
          "data-lens": name,
          ...(waiting ? { "aria-disabled": "true" } : {}),
        },
        label,
      );
      b.addEventListener("click", () => {
        if (!waiting) this.emit(event);
      });
      return b;
    };
    return h(
      "div",
      { class: "earlier", role: "group", "aria-label": "Earlier steps" },
      st.running === undefined
        ? h("p", {}, earlierText(st.earlier.left))
        : h("p", { role: "status" }, ...doingEarlier(st.running)),
      h(
        "div",
        { class: "step-actions" },
        button("earlier", DO_THEM, true, "lens-earlier"),
        button("from-start", "Start at the beginning", false, "lens-restart"),
      ),
    );
  }

  /** "Do it for me" did not work: say so, and offer the way on. */
  private renderStuck(st: LensStep): HTMLElement | null {
    if (!st.stuck || st.done) return null;
    const restart = h(
      "button",
      { class: "btn primary", type: "button", "data-lens": "stuck-restart" },
      RESTART,
    );
    restart.addEventListener("click", () => this.emit("lens-restart"));
    return h(
      "div",
      { class: "earlier", role: "status" },
      h("p", {}, h("b", {}, STUCK_TEXT[st.stuck]), " ", STUCK_WHY),
      h("div", { class: "step-actions" }, restart),
    );
  }

  private renderUnderWay(z: HTMLElement, href: string): void {
    this.keepFocus(z, () =>
      replace(
        z,
        h("h2", { class: "under-way-title" }, UNDER_WAY.title),
        h("p", {}, UNDER_WAY.body),
        h("a", { class: "btn primary", href, "data-lens": "under-way" }, UNDER_WAY.link),
      ),
    );
  }

  /** The tour is over: what it changed, what the log counted, and where to go from here. */
  private renderEnd(z: HTMLElement, end: LensEnd): void {
    const facts = endFacts(this.model);
    const fact = (n: number, one: string, many: string) =>
      n === 0 ? null : h("li", {}, h("strong", {}, n), " ", n === 1 ? one : many);
    const vault = `${possessive(this.model.holderName)} data vault`;
    const { organisations: orgs, people } = facts.openedBy;
    const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    const openers = [
      orgs === 0 ? "" : count(orgs, "organization", "organizations"),
      people === 0 ? "" : count(people, "person", "people"),
    ].filter(Boolean);
    const close = h(
      "button",
      { class: "icon-btn close", type: "button", "aria-label": "Close this and look around" },
      "✕",
    );
    close.addEventListener("click", () => this.setEnd(null));
    const restart = h(
      "button",
      { class: "restart", type: "button", "data-lens": "restart" },
      "Restart this demo",
    );
    restart.addEventListener("click", () => this.emit("lens-restart"));
    const [main, ...rest] = end.links;
    this.keepFocus(z, () =>
      replace(
        z,
        h(
          "div",
          { class: "end" },
          close,
          h("h2", { class: "zone-title" }, "End of the demo"),
          h("h3", { tabindex: -1, "data-end": "title", "data-lens": "end-title" }, end.title),
          h("p", {}, end.body),
          h(
            "ul",
            { class: "end-facts", "aria-label": COUNTED_FROM },
            fact(facts.organisations, "organization took part", "organizations took part"),
            facts.opened === 0
              ? null
              : h(
                  "li",
                  {},
                  h("strong", {}, facts.opened),
                  ` ${facts.opened === 1 ? "record" : "records"} in ${vault} opened by ${openers.join(" and ")}`,
                ),
            fact(facts.refused, `request ${vault} refused`, `requests ${vault} refused`),
          ),
          main
            ? h("a", { class: "btn primary", href: main.href, "data-lens": "end-0" }, main.label)
            : null,
          h(
            "ul",
            { class: "end-links" },
            ...rest.map((l, i) =>
              h("li", {}, h("a", { href: l.href, "data-lens": `end-${i + 1}` }, l.label)),
            ),
            h("li", {}, restart),
          ),
          h("p", { class: "chips-note" }, FRESH_START),
        ),
      ),
    );
  }

  private renderStep(): void {
    const z = this.els.stepZone;
    z.setAttribute("aria-label", this.end ? "End of the demo" : "Tour step");
    if (this.end) {
      z.hidden = false;
      this.renderEnd(z, this.end);
      return;
    }
    if (this.underWay) {
      z.hidden = false;
      this.renderUnderWay(z, this.underWay.href);
      return;
    }
    const st = this.step;
    if (!st) {
      z.hidden = true;
      return;
    }
    z.hidden = false;
    const day =
      st.day === undefined
        ? null
        : h("span", { class: "day" }, `${dayText(st.day, this.model.config.calendar)} (simulated)`);
    const restart = h(
      "button",
      { class: "restart", type: "button", "data-lens": "restart" },
      RESTART,
    );
    restart.addEventListener("click", () => this.emit("lens-restart"));
    this.keepFocus(z, () =>
      updateStepContent(
        z,
        h(
          "h2",
          { class: "step-meta", title: st.chapter },
          h("strong", {}, `Step ${st.index} of ${st.total}`),
          day,
        ),
        h("h3", { tabindex: -1, "data-lens": "title" }, st.title),
        this.renderEarlier(st),
        this.renderStuck(st),
        st.body ? h("p", {}, st.body) : null,
        st.ranEarlier
          ? h(
              "p",
              { class: "for-you" },
              h("b", {}, "Done for you: "),
              st.ranEarlier === 1 ? "1 earlier step." : `${st.ranEarlier} earlier steps.`,
            )
          : null,
        st.doneForYou?.length
          ? h(
              "p",
              { class: "for-you" },
              h("b", {}, "Done for you: "),
              st.doneForYou.join("; "),
              ".",
            )
          : null,
        st.couldNotRun && !st.done
          ? h(
              "p",
              { class: "for-you" },
              "This step could not be run for you. Do it here, then carry on.",
            )
          : null,
        st.running !== undefined && !st.earlier
          ? h("p", { class: "step-settling", role: "status" }, `Running: ${st.running}…`)
          : st.settling
            ? h("p", { class: "step-settling", role: "status" }, this.settlingText(st))
            : st.done
              ? h("p", { class: "step-done", role: "status" }, "✓ Step done")
              : st.acting
                ? h("p", { class: "step-settling", role: "status" }, ACTING)
                : null,
        h(
          "div",
          { class: "step-actions" },
          ...this.stepButtons(st, "data-lens"),
          h("span", { class: "spacer" }),
          this.leaveButton("data-lens"),
          restart,
        ),
      ),
    );
  }

  private emit(name: string): void {
    this.dispatchEvent(
      new CustomEvent(name, { bubbles: true, composed: true, detail: { step: this.step?.id } }),
    );
  }

  /** The refusal to point out: the one this step is about, or in free play the latest entry. */
  private refusal(): Received | undefined {
    const m = this.model;
    const st = this.mode === "free" ? null : this.step;
    if (!st) {
      const latest = m.latest();
      return latest && isPod(latest.entry) && isDenied(latest.entry) ? latest : undefined;
    }
    const p = this.pinned;
    if (p?.type === "compare" && this.pinnedVisible(p)) return p.rec;
    // A page that looks for what it may not read yet is refused too; that is not the step's news.
    return m
      .entriesForStep(st.id)
      .filter((r) => chipSeen("denied", r) && (st.expects?.(r.entry) ?? true))
      .at(-1);
  }

  private refusalLine(rec: Received): HTMLElement {
    const parts = describe(this.model, rec).parts.slice(0, -1);
    const why = refusalReason(this.model, rec);
    return h(
      "p",
      { class: "lens-refusal", "data-seq": rec.seq },
      icon("denied"),
      h(
        "span",
        {},
        h("strong", { class: "lens-refusal-word" }, "Refused."),
        " ",
        ...parts.map((p) => (typeof p === "string" ? p : h("b", {}, p.b))),
        why ? ` (${why}).` : ".",
      ),
    );
  }

  /** One line: what Solid does in this step. A refusal is said here, never only in the detail. */
  private renderWhere(): void {
    const m = this.model;
    const st = this.mode === "free" ? null : this.step;
    this.els.whereZone.hidden = this.end !== null;
    if (this.end) return;
    const latest = m.latest();
    const refused = this.refusal();
    const p = this.pinned;
    const ended = refused && p?.type === "compare" && p.rec === refused ? p : undefined;
    const waiting = st !== null && !st.done && st.actionLabel !== undefined && !refused;
    replace(
      this.els.whereZone,
      h(
        "h2",
        { class: "where-title", id: `where-${this.n}` },
        st ? "What Solid does here" : "What just happened",
        waiting ? h("span", { class: "where-when" }, " once this step is done") : null,
      ),
      // In free play the headline is the refusal itself, so it is not said twice.
      refused && !st
        ? null
        : h(
            "p",
            { class: "headline" },
            st
              ? st.headline
              : latest
                ? describe(m, latest).text
                : `Nothing has reached ${possessive(m.holderName)} data vault yet.`,
          ),
      refused ? this.refusalLine(refused) : null,
      // What an ended access does not undo: said with the refusal, or it would claim too much.
      ended ? h("p", { class: "caveat", "data-caveat": "" }, revokeCaveat(m, ended.org)) : null,
    );
  }

  private renderDetailToggle(): void {
    const { detailToggle, detail } = this.els;
    const open = this.detailOpen;
    // Present mode has no visitor to open or close it.
    (detailToggle.parentElement as HTMLElement).hidden = this.mode === "present";
    detail.hidden = !open;
    detailToggle.setAttribute("aria-expanded", String(open));
    replace(detailToggle, open ? "Hide the detail" : "Show the detail", icon(open ? "up" : "down"));
  }

  /** How the step's stage works in practice, with the rule and where it comes from. */
  private renderPractice(): void {
    const z = this.els.practice;
    const world = this.mode === "guided" && !this.end ? this.step?.realWorld : undefined;
    z.hidden = !world?.rule;
    if (!world?.rule) return;
    replace(
      z,
      h("h2", { class: "zone-title" }, `In practice: ${world.stage}`),
      h(
        "p",
        {},
        world.rule,
        " ",
        world.source
          ? h(
              "a",
              { href: world.source.href, target: "_blank", rel: "noopener" },
              world.source.label,
            )
          : "",
      ),
    );
  }

  /** The kinds of involvement, as chips, and the card of an ended access or a refusal. */
  private renderInvolved(): void {
    const m = this.model;
    const z = this.els.involved;
    let chips: Array<{ kind: ChipKind; label?: string; seen: boolean }>;
    if (this.step && this.mode !== "free") {
      const stepEntries = m.entriesForStep(this.step.id);
      chips = this.step.chips.map((c) => ({ ...c, seen: this.chipLit(c, stepEntries) }));
    } else {
      const kinds = new Set(m.received.slice(-5).flatMap(chipsOf));
      chips = [...kinds].map((kind) => ({ kind, seen: true }));
    }
    const pinned = this.renderPinned();
    z.hidden = chips.length === 0 && pinned === null;
    replace(
      z,
      chips.length > 0
        ? h(
            "ul",
            { class: "chips", "aria-label": "Involvement" },
            ...chips.map((c) =>
              h(
                "li",
                { class: "chip", "data-kind": c.kind, "data-seen": String(c.seen) },
                chipIcon(c.kind),
                CHIP_TEXT[c.kind] ?? c.kind,
                c.label ? `: ${c.label}` : "",
                h("span", { class: "chip-state" }, c.seen ? "" : " (not yet)"),
              ),
            ),
          )
        : null,
      pinned,
    );
  }

  /**
   * Has the thing a chip names happened in this step? Only an entry the step waits for says so
   * ({@link LensStep.expects}): a page reads and writes on its own account as it opens. Chips of
   * one kind cannot be told apart by an entry, so they light together, once the step is done; and
   * so does a chip of a kind the step names no entry for.
   */
  private chipLit(chip: Chip, stepEntries: Received[]): boolean {
    const st = this.step;
    if (!st) return false;
    const ofKind = (r: Received) => chipSeen(chip.kind, r) && !this.model.isSetUp(r);
    const { expects } = st;
    // A step that looks back describes what earlier steps showed; nothing new will arrive.
    const entries = st.summary
      ? this.model.received.filter((r) => r.step !== PREPARATION_STEP)
      : stepEntries;
    if (!expects) return entries.some(ofKind);
    if (st.expectsKind?.(chip.kind)) {
      const alone = st.chips.filter((c) => c.kind === chip.kind).length === 1;
      return (
        (alone || st.done || st.summary === true) &&
        entries.some((r) => ofKind(r) && expects(r.entry))
      );
    }
    return (st.done || st.summary === true) && entries.some(ofKind);
  }

  /**
   * Pinned cards belong to the guided path: each shows only in the step it happened in, where
   * "just now" is true. Without a step (free play) they show until dismissed, but not beside the
   * ending.
   */
  private pinnedVisible(p: Pinned): boolean {
    if (this.end) return false;
    const current = this.step?.id;
    if (current === undefined || this.mode === "free") return true;
    const at = p.rec.step;
    return at === undefined || at === current;
  }

  private renderPinned(): HTMLElement | null {
    const p = this.pinned;
    if (!p || !this.pinnedVisible(p)) return null;
    const m = this.model;
    const name = m.nameOf(p.org);
    const dismiss = h(
      "button",
      { class: "icon-btn close", type: "button", "aria-label": "Dismiss" },
      "✕",
    );
    dismiss.addEventListener("click", () => {
      this.pinned = null;
      this.invalidate();
    });
    if (p.type === "revoked") {
      // One withdrawal rewrites several access documents: say everything that ended, not the last.
      const g = m.grant(p.org);
      const removed =
        g && g.state !== "active" && g.removed.length > 0
          ? [`Removed: ${describeRules(m, p.org, g.removed)}`]
          : p.sentence.meta.filter((x) => x.startsWith("Removed:"));
      // Every rule that went is worth having, but not worth pushing the step off the screen.
      const long = removed.join(" ").length > 120;
      const heading = m.endedAsAgreed(p.rec.seq) ? "Access ended as agreed" : "Access withdrawn";
      return h(
        "div",
        {
          class: "card pinned",
          "data-pinned": "revoked",
          role: "note",
          "aria-label": heading,
        },
        dismiss,
        h("h3", {}, `${heading}${p.rec.replayed ? "" : " just now"}`),
        ...(long
          ? [
              h(
                "details",
                {},
                h("summary", {}, "What was removed"),
                ...removed.map((r) => h("p", {}, r)),
              ),
            ]
          : removed.map((r) => h("p", {}, r))),
        this.step?.refusedNext?.some((org) => nodeOf(m.registry, org) === p.org)
          ? h("p", {}, `Next: see what ${name} gets now.`)
          : null,
      );
    }
    const e = p.rec.entry;
    const prev = p.prev?.entry;
    const under = p.prev ? m.grantBehind(p.prev) : undefined;
    const reason = describe(m, p.rec).meta.find((x) => /withdrawn|ended|grant/.test(x));
    return h(
      "div",
      {
        class: "card pinned",
        "data-pinned": "compare",
        role: "note",
        "aria-label": "Before and after",
      },
      dismiss,
      h("h3", {}, `Same request, before and after`),
      h(
        "div",
        { class: "compare" },
        p.prev && prev && isPod(prev)
          ? h(
              "div",
              { class: "ok", "data-status": prev.status },
              h("span", { class: "when" }, "Before"),
              h("span", { class: "big" }, "Allowed"),
              h("span", { class: "what" }, m.labelOfEntry(prev)),
              under ? h("small", {}, `by ${under.label}`) : null,
            )
          : h(
              "div",
              { class: "none" },
              h("span", { class: "when" }, "Before"),
              "No earlier request was allowed in this session",
            ),
        isPod(e)
          ? h(
              "div",
              { class: "no", "data-status": e.status },
              h("span", { class: "when" }, "Now"),
              h("span", { class: "big" }, "Refused"),
              h("span", { class: "what" }, m.labelOfEntry(e)),
              h("small", {}, reason ?? "no grant"),
            )
          : null,
      ),
    );
  }

  private renderCard(): void {
    const sel = this.selection;
    const m = this.model;
    if (!sel) {
      replace(this.els.card);
      return;
    }
    const close = h(
      "button",
      { class: "icon-btn close", type: "button", "aria-label": "Close details" },
      "✕",
    );
    close.addEventListener("click", () => {
      this.selection = null;
      this.invalidate();
    });
    const row = (k: string, v: Node | string | null) =>
      v === null || v === "" ? [] : [h("dt", {}, k), h("dd", {}, v)];
    if (sel.type === "drawer") {
      const d = m.drawer(sel.path);
      if (!d) {
        replace(this.els.card);
        return;
      }
      const readers = m.whoCanRead(d.path).map((o) => m.nameOf(o));
      const items = [...d.resources].map((p) => m.labelOf(p));
      replace(
        this.els.card,
        h(
          "div",
          { class: "card", tabindex: -1, role: "region", "aria-label": `${d.label} details` },
          close,
          h("h3", {}, `${d.label} drawer`),
          h(
            "dl",
            {},
            ...row("Path", d.path),
            ...row("Seen in this session", items.length ? items.join(", ") : "nothing yet"),
            ...row("Signed credentials", d.credentials.size ? String(d.credentials.size) : null),
            ...row(
              "Who can read it now",
              readers.length ? readers.join(", ") : `only ${m.holderName}`,
            ),
          ),
        ),
      );
      return;
    }
    const e = sel.rec.entry;
    const sentence = describe(m, sel.rec);
    if (!isPod(e)) {
      replace(
        this.els.card,
        h(
          "div",
          { class: "card", tabindex: -1, role: "region", "aria-label": "Entry details" },
          close,
          h("h3", {}, RUNTIME_NOTES.has(e.kind) ? "Runtime said" : "App said"),
          h("p", {}, RUNTIME_NOTES.has(e.kind) ? sentence.text : e.text),
          h(
            "dl",
            {},
            ...row(
              RUNTIME_NOTES.has(e.kind) ? "Addressed to" : "Reported by",
              m.nameOf(m.speaker(e)),
            ),
            ...row(
              "Kind",
              (RUNTIME_NOTES.has(e.kind) ? sentence.meta[0] : sentence.meta.at(-1)) ?? e.kind,
            ),
            ...row("Refers to", (e.refs ?? []).join(", ")),
          ),
          h("p", { class: "chips-note" }, NOTE_SOURCE[e.kind] ?? NOTE_SOURCE.default),
        ),
      );
      return;
    }
    const path = podRelative(e.path);
    const cred = e.resource?.credential;
    const checks = m.received.filter(
      (r) =>
        !isPod(r.entry) &&
        r.entry.kind === "verified" &&
        (r.entry.refs ?? []).some((ref) => podRelative(ref) === path),
    );
    const readers = e.pod === m.holder ? m.whoCanRead(path).map((o) => m.nameOf(o)) : [];
    const types = e.resource?.types ?? [];
    replace(
      this.els.card,
      h(
        "div",
        { class: "card", tabindex: -1, role: "region", "aria-label": "Resource details" },
        close,
        h("h3", {}, m.labelOf(e.path, e.pod)),
        h(
          "dl",
          {},
          ...row("Data vault", `${possessive(m.nameOf(e.pod))} data vault`),
          ...row("Path", path),
          ...row(
            "Type",
            types.length
              ? h(
                  "span",
                  {},
                  ...types.flatMap((t, i) => [
                    i > 0 ? ", " : "",
                    h("a", { href: t, target: "_blank", rel: "noopener" }, localName(t)),
                  ]),
                )
              : null,
          ),
          ...row(
            "Who can read it now",
            e.pod === m.holder
              ? readers.length
                ? readers.join(", ")
                : `only ${m.holderName}`
              : null,
          ),
          ...(cred
            ? [
                ...row(
                  "Issuer",
                  m.orgOfAgent(cred.issuer)
                    ? m.nameOf(m.orgOfAgent(cred.issuer) ?? "")
                    : cred.issuer,
                ),
                ...row("Credential type", localName(cred.type)),
                ...row("Valid from", cred.validFrom),
                ...row("As of", cred.asOf ?? null),
                ...row(
                  "Signature",
                  checks.length
                    ? checks.map((c) => (isPod(c.entry) ? "" : c.entry.text)).join(" ")
                    : "no signature check recorded in this session",
                ),
              ]
            : []),
          ...row("Request", `${e.method} · ${e.status}`),
        ),
        ...this.historySection(e.pod, path),
      ),
    );
  }

  /** "Change history": who wrote each version, from the writes the pod accepted (pod saw). */
  private historySection(pod: string, path: string): HTMLElement[] {
    const m = this.model;
    const versions = resourceHistory(m, pod, path);
    if (versions.length === 0) return [];
    return [
      h("h4", { class: "history-h" }, "Change history"),
      h(
        "ol",
        { class: "history", "data-history": path },
        ...versions.map((v) =>
          h(
            "li",
            { "data-writer": v.writer, "data-change": v.change },
            h("strong", {}, v.writerName),
            ` ${v.change} it`,
            v.viaAgent ? " (back-office agent)" : "",
            h("span", { class: "history-when" }, ` · ${dateText(v.at)}`),
          ),
        ),
      ),
      h(
        "p",
        { class: "chips-note" },
        "The data vault lists each write the Solid server accepted during this session.",
      ),
    ];
  }

  private renderPanel(id: Exclude<LensView, "ledger" | "examiner">, panel: HTMLElement): void {
    const m = this.model;
    if (id === "step") {
      const all =
        this.step && this.mode !== "free" ? m.entriesForStep(this.step.id) : m.received.slice(-30);
      // The holder's own app reading the holder's own vault to draw its pages is not the story:
      // it is counted and kept one click away, after what the organisations did.
      const isOwn = (r: Received) =>
        isPod(r.entry) &&
        // A read that found nothing (a page looking for what is not there yet) is still a read.
        r.entry.kind === "read" &&
        r.entry.status !== 403 &&
        r.entry.pod === m.holder &&
        r.entry.actor.org === m.holder;
      // Nor is an organisation at work in its own vault, unless the step is about just that.
      const isBehind = (r: Received) =>
        m.isHousekeeping(r) && this.step?.expects?.(r.entry) !== true;
      const told = all.filter((r) => !isOwn(r) && !isBehind(r));
      const recs = told.length === 0 ? all : told;
      const own = recs === all ? [] : all.filter(isOwn);
      const behind = recs === all ? [] : all.filter(isBehind);
      replace(
        panel,
        h(
          "p",
          { class: "key-note" },
          h("span", {}, h("span", { class: "swatch" }), "The data vault answered this request"),
          h("span", {}, h("span", { class: "swatch dashed" }), "App said: the app reports it"),
        ),
        recs.length === 0
          ? h("p", { class: "empty" }, this.step ? "Nothing yet in this step." : "Nothing yet.")
          : this.entryList(recs),
        this.fold(
          "own",
          `${possessive(m.holderName)} own app: ${own.length} read${own.length === 1 ? "" : "s"}`,
          own,
        ),
        this.fold(
          "behind",
          `Organizations’ own files and set-up: ${behind.length} request${behind.length === 1 ? "" : "s"}`,
          behind,
        ),
      );
      return;
    }
    if (id === "grants") {
      const grants = m.grants();
      const href = m.config.grantsHref;
      replace(
        panel,
        grants.length === 0
          ? h("p", { class: "empty" }, `${m.holderName} has not shared anything yet.`)
          : h(
              "table",
              { class: "grants" },
              h(
                "caption",
                { class: "sr-only" },
                `Who can reach ${possessive(m.holderName)} data vault`,
              ),
              h(
                "thead",
                {},
                h(
                  "tr",
                  {},
                  ...["Who", "What", "Purpose", "Until", "State"].map((x) =>
                    h("th", { scope: "col" }, x),
                  ),
                ),
              ),
              h(
                "tbody",
                {},
                ...grants.map((g) => {
                  const infos = m.agreementsNow(g);
                  // Several agreements with one organisation: each says which one it is.
                  const say = (key: "purpose" | "until"): Child[] => {
                    const told = infos.filter((i) => i[key]);
                    if (told.length === 0) return ["–"];
                    if (told.length === 1) return [told[0]?.[key]];
                    return told.map((i) =>
                      h(
                        "div",
                        {},
                        `${i.label.charAt(0).toUpperCase()}${i.label.slice(1)}: ${i[key]}`,
                      ),
                    );
                  };
                  const rules = g.state === "active" ? g.active : g.removed;
                  const what = rules.length
                    ? describeRules(m, g.org, rules).replace(/^\S+ may /, "")
                    : "–";
                  const stateWord =
                    g.state === "active"
                      ? "active"
                      : g.state === "expired"
                        ? "expired"
                        : "withdrawn";
                  const mark = g.state === "active" ? "●" : g.state === "expired" ? "◌" : "✕";
                  return h(
                    "tr",
                    { "data-org": g.org, "data-state": g.state },
                    h("th", { scope: "row" }, m.nameOf(g.org)),
                    h("td", {}, g.state === "active" ? what : `had: ${what}`),
                    h("td", {}, ...say("purpose")),
                    h("td", {}, ...say("until")),
                    h(
                      "td",
                      {},
                      h(
                        "span",
                        { class: "state", "data-state": g.state },
                        h("span", { "aria-hidden": "true" }, mark),
                        stateWord,
                      ),
                      href ? h("div", {}, h("a", { href }, "Manage")) : null,
                    ),
                  );
                }),
              ),
            ),
        h(
          "p",
          { class: "chips-note" },
          "From the access rules the data vault wrote. Purpose and end date come from the sharing policy, when known.",
        ),
      );
      return;
    }
    if (id === "not-shared") {
      const rows = m.notShared();
      replace(
        panel,
        rows.length === 0
          ? h("p", { class: "empty" }, "No organization has appeared yet.")
          : h(
              "div",
              {},
              ...rows.map((r) =>
                h(
                  "div",
                  { class: "ns-card", "data-org": r.org.key },
                  h(
                    "h3",
                    {},
                    h("span", {
                      class: "ns-dot",
                      style: `background:${r.org.color}`,
                      "aria-hidden": "true",
                    }),
                    r.org.name,
                  ),
                  ...this.partyRows(r),
                ),
              ),
              h(
                "p",
                { class: "chips-note" },
                `Worked out from the requests ${possessive(m.holderName)} data vault answered. A record is listed once someone has opened or written it here. Access requests, permissions and access rules are left out.`,
              ),
            ),
      );
      return;
    }
    // Raw.
    const recent = m.received.slice(-60).reverse();
    replace(
      panel,
      recent.length === 0
        ? h("p", { class: "empty" }, "No requests yet.")
        : h(
            "ul",
            { class: "raw", "aria-label": "Raw log, newest first" },
            ...recent.map((r) => {
              const e = r.entry;
              if (!isPod(e))
                return h(
                  "li",
                  { "data-seq": r.seq },
                  `#${e.id} note ${e.kind} (${e.org}): ${e.text}`,
                );
              const ok = isOk(e.status) && !isDenied(e);
              const lines: Array<Node | string> = [
                h("span", { class: "m" }, e.method),
                ` /pods/${e.pod}${podRelative(e.path)} `,
                h("span", { class: ok ? "st-ok" : "st-bad" }, String(e.status)),
                ` · ${e.actor.webid}${e.actor.viaAgent ? " (agent)" : ""}`,
              ];
              for (const g of e.acl?.granted ?? [])
                lines.push(
                  h(
                    "div",
                    { class: "diff-add" },
                    `+ ${g.agent} ${g.modes.join(",")} ${g.resource}${g.inherited ? " (default)" : ""}`,
                  ),
                );
              for (const g of e.acl?.revoked ?? [])
                lines.push(
                  h(
                    "div",
                    { class: "diff-del" },
                    `− ${g.agent} ${g.modes.join(",")} ${g.resource}${g.inherited ? " (default)" : ""}`,
                  ),
                );
              if (e.resource?.types.length)
                lines.push(h("div", {}, `a ${e.resource.types.join(", ")}`));
              if (e.grant) lines.push(h("div", {}, `policy ${e.grant}`));
              const loader = m.config.loadTurtle;
              if (loader && ok && e.method === "GET") {
                const out = h("pre", { class: "turtle", hidden: true });
                const btn = h("button", { class: "linkish", type: "button" }, "Show as Turtle");
                btn.addEventListener("click", async () => {
                  out.hidden = false;
                  out.textContent = "Loading…";
                  try {
                    out.textContent = await loader(e.pod, podRelative(e.path));
                  } catch (err) {
                    out.textContent = `Could not load: ${String(err)}`;
                  }
                });
                lines.push(h("div", {}, btn), out);
              }
              return h("li", { "data-seq": r.seq }, ...lines);
            }),
          ),
    );
  }

  /** One organisation's part in the "Not shared" view, record by record. */
  private partyRows(p: PartyView): HTMLElement[] {
    const row = (label: string, items: string[], cls = "") =>
      items.length === 0
        ? []
        : [
            h(
              "p",
              { class: `ns-row ${cls}` },
              h("span", { class: "lbl" }, label),
              items.join(", "),
            ),
          ];
    // Long at the end of a long story: the first few make the point, and the rest are a press away.
    const shown = p.notOpened.length > NOT_OPENED + 1 ? NOT_OPENED : p.notOpened.length;
    const rest = p.notOpened.slice(shown);
    const key = `not-opened:${p.org.key}`;
    const more = h(
      "details",
      { class: "own", open: this.opened.has(key) },
      h("summary", {}, `${rest.length} more it did not open`),
      h("p", { class: "ns-row" }, rest.join(", ")),
    ) as HTMLDetailsElement;
    more.addEventListener("toggle", () => {
      if (more.open) this.opened.add(key);
      else this.opened.delete(key);
    });
    const touched = p.read.length + p.wrote.length + p.listed.length + p.signed.length > 0;
    return [
      ...(touched
        ? []
        : [h("p", { class: "ns-row" }, "Opened and wrote nothing in the data vault.")]),
      ...row("Read:", p.read),
      ...row("Saw the list of:", p.listed),
      ...row("Signed:", p.signed),
      ...row("Wrote:", p.wrote),
      ...row("Was refused:", p.refused),
      ...row("Was given:", p.proofs),
      ...row("Did not open:", p.notOpened.slice(0, shown), "not"),
      ...(rest.length > 0 ? [more] : []),
    ];
  }

  /** Entries that are not the story, under one line; open once the visitor has opened it. */
  private fold(name: string, summary: string, recs: Received[]): HTMLElement | null {
    if (recs.length === 0) return null;
    const box = h(
      "details",
      { class: `own ${name}`, open: this.opened.has(name) },
      h("summary", {}, summary),
      this.entryList(recs),
    ) as HTMLDetailsElement;
    box.addEventListener("toggle", () => {
      if (box.open) this.opened.add(name);
      else this.opened.delete(name);
    });
    return box;
  }

  /**
   * Entries as a list. The same thing said again right after itself is one line with a count, and so
   * is the same record read again later: a page reads what it shows each time it draws itself.
   */
  private entryList(recs: Received[]): HTMLElement {
    const lines: Array<{ rec: Received; sentence: Sentence; times: number }> = [];
    for (const rec of recs) {
      const sentence = describe(this.model, rec);
      const key = sentenceKey(sentence);
      const same = (line: (typeof lines)[number] | undefined) =>
        line && sentenceKey(line.sentence) === key ? line : undefined;
      const last = sentence.kind === "read" ? lines.find(same) : same(lines.at(-1));
      if (last) {
        last.rec = rec;
        last.times++;
      } else lines.push({ rec, sentence, times: 1 });
    }
    return h(
      "ol",
      { class: "entries" },
      ...lines.map((l) => h("li", {}, this.entryButton(l.rec, l.sentence, l.times))),
    );
  }

  private entryButton(r: Received, sentence: Sentence, times = 1): HTMLButtonElement {
    const b = h(
      "button",
      {
        class: "entry",
        type: "button",
        "data-kind": sentence.kind,
        "data-source": sentence.source,
        "data-seq": r.seq,
      },
      h("span", { class: "glyph" }, icon(sentence.kind)),
      h(
        "span",
        { class: "line" },
        h(
          "span",
          { class: "src" },
          sentence.source === "pod"
            ? "Data vault saw"
            : RUNTIME_NOTES.has(sentence.kind)
              ? "Runtime said"
              : "App said",
        ),
        " ",
        ...sentence.parts.map((p) => (typeof p === "string" ? p : h("b", {}, p.b))),
        times > 1 ? h("span", { class: "times" }, ` ×${times}`) : "",
      ),
      sentence.meta.length
        ? h("span", { class: "meta" }, sentence.meta.join(" · "))
        : h("span", {}),
    );
    b.addEventListener("click", () => this.select({ type: "entry", rec: r }));
    return b;
  }

  private renderFoot(): void {
    const href = this._model?.config.ledgerHref;
    const content = [icon("table"), "Access log ›"];
    if (href) {
      replace(this.els.foot, h("a", { class: "ledger-link", href }, ...content));
    } else {
      const b = h("button", { class: "ledger-link", type: "button" }, ...content);
      b.addEventListener("click", () => this.openLedger());
      replace(this.els.foot, b);
    }
  }

  private openLedger(view: LedgerTab = "journey"): void {
    const href = this._model?.config.ledgerHref;
    if (href) {
      const url = new URL(href, window.location.href);
      if (view === "examiner") url.searchParams.set("view", "examiner");
      window.location.assign(url.href);
      return;
    }
    const { el } = renderLedger(this.model, {
      ...this.ledgerOptions,
      steps: this.steps,
      headingLevel: 2,
      view,
    });
    replace(this.els.dialogBody, el);
    if (!this.els.dialog.open) this.els.dialog.showModal();
  }
}

function legendLine(color: string, dash: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "22");
  svg.setAttribute("height", "8");
  svg.setAttribute("aria-hidden", "true");
  const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
  for (const [k, v] of Object.entries({
    x1: "1",
    y1: "4",
    x2: "21",
    y2: "4",
    stroke: color,
    "stroke-width": "3",
    "stroke-linecap": "round",
  }))
    l.setAttribute(k, v);
  if (dash) l.setAttribute("stroke-dasharray", dash);
  svg.append(l);
  return svg;
}

function legendDot(color: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "10");
  svg.setAttribute("height", "10");
  svg.setAttribute("aria-hidden", "true");
  const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  for (const [k, v] of Object.entries({ cx: "5", cy: "5", r: "4.5", fill: color }))
    c.setAttribute(k, v);
  svg.append(c);
  return svg;
}

/** The mark on a drawer the highlighted organisation reaches (map.ts `markReach`). */
function legendBar(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "8");
  svg.setAttribute("height", "12");
  svg.setAttribute("aria-hidden", "true");
  const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  for (const [k, v] of Object.entries({ x: "2", y: "0", width: "4", height: "12", rx: "1.5" }))
    r.setAttribute(k, v);
  r.setAttribute("fill", "var(--ink-2)");
  svg.append(r);
  return svg;
}

function legendKey(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "10");
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  for (const [k, v] of Object.entries({
    d: "M2 5a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0M6.6 5h5.4m-1.6 0v2.2m1.6-2.2v1.6",
    fill: "none",
    stroke: "var(--grant)",
    "stroke-width": "1.5",
    "stroke-linecap": "round",
  }))
    p.setAttribute(k, v);
  svg.append(p);
  return svg;
}

function legendArc(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "22");
  svg.setAttribute("height", "10");
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  for (const [k, v] of Object.entries({
    d: "M1 9Q11 -3 21 9",
    fill: "none",
    stroke: "var(--note)",
    "stroke-width": "2",
    "stroke-dasharray": "4 3",
  }))
    p.setAttribute(k, v);
  svg.append(p);
  return svg;
}

/** Define `<solid-lens>` once (safe to call repeatedly). */
export function defineSolidLens(name = "solid-lens"): void {
  if (!customElements.get(name)) customElements.define(name, SolidLens);
}

declare global {
  interface HTMLElementTagNameMap {
    "solid-lens": SolidLens;
  }
}
