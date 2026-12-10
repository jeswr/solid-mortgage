#!/usr/bin/env node
/**
 * HEAD-check every HTTP(S) IRI in Git-tracked RDF data for dereferenceability.
 * Successful results are cached on disk for seven days; HEAD failures retry with GET, and a
 * transient failure (network error, timeout, 403/408/425/429, 5xx) is retried with backoff.
 *
 * When a host stays unreachable after the retries, the committed record
 * `tools/iri-verified.json` decides: an IRI recorded there as verified live within the last
 * RECORD_MAX_AGE_DAYS passes with a warning naming the date. An IRI that is not in the record
 * (new or changed), whose record is older, or that gets a definitive answer (404, 410, any
 * other 4xx) still fails. `--record` rewrites the record from a run in which every IRI was
 * verified live.
 */
// AUTHORED-BY Claude Opus 5.5 (record fallback, retry with backoff)
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE_FILE = path.join(ROOT, ".cache", "iri-lint.json");
const RECORD_FILE = path.join(ROOT, "tools", "iri-verified.json");
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const RECORD_MAX_AGE_DAYS = 120;
const DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_DELAYS_MS = [2_000, 6_000];
const RDF_EXTENSIONS = new Set([
  ".jsonld",
  ".nq",
  ".nt",
  ".owl",
  ".rdf",
  ".shaclc",
  ".trig",
  ".ttl",
]);
const SKIP_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
// TEMPORARY (sm-18): the mort vocab namespace host is exempt until the
// solid-mortgage-vocab Vercel project is live - it must be the FIRST deploy of
// the sm-37 wiring, after which this exemption is removed so lint:iris covers
// mort: IRIs like any other namespace (decision 0010).
const TEMPORARILY_UNDEPLOYED_HOSTS = new Set(["solid-mortgage-vocab.vercel.app"]);

function trackedRdfFiles() {
  const output = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" });
  return output
    .split("\0")
    .filter(Boolean)
    .filter((file) => RDF_EXTENSIONS.has(path.extname(file).toLowerCase()))
    .map((file) => path.join(ROOT, file));
}

function shouldSkip(iri) {
  const { hostname } = new URL(iri);
  return (
    SKIP_HOSTS.has(hostname) ||
    TEMPORARILY_UNDEPLOYED_HOSTS.has(hostname) ||
    hostname.endsWith(".localhost") ||
    hostname === "example.com" ||
    hostname.endsWith(".example") ||
    hostname.endsWith(".invalid") ||
    hostname.endsWith(".test")
  );
}

// A literal typed xsd:anyURI is a value, not an IRI the data uses as a term. FHIR's
// coding system identifiers (http://loinc.org, http://snomed.info/sct) are canonical
// identifiers that are not required to dereference, so they are not checked.
const ANYURI_LITERAL =
  /"(?:[^"\\\n]|\\.)*"\^\^(?:xsd:anyURI|<http:\/\/www\.w3\.org\/2001\/XMLSchema#anyURI>)/g;

export function extractIris(source) {
  const iris = new Set();
  const text = source.replace(ANYURI_LITERAL, '""');
  for (const match of text.matchAll(/https?:\/\/[^\s"'<>)\]}\\,;`]+/g)) {
    const iri = match[0].replace(/[.>;,)`]+$/, "").split("#")[0];
    if (!shouldSkip(iri)) iris.add(iri);
  }
  return iris;
}

/**
 * Whether a failed check says nothing about the IRI itself: no HTTP answer at all, a timeout,
 * a host refusing the client (403, common for CI address ranges), rate limiting or a server
 * error. 404, 410 and other 4xx answers are definitive.
 */
export function isTransient(status) {
  if (typeof status !== "number") return true;
  return status === 403 || status === 408 || status === 425 || status === 429 || status >= 500;
}

async function attempt(iri, fetchImpl) {
  let last = "unreachable";
  for (const method of ["HEAD", "GET"]) {
    try {
      const response = await fetchImpl(iri, {
        method,
        redirect: "follow",
        headers: {
          accept:
            "text/turtle, application/ld+json, application/rdf+xml, text/html;q=0.5, */*;q=0.1",
        },
        signal: AbortSignal.timeout(15_000),
      });
      if (response.ok) return { ok: true, status: response.status };
      last = response.status;
    } catch (error) {
      last = String(error?.cause?.code ?? error?.name ?? "error");
    }
  }
  return { ok: false, status: last };
}

/** Check one IRI live, retrying transient failures after each delay in `delays`. */
export async function checkIri(
  iri,
  { fetchImpl = fetch, delays = RETRY_DELAYS_MS, sleep = defaultSleep } = {},
) {
  let result = await attempt(iri, fetchImpl);
  for (const delay of delays) {
    if (result.ok || !isTransient(result.status)) break;
    await sleep(delay);
    result = await attempt(iri, fetchImpl);
  }
  return result;
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Decide a failed live check against the committed record. Returns the record date when the
 * failure may fall back to it, or null when it fails.
 */
export function recordFallback(iri, result, record, now = Date.now()) {
  if (result.ok || !isTransient(result.status)) return null;
  const entry = record?.iris?.[iri];
  if (!entry?.verified) return null;
  const verifiedAt = Date.parse(`${entry.verified}T00:00:00Z`);
  if (Number.isNaN(verifiedAt) || verifiedAt > now) return null;
  if (now - verifiedAt > RECORD_MAX_AGE_DAYS * DAY_MS) return null;
  return entry.verified;
}

async function readJson(file, label) {
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    console.warn(`Ignoring unreadable ${label} at ${path.relative(ROOT, file)}.`);
    return {};
  }
}

async function main(args) {
  const recordMode = args.includes("--record");
  const iris = new Set();
  for (const file of trackedRdfFiles()) {
    for (const iri of extractIris(await readFile(file, "utf8"))) iris.add(iri);
  }

  const cache = await readJson(CACHE_FILE, "cache");
  const record = await readJson(RECORD_FILE, "record");
  const now = Date.now();
  const failures = [];
  const fallbacks = [];
  // Hosts that stayed unreachable through the retries: their other IRIs get one attempt.
  const downHosts = new Set();
  let checked = 0;

  for (const iri of [...iris].sort()) {
    const cached = cache[iri];
    if (cached?.ok && now - cached.at < CACHE_TTL_MS) continue;
    const host = new URL(iri).host;
    const result = await checkIri(iri, downHosts.has(host) ? { delays: [] } : {});
    checked += 1;
    if (!result.ok && isTransient(result.status)) downHosts.add(host);
    cache[iri] = { ...result, at: now };
    if (result.ok) continue;
    const verified = recordFallback(iri, result, record, now);
    if (verified) fallbacks.push(`${iri} -> ${result.status} (verified live ${verified})`);
    else failures.push(`${iri} -> ${result.status}`);
  }

  await mkdir(path.dirname(CACHE_FILE), { recursive: true });
  await writeFile(CACHE_FILE, `${JSON.stringify(cache, null, 2)}\n`);

  console.log(`lint:iris - ${iris.size} IRIs (${checked} checked live, rest cached)`);
  if (fallbacks.length > 0) {
    console.warn(
      `\nUnreachable now, passing on the committed record (tools/iri-verified.json):\n  ${fallbacks.join("\n  ")}`,
    );
  }
  if (failures.length > 0) {
    console.error(`\nUnreachable IRIs:\n  ${failures.join("\n  ")}`);
    process.exitCode = 1;
    return;
  }
  console.log("All IRIs dereference.");

  if (recordMode) {
    if (fallbacks.length > 0) {
      console.error(
        "--record needs every IRI verified live in this run; not rewriting the record.",
      );
      process.exitCode = 1;
      return;
    }
    const entries = {};
    for (const iri of [...iris].sort()) {
      entries[iri] = { verified: new Date(cache[iri].at).toISOString().slice(0, 10) };
    }
    const next = { $comment: record.$comment, iris: entries };
    await writeFile(RECORD_FILE, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`Recorded ${iris.size} verified IRIs in ${path.relative(ROOT, RECORD_FILE)}.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}
