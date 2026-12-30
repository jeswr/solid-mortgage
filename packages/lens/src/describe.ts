// AUTHORED-BY Claude Opus 5.5
/**
 * Plain-English sentences for Lens entries. Each sentence states only what the entry carries
 * (request, status, ACL rules actually written, the note's own text) plus facts the model
 * derived from earlier entries (a withdrawn grant). Nothing is guessed.
 */
import type { AccessMode, AccessRule } from "@mortgage/demo-kit/contracts";
import { isHolderId } from "@mortgage/demo-kit/registry";
import {
  type GrantRecord,
  isDenied,
  isOk,
  isPod,
  type LensModel,
  type PodEntry,
  type Received,
} from "./model.js";
import { isAclPath, localName, nodeOf, ownerOfWebid, PUBLIC_AGENTS, podRelative } from "./paths.js";

export type EntryKind =
  | "read"
  | "write"
  | "credential"
  | "delete"
  | "grant"
  | "revoke"
  | "expire"
  | "denied"
  | "verified"
  | "proof"
  | "org-to-org"
  | "no-solid"
  | "clock"
  | "notified"
  | "grant-used"
  | "other";

/** A sentence with emphasised spans, its plain form, and secondary facts. */
export interface Sentence {
  kind: EntryKind;
  /** "Pod saw" or "App said". */
  source: "pod" | "app";
  parts: Array<string | { b: string }>;
  text: string;
  meta: string[];
}

const VERB: Record<AccessMode, string> = {
  Read: "read",
  Append: "add to",
  Write: "change",
  Control: "manage sharing of",
};
const MODE_ORDER: AccessMode[] = ["Read", "Append", "Write", "Control"];

function sentence(
  kind: EntryKind,
  source: "pod" | "app",
  parts: Sentence["parts"],
  meta: string[] = [],
): Sentence {
  const text = parts.map((p) => (typeof p === "string" ? p : p.b)).join("");
  return { kind, source, parts, text, meta };
}

export function listWords(items: string[]): string {
  const unique = [...new Set(items)];
  if (unique.length <= 1) return unique[0] ?? "";
  return `${unique.slice(0, -1).join(", ")} and ${unique[unique.length - 1]}`;
}

/** "Fernhollow may read Profile and Certificates; add to Permits". */
export function describeRules(
  model: LensModel,
  org: string,
  rules: AccessRule[],
  pod: string = model.holder,
): string {
  const byMode = new Map<AccessMode, string[]>();
  for (const r of rules) {
    const what = ruleTarget(model, r, pod);
    for (const m of r.modes) {
      const list = byMode.get(m) ?? [];
      list.push(what);
      byMode.set(m, list);
    }
  }
  const clauses = MODE_ORDER.filter((m) => byMode.has(m)).map(
    (m) => `${VERB[m]} ${listWords(byMode.get(m) ?? [])}`,
  );
  return `${model.nameOf(org)} may ${clauses.join("; ")}`;
}

/** What a rule is about: a drawer's label for a container, a resource label otherwise. */
export function ruleTarget(model: LensModel, r: AccessRule, pod: string = model.holder): string {
  const rel = podRelative(r.resource);
  if (rel === "/") return "everything in the data vault";
  return model.labelOf(rel, pod);
}

function grantMeta(model: LensModel, rec: Received): string[] {
  const iri = isPod(rec.entry) ? rec.entry.grant : undefined;
  const info = model.grantBehind(rec);
  // An access rule ("….acl#rule-1") is no name for anything: the Raw tab has it.
  if (!info)
    return iri === undefined || isAclPath(iri) ? [] : [`allowed by policy ${localName(iri)}`];
  return [`allowed by ${info.label}`, info.purpose, info.until].filter(
    (x): x is string => x !== undefined && x !== "",
  );
}

/** An answer in words; the number is in the Raw tab. */
export function statusText(status: number): string {
  const names: Record<number, string> = {
    200: "OK",
    201: "created",
    204: "done",
    205: "done",
    401: "not signed in",
    403: "refused",
    404: "not found",
    409: "conflict",
    412: "changed meanwhile",
    503: "data vault restarting",
  };
  return names[status] ?? `answered ${status}`;
}

function ago(seconds: number): string {
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"} ago`;
  const m = Math.round(seconds / 60);
  return `${m} minute${m === 1 ? "" : "s"} ago`;
}

/** Why a refused request was refused, from the grant history the model folded. */
export function refusalReason(model: LensModel, rec: Received): string {
  const e = rec.entry;
  if (!isPod(e)) return "";
  const g: GrantRecord | undefined = model.grant(e.actor.org);
  if (!g || g.grantedSeq > rec.seq) return "no grant covers it";
  if (g.endedSeq === undefined || g.endedSeq > rec.seq) return "no rule in force covers it";
  const ended = model.received[g.endedSeq - 1];
  const verb = g.state === "expired" ? "access ended" : "grant withdrawn";
  if (ended && !ended.replayed && !rec.replayed) {
    return `${verb} ${ago(Math.max(0, Math.round((rec.receivedAt - ended.receivedAt) / 1000)))}`;
  }
  return verb;
}

export function describe(model: LensModel, rec: Received): Sentence {
  const e = rec.entry;
  if (!isPod(e)) {
    const who = model.nameOf(model.speaker(e));
    switch (e.kind) {
      case "verified":
        return sentence(
          "verified",
          "app",
          [e.text],
          [`checked by ${who}`, "not a data vault request"],
        );
      case "proof-verified":
        return sentence(
          "proof",
          "app",
          [e.text],
          [`checked by ${who}`, e.learned ?? "a proof, not the record"],
        );
      case "org-to-org": {
        const peer = model.peerOf(e);
        const meta = ["not through the data vault"];
        if (peer !== undefined) meta.unshift(`${who} to ${model.nameOf(peer)}`);
        return sentence("org-to-org", "app", [e.text], meta);
      }
      case "no-solid":
        return sentence("no-solid", "app", [e.text], ["no Solid in this step"]);
      case "clock":
        return sentence("clock", "app", [e.text], [`reported by ${who}`]);
      case "notified": {
        const [, url, activity] = e.refs ?? [];
        const what = url === undefined ? "a resource it watches" : resourceLabel(model, url);
        const verb = activity?.endsWith("#Create")
          ? " was created"
          : activity?.endsWith("#Delete")
            ? " was deleted"
            : " changed";
        return sentence(
          "notified",
          "app",
          [{ b: who }, " was told that ", { b: what }, verb],
          [NOTIFIED_LABEL, "the notice carries no data"],
        );
      }
      case "grant-used": {
        const [url, agent] = e.refs ?? [];
        const org = agent === undefined ? undefined : model.orgOfAgent(agent);
        const user = org === undefined ? "An organization" : model.nameOf(org);
        const what = url === undefined ? "a resource" : resourceLabel(model, url);
        return sentence(
          "grant-used",
          "app",
          [{ b: user }, " used its one-time grant to read ", { b: what }],
          [oneTimeLabel(model)],
        );
      }
    }
  }

  const actor = model.nameOf(e.actor.org);
  const actorNode = nodeOf(model.registry, e.actor.org);
  const onHolder = e.pod === model.holder;
  const owner = model.nameOf(e.pod);
  const label = model.labelOf(e.path, e.pod);
  const drawer = onHolder && !isAclPath(e.path) ? model.drawer(e.path)?.label : undefined;
  const where = onHolder
    ? drawer
    : actorNode === nodeOf(model.registry, e.pod)
      ? "its own store"
      : `${possessive(owner)} store`;
  const via = e.actor.viaAgent ? ["by its back-office agent"] : [];

  if (isDenied(e)) {
    const verb =
      e.method === "GET" || e.method === "HEAD"
        ? "read"
        : e.method === "DELETE"
          ? "delete"
          : "write to";
    return sentence(
      "denied",
      "pod",
      [{ b: actor }, ` tried to ${verb} `, { b: label }, " · refused"],
      [where, refusalReason(model, rec), ...via].filter((x): x is string => !!x),
    );
  }

  if (
    e.acl &&
    (e.kind === "grant" || e.kind === "revoke" || e.acl.granted.length + e.acl.revoked.length > 0)
  ) {
    return describeAcl(model, rec);
  }

  const status = isOk(e.status) ? [] : [statusText(e.status)];
  switch (e.kind) {
    case "read": {
      // The headline and live announcement omit metadata. A lookup for a record
      // that does not exist yet must not sound like a successful read.
      if (!isOk(e.status)) {
        return sentence(
          "read",
          "pod",
          [{ b: actor }, " looked for ", { b: label }, ` · ${statusText(e.status)}`],
          [where, ...via].filter((x): x is string => !!x),
        );
      }
      if (e.method === "HEAD") {
        return sentence(
          "read",
          "pod",
          [{ b: actor }, " checked for ", { b: label }, " · found"],
          [where, ...grantMeta(model, rec), ...via].filter((x): x is string => !!x),
        );
      }
      if (actorNode === model.holder) {
        return sentence(
          "read",
          "pod",
          [{ b: actor }, " opened ", { b: label }],
          [where].filter((x): x is string => !!x),
        );
      }
      const own = !onHolder && actorNode === nodeOf(model.registry, e.pod);
      const parts: Sentence["parts"] = own
        ? [{ b: actor }, " read its own record ", { b: label }]
        : [{ b: actor }, " read ", { b: label }];
      return sentence(
        "read",
        "pod",
        parts,
        [own ? undefined : where, ...grantMeta(model, rec), ...via].filter((x): x is string => !!x),
      );
    }
    case "write": {
      const cred = e.resource?.credential;
      if (cred && onHolder) {
        const issuerOrg = model.orgOfAgent(cred.issuer);
        const meta = [
          drawer,
          `issued by ${issuerOrg ? model.nameOf(issuerOrg) : cred.issuer}`,
          `valid from ${cred.validFrom.slice(0, 10)}`,
          cred.asOf ? `as of ${cred.asOf.slice(0, 10)}` : undefined,
          ...grantMeta(model, rec),
          ...status,
        ].filter((x): x is string => !!x);
        return sentence(
          "credential",
          "pod",
          [{ b: actor }, " delivered a signed credential: ", { b: label }],
          meta,
        );
      }
      // Only the holder's places are known to be empty: an organisation's own file may have a body
      // that the log does not describe.
      if (model.isSetUp(rec) && (onHolder || e.path.endsWith("/"))) {
        return sentence(
          "write",
          "pod",
          [{ b: actor }, " set up ", { b: label }],
          [where, "empty, ready to be filled", ...status, ...via].filter((x): x is string => !!x),
        );
      }
      const inbox = /\/inbox\//.test(podRelative(e.path));
      const parts: Sentence["parts"] = inbox
        ? [
            { b: actor },
            " sent ",
            { b: label },
            ` to ${owner === actor ? "its own" : possessive(owner)} inbox`,
          ]
        : [{ b: actor }, " wrote ", { b: label }, where ? ` to ${where}` : ""];
      return sentence("write", "pod", parts, [...grantMeta(model, rec), ...status, ...via]);
    }
    case "delete":
      return sentence(
        "delete",
        "pod",
        [{ b: actor }, " deleted ", { b: label }],
        [where, ...grantMeta(model, rec), ...status, ...via].filter((x): x is string => !!x),
      );
    default:
      return sentence(
        "other",
        "pod",
        [{ b: actor }, ` sent ${e.method} `, { b: label }],
        [statusText(e.status)],
      );
  }
}

/** The resource an ACL document is about, by its label. */
function aclSubject(model: LensModel, e: PodEntry): string {
  return model.labelOf(e.path.replace(/\.acl$/, ""), e.pod);
}

/**
 * True when every organisation this change took rules from keeps others in the same document
 * (a mode removed, or an origin-limited rule removed beside an unlimited one): a narrowing, never
 * said as a withdrawal or the end of sharing.
 */
function narrowedOnly(
  model: LensModel,
  rec: Received,
  revoked: Map<string, AccessRule[]>,
): boolean {
  const narrowed = model.narrowed(rec.seq);
  return [...revoked.keys()].every((org) => narrowed.has(org));
}

function describeAcl(model: LensModel, rec: Received): Sentence {
  const e = rec.entry;
  if (!isPod(e) || !e.acl) throw new Error("not an ACL event");
  const actor = model.nameOf(e.actor.org);
  const granted = groupByOrg(model, e.acl.granted);
  const revoked = groupByOrg(model, e.acl.revoked);
  if (e.pod !== model.holder && !isHolderId(e.pod))
    return describeShare(model, rec, granted, revoked);
  const publicRules = e.acl.granted.filter((r) => PUBLIC_AGENTS.has(r.agent));
  const meta: string[] = [];
  for (const [org, rules] of granted) meta.push(describeRules(model, org, rules));
  for (const r of publicRules)
    meta.push(`anyone may ${r.modes.map((m) => VERB[m]).join(" and ")} ${ruleTarget(model, r)}`);
  for (const [org, rules] of revoked) meta.push(`Removed: ${describeRules(model, org, rules)}`);
  meta.push(...grantMeta(model, rec));

  if (granted.size > 0) {
    const names = listWords([...granted.keys()].map((o) => model.nameOf(o)));
    return sentence("grant", "pod", [{ b: actor }, " gave ", { b: names }, " access"], meta);
  }
  if (revoked.size > 0 && narrowedOnly(model, rec, revoked)) {
    const names = listWords([...revoked.keys()].map((o) => possessive(model.nameOf(o))));
    return sentence(
      "grant",
      "pod",
      [{ b: actor }, " narrowed ", { b: names }, " access to ", { b: aclSubject(model, e) }],
      meta,
    );
  }
  if (revoked.size > 0) {
    const names = listWords([...revoked.keys()].map((o) => possessive(model.nameOf(o))));
    if (e.actor.viaAgent && model.closedOneTime(rec.seq) !== undefined) {
      return sentence(
        "expire",
        "pod",
        [{ b: names }, " one-time access closed"],
        [oneTimeLabel(model), ...meta],
      );
    }
    if (e.actor.viaAgent) {
      const app = model.holderAppName();
      return sentence(
        "expire",
        "pod",
        [{ b: names }, " access ended"],
        [app ? `${app} ended access automatically` : "Access ended automatically", ...meta],
      );
    }
    if (model.endedAsAgreed(rec.seq)) {
      return sentence(
        "expire",
        "pod",
        [{ b: names }, " access ended"],
        ["as the permission said it would", ...meta],
      );
    }
    return sentence("revoke", "pod", [{ b: actor }, " withdrew ", { b: names }, " access"], meta);
  }
  return sentence(
    "grant",
    "pod",
    [{ b: actor }, " changed the access rules for ", { b: aclSubject(model, e) }],
    meta,
  );
}

/**
 * An organisation sharing a file in its own pod with another organisation. It is said as such,
 * never as a grant of the holder's: the holder's grants are only the rules on the holder's pod.
 */
function describeShare(
  model: LensModel,
  rec: Received,
  granted: Map<string, AccessRule[]>,
  revoked: Map<string, AccessRule[]>,
): Sentence {
  const e = rec.entry;
  if (!isPod(e)) throw new Error("not a pod event");
  const actor = model.nameOf(e.actor.org);
  const owner = model.nameOf(e.pod);
  const what = model.labelOfEntry(e);
  const vault = `in ${actor === owner ? "its own" : possessive(owner)} data vault`;
  const notGrant = `not one of ${possessive(model.holderName)} grants`;
  // An organisation making one of its own files readable by the holder (a pre-qualification
  // challenge): a share with the holder, still not one of the holder's grants.
  const toHolder = (e.acl?.granted ?? []).some(
    (rule) => ownerOfWebid(model.registry, rule.agent) === model.holder,
  );
  if (granted.size === 0 && revoked.size === 0 && toHolder) {
    return sentence(
      "grant",
      "pod",
      [{ b: actor }, " shared ", { b: what }, " with ", { b: model.holderName }],
      [vault, `readable by ${model.holderName}`, notGrant],
    );
  }
  const meta = [`${vault}, between organizations`, notGrant];
  for (const [org, rules] of granted) meta.push(describeRules(model, org, rules, e.pod));
  for (const [org, rules] of revoked)
    meta.push(`Removed: ${describeRules(model, org, rules, e.pod)}`);
  if (granted.size > 0) {
    const names = listWords([...granted.keys()].map((o) => model.nameOf(o)));
    return sentence(
      "grant",
      "pod",
      [{ b: actor }, " shared ", { b: what }, " with ", { b: names }],
      meta,
    );
  }
  if (revoked.size > 0 && narrowedOnly(model, rec, revoked)) {
    const names = listWords([...revoked.keys()].map((o) => model.nameOf(o)));
    return sentence(
      "grant",
      "pod",
      [{ b: actor }, " narrowed what ", { b: names }, " may do with ", { b: what }],
      meta,
    );
  }
  if (revoked.size > 0) {
    const names = listWords([...revoked.keys()].map((o) => model.nameOf(o)));
    return sentence(
      "revoke",
      "pod",
      [{ b: actor }, " stopped sharing ", { b: what }, " with ", { b: names }],
      meta,
    );
  }
  return sentence(
    "grant",
    "pod",
    [{ b: actor }, " changed the access rules for ", { b: what }],
    meta,
  );
}

/** Where every count comes from: the same words wherever the Lens counts something. */
export const COUNTED_FROM =
  "Counted from the log this demo keeps of every request to the data vault.";

/** How the Lens labels a change notice: the runtime sends it, not the pod server. */
export const NOTIFIED_LABEL =
  "notified by the demo runtime; the Solid Notifications Protocol in production";

/** "one-time grant, closed by Alex's wallet". */
export function oneTimeLabel(model: LensModel): string {
  return `one-time grant, closed by ${possessive(model.holderName)} wallet`;
}

/** A resource URL's label as events described it, in the pod the URL names. */
function resourceLabel(model: LensModel, url: string): string {
  const pod = /\/pods\/([^/]+)\//.exec(url)?.[1] ?? model.holder;
  return model.labelOf(podRelative(url), pod);
}

export function possessive(name: string): string {
  return name.endsWith("s") ? `${name}'` : `${name}'s`;
}

function groupByOrg(model: LensModel, rules: AccessRule[]): Map<string, AccessRule[]> {
  const out = new Map<string, AccessRule[]>();
  for (const r of rules) {
    const org = model.orgOfAgent(r.agent);
    if (org === undefined) continue;
    const list = out.get(org) ?? [];
    list.push(r);
    out.set(org, list);
  }
  return out;
}

/** The pinned caveat under a refusal that follows a withdrawal. */
export function revokeCaveat(model: LensModel, org: string): string {
  const template =
    model.config.revokeCaveats?.[org] ??
    model.config.revokeCaveat ??
    "{org} still holds the copies it was given and any records it must keep. What has ended is its access to {holder}'s data vault.";
  return template.replaceAll("{org}", model.nameOf(org)).replaceAll("{holder}", model.holderName);
}
