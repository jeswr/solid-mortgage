// AUTHORED-BY Claude Opus 5.5
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  checkIri,
  extractIris,
  isTransient,
  RECORD_MAX_AGE_DAYS,
  recordFallback,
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
    for (const verified of [undefined, "not-a-date", "2027-01-01"]) {
      const r = { iris: { [IRI]: { verified } } };
      expect(recordFallback(IRI, { ok: false, status: 503 }, r, NOW)).toBeNull();
    }
  });
});

describe("tools/iri-verified.json", () => {
  it("records only dated IRIs the RDF data actually uses", () => {
    const committed = JSON.parse(
      readFileSync(new URL("../tools/iri-verified.json", import.meta.url), "utf8"),
    );
    for (const [iri, entry] of Object.entries(committed.iris)) {
      expect(entry.verified, iri).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(extractIris(`<${iri}>`).has(iri), iri).toBe(true);
    }
  });
});
