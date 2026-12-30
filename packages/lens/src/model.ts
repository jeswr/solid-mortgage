// AUTHORED-BY Claude Opus 5.5
/**
 * The Lens model: a pure fold over `LensEntry` values. It never adds an entry of its own. Every
 * derived fact (organisations met, drawers, grant states, who saw what) is computed from the
 * entries it has been given, so the map, the inspector and the ledger cannot disagree.
 */
import type {
  AccessMode,
  AccessRule,
  AppNote,
  LensEntry,
  PodEvent,
} from "@mortgage/demo-kit/contracts";
import type { OrgRegistry } from "@mortgage/demo-kit/registry";
import { HOLDERS, isHolderId, isOrgSlug } from "@mortgage/demo-kit/registry";
import {
  drawerPathOf,
  HOLDER,
  humanise,
  isAclPath,
  isPathLabel,
  labelFromPath,
  nodeOf,
  ownerOfWebid,
  PUBLIC_AGENTS,
  podRelative,
  within,
} from "./paths.js";
import { type DrawerSpec, type GrantInfo, type LensConfig, PREPARATION_STEP } from "./types.js";

/** Where every vault keeps its owner's public profile. */
const PROFILE = "/profile/card";

export type PodEntry = { source: "pod" } & PodEvent;
export type AppEntry = { source: "app"; id: number; at: string } & AppNote;

/** One entry as the Lens received it. */
export interface Received {
  entry: LensEntry;
  /** Arrival order in this Lens (1-based). */
  seq: number;
  /** The tour step the entry belongs to, when known. */
  step?: string;
  /** True for entries replayed from the log rather than seen live. */
  replayed: boolean;
  /** Wall-clock arrival time in ms (Date.now()). */
  receivedAt: number;
}

export interface OrgNode {
  /** Node key: a pod owner slug (an organisation's `actsAs`). */
  key: string;
  /** Short label ("Fernhollow"). */
  label: string;
  /** Full display name. */
  name: string;
  color: string;
  firstSeq: number;
}

export interface Drawer {
  path: string;
  label: string;
  /** Distinct resource paths seen in this drawer. */
  resources: Set<string>;
  /** Resource paths written with a credential description. */
  credentials: Set<string>;
  firstSeq: number;
  /** False while the label is only a humanised path segment. */
  named: boolean;
}

export type GrantState = "active" | "expired" | "revoked";

export interface GrantRecord {
  org: string;
  /** Rules currently in force for this organisation. */
  active: AccessRule[];
  /** Drawer paths any of its rules ever covered. */
  everCovered: Set<string>;
  state: GrantState;
  /** The policy IRI the grant event named, when it named one. */
  policy?: string;
  grantedSeq: number;
  endedSeq?: number;
  endedAt?: number;
  /** Rules removed since the grant began, by whichever events removed them. */
  removed: AccessRule[];
  /** Every rule this organisation was ever given, across grants. */
  everRules: AccessRule[];
  /** How each rule that no longer holds ended: by expiry, or withdrawn by the holder. */
  endedRules: Array<{ rule: AccessRule; state: "expired" | "revoked"; seq: number }>;
  /**
   * Modes an inherited rule no longer gives on one resource below it: the resource got an ACL
   * document of its own without them (the runtime reports that as a removal scoped to it).
   */
  cutOff?: AccessRule[];
}

export function isPod(entry: LensEntry): entry is PodEntry {
  return entry.source === "pod";
}

export function isOk(status: number): boolean {
  return status >= 200 && status < 300;
}

export function isDenied(e: PodEvent): boolean {
  return e.kind === "denied" || e.status === 401 || e.status === 403;
}

export function entryKey(entry: LensEntry): string {
  return `${entry.source}:${entry.id}`;
}

/** The runtime's rules also carry their `acl:origin` limits (an `AccessRule` subtype). */
type LimitedRule = AccessRule & { readonly origins?: readonly string[] };

/**
 * One rule's identity, as the pod runtime diffs rules: agent, resource, scope and origin limits.
 * A rule limited to some origins is a different rule from the same agent's unlimited one.
 */
const ruleKey = (r: LimitedRule) =>
  JSON.stringify([r.agent, podRelative(r.resource), r.inherited, [...(r.origins ?? [])].sort()]);

/** True when `rule` is inherited from a container strictly above `resource`. */
function coversBelow(rule: AccessRule, resource: string): boolean {
  const res = podRelative(rule.resource);
  const target = podRelative(resource);
  return rule.inherited && res !== target && within(target, res);
}

/** `rules` with `removed`'s modes taken away; a rule left with no mode is dropped. */
function withoutModes<R extends AccessRule>(rules: R[], removed: AccessRule): R[] {
  const k = ruleKey(removed);
  const out: R[] = [];
  for (const rule of rules) {
    if (ruleKey(rule) !== k) {
      out.push(rule);
      continue;
    }
    const modes = rule.modes.filter((m) => !removed.modes.includes(m));
    if (modes.length > 0) out.push({ ...rule, modes });
  }
  return out;
}

/** `rules` with `added`'s modes joined to its rule, or `added` appended as a new rule. */
function withModes(rules: AccessRule[], added: AccessRule): AccessRule[] {
  const k = ruleKey(added);
  const existing = rules.find((r) => ruleKey(r) === k);
  if (existing === undefined) return [...rules, { ...added, modes: [...added.modes] }];
  return rules.map((r) =>
    r === existing ? { ...r, modes: [...new Set<AccessMode>([...r.modes, ...added.modes])] } : r,
  );
}

/** What one organisation did with the holder's records, each by its name. */
export interface PartyView {
  org: OrgNode;
  read: string[];
  wrote: string[];
  /** Records it signed that someone else put in the pod: it knows what they say. */
  signed: string[];
  /** Containers it listed: it saw the names of what is in them. */
  listed: string[];
  /** What it asked for and was refused, at least once. */
  refused: string[];
  /** Records in the pod that it neither read, wrote nor signed. */
  notOpened: string[];
  /** What it learned from each proof it was given, as its note says (`AppNote.learned`). */
  proofs: string[];
}

export class LensModel {
  readonly config: LensConfig;
  readonly registry: OrgRegistry;
  /** The pod owner at the centre of the map: the holder this Lens's demo is about. */
  readonly holder: string;
  readonly holderName: string;
  readonly received: Received[] = [];
  private readonly seen = new Set<string>();
  private readonly orgMap = new Map<string, OrgNode>();
  /** Drawers the host configured. */
  private readonly laidOut = new Set<string>();
  private readonly drawerMap = new Map<string, Drawer>();
  private readonly grantMap = new Map<string, GrantRecord>();
  private readonly labels = new Map<string, string>();
  private readonly recordDrawers: string[];
  private currentStep: string | undefined;
  private lastRequestStep: string | undefined;
  /** Organisation → seq of a `grant-used` note whose closing revoke has not arrived yet. */
  private readonly oneTimeOpen = new Map<string, number>();
  /** Seq of a revoke event → the organisation whose one-time grant it closed. */
  private readonly oneTimeClosed = new Map<number, string>();
  /** `pod acl-path` → the rules that ACL document holds, as the log's diffs build it up. */
  private readonly docRules = new Map<string, AccessRule[]>();
  /** Seq of an ACL event → the organisations it took rules from that keep others in it. */
  private readonly narrowedAt = new Map<number, Set<string>>();
  /** `config.labels` keys that end in `*`, longest first. */
  private readonly labelPrefixes: { prefix: string; label: string }[];
  /** `config.grants` key → seq of the holder's latest write of that agreement. */
  private readonly agreedAt = new Map<string, number>();
  /** Organisation → seqs at which the last of its rules went. */
  private readonly endsOf = new Map<string, number[]>();
  /** `config.grants` key → how the holder's own record of it says it ended, and at which seq. */
  private readonly recordedEnd = new Map<string, { state: "expired" | "revoked"; seq: number }>();
  /** Seqs of the ACL events that took away access the holder's record says had run its course. */
  private readonly ranOut = new Set<number>();

  constructor(config: LensConfig) {
    this.config = config;
    this.registry = config.registry;
    const id = config.holder?.id ?? HOLDER;
    if (!isHolderId(id)) throw new Error(`solid-lens: ${id} is not a registered holder`);
    this.holder = id;
    this.holderName = config.holder?.name ?? HOLDERS[id].short;
    this.labelPrefixes = Object.entries(config.labels ?? {})
      .filter(([key]) => key.endsWith("*"))
      .map(([key, label]) => ({ label, prefix: key.slice(0, -1) }))
      .sort((a, b) => b.prefix.length - a.prefix.length);
    this.recordDrawers = (config.recordDrawers ?? ["/inbox/"]).map(drawerPathOf);
    for (const spec of config.drawers ?? []) {
      this.addDrawer(spec, 0);
      this.laidOut.add(drawerPathOf(spec.path));
    }
  }

  /** The step that untagged live entries are attributed to. */
  setCurrentStep(step: string | undefined): void {
    this.currentStep = step;
  }

  /**
   * Another holder at work in their own data vault (their app opening their own records on load)
   * is not part of this holder's story. The same person reading this holder's vault is.
   */
  private elsewhere(entry: LensEntry): boolean {
    return (
      isPod(entry) &&
      entry.pod !== this.holder &&
      isHolderId(entry.pod) &&
      nodeOf(this.registry, entry.actor.org) === entry.pod
    );
  }

  /**
   * Map node a note comes from. A person's app speaks for whoever is using it: in this holder's
   * Lens that is this holder, whichever person the registry names for the app.
   */
  speaker(note: { org: string }): string {
    const key = nodeOf(this.registry, note.org);
    return isHolderId(key) ? this.holder : key;
  }

  /**
   * Ingest one entry. Returns undefined for one it does not take: a duplicate (same source and
   * id), or another holder's business with their own vault.
   */
  push(
    entry: LensEntry,
    opts: { replayed?: boolean; receivedAt?: number } = {},
  ): Received | undefined {
    const key = entryKey(entry);
    if (this.seen.has(key) || this.elsewhere(entry)) return undefined;
    this.seen.add(key);
    const replayed = opts.replayed ?? false;
    // Only notes inherit the preceding request's step on replay. An untagged
    // request can come from free play or a background read after leaving the tour.
    const liveStep = replayed ? undefined : this.currentStep;
    const step = isPod(entry) ? (entry.tour?.step ?? liveStep) : (liveStep ?? this.lastRequestStep);
    if (isPod(entry)) this.lastRequestStep = step;
    const rec: Received = {
      entry,
      seq: this.received.length + 1,
      replayed,
      receivedAt: opts.receivedAt ?? Date.now(),
      ...(step === undefined ? {} : { step }),
    };
    this.received.push(rec);
    this.fold(rec);
    return rec;
  }

  // ---- folding -------------------------------------------------------------------------------

  private fold(rec: Received): void {
    const e = rec.entry;
    if (isPod(e)) {
      if (e.resource?.label && !isPathLabel(e.resource.label, e.path))
        this.labels.set(`${e.pod} ${podRelative(e.path)}`, e.resource.label);
      if (e.pod === this.holder && e.kind === "write" && isOk(e.status)) {
        const rel = podRelative(e.path);
        const key = Object.keys(this.config.grants ?? {}).find((k) => rel === k);
        if (key !== undefined) this.agreedAt.set(key, rec.seq);
        this.foldEndRecord(rel, rec.seq);
      }
      this.meet(e.actor.org, rec.seq);
      if (e.pod !== this.holder) this.meet(e.pod, rec.seq);
      if (e.pod === this.holder && !isAclPath(e.path)) {
        const drawer = this.drawerFor(e.path, e.resource?.drawer, rec.seq);
        if (e.kind !== "denied" && isOk(e.status)) {
          const rel = podRelative(e.path);
          if (e.kind === "delete") drawer.resources.delete(rel);
          else if (rel !== drawer.path) drawer.resources.add(rel);
          if (e.kind === "write" && e.resource?.credential) drawer.credentials.add(rel);
        }
      }
      // Another holder's sharing (Maya's grants, seen in a Lens for Alex) is not this holder's.
      const otherHolder = e.pod !== this.holder && isHolderId(e.pod);
      if (e.acl && isOk(e.status) && !otherHolder) this.foldAcl(e, rec);
    } else {
      this.meet(this.speaker(e), rec.seq);
      if (e.kind === "grant-used") {
        const org = this.orgOfAgent(e.refs?.[1] ?? "");
        if (org !== undefined) {
          this.meet(org, rec.seq);
          this.oneTimeOpen.set(org, rec.seq);
        }
      }
      const peer = this.peerOf(e);
      if (peer !== undefined) this.meet(peer, rec.seq);
    }
  }

  /**
   * The holder's record of how an agreement ended: a write to `…/<agreement>-expired`, `-used` or
   * `-withdrawn`, optionally numbered on repeat decisions. The holder can apply an expiry,
   * and a withdrawal can leave the organisation access under another agreement.
   */
  private foldEndRecord(path: string, seq: number): void {
    const [, id, how] = /\/([^/]+)-(expired|used|withdrawn)(?:-\d+)?$/.exec(path) ?? [];
    if (id === undefined) return;
    const [key, info] =
      Object.entries(this.config.grants ?? {}).find(([k]) => k.endsWith(`/${id}`)) ?? [];
    if (key === undefined || info === undefined) return;
    const state = how === "withdrawn" ? "revoked" : "expired";
    this.recordedEnd.set(key, { seq, state });
    const g = info.to === undefined ? undefined : this.grant(info.to);
    if (state !== "expired" || !g) return;
    const from = this.agreedAt.get(key) ?? 0;
    const covered = (r: AccessRule) =>
      info.paths === undefined || info.paths.some((p) => within(podRelative(r.resource), p));
    for (const ended of g.endedRules) {
      if (ended.seq < from || ended.state === "expired" || !covered(ended.rule)) continue;
      ended.state = "expired";
      this.ranOut.add(ended.seq);
    }
    if (g.state === "revoked" && g.endedSeq !== undefined && this.ranOut.has(g.endedSeq))
      g.state = "expired";
  }

  private foldAcl(e: PodEntry, rec: Received): void {
    const acl = e.acl;
    if (!acl) return;
    this.foldDocument(e, rec);
    // Grants are the holder's: what organisations may do in the holder's pod. Organisations
    // also share their own files with each other (an ACL write on their own pod); those agents
    // take part, but the rules are not the holder's grants and never end with them.
    if (e.pod !== this.holder) {
      for (const rule of acl.granted) {
        const org = this.orgOfAgent(rule.agent);
        if (org !== undefined) this.meet(org, rec.seq);
      }
      return;
    }
    const touched = new Set<string>();
    for (const rule of acl.revoked) {
      const org = this.orgOfAgent(rule.agent);
      if (org === undefined) continue;
      if (e.actor.viaAgent && this.oneTimeOpen.has(org)) {
        this.oneTimeOpen.delete(org);
        this.oneTimeClosed.set(rec.seq, org);
      }
      const g = this.grantMap.get(org);
      if (!g) continue;
      // The event lists only the modes it removed: a rule keeps the modes it still has.
      const before = JSON.stringify(g.active);
      g.active = withoutModes(g.active, rule);
      if (JSON.stringify(g.active) !== before) {
        g.removed.push(rule);
        g.endedRules.push({ rule, seq: rec.seq, state: e.actor.viaAgent ? "expired" : "revoked" });
        touched.add(org);
      } else if (g.active.some((r) => coversBelow(r, rule.resource))) {
        // A resource below an inherited rule got its own ACL document without it: the pod uses
        // only the nearest document, so the inherited rule no longer reaches that resource.
        g.cutOff = withModes(g.cutOff ?? [], rule);
      }
    }
    for (const rule of acl.granted) {
      const org = this.orgOfAgent(rule.agent);
      if (org === undefined) continue;
      this.meet(org, rec.seq);
      let g = this.grantMap.get(org);
      if (g?.state !== "active") {
        g = {
          org,
          active: [],
          everCovered: g?.everCovered ?? new Set(),
          everRules: g?.everRules ?? [],
          endedRules: g?.endedRules ?? [],
          state: "active",
          grantedSeq: rec.seq,
          removed: [],
          ...(e.grant === undefined ? {} : { policy: e.grant }),
        };
        this.grantMap.set(org, g);
      }
      g.active = withModes(g.active, rule);
      g.everRules = withModes(g.everRules, rule);
      if (g.cutOff !== undefined) g.cutOff = withoutModes(g.cutOff, rule);
      for (const d of this.coverage(rule, rec.seq)) g.everCovered.add(d);
      touched.delete(org);
    }
    // A grant ends only when no rule of it is left anywhere in the holder's pod.
    for (const org of touched) {
      const g = this.grantMap.get(org);
      if (!g || g.active.length > 0) continue;
      g.state = e.actor.viaAgent ? "expired" : "revoked";
      g.endedSeq = rec.seq;
      this.endsOf.set(org, [...(this.endsOf.get(org) ?? []), rec.seq]);
      g.endedAt = rec.receivedAt;
    }
  }

  /** Apply an ACL event to its document's rules, and note who it narrowed rather than ended. */
  private foldDocument(e: PodEntry, rec: Received): void {
    const acl = e.acl;
    if (!acl) return;
    const doc = `${e.pod} ${podRelative(e.path)}`;
    let rules = this.docRules.get(doc) ?? [];
    for (const rule of acl.revoked) rules = withoutModes(rules, rule);
    for (const rule of acl.granted) rules = withModes(rules, rule);
    this.docRules.set(doc, rules);
    const kept = new Set<string>();
    for (const rule of rules) {
      const org = this.orgOfAgent(rule.agent);
      if (org !== undefined) kept.add(org);
    }
    const narrowed = new Set<string>();
    for (const rule of acl.revoked) {
      const org = this.orgOfAgent(rule.agent);
      if (org !== undefined && kept.has(org)) narrowed.add(org);
    }
    if (narrowed.size > 0) this.narrowedAt.set(rec.seq, narrowed);
  }

  private meet(slug: string, seq: number): void {
    const key = nodeOf(this.registry, slug);
    if (key === this.holder || this.orgMap.has(key)) return;
    const record = isOrgSlug(key) ? this.registry[key] : undefined;
    // Another holder (a carer reading a parent's pod) is met like an organisation, by its name.
    const person = record === undefined && isHolderId(key) ? HOLDERS[key] : undefined;
    this.orgMap.set(key, {
      key,
      label: record?.short ?? person?.short ?? humanise(key),
      name: record?.organisation ?? person?.name ?? humanise(key),
      color: record?.themeColor ?? "#4a5664",
      firstSeq: seq,
    });
  }

  private addDrawer(spec: DrawerSpec, seq: number, named = true): Drawer {
    const path = drawerPathOf(spec.path);
    const existing = this.drawerMap.get(path);
    if (existing) return existing;
    const d: Drawer = {
      path,
      label: spec.label,
      resources: new Set(),
      credentials: new Set(),
      firstSeq: seq,
      named,
    };
    this.drawerMap.set(path, d);
    return d;
  }

  private drawerFor(path: string, label: string | undefined, seq: number): Drawer {
    const dp = drawerPathOf(path);
    const existing = this.drawerMap.get(dp);
    if (existing) {
      if (!existing.named && label !== undefined) {
        existing.label = label;
        existing.named = true;
      }
      return existing;
    }
    const seg = dp.replace(/\//g, "");
    const fallback = seg === "" ? "Data vault root" : humanise(seg);
    return this.addDrawer({ path: dp, label: label ?? fallback }, seq, label !== undefined);
  }

  /** The drawers an access rule reaches. A rule on the pod root reaches every drawer. */
  coverage(rule: AccessRule, seq = 0): string[] {
    const rel = podRelative(rule.resource);
    if (rel === "/") return [...this.drawerMap.keys()].filter((p) => p !== "/");
    if (isAclPath(rel)) return [];
    const d = this.drawerFor(rel, undefined, seq);
    return [d.path];
  }

  // ---- lookups -------------------------------------------------------------------------------

  /**
   * The organisation whose one-time grant an access change closed: a back-office revoke that
   * follows a `grant-used` note for the same organisation. Undefined for any other entry.
   */
  closedOneTime(seq: number): string | undefined {
    return this.oneTimeClosed.get(seq);
  }

  /** Did this access change take away only what the holder's record says had come to its end? */
  endedAsAgreed(seq: number): boolean {
    return this.ranOut.has(seq);
  }

  /**
   * How each agreement stands: by the holder's own record of its end, else by the rules. One the
   * holder never wrote down in this log is left out.
   */
  agreementStates(): Array<{ info: GrantInfo; state: GrantState }> {
    return Object.entries(this.config.grants ?? {}).flatMap(([key, info]) => {
      const given = this.agreedAt.get(key);
      if (given === undefined) return [];
      const end = this.recordedEnd.get(key);
      if (end !== undefined && end.seq > given) return [{ info, state: end.state }];
      const g = info.to === undefined ? undefined : this.grant(info.to);
      return [
        {
          info,
          state:
            g === undefined || g.endedSeq === undefined || g.endedSeq < given ? "active" : g.state,
        },
      ];
    });
  }

  /**
   * The owner making an empty place in their own vault, a folder or a record someone else is to
   * fill: it says nothing yet, so it is nobody's upload and evidences nothing. (A picture or other
   * file has no types either; its name has an extension.)
   */
  isSetUp(rec: Received): boolean {
    const e = rec.entry;
    return (
      isPod(e) &&
      e.kind === "write" &&
      nodeOf(this.registry, e.actor.org) === nodeOf(this.registry, e.pod) &&
      e.resource?.types.length === 0 &&
      e.resource.credential === undefined &&
      !/\.[a-z0-9]+$/i.test(e.path)
    );
  }

  /**
   * An organisation busy with its own vault, which says nothing about anyone's data: it reads its
   * own files, or sets its vault up (an empty list, its public profile, who may see them).
   */
  isHousekeeping(rec: Received): boolean {
    const e = rec.entry;
    if (!isPod(e) || isDenied(e) || e.pod === this.holder) return false;
    if (nodeOf(this.registry, e.actor.org) !== nodeOf(this.registry, e.pod)) return false;
    if (e.kind === "read") return true;
    if (isAclPath(e.path))
      return [...(e.acl?.granted ?? []), ...(e.acl?.revoked ?? [])].every(
        (rule) => ownerOfWebid(this.registry, rule.agent) === undefined,
      );
    return (
      e.kind === "write" &&
      (this.isSetUp(rec) || podRelative(e.path) === PROFILE || !isOk(e.status))
    );
  }

  /**
   * The organisations an access change took something from but that still have rules in the
   * same ACL document afterwards (one mode removed, or one of two rules): narrowed, not ended.
   */
  narrowed(seq: number): ReadonlySet<string> {
    return this.narrowedAt.get(seq) ?? new Set();
  }

  /** The organisation node an ACL agent IRI belongs to; undefined for the holder or the public. */
  orgOfAgent(agent: string): string | undefined {
    if (PUBLIC_AGENTS.has(agent)) return undefined;
    const owner = ownerOfWebid(this.registry, agent);
    if (owner === undefined || owner === this.holder) return undefined;
    return owner;
  }

  /** For an organisation-to-organisation note: the other party, from `refs` (a slug or WebID). */
  peerOf(note: AppNote): string | undefined {
    if (note.kind !== "org-to-org") return undefined;
    const self = nodeOf(this.registry, note.org);
    for (const ref of note.refs ?? []) {
      const node = isOrgSlug(ref) ? nodeOf(this.registry, ref) : ownerOfWebid(this.registry, ref);
      if (node !== undefined && node !== self && node !== this.holder) return node;
    }
    return undefined;
  }

  /** What to call the resource an entry touched: the host's name for it first, as everywhere. */
  labelOfEntry(e: PodEvent): string {
    const path = e.path.replace(/\.acl$/, "");
    const told = e.resource?.label;
    return (
      this.givenLabel(path, e.pod) ??
      (told !== undefined && !isPathLabel(told, path) ? told : this.labelOf(path, e.pod))
    );
  }

  /** The host's own name for a resource (`LensConfig.labels`). */
  private givenLabel(path: string, pod: string): string | undefined {
    const rel = podRelative(path);
    const labels = this.config.labels ?? {};
    const keys = [`${pod}:${rel}`, pod === this.holder ? rel : `*:${rel}`];
    for (const key of keys) if (Object.hasOwn(labels, key)) return labels[key];
    return this.labelPrefixes.find(({ prefix }) => keys.some((key) => key.startsWith(prefix)))
      ?.label;
  }

  /** A resource's label: the host's name for it, else as events described it, else its path. */
  labelOf(path: string, pod: string = this.holder): string {
    const rel = podRelative(path);
    const given = this.givenLabel(rel, pod);
    if (given !== undefined) return given;
    const known = this.labels.get(`${pod} ${rel}`);
    if (known !== undefined) return known;
    if (pod === this.holder && rel.endsWith("/")) {
      const d = this.drawerMap.get(drawerPathOf(rel));
      if (d && d.path === rel) return d.label;
    }
    return labelFromPath(rel);
  }

  node(slug: string): OrgNode | undefined {
    return this.orgMap.get(nodeOf(this.registry, slug));
  }

  /** Short name for a slug, `holderName` for the holder. */
  nameOf(slug: string): string {
    if (nodeOf(this.registry, slug) === this.holder) return this.holderName;
    const record = isOrgSlug(slug) ? this.registry[slug] : undefined;
    // An organisation the Lens has not met yet still goes by its own name.
    return this.node(slug)?.label ?? record?.short ?? humanise(slug);
  }

  /** The app that acts for holders (the holder's own data app, the wallet), for "applied by …". */
  holderAppName(): string | undefined {
    for (const r of Object.values(this.registry)) if (isHolderId(r.actsAs)) return r.organisation;
    return undefined;
  }

  /** Organisations in the order the Lens met them. */
  orgs(): OrgNode[] {
    return [...this.orgMap.values()].sort((a, b) => a.firstSeq - b.firstSeq);
  }

  /** Drawers: configured ones in their order, then others in the order seen. */
  drawers(): Drawer[] {
    return (
      [...this.drawerMap.values()]
        .filter((d) => d.path !== "/" || d.resources.size > 0)
        // With a cabinet laid out by the host, an unlisted drawer shows once something is in it: a
        // request for a path that does not exist must not add an empty drawer.
        .filter((d) => d.resources.size > 0 || this.laidOut.size === 0 || this.laidOut.has(d.path))
        .sort((a, b) => a.firstSeq - b.firstSeq)
    );
  }

  drawer(path: string): Drawer | undefined {
    return this.drawerMap.get(drawerPathOf(path));
  }

  grants(): GrantRecord[] {
    return [...this.grantMap.values()].sort((a, b) => a.grantedSeq - b.grantedSeq);
  }

  grant(org: string): GrantRecord | undefined {
    return this.grantMap.get(nodeOf(this.registry, org));
  }

  /** Drawer paths covered by an organisation's rules in force now. */
  activeDrawers(org: string): Set<string> {
    const out = new Set<string>();
    const g = this.grant(org);
    if (g?.state !== "active") return out;
    for (const r of g.active) for (const d of this.coverage(r)) out.add(d);
    return out;
  }

  /** Grant state of an organisation for one drawer: in force, ended, or never granted. */
  drawerState(org: string, drawerPath: string): GrantState | "never" {
    const g = this.grant(org);
    if (!g?.everCovered.has(drawerPath)) return "never";
    if (g.state === "active") return this.activeDrawers(org).has(drawerPath) ? "active" : "never";
    return g.state;
  }

  /**
   * Grant state of an organisation for one resource: a rule on it (or inherited from a container
   * above it) in force, ended, or never given. A drawer can hold records an organisation was
   * never given: one slot in it is not the whole drawer.
   */
  resourceState(org: string, path: string): GrantState | "never" {
    const g = this.grant(org);
    if (!g) return "never";
    const rel = podRelative(path);
    const covers = (r: AccessRule) => {
      const res = podRelative(r.resource);
      return res === rel || (r.inherited && within(rel, res));
    };
    if (g.active.some(covers)) return "active";
    if (!g.everRules.some(covers)) return "never";
    return g.endedRules.findLast((x) => covers(x.rule))?.state ?? g.state;
  }

  /** Organisations whose rules in force let them read `path` now. */
  whoCanRead(path: string): string[] {
    const rel = podRelative(path);
    const out: string[] = [];
    for (const g of this.grants()) {
      if (g.state !== "active") continue;
      // A resource cut off from an inherited Read has a document of its own: only rules about
      // the resource itself (or inherited from a container at or below its own document) count.
      const cut = (g.cutOff ?? []).find(
        (c) =>
          c.modes.includes("Read") &&
          (podRelative(c.resource) === rel ||
            (c.inherited && within(rel, podRelative(c.resource)))),
      );
      const ok = g.active.some((r) => {
        if (!r.modes.includes("Read")) return false;
        const res = podRelative(r.resource);
        if (res === rel) return true;
        if (!r.inherited || !within(rel, res)) return false;
        return cut === undefined || within(res, podRelative(cut.resource));
      });
      if (ok) out.push(g.org);
    }
    return out;
  }

  /** The handle and copy for a policy IRI, when the host supplied one. */
  grantInfo(iri: string | undefined): GrantInfo | undefined {
    if (iri === undefined) return undefined;
    const table = this.config.grants ?? {};
    // An event may name one rule of a policy (`…/policies/g2#rule-1`): the policy is the grant.
    const policy = iri.split("#")[0] ?? iri;
    const exact = table[iri] ?? table[policy];
    if (exact) return exact;
    for (const [key, info] of Object.entries(table))
      if (iri.endsWith(key) || policy.endsWith(key)) return info;
    return undefined;
  }

  /**
   * The agreement behind a request the holder's vault allowed. An event names the access rule that
   * allowed it, not the agreement the rule came from, so this looks for the one agreement with
   * that organisation, for that record, in force at the time. None, or more than one: undefined.
   */
  grantBehind(rec: Received): GrantInfo | undefined {
    const e = rec.entry;
    if (!isPod(e)) return undefined;
    const named = this.grantInfo(e.grant);
    if (named || e.pod !== this.holder) return named;
    const found = this.agreements(e.actor.org, rec.seq).filter(
      (info) =>
        !this.hadEnded(info, rec.seq) &&
        (info.paths === undefined || info.paths.some((p) => within(podRelative(e.path), p))),
    );
    return found.length === 1 ? found[0] : undefined;
  }

  /** Had the holder recorded the end of this agreement, as last given, before entry `seq`? */
  private hadEnded(info: GrantInfo, seq: number): boolean {
    const key = Object.entries(this.config.grants ?? {}).find(([, each]) => each === info)?.[0];
    const end = key === undefined ? undefined : this.recordedEnd.get(key);
    return end !== undefined && end.seq < seq && end.seq > (this.agreedAt.get(key ?? "") ?? 0);
  }

  /**
   * The agreements with an organisation in force just before entry `seq` (default: after the last
   * one): written since the last time all of its access ended. Those of a grant that is over are
   * the ones it had.
   */
  agreements(org: string, seq = Number.POSITIVE_INFINITY): GrantInfo[] {
    const node = nodeOf(this.registry, org);
    const all = Object.entries(this.config.grants ?? {}).filter(
      ([, info]) => info.to !== undefined && nodeOf(this.registry, info.to) === node,
    );
    const written = all.filter(([key]) => (this.agreedAt.get(key) ?? seq) < seq);
    // Written before this log began: known only when there is no other it could be.
    if (written.length === 0) return all.length === 1 ? all.map(([, info]) => info) : [];
    const last = Math.max(...written.map(([key]) => this.agreedAt.get(key) ?? 0));
    const cut = Math.max(0, ...(this.endsOf.get(node) ?? []).filter((end) => end < last));
    return written.filter(([key]) => (this.agreedAt.get(key) ?? 0) > cut).map(([, info]) => info);
  }

  /** The agreements behind an organisation's row in the Grants view, as its rules stand now. */
  agreementsNow(g: GrantRecord): GrantInfo[] {
    const named = this.grantInfo(g.policy);
    if (named) return [named];
    const all = this.agreements(g.org);
    if (g.state !== "active") return all;
    const reached = (path: string) =>
      g.active.some(
        (r) =>
          podRelative(r.resource) === path ||
          (r.inherited && within(path, podRelative(r.resource))),
      );
    // One that ended while another goes on has lost at least one of its paths.
    return all.filter((info) => info.paths === undefined || info.paths.every(reached));
  }

  /** Is this drawer bookkeeping (access requests, policies), not documents? */
  isRecordDrawer(path: string): boolean {
    return this.recordDrawers.includes(drawerPathOf(path));
  }

  /** The latest entry that is not part of bringing the pods to where a demo starts. */
  latest(): Received | undefined {
    return this.received.findLast((r) => r.step !== PREPARATION_STEP);
  }

  entriesForStep(step: string | undefined): Received[] {
    if (step === undefined) return [];
    return this.received.filter((r) => r.step === step);
  }

  /** The most recent successful same-method, same-path request by the same organisation. */
  previousSuccess(denied: Received): Received | undefined {
    const d = denied.entry;
    if (!isPod(d)) return undefined;
    const path = podRelative(d.path);
    const actor = nodeOf(this.registry, d.actor.org);
    for (let i = denied.seq - 2; i >= 0; i--) {
      const r = this.received[i];
      if (!r || !isPod(r.entry)) continue;
      const e = r.entry;
      if (
        isOk(e.status) &&
        !isDenied(e) &&
        e.method === d.method &&
        e.pod === d.pod &&
        podRelative(e.path) === path &&
        nodeOf(this.registry, e.actor.org) === actor
      ) {
        return r;
      }
    }
    return undefined;
  }

  /**
   * What each organisation did with each record in the holder's pod, by the records' names, from the
   * requests the pod answered. `notOpened` holds the records known to be there that it neither read,
   * wrote nor signed: a record counts as there once anyone has read it or put something in it.
   * Of the bookkeeping (access requests, agreements) only what someone read is told.
   */
  notShared(): PartyView[] {
    const there = new Set<string>();
    const reserved = new Set<string>();
    const parties = new Map(
      this.orgs().map((org) => [
        org.key,
        {
          listed: new Set<string>(),
          org,
          proofs: new Map<string, number>(),
          read: new Set<string>(),
          refused: new Set<string>(),
          signed: new Set<string>(),
          wrote: new Set<string>(),
        },
      ]),
    );
    for (const rec of this.received) {
      const { entry } = rec;
      if (!isPod(entry)) {
        const party = parties.get(nodeOf(this.registry, entry.org));
        if (party && entry.kind === "proof-verified") {
          const learned = entry.learned ?? "a proof, not the record";
          party.proofs.set(learned, (party.proofs.get(learned) ?? 0) + 1);
        }
        continue;
      }
      if (entry.pod !== this.holder || isAclPath(entry.path)) continue;
      const path = podRelative(entry.path);
      const party = parties.get(nodeOf(this.registry, entry.actor.org));
      if (this.isRecordDrawer(path)) {
        if (entry.kind === "read" && isOk(entry.status) && !path.endsWith("/"))
          party?.read.add(path);
        continue;
      }
      if (isDenied(entry)) {
        party?.refused.add(path);
        continue;
      }
      if (!isOk(entry.status)) continue;
      if (path.endsWith("/")) {
        if (entry.kind === "read") party?.listed.add(path);
        continue;
      }
      const issuer = this.orgOfAgent(entry.resource?.credential?.issuer ?? "");
      if (issuer !== undefined) parties.get(issuer)?.signed.add(path);
      if (entry.kind === "read") party?.read.add(path);
      else if (entry.kind === "write" || entry.kind === "delete") party?.wrote.add(path);
      // A place made ready for a record is not one yet, though its owner may have looked there.
      if (entry.kind === "write" && this.isSetUp(rec)) reserved.add(path);
      else if (entry.kind === "write") reserved.delete(path);
      if (entry.kind === "delete") there.delete(path);
      else if ((entry.kind === "read" || entry.kind === "write") && !reserved.has(path))
        there.add(path);
    }
    const names = (paths: Iterable<string>) => this.countNames(paths);
    return [...parties.values()].map(({ listed, org, proofs, read, refused, signed, wrote }) => {
      const mine = new Set([...read, ...wrote, ...signed]);
      const known = new Set(names(mine).map(({ label }) => label));
      return {
        listed: names(listed).map(({ label }) => label),
        // Records of one name cannot be told apart: a few more of them are "others".
        notOpened: names([...there].filter((path) => !mine.has(path))).map(({ label, times }) =>
          known.has(label) ? `${times} other${times === 1 ? "" : "s"} named ${label}` : label,
        ),
        org,
        proofs: [...proofs].map(([label, times]) => timesText({ label, times })),
        read: names(read).map(timesText),
        refused: names(refused).map(({ label }) => label),
        signed: names([...signed].filter((path) => there.has(path) && !wrote.has(path))).map(
          timesText,
        ),
        wrote: names(wrote).map(timesText),
      };
    });
  }

  /** The names of records, each once, with how many records have it. */
  private countNames(paths: Iterable<string>): Array<{ label: string; times: number }> {
    const times = new Map<string, number>();
    for (const path of paths) {
      const label = this.labelOf(path);
      times.set(label, (times.get(label) ?? 0) + 1);
    }
    return [...times].map(([label, n]) => ({ label, times: n }));
  }
}

const timesText = ({ label, times }: { label: string; times: number }) =>
  times === 1 ? label : `${label} (${times})`;
