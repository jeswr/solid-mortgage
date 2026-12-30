// AUTHORED-BY Claude Opus 5.5
/**
 * The access log's view, "journey ledger" in the code (design.md §c.5): totals strip, matrix (a real table with CSV
 * export), timeline, the illustrative "today" comparison and calls to action. Rendered from
 * `computeLedger`, so every number traces back to an entry.
 */

import { dateText, dayText } from "./day.js";
import { COUNTED_FROM, describe, possessive, statusText } from "./describe.js";
import { type Child, h } from "./dom.js";
import { type ComplianceItem, type Examination, examine, registerCsv } from "./examiner.js";
import { computeLedger, type Ledger, ledgerCsv } from "./ledger.js";
import type { LensModel } from "./model.js";
import { TOKENS } from "./styles.js";
import type { TimelineStep } from "./types.js";

export interface LedgerViewOptions {
  steps?: TimelineStep[];
  /** What the journey changes for each party that takes part, and what it leaves as it is. */
  seats?: Array<{ seat: string; changes: string; stays: string }>;
  /** Illustrative: who holds a copy of each resource in the conventional process. */
  today?: Array<{ resource: string; holders: string[] }>;
  /** Where the illustrative comparison comes from (shown under it). */
  todaySource?: string;
  callsToAction?: Array<{ label: string; href: string }>;
  onRestart?: () => void;
  /** Heading level of the ledger title (1 on a page of its own, 2 inside the Lens). */
  headingLevel?: 1 | 2;
  /** Obligations the examiner view checks against the log (the demo's `compliance` list). */
  compliance?: ComplianceItem[];
  /** Which tab opens first. Default "journey". */
  view?: LedgerTab;
  /** Hears the tab the viewer picks (so a re-render can keep it). */
  onTab?: (tab: LedgerTab) => void;
}

export type LedgerTab = "journey" | "examiner";

export const LEDGER_CSS = `
.ledger { ${TOKENS} font-family: var(--font); color: var(--ink); background: var(--paper); padding: 20px clamp(14px, 3vw, 32px) 32px; font-size: 15px; line-height: 1.5; }
.ledger * { box-sizing: border-box; }
.ledger .lede { color: var(--ink-2); margin: 4px 0 18px; max-width: 70ch; }
.ledger h1, .ledger h2.title { font-size: 1.7em; margin: 0; letter-spacing: -0.01em; }
.ledger section { margin: 26px 0 0; }
.ledger section > h2, .ledger section > h3 { font-size: 1.15em; margin: 0 0 8px; }
.ledger .totals { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
.ledger .tile { border: 1.5px solid var(--line); border-radius: 12px; padding: 10px 12px; background: var(--paper); }
.ledger .tile .n { display: block; font-size: 2em; font-weight: 800; line-height: 1.1; color: var(--brand); font-variant-numeric: tabular-nums; }
.ledger .tile .l { font-weight: 650; }
.ledger .tile .d { display: block; font-size: 0.84em; color: var(--ink-3); }
.ledger .tile[data-total="denied"] .n { color: var(--denied); }
.ledger .tile[data-total="uploads"] .n { color: var(--write); }
.ledger .matrix-wrap { position: relative; overflow: auto; max-height: 70vh; border: 1px solid var(--line); border-radius: 10px; }
.ledger table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 0.9em; }
.ledger { container: ledger / inline-size; }
.ledger caption .cap { display: block; position: sticky; left: 10px; max-width: calc(100cqw - 24px); }
.ledger caption { text-align: left; padding: 8px 10px; color: var(--ink-2); caption-side: top; }
.ledger th, .ledger td { padding: 6px 9px; border-bottom: 1px solid var(--line-2); text-align: left; vertical-align: top; background: var(--paper); }
.ledger thead th { position: sticky; top: 0; z-index: 2; background: var(--paper-2); font-size: 0.86em; white-space: nowrap; }
.ledger tbody th[scope="row"] { position: sticky; left: 0; z-index: 1; min-width: 180px; font-weight: 600; }
.ledger thead th:first-child { left: 0; z-index: 3; }
.ledger .grp th { background: var(--paper-3); font-size: 0.8em; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-2); }
.ledger .sub { display: block; font-size: 0.86em; color: var(--ink-3); font-weight: 400; }
.ledger td.cell .did { display: block; }
.ledger td.cell { text-align: center; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ledger td.cell[data-state="active"] { background: #efe9fb; }
.ledger td.cell[data-state="expired"] { background: repeating-linear-gradient(135deg, #f1f2f4 0 6px, #e6e8eb 6px 8px); }
.ledger td.cell[data-state="revoked"] { background: #fdeceb; }
.ledger .mark { display: block; font-weight: 800; line-height: 1.2; }
.ledger td.cell[data-state="active"] .mark { color: var(--grant); }
.ledger td.cell[data-state="expired"] .mark { color: var(--expired); }
.ledger td.cell[data-state="revoked"] .mark { color: var(--denied); }
.ledger .refused { color: var(--denied); font-weight: 700; }
.ledger .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 8px 0; padding: 0; list-style: none; font-size: 0.86em; color: var(--ink-2); }
.ledger .legend .sw { display: inline-block; width: 18px; height: 12px; border-radius: 3px; vertical-align: -1px; margin-right: 5px; border: 1px solid var(--line); }
.ledger .btn { border: 1.5px solid var(--brand); color: var(--brand); background: var(--paper); border-radius: 8px; padding: 7px 13px; font: inherit; font-weight: 700; cursor: pointer; }
.ledger .btn:hover { background: var(--brand-soft); }
.ledger .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.ledger ol.timeline { list-style: none; padding: 0; margin: 0; border-left: 3px solid var(--line); }
.ledger ol.timeline > li { padding: 0 0 12px 16px; position: relative; }
.ledger ol.timeline > li::before { content: ""; position: absolute; left: -8px; top: 5px; width: 13px; height: 13px; border-radius: 50%; background: var(--paper); border: 3px solid var(--brand); }
.ledger ol.timeline h3, .ledger ol.timeline h4 { font-size: 1em; margin: 0 0 4px; }
.ledger ol.steps { margin: 0; padding-left: 18px; }
.ledger ol.steps li { margin: 2px 0; }
.ledger .day { color: var(--ink-3); font-size: 0.86em; }
.ledger .clock { display: block; color: var(--note); font-size: 0.88em; }
.ledger .illustrative { display: inline-block; font-size: 0.72em; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--note); border: 1.5px dashed var(--note); border-radius: 6px; padding: 1px 6px; margin-left: 8px; vertical-align: 2px; }
.ledger .seats { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
.ledger .seats li { border: 1.5px solid var(--line); border-radius: 12px; padding: 12px 14px; }
.ledger .seats h3, .ledger .seats h4 { margin: 0 0 4px; font-size: 1em; }
.ledger .seats p { margin: 0 0 6px; font-size: 0.92em; }
.ledger .seats .stays { color: var(--ink-3); }
.ledger .table-wrap { overflow-x: auto; }
.ledger .cta { display: flex; flex-wrap: wrap; gap: 10px; padding: 0; list-style: none; }
.ledger .cta a { color: var(--brand); font-weight: 700; }
.ledger .src-note { font-size: 0.84em; color: var(--ink-3); }
.ledger .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.ledger :focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.ledger .ledger-tabs { display: flex; gap: 4px; margin: 14px 0 0; border-bottom: 2px solid var(--line); }
.ledger .ledger-tabs [role="tab"] { border: 0; background: none; font: inherit; font-weight: 700; color: var(--ink-2); padding: 8px 14px; border-bottom: 3px solid transparent; margin-bottom: -2px; cursor: pointer; }
.ledger .ledger-tabs [role="tab"][aria-selected="true"] { color: var(--brand); border-bottom-color: var(--brand); }
.ledger .obligations { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
.ledger .obligation { border: 1.5px solid var(--line); border-radius: 12px; padding: 10px 12px; }
.ledger .obligation[data-met="true"] { border-color: var(--grant); }
.ledger .obligation[data-met="false"] { border-style: dashed; }
.ledger .obligation h4, .ledger .obligation h3 { margin: 0; font-size: 1em; }
.ledger .verdict { font-weight: 800; font-size: 0.82em; letter-spacing: 0.06em; text-transform: uppercase; }
.ledger .obligation[data-met="true"] .verdict { color: var(--grant); }
.ledger .obligation[data-met="false"] .verdict { color: var(--denied); }
.ledger .rule { font-family: var(--mono); font-size: 0.84em; color: var(--ink-2); }
.ledger ul.evidence { margin: 6px 0 0; padding-left: 18px; font-size: 0.9em; }
.ledger .register .refused { color: var(--denied); font-weight: 700; }
/* The ledger answers to its own width, not the window's: some pages show it in a phone frame. */
@container ledger (max-width: 640px) {
  .ledger table { font-size: 14.5px; }
  .ledger .totals { grid-template-columns: 1fr 1fr; }
  .ledger .tile { padding: 8px 10px; }
  .ledger .tile .n { font-size: 1.6em; }
  .ledger th, .ledger td { padding: 7px 8px; }
  .ledger table.matrix tbody th[scope="row"] { min-width: 118px; width: 126px; max-width: 126px; overflow-wrap: break-word; box-shadow: 1px 0 0 var(--line); }
  .ledger table.matrix thead th:first-child { box-shadow: 1px 0 0 var(--line); }
  .ledger table.matrix .grp th { white-space: nowrap; }
  /* Six columns do not fit: each request becomes a card, its headings beside its values. */
  .ledger table.register, .ledger table.register tbody, .ledger table.register caption { display: block; }
  .ledger table.register thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .ledger table.register tr { display: grid; grid-template-columns: 6.6em 1fr; gap: 2px 8px; padding: 9px 10px; border-bottom: 1px solid var(--line); }
  .ledger table.register td, .ledger table.register th[scope="row"] { display: contents; }
  .ledger table.register [data-label]::before { content: attr(data-label); color: var(--ink-3); font-weight: 400; }
}
`;

const STATE_MARK = { active: "●", expired: "◌", revoked: "✕", never: "" } as const;
const STATE_WORD = {
  active: "access in force",
  expired: "access expired",
  revoked: "access withdrawn",
  never: "never granted",
} as const;

function times(n: number, verb: string): string {
  return n === 1 ? `${verb} once` : `${verb} ${n} times`;
}

export function renderLedger(
  model: LensModel,
  opts: LedgerViewOptions = {},
): { el: HTMLElement; ledger: Ledger; examination: Examination } {
  const ledger = computeLedger(model, opts.steps ?? []);
  const t = ledger.totals;
  const holder = model.holderName;
  const titleTag = opts.headingLevel === 1 ? "h1" : "h2";
  const title = h(titleTag, { class: "title", id: "ledger-title" }, "Access log");
  const sec = opts.headingLevel === 1 ? "h2" : "h3";

  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const plural = (n: number) => (n === 1 ? "" : "s");
  const given = t.permissions.active + t.permissions.expired + t.permissions.revoked;
  const reuse = t.credentials.reduce((n, c) => n + c.reuses, 0);
  const tile = (key: string, n: number, label: string, detail?: string) =>
    h(
      "li",
      { class: "tile", "data-total": key, "data-value": n },
      h("span", { class: "n" }, n),
      h("span", { class: "l" }, label),
      detail ? h("span", { class: "d" }, detail) : null,
    );

  const totals = h(
    "section",
    { "aria-labelledby": "totals-h" },
    h(sec, { id: "totals-h" }, "Totals, counted from the log"),
    h(
      "ul",
      { class: "totals" },
      tile(
        "organisations",
        t.organisations,
        `Organization${plural(t.organisations)} that took part`,
      ),
      tile(
        "grants",
        t.grants.active + t.grants.expired + t.grants.revoked,
        "Given access",
        `${count(given, "permission", "permissions")}: ${t.permissions.active} in force · ${t.permissions.expired} ended as agreed · ${t.permissions.revoked} withdrawn`,
      ),
      tile(
        "credentials",
        t.credentialsIssued,
        `Signed record${plural(t.credentialsIssued)} issued`,
        t.credentialsIssued === 0
          ? undefined
          : `${reuse} successful read request${plural(reuse)} from organizations other than the issuer`,
      ),
      tile(
        "documents",
        t.documentsDelivered,
        `Document${plural(t.documentsDelivered)} delivered to the data vault`,
      ),
      tile("denied", t.denied, `Request${plural(t.denied)} refused`),
      tile("uploads", t.uploads, `Upload${plural(t.uploads)} by ${holder}`),
    ),
  );

  // Matrix.
  const thead = h(
    "thead",
    {},
    h(
      "tr",
      {},
      h("th", { scope: "col" }, "Record"),
      ...ledger.columns.map((c) => h("th", { scope: "col", title: c.name }, c.label)),
    ),
  );
  const tbody = h("tbody", {});
  let group = "";
  for (const row of ledger.rows) {
    if (row.drawer !== group) {
      group = row.drawer;
      tbody.append(
        h(
          "tr",
          { class: "grp" },
          h("th", { scope: "colgroup", colspan: ledger.columns.length + 1 }, row.drawer),
        ),
      );
    }
    tbody.append(
      h(
        "tr",
        { "data-path": row.path },
        // The path is for whoever hovers, and in the CSV: it says nothing to a reader.
        h("th", { scope: "row", title: row.path }, row.label),
        ...row.cells.map((c, i) => {
          const did = (n: number, one: string, many: string, cls = "did") =>
            n === 0
              ? null
              : h("span", { class: cls, "aria-hidden": "true" }, `${n} ${n === 1 ? one : many}`);
          const spoken = [
            c.reads ? times(c.reads, "read") : "",
            c.writes ? times(c.writes, "wrote") : "",
            c.denied ? times(c.denied, "refused") : "",
            // Whoever has a message for the holder may leave it in the inbox; no permission is involved.
            c.state === "never" && c.writes > 0 && row.path.startsWith("/inbox/")
              ? "may deliver messages here"
              : STATE_WORD[c.state],
          ]
            .filter(Boolean)
            .join(", ");
          return h(
            "td",
            {
              class: "cell",
              "data-state": c.state,
              "data-reads": c.reads,
              "data-writes": c.writes,
              "data-denied": c.denied,
              "data-org": ledger.columns[i]?.key,
            },
            h("span", { class: "mark", "aria-hidden": "true" }, STATE_MARK[c.state]),
            did(c.reads, "read", "reads"),
            did(c.writes, "write", "writes"),
            did(c.denied, "refused", "refused", "did refused"),
            c.reads + c.writes + c.denied === 0 ? h("span", { "aria-hidden": "true" }, "–") : null,
            h("span", { class: "sr-only" }, spoken),
          );
        }),
      ),
    );
  }
  const csvBtn = h("button", { class: "btn", type: "button" }, "Download as CSV");
  csvBtn.addEventListener("click", () => {
    const blob = new Blob([ledgerCsv(ledger)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = h("a", { href: url, download: "access-log.csv" });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const legendSw = (bg: string) => h("span", { class: "sw", style: `background:${bg}` });
  const matrix = h(
    "section",
    { "aria-labelledby": "matrix-h" },
    h(sec, { id: "matrix-h" }, `Who read and wrote what in ${holder}'s data vault`),
    h(
      "ul",
      { class: "legend" },
      h("li", {}, legendSw("#efe9fb"), "● access in force"),
      h(
        "li",
        {},
        legendSw("repeating-linear-gradient(135deg,#f1f2f4 0 6px,#e6e8eb 6px 8px)"),
        "◌ access expired",
      ),
      h("li", {}, legendSw("#fdeceb"), "✕ access withdrawn"),
      h(
        "li",
        {},
        legendSw("#fff"),
        "no shading: never granted (anyone may deliver a message to the inbox)",
      ),
    ),
    ledger.rows.length === 0
      ? h("p", { class: "src-note" }, "No requests to the data vault yet.")
      : h(
          "div",
          {
            class: "matrix-wrap",
            tabindex: 0,
            role: "region",
            "aria-label": "Who did what with each record, scrollable",
          },
          h(
            "table",
            { class: "matrix" },
            h(
              "caption",
              {},
              h(
                "span",
                { class: "cap" },
                "Organizations are in the order they appeared. Read counts include checks that a record exists, even when no contents were sent.",
              ),
            ),
            thead,
            tbody,
          ),
        ),
    h("p", { class: "row" }, csvBtn),
  );

  // Timeline.
  const timeline = h(
    "section",
    { "aria-labelledby": "timeline-h" },
    h(sec, { id: "timeline-h" }, "Timeline"),
    h(
      "ol",
      { class: "timeline" },
      ...ledger.timeline.map((g) =>
        h(
          "li",
          {},
          h(opts.headingLevel === 1 ? "h3" : "h4", {}, g.chapter),
          h(
            "ol",
            { class: "steps" },
            ...g.steps.map((st) =>
              h(
                "li",
                { "data-step": st.id },
                h("strong", {}, st.title),
                st.day !== undefined
                  ? h(
                      "span",
                      { class: "day" },
                      ` · ${dayText(st.day, model.config.calendar)} (simulated)`,
                    )
                  : null,
                h(
                  "span",
                  { class: "day" },
                  ` · ${st.podRequests} data vault request${st.podRequests === 1 ? "" : "s"}, ${st.appNotes} app note${st.appNotes === 1 ? "" : "s"}`,
                ),
                ...st.clocks.map((c) => h("span", { class: "clock" }, `Clock: ${c}`)),
              ),
            ),
          ),
        ),
      ),
    ),
  );

  // Illustrative comparison.
  let today: HTMLElement | null = null;
  if (opts.today && opts.today.length > 0) {
    const readersOf = (label: string) => {
      const rows = ledger.rows.filter((r) => r.label === label);
      const names = new Set<string>();
      for (const r of rows) {
        r.cells.forEach((c, i) => {
          const col = ledger.columns[i];
          if (c.reads > 0 && col) names.add(col.label);
        });
      }
      return [...names];
    };
    today = h(
      "section",
      { "aria-labelledby": "today-h" },
      h(
        sec,
        { id: "today-h" },
        "Compared with today",
        h("span", { class: "illustrative" }, "Illustrative"),
      ),
      h(
        "div",
        {
          class: "table-wrap",
          tabindex: 0,
          role: "region",
          "aria-label": "Compared with today, scrollable",
        },
        h(
          "table",
          {},
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col" }, "Record"),
              h("th", { scope: "col" }, "Usually holds a copy today"),
              h("th", { scope: "col" }, "Read it here (from the log)"),
            ),
          ),
          h(
            "tbody",
            {},
            ...opts.today.map((r) => {
              const here = readersOf(r.resource);
              return h(
                "tr",
                {},
                h("th", { scope: "row" }, r.resource),
                h("td", {}, r.holders.join(", ")),
                h("td", {}, here.length ? here.join(", ") : "nobody"),
              );
            }),
          ),
        ),
      ),
      opts.todaySource ? h("p", { class: "src-note" }, `Source: ${opts.todaySource}`) : null,
    );
  }

  const seats =
    (opts.seats?.length ?? 0) > 0
      ? h(
          "section",
          { "aria-labelledby": "seats-h" },
          h(sec, { id: "seats-h" }, "What this changes for each seat at the table"),
          h(
            "ul",
            { class: "seats" },
            ...(opts.seats ?? []).map((s) =>
              h(
                "li",
                {},
                h(opts.headingLevel === 1 ? "h3" : "h4", {}, s.seat),
                h("p", {}, s.changes),
                h("p", { class: "stays" }, h("b", {}, "Stays the same: "), s.stays),
              ),
            ),
          ),
        )
      : null;

  // Calls to action.
  let cta: HTMLElement | null = null;
  if ((opts.callsToAction?.length ?? 0) > 0 || opts.onRestart) {
    const restart = opts.onRestart
      ? h("button", { class: "btn", type: "button" }, "Restart the demo")
      : null;
    if (restart && opts.onRestart) restart.addEventListener("click", opts.onRestart);
    cta = h(
      "section",
      { "aria-labelledby": "cta-h" },
      h(sec, { id: "cta-h" }, "What next"),
      h(
        "ul",
        { class: "cta" },
        ...(opts.callsToAction ?? []).map((c) => h("li", {}, h("a", { href: c.href }, c.label))),
        restart ? h("li", {}, restart) : null,
      ),
    );
  }

  const examination = examine(model, opts.compliance ?? []);
  const journeyPanel = h(
    "div",
    { role: "tabpanel", id: "ledger-panel-journey", "aria-labelledby": "ledger-tab-journey" },
    h("p", { class: "lede" }, `${COUNTED_FROM} The apps' own notes are in it too, marked as such.`),
    totals,
    seats,
    today,
    matrix,
    timeline,
    cta,
  );
  const examinerPanel = renderExaminer(model, examination, sec);
  const panels: Record<LedgerTab, HTMLElement> = {
    examiner: examinerPanel,
    journey: journeyPanel,
  };
  const tabs = h("div", {
    class: "ledger-tabs",
    role: "tablist",
    "aria-label": "Views of the log",
  });
  const buttons = new Map<LedgerTab, HTMLButtonElement>();
  const select = (tab: LedgerTab, focus = false) => {
    for (const [id, button] of buttons) {
      const on = id === tab;
      button.setAttribute("aria-selected", String(on));
      button.tabIndex = on ? 0 : -1;
      panels[id].hidden = !on;
      if (on && focus) button.focus();
    }
  };
  const order: LedgerTab[] = ["journey", "examiner"];
  for (const id of order) {
    const button = h(
      "button",
      {
        type: "button",
        role: "tab",
        id: `ledger-tab-${id}`,
        "aria-controls": `ledger-panel-${id}`,
        "data-tab": id,
      },
      id === "journey" ? "Journey" : "Examiner view",
    ) as HTMLButtonElement;
    button.addEventListener("click", () => {
      select(id);
      opts.onTab?.(id);
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const next =
        order[
          (order.indexOf(id) + (event.key === "ArrowRight" ? 1 : order.length - 1)) % order.length
        ];
      if (next) {
        select(next, true);
        opts.onTab?.(next);
      }
    });
    buttons.set(id, button);
    tabs.append(button);
  }
  examinerPanel.setAttribute("role", "tabpanel");
  examinerPanel.id = "ledger-panel-examiner";
  examinerPanel.setAttribute("aria-labelledby", "ledger-tab-examiner");
  select(opts.view ?? "journey");

  const el = h(
    "div",
    { class: "ledger", role: "region", "aria-labelledby": "ledger-title" },
    title,
    tabs,
    journeyPanel,
    examinerPanel,
  );
  return { el, ledger, examination };
}

/** What a request asked to do, by its method. */
function askedTo(method: string): string {
  if (method === "GET" || method === "HEAD") return "read";
  return method === "DELETE" ? "delete" : "write";
}

function download(name: string, type: string, text: string): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = h("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The examiner view: obligations against the log, the access register, access changes. */
function renderExaminer(model: LensModel, x: Examination, sec: "h2" | "h3"): HTMLElement {
  const holder = model.holderName;
  const sub = sec === "h2" ? "h3" : "h4";

  const obligations =
    x.obligations.length === 0
      ? null
      : h(
          "section",
          { "aria-labelledby": "obligations-h" },
          h(sec, { id: "obligations-h" }, "Obligations and the entries that meet them"),
          h(
            "ul",
            { class: "obligations" },
            ...x.obligations.map((o) => {
              const seen = new Set<number>();
              const entries = o.evidence
                .flatMap((ev) => ev.matches)
                .filter((r) => !seen.has(r.seq) && seen.add(r.seq));
              return h(
                "li",
                { class: "obligation", "data-obligation": o.item.id, "data-met": String(o.met) },
                h(sub, {}, o.item.obligation),
                h(
                  "p",
                  { class: "rule" },
                  o.item.source
                    ? h(
                        "a",
                        { href: o.item.source, target: "_blank", rel: "noopener" },
                        o.item.rule,
                      )
                    : o.item.rule,
                ),
                h(
                  "p",
                  { class: "verdict" },
                  o.met
                    ? `Evidenced by ${entries.length} entr${entries.length === 1 ? "y" : "ies"}`
                    : "Not evidenced in this session",
                ),
                entries.length === 0
                  ? null
                  : h(
                      "ul",
                      { class: "evidence" },
                      ...entries.map((r) => {
                        const s = describe(model, r);
                        return h(
                          "li",
                          { "data-entry": `${r.entry.source}:${r.entry.id}` },
                          `${dateText(r.entry.at)} · ${s.text}`,
                          s.meta.length ? ` (${s.meta.join(" · ")})` : "",
                        );
                      }),
                    ),
              );
            }),
          ),
        );

  const cell = (label: string, value: Child) =>
    h("td", { role: "cell", "data-label": label }, h("span", {}, value));
  const csv = h("button", { class: "btn", type: "button" }, "Download the register as CSV");
  csv.addEventListener("click", () =>
    download("access-register.csv", "text/csv", registerCsv(model, x.register)),
  );
  const register = h(
    "section",
    { "aria-labelledby": "register-h" },
    h(sec, { id: "register-h" }, "Access register: every request by an organization"),
    x.register.length === 0
      ? h("p", { class: "src-note" }, "No organization has made a request yet.")
      : h(
          "div",
          {
            class: "matrix-wrap",
            tabindex: 0,
            role: "region",
            "aria-label": "Access register, scrollable",
          },
          h(
            "table",
            // On a phone each row is laid out as a card, which would cost the table its roles.
            { class: "register", role: "table" },
            h(
              "caption",
              {},
              "One row per request a data vault answered for an organization other than its owner, in order.",
            ),
            h(
              "thead",
              { role: "rowgroup" },
              h(
                "tr",
                { role: "row" },
                ...["When", "Organization", "Action", "Record", "Outcome", "Under"].map((c) =>
                  h("th", { scope: "col", role: "columnheader" }, c),
                ),
              ),
            ),
            h(
              "tbody",
              { role: "rowgroup" },
              ...x.register.map((r) =>
                h(
                  "tr",
                  {
                    role: "row",
                    "data-entry": r.rec.entry.id,
                    "data-action": r.action,
                    "data-org": r.org,
                  },
                  cell("When", dateText(r.at)),
                  h(
                    "th",
                    { scope: "row", role: "rowheader", "data-label": "Organization" },
                    h(
                      "span",
                      {},
                      r.orgName,
                      r.viaAgent ? h("span", { class: "sub" }, "its back office") : null,
                    ),
                  ),
                  cell(
                    "Action",
                    // The Outcome column says it was refused; this one says what was asked for.
                    r.action === "refused"
                      ? `tried to ${askedTo(r.method)}`
                      : r.method === "HEAD"
                        ? "checked for"
                        : r.action,
                  ),
                  h(
                    "td",
                    { role: "cell", title: r.path, "data-label": "Record" },
                    h(
                      "span",
                      {},
                      r.resource,
                      h("span", { class: "sub" }, `${possessive(model.nameOf(r.pod))} data vault`),
                    ),
                  ),
                  cell(
                    "Outcome",
                    h(
                      "span",
                      { class: r.action === "refused" ? "refused" : "" },
                      r.action === "refused" ? statusText(r.status) : "allowed",
                    ),
                  ),
                  cell("Under", r.under),
                ),
              ),
            ),
          ),
        ),
    h("p", { class: "row" }, csv),
  );

  const changes = h(
    "section",
    { "aria-labelledby": "changes-h" },
    h(sec, { id: "changes-h" }, "Changes to access"),
    x.changes.length === 0
      ? h("p", { class: "src-note" }, "No access was given or withdrawn.")
      : h(
          "ol",
          { class: "steps" },
          ...x.changes.map((c) =>
            h(
              "li",
              { "data-entry": c.rec.entry.id },
              h("strong", {}, c.text),
              h("span", { class: "day" }, ` · ${dateText(c.at)}`),
              ...c.meta.map((m) => h("span", { class: "clock" }, m)),
            ),
          ),
        ),
  );

  return h(
    "div",
    {},
    h(
      "p",
      { class: "lede" },
      `What an examiner would ask of this session: who reached ${holder}'s data and the organizations' data vaults, under which grant, and what evidences each obligation. Built from the same log as the journey view. This demo keeps that log itself: it is not a feature of the Solid protocol.`,
    ),
    obligations,
    register,
    changes,
  );
}
