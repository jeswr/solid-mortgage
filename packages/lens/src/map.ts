// AUTHORED-BY Claude Opus 5.5
/**
 * The Lens map (design.md §c.2 zone 3, §c.3): an inline SVG with the holder's pod drawn as a
 * cabinet, one drawer per top-level container, and only the organisations met so far around
 * it. Edges are grants. The static picture is re-rendered from the model after every entry;
 * motion is drawn on an overlay layer and never carries information the text does not.
 */
import { isHolderId } from "@mortgage/demo-kit/registry";
import type { Sentence } from "./describe.js";
import { s } from "./dom.js";
import { isDenied, isOk, isPod, type LensModel, type Received } from "./model.js";
import { isAclPath, nodeOf } from "./paths.js";

type Pt = readonly [number, number];

const W = 344;
const CAB_W = 148;
const CAB_X = (W - CAB_W) / 2;
const CAB_R = CAB_X + CAB_W;
/** Where a drawer's key and seal sit, at its right end; the label has the rest. */
const KEY_X = CAB_R - 18;
const SEAL_X = CAB_R - 28;
/** Top of the cabinet; the band above it carries the paths between organisations. */
const CAB_Y = 18;
const HEAD_H = 24;
const ROW_H = 18;
const ROW_H_MAX = 24;
const ORG_R = 16;
const CUR_R = 19;
/** Organisation columns: left and right of the cabinet, never above it. */
const COLS = [40, W - 40] as const;
/** Vertical distance between organisations in one column. */
const GAP_MIN = 54;
const GAP_MAX = 72;
/** Where paths between organisations run: beside the cabinet, then over its top. */
const GUTTER = [CAB_X - 10, CAB_R + 10] as const;
const TOP_LANE = 8;

export type MotionKind =
  | "read"
  | "write"
  | "credential"
  | "proof"
  | "grant"
  | "expire"
  | "revoke"
  | "denied"
  | "org-to-org"
  | "no-solid"
  | "verified"
  | "self";

export interface MapOptions {
  currentNode?: string;
  reducedMotion: () => boolean;
  onSelectDrawer: (path: string) => void;
  onCaption: (text: string, kind: string) => void;
}

function initials(label: string): string {
  const words = label.split(/\s+/).filter(Boolean);
  const a = words[0]?.[0] ?? "?";
  const b = words[1]?.[0] ?? words[0]?.[1] ?? "";
  return (a + b).toUpperCase();
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** A polyline through `pts` with its corners rounded by up to `r`. */
function roundedPath(pts: Pt[], r: number): string {
  const [first, ...rest] = pts;
  if (first === undefined) return "";
  let d = `M${first[0]} ${first[1]}`;
  rest.forEach((p, i) => {
    const prev = pts[i] ?? p;
    const next = rest[i + 1];
    if (next === undefined) {
      d += `L${p[0]} ${p[1]}`;
      return;
    }
    const lin = Math.hypot(p[0] - prev[0], p[1] - prev[1]) || 1;
    const lout = Math.hypot(next[0] - p[0], next[1] - p[1]) || 1;
    const k = Math.min(r, lin / 2, lout / 2);
    const a: Pt = [p[0] - ((p[0] - prev[0]) / lin) * k, p[1] - ((p[1] - prev[1]) / lin) * k];
    const b: Pt = [p[0] + ((next[0] - p[0]) / lout) * k, p[1] + ((next[1] - p[1]) / lout) * k];
    d += `L${a[0]} ${a[1]}Q${p[0]} ${p[1]} ${b[0]} ${b[1]}`;
  });
  return d;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class LensMap {
  readonly svg: SVGSVGElement;
  private readonly model: LensModel;
  private readonly opts: MapOptions;
  private readonly base: SVGGElement;
  private readonly overlay: SVGGElement;
  private readonly dimLayer: SVGRectElement;
  private readonly dimCaption: SVGTextElement;
  private positions = new Map<string, Pt>();
  private drawerY = new Map<string, number>();
  private height = 300;
  private cabBottom = 200;
  private readonly cabY = CAB_Y;
  /** The organisation whose drawers are marked: the one pointed at, else the current one. */
  private pointed: string | undefined;
  private queue: Promise<void> = Promise.resolve();
  private pending = 0;
  /** Number of travelling marks created (zero under reduced motion); read by tests. */
  travels = 0;

  constructor(model: LensModel, opts: MapOptions) {
    this.model = model;
    this.opts = opts;
    this.base = s("g", { class: "base" });
    this.overlay = s("g", { class: "overlay", "aria-hidden": "true" });
    this.dimLayer = s("rect", { class: "dim-layer", x: 0, y: 0, width: W, height: 300 });
    this.dimCaption = s("text", {
      class: "dim-caption",
      x: W / 2,
      y: 150,
      "text-anchor": "middle",
    });
    this.svg = s(
      "svg",
      {
        class: "map",
        viewBox: `0 0 ${W} 300`,
        role: "group",
        "aria-label": `Map of ${model.holderName}'s data vault and the organizations that reached it. The Grants tab holds the same information as a table.`,
        "data-dimmed": "false",
        "data-travels": "0",
      },
      this.base,
      this.dimLayer,
      this.dimCaption,
      this.overlay,
    );
    this.render();
  }

  setCurrent(node: string | undefined): void {
    if (node === undefined) delete this.opts.currentNode;
    else this.opts.currentNode = node;
    this.render();
  }

  // ---- static picture ------------------------------------------------------------------------

  render(): void {
    const m = this.model;
    const drawers = m.drawers();
    const orgs = m.orgs();

    // Organisations alternate left and right of the cabinet in the order they were met, one
    // column each, so every grant line runs straight across to the cabinet wall beside it and
    // no line can cross another or pass behind a node.
    const rows = Math.max(1, Math.ceil(orgs.length / 2));
    const rowsShown = Math.max(drawers.length, 3);
    const naturalH = HEAD_H + rowsShown * ROW_H + 8;
    const y0 = this.cabY + HEAD_H + 14;
    const gap =
      rows > 1
        ? Math.min(GAP_MAX, Math.max(GAP_MIN, (this.cabY + naturalH - 16 - y0) / (rows - 1)))
        : 0;
    const lastY = y0 + (rows - 1) * gap;
    // The cabinet is at least as tall as the columns, so each line meets its wall.
    const cabH = Math.max(naturalH, lastY + 18 - this.cabY);
    const rowH = Math.min(ROW_H_MAX, (cabH - HEAD_H - 8) / rowsShown);
    this.cabBottom = this.cabY + cabH;
    const holderY = this.cabBottom + 30;

    this.positions = new Map();
    orgs.forEach((o, i) => {
      this.positions.set(o.key, [COLS[i % 2] as number, y0 + Math.floor(i / 2) * gap]);
    });
    this.positions.set(m.holder, [W / 2, holderY]);
    const maxY = Math.max(holderY + 34, ...[...this.positions.values()].map((p) => p[1] + 40));
    this.height = Math.ceil(maxY);
    this.svg.setAttribute("viewBox", `0 0 ${W} ${this.height}`);
    this.dimLayer.setAttribute("height", String(this.height));
    this.dimCaption.setAttribute("y", String(Math.round(this.height / 2)));

    const edges = s("g", { class: "edges" });
    const nodes = s("g", { class: "nodes" });
    const cabinet = s("g", { class: "cabinet" });

    // Cabinet and drawers.
    cabinet.append(
      s("rect", {
        class: "cabinet-body",
        x: CAB_X,
        y: this.cabY,
        width: CAB_W,
        height: cabH,
        rx: 8,
      }),
      s("path", {
        class: "cabinet-head",
        d: `M${CAB_X} ${this.cabY + HEAD_H}V${this.cabY + 8}a8 8 0 0 1 8-8h${CAB_W - 16}a8 8 0 0 1 8 8V${this.cabY + HEAD_H}Z`,
      }),
      s(
        "text",
        {
          class: "cabinet-title",
          x: CAB_X + CAB_W / 2,
          y: this.cabY + 16,
          "text-anchor": "middle",
        },
        clip(`${m.holderName.toUpperCase()}'S DATA VAULT`, 22),
      ),
    );
    this.drawerY = new Map();
    drawers.forEach((d, i) => {
      const y = this.cabY + HEAD_H + 4 + i * rowH;
      const fh = rowH - 3;
      const mid = y + fh / 2;
      this.drawerY.set(d.path, mid);
      const readers = m.whoCanRead(d.path).map((o) => m.nameOf(o));
      const sharedWith = orgs.filter((o) => m.activeDrawers(o.key).has(d.path));
      const keyed = sharedWith.length > 0;
      const sealed = d.credentials.size > 0;
      const count = d.resources.size;
      const label = [
        `${d.label} drawer`,
        `${count} record${count === 1 ? "" : "s"} seen`,
        sealed
          ? `${d.credentials.size} signed credential${d.credentials.size === 1 ? "" : "s"}`
          : "",
        keyed ? `shared with ${sharedWith.map((o) => o.label).join(", ")}` : "not shared now",
      ]
        .filter(Boolean)
        .join(", ");
      const g = s(
        "g",
        {
          class: "drawer",
          role: "button",
          tabindex: 0,
          "aria-label": `${label}. Open details.`,
          "data-path": d.path,
          "data-count": count,
          "data-key": String(keyed),
          "data-seal": String(sealed),
          "data-readers": readers.join(","),
        },
        s("rect", { class: "face", x: CAB_X + 5, y, width: CAB_W - 10, height: fh, rx: 3 }),
        // Marks the drawers the pointed-at organisation reaches, on the wall facing it.
        s("rect", { class: "reach", x: CAB_X + 5, y, width: 4, height: fh, rx: 1.5 }),
        s("text", { class: "dl", x: CAB_X + 13, y: mid + 3.5 }, clip(d.label, 19)),
        s("circle", { class: "seal", cx: SEAL_X, cy: mid, r: 3.4 }),
        s(
          "g",
          {
            class: "key",
            fill: "none",
            stroke: "var(--grant)",
            "stroke-width": 1.5,
            "stroke-linecap": "round",
          },
          s("circle", { cx: KEY_X, cy: mid, r: 2.3 }),
          s("path", { d: `M${KEY_X + 2.3} ${mid}h5.2m-1.6 0v2.2m1.6-2.2v1.6` }),
        ),
      );
      g.addEventListener("click", () => this.opts.onSelectDrawer(d.path));
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          this.opts.onSelectDrawer(d.path);
        }
      });
      cabinet.append(g);
    });

    // Holder.
    const hp = this.positions.get(m.holder) ?? [W / 2, holderY];
    const holderCurrent = this.opts.currentNode === m.holder;
    edges.append(
      s("line", {
        x1: W / 2,
        y1: this.cabBottom,
        x2: hp[0],
        y2: hp[1] - 13,
        stroke: "var(--ink)",
        "stroke-width": 1.5,
      }),
    );
    nodes.append(
      s(
        "g",
        { class: "holder", "data-current": String(holderCurrent) },
        s("circle", {
          cx: hp[0],
          cy: hp[1],
          r: 13,
          style: holderCurrent ? "stroke-width:3" : undefined,
        }),
        s("path", {
          d: `M${hp[0] - 5} ${hp[1] + 6}a5 5 0 0 1 10 0M${hp[0]} ${hp[1] - 2}m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0`,
          fill: "none",
          stroke: "var(--ink)",
          "stroke-width": 1.5,
        }),
        s("text", { x: hp[0] + 18, y: hp[1] + 4 }, `${m.holderName} (owner)`),
      ),
    );

    // Organisations and their grant edges: one straight line from the node to its own port on
    // the cabinet wall facing it. Which drawers a grant reaches is marked on the drawers.
    for (const o of orgs) {
      const p = this.positions.get(o.key);
      if (!p) continue;
      const current = this.opts.currentNode === o.key;
      const r = current ? CUR_R : ORG_R;
      const g = m.grant(o.key);
      if (g) {
        const [a, b] = this.edgeEnds(o.key);
        const info = m.grantInfo(g.policy);
        const drawersText = [...(g.state === "active" ? m.activeDrawers(o.key) : g.everCovered)]
          .map((dp) => m.drawer(dp)?.label ?? dp)
          .join(", ");
        const stateWord =
          g.state === "active"
            ? "access granted"
            : g.state === "expired"
              ? "access expired"
              : "access withdrawn";
        const edge = s(
          "g",
          { class: "edge", "data-org": o.key, "data-state": g.state },
          s("title", {}, `${o.label}: ${stateWord} (${drawersText})`),
          // A band around the line, so the edge has a box to point at and to hover.
          s("rect", {
            class: "edge-hit",
            x: Math.min(a[0], b[0]),
            y: a[1] - 7,
            width: Math.abs(b[0] - a[0]),
            height: 14,
          }),
          s("line", { class: "edge-line", x1: a[0], y1: a[1], x2: b[0], y2: b[1] }),
        );
        this.pointable(edge, o.key);
        edges.append(
          edge,
          s(
            "text",
            {
              class: "edge-label",
              "data-state": g.state,
              x: (a[0] + b[0]) / 2,
              y: a[1] - 5,
              "text-anchor": "middle",
            },
            info?.label ?? (g.state === "revoked" ? "✕" : ""),
          ),
        );
        if (g.state === "revoked") {
          edges.append(
            s("path", {
              d: `M${b[0] - 4} ${b[1] - 4}l8 8m0-8l-8 8`,
              stroke: "var(--denied)",
              "stroke-width": 2.2,
              "stroke-linecap": "round",
            }),
          );
        }
      }
      const node = s(
        "g",
        { class: "org", "data-org": o.key, "data-current": String(current) },
        s("circle", {
          class: "ring",
          cx: p[0],
          cy: p[1],
          r,
          stroke: o.color,
          style: current ? `fill:${o.color}` : undefined,
        }),
        s(
          "text",
          {
            class: "oi",
            x: p[0],
            y: p[1] + 4,
            "text-anchor": "middle",
            fill: current ? "#fff" : o.color,
          },
          initials(o.label),
        ),
        s(
          "text",
          { class: "ol", x: p[0], y: p[1] + r + 12, "text-anchor": "middle" },
          clip(o.label, 14),
        ),
      );
      this.pointable(node, o.key);
      nodes.append(node);
    }

    // The old nodes are gone, so their mouseleave will never fire: forget what was pointed at.
    this.pointed = undefined;
    this.base.replaceChildren(edges, cabinet, nodes);
    this.markReach();
  }

  /** Pointing at an organisation (or its edge) marks the drawers its grant reaches. */
  private pointable(el: SVGElement, org: string): void {
    el.addEventListener("mouseenter", () => {
      this.pointed = org;
      this.markReach();
    });
    el.addEventListener("mouseleave", () => {
      if (this.pointed === org) this.pointed = undefined;
      this.markReach();
    });
  }

  /**
   * Mark the drawers that one organisation's grant reaches (rules in force; for an ended grant,
   * what it covered), on the cabinet wall facing that organisation. Decorative: each drawer's
   * label and each edge's title already say the same in words.
   */
  private markReach(): void {
    const m = this.model;
    const org = this.pointed ?? this.opts.currentNode;
    const g = org === undefined ? undefined : m.grant(org);
    const p = org === undefined ? undefined : this.positions.get(org);
    const reach =
      g === undefined || org === undefined
        ? new Set<string>()
        : g.state === "active"
          ? m.activeDrawers(org)
          : g.everCovered;
    const right = p !== undefined && p[0] > W / 2;
    const color = org === undefined ? "" : (m.orgs().find((o) => o.key === org)?.color ?? "");
    this.svg.setAttribute("data-reach", reach.size > 0 && org !== undefined ? org : "");
    for (const el of this.base.querySelectorAll<SVGGElement>(".drawer")) {
      const on = reach.has(el.getAttribute("data-path") ?? "");
      el.classList.toggle("reach", on);
      const bar = el.querySelector<SVGRectElement>("rect.reach");
      if (!bar) continue;
      bar.setAttribute("x", String(right ? CAB_R - 9 : CAB_X + 5));
      bar.style.fill = on ? color : "";
    }
  }

  /** The port on the cabinet wall facing an organisation, and the point on its circle. */
  private edgeEnds(org: string): [Pt, Pt] {
    const p = this.positions.get(org) ?? [0, 0];
    const left = p[0] < W / 2;
    const r = (this.opts.currentNode === org ? CUR_R : ORG_R) + 2;
    return [
      [left ? CAB_X : CAB_R, p[1]],
      [left ? p[0] + r : p[0] - r, p[1]],
    ];
  }

  /** Where a drawer meets the wall facing `toward` (the bottom, for the holder). */
  private drawerPoint(path: string | undefined, toward: Pt): Pt {
    const y = (path !== undefined ? this.drawerY.get(path) : undefined) ?? this.cabY + HEAD_H + 20;
    if (Math.abs(toward[0] - W / 2) < 8)
      return toward[1] < this.cabY ? [W / 2, this.cabY] : [W / 2, this.cabBottom];
    return [toward[0] < W / 2 ? CAB_X : CAB_R, y];
  }

  /** A request's route: from the drawer along the wall to the organisation's port, then out. */
  private route(path: string | undefined, org: Pt): Pt[] {
    const d = this.drawerPoint(path, org);
    if (d[0] === W / 2 && (d[1] === this.cabBottom || d[1] === this.cabY)) return [d, org];
    const port: Pt = [d[0], org[1]];
    return Math.abs(port[1] - d[1]) < 1 ? [d, org] : [d, port, org];
  }

  private nodePoint(slug: string): Pt {
    return this.positions.get(nodeOf(this.model.registry, slug)) ?? [W / 2, 10];
  }

  // ---- dimming (no Solid in this step) ---------------------------------------------------------

  dim(reason: string | null): void {
    this.svg.setAttribute("data-dimmed", String(reason !== null));
    this.dimCaption.textContent = reason === null ? "" : clip(reason, 46);
  }

  // ---- motion --------------------------------------------------------------------------------

  /** Queue the drawing for one live entry. Resolves when its motion has finished. */
  play(rec: Received, sentence: Sentence): Promise<void> {
    this.pending++;
    const run = async () => {
      try {
        // A long backlog (a burst of requests) skips travel so the map never lags the text.
        await this.drawMotion(rec, sentence, this.pending > 3 ? 0.5 : 1, this.pending > 6);
      } finally {
        this.pending--;
      }
    };
    this.queue = this.queue.then(run, run);
    return this.queue;
  }

  /** The motion kind an entry maps to (design.md §c.3). */
  static motionOf(rec: Received, sentence: Sentence, holder: string): MotionKind {
    const e = rec.entry;
    if (!isPod(e)) {
      if (e.kind === "proof-verified") return "proof";
      if (e.kind === "org-to-org") return "org-to-org";
      if (e.kind === "no-solid") return "no-solid";
      return "verified";
    }
    if (isDenied(e)) return "denied";
    // An organisation sharing in its own pod draws no key: the keys are the holder's grants.
    if (e.pod !== holder && !isHolderId(e.pod)) return "self";
    if (sentence.kind === "grant") return "grant";
    if (sentence.kind === "expire") return "expire";
    if (sentence.kind === "revoke") return "revoke";
    if (e.pod !== holder) return "self";
    if (sentence.kind === "credential") return "credential";
    if (e.kind === "read") return "read";
    return "write";
  }

  private async drawMotion(
    rec: Received,
    sentence: Sentence,
    speed: number,
    backlog = false,
  ): Promise<void> {
    const kind = LensMap.motionOf(rec, sentence, this.model.holder);
    this.svg.setAttribute("data-last", kind);
    const e = rec.entry;
    const reduced = this.opts.reducedMotion() || backlog;
    const dur = Math.round(600 * speed);

    if (!isPod(e)) {
      const from = this.nodePoint(this.model.speaker(e));
      if (kind === "proof") {
        this.opts.onCaption("Only the answer was shared. The data vault stayed closed.", "proof");
        // The answer leaves by the organisation's own port: nothing comes out of a drawer.
        const start: Pt = [from[0] < W / 2 ? CAB_X : CAB_R, from[1]];
        await this.travel([start, from], "proof", dur, reduced);
      } else if (kind === "org-to-org") {
        const peer = this.model.peerOf(e);
        this.opts.onCaption("between organizations, not through the data vault", "org-to-org");
        if (peer !== undefined) await this.arc(from, this.nodePoint(peer), false, reduced);
        else await this.flash(this.model.speaker(e), reduced);
      } else if (kind === "no-solid") {
        this.dim(e.text);
        this.opts.onCaption("no Solid in this step", "no-solid");
      } else {
        this.opts.onCaption(
          e.kind === "clock"
            ? e.text
            : e.kind === "notified"
              ? "change notice from the demo runtime, not the data vault"
              : e.kind === "grant-used"
                ? "one-time grant used"
                : `checked by ${this.model.nameOf(this.model.speaker(e))}`,
          "verified",
        );
        await this.flash(this.model.speaker(e), reduced);
      }
      return;
    }

    if (kind !== "no-solid") this.dim(null);
    const actorNode = nodeOf(this.model.registry, e.actor.org);
    const orgPt = this.nodePoint(e.actor.org);
    const drawerPath =
      e.pod === this.model.holder && !isAclPath(e.path)
        ? this.model.drawer(e.path)?.path
        : undefined;
    const route = this.route(drawerPath, orgPt);

    switch (kind) {
      case "read":
        this.opts.onCaption(`${this.model.nameOf(e.actor.org)} read from the data vault`, "read");
        this.pulseDrawer(drawerPath, "read");
        await this.travel(route, "read", dur, reduced);
        return;
      case "write":
      case "credential":
        this.opts.onCaption(
          kind === "credential"
            ? "a signed credential arrives in the data vault"
            : `${this.model.nameOf(e.actor.org)} wrote to the data vault`,
          kind,
        );
        await this.travel([...route].reverse(), kind, dur, reduced);
        this.pulseDrawer(drawerPath, "write");
        return;
      case "denied": {
        this.opts.onCaption("refused", "denied");
        // Refused at the wall: the request never reaches a drawer.
        const wall = route.at(-2) ?? route[0] ?? orgPt;
        await this.bounce(orgPt, wall, Math.round(780 * speed), reduced);
        return;
      }
      case "grant":
      case "expire":
      case "revoke": {
        const targets = new Set<string>();
        for (const r of [...(e.acl?.granted ?? []), ...(e.acl?.revoked ?? [])]) {
          const org = this.model.orgOfAgent(r.agent);
          if (org !== undefined) targets.add(org);
        }
        this.opts.onCaption(
          kind === "grant"
            ? (e.acl?.granted.length ?? 0) > 0
              ? "access granted"
              : "access changed"
            : kind === "expire"
              ? "access expired"
              : "access withdrawn",
          kind,
        );
        await Promise.all([...targets].map((org) => this.edgeMotion(org, kind, reduced)));
        return;
      }
      case "self": {
        const owner = nodeOf(this.model.registry, e.pod);
        if (owner !== actorNode && isOk(e.status)) {
          this.opts.onCaption(
            `${this.model.nameOf(e.actor.org)} used ${this.model.nameOf(e.pod)}'s store`,
            "self",
          );
          await this.arc(orgPt, this.nodePoint(e.pod), true, reduced);
        } else {
          await this.flash(actorNode, reduced);
        }
        return;
      }
      default:
        return;
    }
  }

  private mark(kind: string): SVGGElement {
    const g = s("g", { class: "travel", "data-kind": kind });
    if (kind === "read") g.append(s("circle", { r: 5.5, fill: "var(--read)" }));
    else if (kind === "write") g.append(s("circle", { r: 5.5, fill: "var(--write)" }));
    else if (kind === "credential") {
      g.append(
        s("rect", {
          x: -8,
          y: -5.5,
          width: 16,
          height: 11,
          rx: 1.5,
          fill: "var(--paper)",
          stroke: "var(--seal)",
          "stroke-width": 1.6,
        }),
        s("path", {
          d: "M-8 -5l8 5 8-5",
          fill: "none",
          stroke: "var(--seal)",
          "stroke-width": 1.4,
        }),
        s("circle", { cx: 5, cy: 3, r: 3, fill: "var(--seal)" }),
      );
    } else if (kind === "proof") {
      g.append(
        s("circle", { r: 7, fill: "var(--paper)", stroke: "var(--proof)", "stroke-width": 2 }),
        s("path", {
          d: "M-3 0l2 2.5 4-4.5",
          fill: "none",
          stroke: "var(--proof)",
          "stroke-width": 2,
        }),
      );
    } else g.append(s("circle", { r: 5.5, fill: "var(--denied)" }));
    return g;
  }

  /** Move a mark along `points` (a drawer, the wall port, the node), at an even speed. */
  private async travel(points: Pt[], kind: string, dur: number, reduced: boolean): Promise<void> {
    const from = points[0];
    if (reduced || from === undefined) return;
    const g = this.mark(kind);
    this.overlay.append(g);
    this.travels++;
    this.svg.setAttribute("data-travels", String(this.travels));
    const legs = points.slice(1).map((p, i) => {
      const q = points[i] ?? p;
      return Math.hypot(p[0] - q[0], p[1] - q[1]);
    });
    const total = legs.reduce((x, y) => x + y, 0) || 1;
    let run = 0;
    const frames: Keyframe[] = [
      { transform: `translate(${from[0]}px, ${from[1]}px)`, opacity: 0.2, offset: 0 },
      { transform: `translate(${from[0]}px, ${from[1]}px)`, opacity: 1, offset: 0.1 },
    ];
    points.slice(1).forEach((p, i) => {
      run += legs[i] ?? 0;
      frames.push({
        transform: `translate(${p[0]}px, ${p[1]}px)`,
        opacity: 1,
        // The legs' sum can pass the total by a rounding error; an offset above 1 is refused.
        offset: Math.min(1, 0.1 + (0.9 * run) / total),
      });
    });
    const anim = g.animate(frames, { duration: dur, easing: "ease-in-out" });
    await anim.finished.catch(() => undefined);
    g.remove();
  }

  private async bounce(from: Pt, wall: Pt, dur: number, reduced: boolean): Promise<void> {
    const label = s(
      "text",
      {
        class: "wall-refused",
        // In the gap between the organisation's circle and the wall, above the line's own cross:
        // beside the wall, it ran into both.
        x: (wall[0] + from[0] + (from[0] < W / 2 ? 1 : -1) * (CUR_R + 2)) / 2,
        y: wall[1] - 18,
        "text-anchor": "middle",
      },
      "refused",
    );
    this.overlay.append(label);
    if (!reduced) {
      const g = this.mark("denied");
      this.overlay.append(g);
      this.travels++;
      this.svg.setAttribute("data-travels", String(this.travels));
      const anim = g.animate(
        [
          { transform: `translate(${from[0]}px, ${from[1]}px)` },
          { transform: `translate(${wall[0]}px, ${wall[1]}px)`, offset: 0.45 },
          { transform: `translate(${wall[0]}px, ${wall[1]}px)`, offset: 0.6 },
          { transform: `translate(${from[0]}px, ${from[1]}px)` },
        ],
        { duration: dur, easing: "ease-in-out" },
      );
      await anim.finished.catch(() => undefined);
      g.remove();
    }
    setTimeout(() => label.remove(), reduced ? 1400 : 700);
  }

  /**
   * A path between two organisations (or an organisation and another's store). It never crosses
   * the cabinet or another node: out to the gutter beside the cabinet, over the cabinet's top
   * when the two sit on opposite sides, and back in.
   */
  private async arc(a: Pt, b: Pt, viaPod: boolean, reduced: boolean): Promise<void> {
    const ga = a[0] < W / 2 ? GUTTER[0] : GUTTER[1];
    const gb = b[0] < W / 2 ? GUTTER[0] : GUTTER[1];
    // Leave and arrive at the rim of each circle, on the side facing the cabinet.
    const radius = (p: Pt) => {
      const cur = this.opts.currentNode && this.positions.get(this.opts.currentNode);
      return (cur && cur[0] === p[0] && cur[1] === p[1] ? CUR_R : ORG_R) + 2;
    };
    const rim = (p: Pt, g: number): Pt => [p[0] + Math.sign(g - p[0]) * radius(p), p[1]];
    const from = rim(a, ga);
    const to = rim(b, gb);
    const pts: Pt[] =
      ga === gb
        ? [from, [ga, a[1]], [gb, b[1]], to]
        : [from, [ga, a[1]], [ga, TOP_LANE], [gb, TOP_LANE], [gb, b[1]], to];
    const path = s("path", {
      class: `arc${viaPod ? " via-pod" : ""}`,
      "data-kind": "org-to-org",
      d: roundedPath(pts, 8),
    });
    this.overlay.append(path);
    if (!reduced) {
      this.travels++;
      this.svg.setAttribute("data-travels", String(this.travels));
      await path
        .animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "forwards" })
        .finished.catch(() => undefined);
    }
    setTimeout(() => path.remove(), 1600);
  }

  private async edgeMotion(
    org: string,
    kind: "grant" | "expire" | "revoke",
    reduced: boolean,
  ): Promise<void> {
    const g = this.model.grant(org);
    if (!g) return;
    const drawers = kind === "grant" ? [...this.model.activeDrawers(org)] : [...g.everCovered];
    const [a, b] = this.edgeEnds(org);
    if (reduced) return;
    const color =
      kind === "grant" ? "var(--grant)" : kind === "expire" ? "var(--expired)" : "var(--denied)";
    const line = s("line", {
      x1: a[0],
      y1: a[1],
      x2: b[0],
      y2: b[1],
      stroke: color,
      "stroke-width": 3.5,
      "stroke-linecap": "round",
    });
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    line.style.strokeDasharray = `${len}`;
    this.overlay.append(line);
    this.travels++;
    this.svg.setAttribute("data-travels", String(this.travels));
    const frames =
      kind === "grant"
        ? [{ strokeDashoffset: `${len}` }, { strokeDashoffset: "0" }]
        : [{ strokeDashoffset: "0" }, { strokeDashoffset: `${-len}` }];
    const keys = kind === "grant" ? [] : drawers;
    const drops = keys.map((dp) => {
      const y = this.drawerY.get(dp) ?? 0;
      const k = s("circle", { cx: KEY_X, cy: y, r: 2.6, fill: "var(--grant)" });
      this.overlay.append(k);
      return k
        .animate(
          [
            { transform: "translateY(0)", opacity: 1 },
            { transform: "translateY(14px)", opacity: 0 },
          ],
          {
            duration: 600,
          },
        )
        .finished.then(
          () => k.remove(),
          () => k.remove(),
        );
    });
    await Promise.all([
      line
        .animate(frames, { duration: 700, easing: "ease-in-out" })
        .finished.catch(() => undefined),
      ...drops,
    ]);
    line.remove();
  }

  private async flash(node: string, reduced: boolean): Promise<void> {
    const el = this.base.querySelector(`.org[data-org="${CSS.escape(node)}"]`);
    if (!el) return;
    el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), reduced ? 900 : 700);
    if (!reduced) await wait(300);
  }

  private pulseDrawer(path: string | undefined, kind: "read" | "write"): void {
    if (path === undefined) return;
    const el = this.base.querySelector(`.drawer[data-path="${CSS.escape(path)}"]`);
    if (!el) return;
    el.classList.add(`pulse-${kind}`);
    setTimeout(() => {
      this.base
        .querySelector(`.drawer[data-path="${CSS.escape(path)}"]`)
        ?.classList.remove(`pulse-${kind}`);
    }, 900);
  }
}
