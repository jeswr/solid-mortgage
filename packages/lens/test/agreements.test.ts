// AUTHORED-BY Claude Opus 5.6
/**
 * Plain names in the Lens: what `LensConfig.labels` can address, and which agreement allowed a
 * request when the event names only the access rule (`…/.acl#rule-1`), as the real host's do.
 */
import type { AccessRule, LensEntry, PodEvent } from "@mortgage/demo-kit/contracts";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { expect, it, describe as suite } from "vitest";
import { dateText, dayText } from "../src/day.js";
import { describe } from "../src/describe.js";
import { examine } from "../src/examiner.js";
import { computeLedger, computeTotals, endFacts } from "../src/ledger.js";
import { LensModel, type Received } from "../src/model.js";
import { humanise } from "../src/paths.js";
import type { LensConfig } from "../src/types.js";
import { REGISTRY, webid } from "./fixtures/registry.js";

const RULE = "https://trail.example/pods/alex/certificates/.acl#rule-1";
let nextId = 1;
function pod(
  actor: PodOwner,
  owner: PodOwner,
  path: string,
  extra: Partial<PodEvent> = {},
): LensEntry {
  const method = extra.method ?? "GET";
  return {
    source: "pod",
    id: nextId++,
    at: "2026-09-01T10:00:00Z",
    actor: { org: actor, webid: webid(actor), viaAgent: false },
    pod: owner,
    path: `/pods/${owner}${path}`,
    method,
    status: 200,
    kind: method === "GET" ? "read" : "write",
    ...extra,
  };
}
const rules = (org: string, ...paths: string[]): AccessRule[] =>
  paths.map((resource) => ({ agent: webid(org), inherited: false, modes: ["Read"], resource }));
const agree = (code: string) => pod("alex", "alex", `/policies/${code}`, { method: "PUT" });
const share = (granted: AccessRule[], revoked: AccessRule[] = []) =>
  pod("alex", "alex", "/certificates/.acl", {
    method: "PUT",
    kind: granted.length > 0 ? "grant" : "revoke",
    acl: { granted, revoked },
  });

const A = "/certificates/first-aid";
const B = "/itinerary/route-plan";
const GRANTS: LensConfig["grants"] = {
  "/policies/a": {
    label: "the permit",
    paths: [A],
    purpose: "permit",
    to: "county",
    until: "June",
  },
  "/policies/b": { label: "the search plan", paths: [B], to: "county" },
};

function lens(entries: LensEntry[], over: Partial<LensConfig> = {}): LensModel {
  const m = new LensModel({ registry: REGISTRY, grants: GRANTS, ...over } as LensConfig);
  for (const e of entries) m.push(e, { replayed: true });
  return m;
}
const last = (m: LensModel) => m.received.at(-1) as Received;
const names = (list: { label: string }[]) => list.map((x) => x.label);

suite("labels", () => {
  const m = lens([], {
    labels: {
      [A]: "First-aid certificate",
      "/requests/*": "A request",
      "/requests/urgent-*": "An urgent request",
      "*:/requests/*": "A message",
      "*:/profile/card": "Public profile",
      "county:/files/17": "Permit file",
    },
  });

  it("name a record in the holder's vault, one organisation's store, or any store", () => {
    expect(m.labelOf(`/pods/alex${A}`, "alex")).toBe("First-aid certificate");
    expect(m.labelOf("/pods/county/files/17", "county")).toBe("Permit file");
    expect(m.labelOf("/pods/payroll/profile/card", "payroll")).toBe("Public profile");
    // A plain path is the holder's: it says nothing about the same path elsewhere.
    expect(m.labelOf(`/pods/county${A}`, "county")).not.toBe("First-aid certificate");
    expect(m.labelOf("/pods/insurer/files/17", "insurer")).not.toBe("Permit file");
  });

  it("match a whole family of names by prefix, the longest first", () => {
    expect(m.labelOf("/pods/alex/requests/1", "alex")).toBe("A request");
    expect(m.labelOf("/pods/alex/requests/urgent-1", "alex")).toBe("An urgent request");
    expect(m.labelOf("/pods/county/requests/1", "county")).toBe("A message");
  });

  it("without a label, a name leaves out the hash that made the path unique", () => {
    expect(humanise("route-plan-8cc588903c0ae65d37abe587")).toBe("Route plan");
  });

  it("win over a name in the event that only repeats the path", () => {
    const named = lens(
      [pod("county", "alex", A, { resource: { drawer: "", label: "first-aid", types: [] } })],
      { labels: { [A]: "First-aid certificate" } },
    );
    expect(describe(named, last(named)).text).toContain("First-aid certificate");
  });
});

suite("the agreement behind a request", () => {
  it("is found from the organisation and the record when the event names a rule", () => {
    const m = lens([
      agree("a"),
      agree("b"),
      share(rules("county", A, B)),
      pod("county", "alex", A, { grant: RULE }),
    ]);
    expect(m.grantBehind(last(m))?.label).toBe("the permit");
    const said = describe(m, last(m)).meta.join(" · ");
    expect(said).toContain("allowed by the permit · permit · June");
    expect(said).not.toContain("rule-1");
  });

  it("is not guessed: a record no agreement covers names none, and no rule's address shows", () => {
    const m = lens([
      agree("a"),
      share(rules("county", A, B)),
      pod("county", "alex", B, { grant: RULE }),
    ]);
    expect(m.grantBehind(last(m))).toBeUndefined();
    expect(JSON.stringify(describe(m, last(m)))).not.toContain("rule-1");
  });

  it("is only one in force at the time", () => {
    const all = rules("county", A);
    const m = lens([
      agree("a"),
      share(all),
      share([], all),
      agree("b"),
      share(rules("county", B)),
      pod("county", "alex", A),
    ]);
    // The permit ended before the search plan began.
    expect(m.grantBehind(last(m))).toBeUndefined();
    expect(names(m.agreements("county"))).toEqual(["the search plan"]);
    const g = m.grant("county");
    expect(g && names(m.agreementsNow(g))).toEqual(["the search plan"]);
  });

  // A later read named no grant: an earlier one for the same record had run out.
  it("is the one still in force when another for the same record has ended", () => {
    const grants: LensConfig["grants"] = {
      "/policies/a": { label: "the permit", paths: [A], to: "county" },
      "/policies/b": { label: "the search plan", paths: [A], to: "county" },
    };
    const read = () => pod("county", "alex", A, { grant: RULE });
    const m = lens([agree("a"), share(rules("county", A)), agree("b"), read()], { grants });
    expect(m.grantBehind(last(m))).toBeUndefined();
    m.push(record("a-expired"));
    m.push(read());
    const later = last(m);
    expect(m.grantBehind(later)?.label).toBe("the search plan");
    expect(examine(m).register.at(-1)?.under).toContain("the search plan");
    // Its own end says nothing about a read made before it.
    m.push(record("b-withdrawn"));
    expect(m.grantBehind(later)?.label).toBe("the search plan");
  });

  it("two agreements with one organisation are both listed while both are in force", () => {
    const m = lens([agree("a"), agree("b"), share(rules("county", A, B))]);
    const g = m.grant("county");
    expect(g && names(m.agreementsNow(g))).toEqual(["the permit", "the search plan"]);
  });
});

suite("counts", () => {
  it("the ending counts organisations' reads and refusals, not the holder's or the rules'", () => {
    const m = lens([
      agree("a"),
      share(rules("county", A)),
      pod("alex", "alex", A),
      pod("county", "alex", A),
      pod("county", "alex", "/certificates/.acl"),
      pod("county", "county", "/files/17"),
      pod("county", "alex", B, { kind: "denied", status: 403 }),
      pod("payroll", "alex", B, { status: 404 }),
    ]);
    expect(endFacts(m)).toEqual({
      opened: 1,
      openedBy: { organisations: 1, people: 0 },
      organisations: 2,
      refused: 1,
    });
  });

  it("a request for a record that is not there makes no ledger row", () => {
    const m = lens([
      pod("county", "alex", A),
      pod("county", "alex", "/itinerary/none", { status: 404 }),
    ]);
    expect(computeLedger(m).rows.map((r) => r.path)).toEqual([A]);
  });

  it("records others touched lead each drawer; a folder only the holder opened makes no row", () => {
    const m = lens([
      pod("alex", "alex", "/certificates/"),
      pod("alex", "alex", "/certificates/another"),
      pod("county", "alex", A),
    ]);
    expect(computeLedger(m).rows.map((r) => r.path)).toEqual([A, "/certificates/another"]);
  });
});

const record = (name: string) => pod("alex", "alex", `/consents/${name}`, { method: "PUT" });
const parts = (paths: Record<string, string[]>, code: string) =>
  rules("county", ...(paths[code] ?? []));
const PATHS = { a: [A], b: [B] };

suite("how each agreement ended", () => {
  it("counts a second withdrawal even when the renewed rules never landed", () => {
    const m = lens([
      agree("a"),
      share(parts(PATHS, "a")),
      share([], parts(PATHS, "a")),
      record("a-withdrawn"),
      agree("a"),
      record("a-given-2"),
      record("a-withdrawn-2"),
    ]);
    expect(computeTotals(m).permissions).toEqual({ active: 0, expired: 0, revoked: 1 });
  });

  // "0 withdrawn" beside an access page that said "Withdrawn": the organisation still had
  // another agreement, and only organisations with nothing left were counted.
  it("counts one the holder withdrew although the organisation keeps another", () => {
    const m = lens([
      agree("a"),
      agree("b"),
      share([...parts(PATHS, "a"), ...parts(PATHS, "b")]),
      share([], parts(PATHS, "a")),
      record("a-withdrawn"),
    ]);
    const t = computeTotals(m);
    expect(t.grants).toEqual({ active: 1, expired: 0, revoked: 0 });
    expect(t.permissions).toEqual({ active: 1, expired: 0, revoked: 1 });
  });

  // An end date the holder's own page applies was counted, and announced, as a withdrawal.
  it("calls one that ran out ended, not withdrawn, whoever took the rules away", () => {
    const m = lens([agree("a"), share(parts(PATHS, "a")), share([], parts(PATHS, "a"))]);
    const removal = last(m);
    expect(describe(m, removal).kind).toBe("revoke");
    m.push(record("a-expired"));
    expect(describe(m, removal).kind).toBe("expire");
    expect(describe(m, removal).text).toBe("Fernhollow's access ended");
    expect(m.grant("county")?.state).toBe("expired");
    expect(computeTotals(m).permissions).toEqual({ active: 0, expired: 1, revoked: 0 });
  });

  it("starts again when the agreement is given again", () => {
    const m = lens([
      agree("a"),
      share(parts(PATHS, "a")),
      share([], parts(PATHS, "a")),
      record("a-withdrawn"),
      agree("a"),
      share(parts(PATHS, "a")),
    ]);
    expect(computeTotals(m).permissions).toEqual({ active: 1, expired: 0, revoked: 0 });
  });
});

suite("an empty place the owner makes for someone else's record", () => {
  const empty = (path: string) =>
    pod("alex", "alex", path, {
      method: "PUT",
      resource: { drawer: "permits", label: "", types: [] },
      status: 201,
    });
  const PERMIT = "/permits/winter";
  const obligation = {
    evidence: [{ kind: "write" as const, path: PERMIT, pod: "alex" as const }],
    id: "tell",
    obligation: "Tell the walker the decision",
    rule: "Trail rules, 9",
  };

  // The walker was credited with the ranger's act: the walker's empty record came first.
  it("evidences nothing, and is not an upload", () => {
    const m = lens([empty("/permits/"), empty(PERMIT)]);
    expect(examine(m, [obligation]).obligations[0]?.met).toBe(false);
    expect(computeTotals(m).uploads).toBe(0);
    expect(describe(m, last(m)).text).toBe("Alex set up Winter");
    m.push(
      pod("county", "alex", PERMIT, {
        method: "PUT",
        resource: { drawer: "permits", label: "", types: ["https://trail.example/ns#Permit"] },
      }),
    );
    const done = examine(m, [obligation]).obligations[0];
    expect(done?.met).toBe(true);
    expect(done?.evidence[0]?.matches.map((r) => r.seq)).toEqual([3]);
    expect(computeTotals(m).documentsDelivered).toBe(1);
  });

  it("is not a picture, which has no types either", () => {
    expect(computeTotals(lens([empty("/permits/map.svg")])).uploads).toBe(1);
  });
});

suite("dates", () => {
  it("takes the date from the supplied calendar even when it skips days", () => {
    const workdays = {
      date: (day: number) => (day === 2 ? "2031-03-03" : "2031-02-28"),
      dayOf: (iso: string) => (iso === "2031-03-03" ? 2 : 1),
      label: (day: number) => `Workday ${day}`,
    };
    expect(dayText(2, workdays)).toBe("Mon, Mar 3, 2031");
  });

  it("are said as dates, not as a count of days", () => {
    const calendar = {
      dayOf: (d: string) => Math.round((Date.parse(d) - Date.parse("2026-09-14")) / 86_400_000) + 1,
      label: (d: number) => `Day ${d}`,
    };
    expect(dayText(80, calendar)).toBe("Wed, Dec 2, 2026");
    // The time of day is the visitor's own clock, so an entry shows its date only.
    expect(dateText("2026-12-02T09:30:00.000Z")).toBe("Wed, Dec 2, 2026");
    // A calendar that does not count plain days keeps its own words.
    expect(dayText(3, { dayOf: () => 1, label: (d) => `Leg ${d}` })).toBe("Leg 3");
  });
});
