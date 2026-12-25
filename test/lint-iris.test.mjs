// AUTHORED-BY Claude Opus 5.5
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  checkIri,
  extractIris,
  fallbackBaseRef,
  isTransient,
  loadFallbackRecord,
  outwardLinks,
  parseRecordDate,
  RECORD_MAX_AGE_DAYS,
  recordFallback,
  trackedIris,
  withPrefixedTerms,
} from "../tools/lint-iris.mjs";

const IRI = "https://www.omg.org/spec/Commons/Identifiers/";
const NOW = Date.parse("2026-12-10T12:00:00Z");
const record = { iris: { [IRI]: { verified: "2026-11-27" } } };

function fakeFetch(answers) {
  const calls = [];
  const fetchImpl = async (_iri, init) => {
    calls.push(init.method);
    const next = answers.shift();
    if (next instanceof Error) throw next;
    return { ok: next >= 200 && next < 300, status: next };
  };
  return { calls, fetchImpl };
}

const noSleep = async () => {};

describe("extractIris", () => {
  it("checks the mort: namespace but not the unserved mshape: document", () => {
    const iris = extractIris(
      [
        "@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#> .",
        "@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#> .",
        "<http://localhost/x> a mort:LoanApplication .",
      ].join("\n"),
    );
    expect([...iris]).toEqual(["https://solid-mortgage-vocab.vercel.app/mort"]);
  });

  it("leaves the release's own documents to the vocab site's tests, and nothing like them", () => {
    const vocab = "https://solid-mortgage-vocab.vercel.app/mort";
    const { version } = JSON.parse(
      readFileSync(new URL("../vocab/concord.json", import.meta.url), "utf8"),
    );
    const iris = extractIris(
      `<${vocab}/${version}> <${vocab}/0.0.1> <${vocab}/shapes> <${vocab}/shapes/x> <${vocab}/latest> .`,
    );
    expect([...iris]).toEqual([`${vocab}/0.0.1`, `${vocab}/shapes/x`, `${vocab}/latest`]);
  });

  it("checks each page a release links or maps its codes to", () => {
    const text = `@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
      <https://a.org/x> skos:closeMatch <https://a.org/y> ; skos:inScheme <https://a.org/z> .`;
    expect(outwardLinks(text)).toBe("<https://a.org/y>");
  });

  it("recognises an anyURI value quoted in Concord's description and still checks actual links", () => {
    const system = "http://www.nlm.nih.gov/research/umls/rxnorm";
    const text = `sh:description "The coding system’s primitive value must be “${system}”. See https://a.org/doc"@en ;
      sh:in ( "${system}"^^xsd:anyURI ) .`;
    expect([...extractIris(text)]).toEqual(["https://a.org/doc"]);
    expect([...extractIris(`${text}\n<${system}> a owl:Class .`)]).toEqual([
      "https://a.org/doc",
      system,
    ]);
  });

  it("checks a release's spelled-out term by its namespace only if a file declares that", () => {
    const text = withPrefixedTerms(
      "<https://a.org/ns/term> <https://b.org/ns/term>",
      new Set(["https://a.org/ns/"]),
    );
    expect(text).toBe("<https://a.org/ns/> <https://b.org/ns/term>");
  });

  it("checks the VC 2.0 context for status-list terms, which have no namespace document", () => {
    const iris = extractIris(
      "@prefix status: <https://www.w3.org/ns/credentials/status#> .\n_:e a status:BitstringStatusListEntry .",
    );
    expect([...iris]).toEqual(["https://www.w3.org/ns/credentials/v2"]);
  });
});

describe("isTransient", () => {
  it("treats no answer, refusals, rate limits and server errors as transient", () => {
    for (const status of ["ECONNREFUSED", "TimeoutError", "unreachable", 403, 408, 429, 500, 503]) {
      expect(isTransient(status)).toBe(true);
    }
  });
  it("treats 404, 410 and other client errors as definitive", () => {
    for (const status of [400, 401, 404, 406, 410]) expect(isTransient(status)).toBe(false);
  });
});

describe("checkIri", () => {
  it("retries a transient failure with backoff and passes when the host recovers", async () => {
    const delays = [];
    const { calls, fetchImpl } = fakeFetch([503, 503, 200]);
    const result = await checkIri(IRI, {
      fetchImpl,
      delays: [1, 2],
      sleep: async (ms) => delays.push(ms),
    });
    expect(result).toEqual({ ok: true, status: 200 });
    expect(calls).toEqual(["HEAD", "GET", "HEAD"]);
    expect(delays).toEqual([1]);
  });
  it("does not retry a definitive 404", async () => {
    const { calls, fetchImpl } = fakeFetch([404, 404]);
    const result = await checkIri(IRI, { fetchImpl, delays: [1, 2], sleep: noSleep });
    expect(result).toEqual({ ok: false, status: 404 });
    expect(calls).toHaveLength(2);
  });
  it("lets a definitive HEAD status win over a later GET network error", async () => {
    const error = Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNRESET" } });
    const { calls, fetchImpl } = fakeFetch([404, error]);
    const result = await checkIri(IRI, { fetchImpl, delays: [1, 2], sleep: noSleep });
    expect(result).toEqual({ ok: false, status: 404 });
    expect(calls).toHaveLength(2);
    expect(recordFallback(IRI, result, record, NOW)).toBeNull();
  });
  it("reports the network error code after exhausting retries", async () => {
    const error = Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } });
    const { calls, fetchImpl } = fakeFetch(Array.from({ length: 6 }, () => error));
    const result = await checkIri(IRI, { fetchImpl, delays: [1, 2], sleep: noSleep });
    expect(result).toEqual({ ok: false, status: "ENOTFOUND" });
    expect(calls).toHaveLength(6);
  });
});

describe("recordFallback", () => {
  it("passes a recorded IRI whose host is unreachable", () => {
    expect(recordFallback(IRI, { ok: false, status: "ECONNRESET" }, record, NOW)).toBe(
      "2026-11-27",
    );
    expect(recordFallback(IRI, { ok: false, status: 403 }, record, NOW)).toBe("2026-11-27");
  });
  it("never passes an IRI that is not in the record", () => {
    const other = "https://www.omg.org/spec/Commons/Changed/";
    expect(recordFallback(other, { ok: false, status: "ECONNRESET" }, record, NOW)).toBeNull();
  });
  it("never passes a definitive failure, even for a recorded IRI", () => {
    expect(recordFallback(IRI, { ok: false, status: 404 }, record, NOW)).toBeNull();
    expect(recordFallback(IRI, { ok: false, status: 410 }, record, NOW)).toBeNull();
  });
  it("expires record entries after the maximum age", () => {
    const later = Date.parse("2026-11-27T00:00:00Z") + (RECORD_MAX_AGE_DAYS + 1) * 86_400_000;
    expect(recordFallback(IRI, { ok: false, status: 503 }, record, later)).toBeNull();
  });
  it("rejects missing, unparsable or future dates", () => {
    for (const verified of [undefined, "not-a-date", "2027-01-01", "2026-02-30", "2026-11-7"]) {
      const r = { iris: { [IRI]: { verified } } };
      expect(recordFallback(IRI, { ok: false, status: 503 }, r, NOW)).toBeNull();
    }
  });
});

describe("parseRecordDate", () => {
  it("accepts real calendar dates only", () => {
    expect(parseRecordDate("2026-11-27")).toBe(Date.parse("2026-11-27T00:00:00Z"));
    expect(parseRecordDate("2028-02-29")).toBe(Date.parse("2028-02-29T00:00:00Z"));
    for (const bad of [
      "2026-02-30",
      "2026-02-29",
      "2026-13-01",
      "2026-00-10",
      "26-11-27",
      20261127,
    ]) {
      expect(parseRecordDate(bad), String(bad)).toBeNull();
    }
  });
});

describe("base-branch record", () => {
  const BRANCH_ONLY = "https://unresolvable.minted.example.org/ns/";
  const baseRecord = { iris: { [IRI]: { verified: "2026-11-27" } } };
  const branchRecord = {
    iris: { ...baseRecord.iris, [BRANCH_ONLY]: { verified: "2026-12-09" } },
  };
  // A fake git: `show <ref>:tools/iri-verified.json` answers from the given refs.
  function fakeGit(refs, branch = "feature") {
    const calls = [];
    const git = (args) => {
      calls.push(args.join(" "));
      if (args[0] === "branch") return `${branch}\n`;
      const [ref] = args[1].split(":");
      if (!(ref in refs)) throw new Error(`fatal: invalid object name ${ref}`);
      return JSON.stringify(refs[ref]);
    };
    return { calls, git };
  }

  it("chooses origin/main, the PR base, an override, or main itself", () => {
    const { git } = fakeGit({});
    expect(fallbackBaseRef({}, git)).toBe("origin/main");
    expect(fallbackBaseRef({ GITHUB_BASE_REF: "release" }, git)).toBe("origin/release");
    expect(fallbackBaseRef({ LINT_IRIS_BASE: "abc123", GITHUB_BASE_REF: "main" }, git)).toBe(
      "abc123",
    );
    expect(fallbackBaseRef({ GITHUB_REF: "refs/heads/main" }, git)).toBeNull();
    expect(fallbackBaseRef({ GITHUB_REF: "refs/heads/feature" }, git)).toBe("origin/main");
    expect(fallbackBaseRef({}, fakeGit({}, "main").git)).toBeNull();
  });

  it("does not let an entry added only on the branch pass on the fallback", async () => {
    const { calls, git } = fakeGit({ "origin/main": baseRecord, HEAD: branchRecord });
    const loaded = await loadFallbackRecord({}, git);
    expect(calls).toContain("show origin/main:tools/iri-verified.json");
    const unreachable = { ok: false, status: "ENOTFOUND" };
    expect(recordFallback(BRANCH_ONLY, unreachable, loaded, NOW)).toBeNull();
    expect(recordFallback(IRI, unreachable, loaded, NOW)).toBe("2026-11-27");
  });

  it("uses the committed record on main", async () => {
    const { git } = fakeGit({ HEAD: branchRecord });
    const loaded = await loadFallbackRecord({ GITHUB_REF: "refs/heads/main" }, git);
    expect(recordFallback(BRANCH_ONLY, { ok: false, status: 503 }, loaded, NOW)).toBe("2026-12-09");
  });

  it("fails closed when the base record cannot be read", async () => {
    const { git } = fakeGit({ HEAD: branchRecord });
    const loaded = await loadFallbackRecord({}, git);
    expect(loaded).toEqual({ iris: {} });
    expect(recordFallback(IRI, { ok: false, status: 503 }, loaded, NOW)).toBeNull();
  });
});

describe("tools/iri-verified.json", () => {
  it("records, with a real date, only IRIs the tracked RDF data uses", async () => {
    const committed = JSON.parse(
      readFileSync(new URL("../tools/iri-verified.json", import.meta.url), "utf8"),
    );
    for (const [iri, entry] of Object.entries(committed.iris)) {
      expect(parseRecordDate(entry.verified), iri).not.toBeNull();
    }
    const used = await trackedIris();
    for (const iri of Object.keys(committed.iris)) expect(used.has(iri), iri).toBe(true);
  });
});
