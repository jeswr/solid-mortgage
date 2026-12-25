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
 * verified live or cached as live within the cache's seven days.
 *
 * The fallback reads the record as committed on the base branch (`origin/main`, or
 * `origin/$GITHUB_BASE_REF` on a pull request, or `$LINT_IRIS_BASE`), not the working copy, so
 * an entry a branch adds or edits by hand cannot pass its own IRIs. Only on main itself is the
 * committed file used. When the base record cannot be read, no IRI falls back.
 */
// AUTHORED-BY Claude Opus 5.5 (record fallback, retry with backoff)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Parser } from "n3";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE_FILE = path.join(ROOT, ".cache", "iri-lint.json");
const RECORD_PATH = "tools/iri-verified.json";
const RECORD_FILE = path.join(ROOT, RECORD_PATH);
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
// The mshape: namespace document is served by apps/vocab's /shapes route (sm-cni), but only once
// the vocab project is redeployed. Remove this entry after that deploy. Every other IRI on the
// vocab host (the mort: namespace) is checked like any other namespace (decision 0010).
const UNSERVED_DOCUMENTS = new Set(["https://solid-mortgage-vocab.vercel.app/shapes"]);
// The documents of the Concord release in vocab/: its version IRI and its shapes. The vocab site
// serves them from the same commit, so they are live only once it is merged and deployed;
// apps/vocab/test/serve.test.ts checks that the site answers for both. The release also names the
// one before it, as history: the site serves only the current release.
const RELEASE = JSON.parse(readFileSync(path.join(ROOT, "vocab", "concord.json"), "utf8"));
const PRIOR_RELEASE = /owl:priorVersion <([^>\s]+)>/.exec(
  readFileSync(path.join(ROOT, "vocab", "mort.ttl"), "utf8"),
)?.[1];
const RELEASE_DOCUMENTS = new Set([
  `${RELEASE.ontology}/${RELEASE.version}`,
  `${RELEASE.ontology}/shapes`,
  ...(PRIOR_RELEASE?.startsWith(`${RELEASE.ontology}/`) ? [PRIOR_RELEASE] : []),
]);

// Namespaces whose terms are defined by another published document rather than by a namespace
// document of their own. The checker dereferences the defining document instead. The W3C VC
// Bitstring Status List terms (status#BitstringStatusListEntry, statusPurpose, ...) are defined
// by the VC 2.0 JSON-LD context; https://www.w3.org/ns/credentials/status answers 404.
// The release borrows one LinkML term, list_elements_ordered. w3id.org redirects both the LinkML
// namespace and the term to addresses that answer 404; LinkML defines the term on its own page.
export const DEFINED_BY = new Map([
  ["https://www.w3.org/ns/credentials/status", "https://www.w3.org/ns/credentials/v2"],
  ["https://w3id.org/linkml/", "https://linkml.io/linkml-model/latest/docs/list_elements_ordered/"],
]);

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
    UNSERVED_DOCUMENTS.has(iri) ||
    RELEASE_DOCUMENTS.has(iri) ||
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
  /"((?:[^"\\\n]|\\.)*)"\^\^(?:xsd:anyURI|<http:\/\/www\.w3\.org\/2001\/XMLSchema#anyURI>)/g;

// Concord repeats a linked field's allowed values in quotes in sh:description.
// Only remove exact copies of typed values there. IRIs elsewhere still count.
function withoutUriValues(source) {
  const values = new Set();
  const text = source.replace(ANYURI_LITERAL, (_, value) => {
    values.add(value);
    return '""';
  });
  if (!values.size) return text;
  return text.replace(/sh:description\s+"(?:[^"\\\n]|\\.)*"/g, (description) =>
    description.replace(/“([^”]+)”/g, (quoted, value) => (values.has(value) ? "" : quoted)),
  );
}

const RELEASE_FILES = new Set(["vocab/mort.ttl", "vocab/mort.shacl.ttl"]);
const PREFIX = /^\s*@prefix\s+[\w-]*:\s*<([^>]+)>/gm;

/**
 * Writes the borrowed terms of a Concord release as prefixed names, as every other file here
 * does. Concord spells out a term whose namespace it knows no prefix for. Its namespace, declared
 * by another tracked file, is what gets checked, whichever way the term is written.
 */
export function withPrefixedTerms(source, namespaces) {
  return source.replace(/<(https?:\/\/[^>\s]+)>/g, (whole, iri) => {
    const namespace = iri.slice(0, Math.max(iri.lastIndexOf("/"), iri.lastIndexOf("#")) + 1);
    return namespace !== iri && namespaces.has(namespace) ? `<${namespace}>` : whole;
  });
}

const LINKS = new Set([
  "http://www.w3.org/2000/01/rdf-schema#seeAlso",
  ...["exactMatch", "closeMatch", "broadMatch", "narrowMatch", "relatedMatch"].map(
    (name) => `http://www.w3.org/2004/02/skos/core#${name}`,
  ),
]);

/** What a source points readers to, or maps its codes to. Each is checked, however written. */
export function outwardLinks(source) {
  return new Parser({ format: "text/turtle" })
    .parse(source)
    .filter((quad) => LINKS.has(quad.predicate.value) && quad.object.termType === "NamedNode")
    .map((quad) => `<${quad.object.value}>`)
    .join("\n");
}

/** Every checkable IRI used in the Git-tracked RDF data. */
export async function trackedIris() {
  const sources = new Map();
  for (const file of trackedRdfFiles()) sources.set(file, await readFile(file, "utf8"));
  const namespaces = new Set();
  for (const source of sources.values())
    for (const [, namespace] of source.matchAll(PREFIX)) namespaces.add(namespace);
  const iris = new Set();
  for (const [file, source] of sources) {
    const isRelease = RELEASE_FILES.has(path.relative(ROOT, file));
    const text = isRelease
      ? `${withPrefixedTerms(source, namespaces)}\n${outwardLinks(source)}`
      : source;
    for (const iri of extractIris(text)) iris.add(iri);
  }
  return iris;
}

export function extractIris(source) {
  const iris = new Set();
  const text = withoutUriValues(source);
  for (const match of text.matchAll(/https?:\/\/[^\s"'<>)\]}\\,;`]+/g)) {
    const term = match[0].replace(/[.>;,)`]+$/, "").split("#")[0];
    const iri = DEFINED_BY.get(term) ?? term;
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
  // A definitive answer (404, 410, other 4xx) from either method outweighs a network error.
  let definitive = null;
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
      if (!isTransient(last)) definitive ??= last;
    } catch (error) {
      last = String(error?.cause?.code ?? error?.name ?? "error");
    }
  }
  return { ok: false, status: definitive ?? last };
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
  const verifiedAt = parseRecordDate(entry?.verified);
  if (verifiedAt === null || verifiedAt > now) return null;
  if (now - verifiedAt > RECORD_MAX_AGE_DAYS * DAY_MS) return null;
  return entry.verified;
}

/** Parse a strict `YYYY-MM-DD` calendar date to UTC midnight, or null (rejects 2026-02-30). */
export function parseRecordDate(value) {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const at = Date.UTC(year, month - 1, day);
  const date = new Date(at);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return at;
}

function gitOutput(args) {
  return execFileSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
}

/**
 * The git ref whose committed record the fallback trusts, or null on main itself, where the
 * committed working file is the base. `LINT_IRIS_BASE` overrides; a pull request in CI uses
 * `origin/$GITHUB_BASE_REF`; otherwise `origin/main`.
 */
export function fallbackBaseRef(env = process.env, git = gitOutput) {
  if (env.LINT_IRIS_BASE) return env.LINT_IRIS_BASE;
  if (env.GITHUB_BASE_REF) return `origin/${env.GITHUB_BASE_REF}`;
  if (env.GITHUB_REF) return env.GITHUB_REF === "refs/heads/main" ? null : "origin/main";
  try {
    if (git(["branch", "--show-current"]).trim() === "main") return null;
  } catch {
    // Not a branch checkout: compare against origin/main.
  }
  return "origin/main";
}

/**
 * Load the record the fallback may use: the base branch's committed record (fail closed to an
 * empty record when it cannot be read), or the committed working file on main.
 */
export async function loadFallbackRecord(env = process.env, git = gitOutput) {
  const ref = fallbackBaseRef(env, git);
  if (ref === null) {
    try {
      // The committed file, so uncommitted edits on main do not count either.
      return JSON.parse(git(["show", `HEAD:${RECORD_PATH}`]));
    } catch {
      return { iris: {} };
    }
  }
  try {
    return JSON.parse(git(["show", `${ref}:${RECORD_PATH}`]));
  } catch {
    console.warn(
      `lint:iris - no readable ${RECORD_PATH} on ${ref}; no IRI may fall back to the record.`,
    );
    return { iris: {} };
  }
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
  const iris = await trackedIris();

  const cache = await readJson(CACHE_FILE, "cache");
  const record = await readJson(RECORD_FILE, "record");
  const baseRecord = await loadFallbackRecord();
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
    const verified = recordFallback(iri, result, baseRecord, now);
    if (verified) fallbacks.push(`${iri} -> ${result.status} (verified live ${verified})`);
    else failures.push(`${iri} -> ${result.status}`);
  }

  await mkdir(path.dirname(CACHE_FILE), { recursive: true });
  await writeFile(CACHE_FILE, `${JSON.stringify(cache, null, 2)}\n`);

  console.log(`lint:iris - ${iris.size} IRIs (${checked} checked live, rest cached)`);
  if (fallbacks.length > 0) {
    console.warn(
      `\nUnreachable now, passing on the base branch's record (tools/iri-verified.json):\n  ${fallbacks.join("\n  ")}`,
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
        "--record needs every IRI verified live (in this run or the 7-day cache); not rewriting the record.",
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
