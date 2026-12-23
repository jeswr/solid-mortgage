// AUTHORED-BY Claude Opus 5.6
/**
 * Plain names in the Lens: what `LensConfig.labels` can address, and which agreement allowed a
 * request when the event names only the access rule (`…/.acl#rule-1`), as the real host's do.
 */
import type { AccessRule, LensEntry, PodEvent } from "@mortgage/demo-kit/contracts";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { expect, it, describe as suite } from "vitest";
import { describe } from "../src/describe.js";
import { computeLedger, endFacts } from "../src/ledger.js";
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
    expect(endFacts(m)).toEqual({ organisations: 2, reads: 1, refused: 1 });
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
