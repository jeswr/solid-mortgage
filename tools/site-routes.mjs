#!/usr/bin/env node
// AUTHORED-BY Claude Opus 5.5
/**
 * The site's routing rules in one place (design.md §d.8). `vercel.json` is generated from
 * `vercelConfig()` (`node tools/site-routes.mjs --write`; a test fails when the committed file
 * drifts), and `tools/serve-dist.mjs` applies the same rules locally for e2e runs.
 *
 * - Every app lives under `/<slug>/` with a single-page fallback to its own `index.html`.
 * - `/` redirects to the front door; `/<slug>` redirects to `/<slug>/`.
 * - The front door's pages with a link preview of their own (`apps/welcome/src/page-meta.ts`) are
 *   static files, served before the fallback.
 * - `noindex` on everything; hashed assets cached for a year; `pods-sw.js` may control `/`.
 * - Cross-origin isolation only on the wallet's two prove screens, `/wallet/prove` and
 *   `/wallet/lending/prove` (multithreaded proving).
 * - `/crs/` holds the prover's CRS files (pinned by SHA-256 in vc-kit's zk/crs-pins.ts): cached for
 *   a year, since each name carries its hash, and same-origin only. Only the pinned names get these
 *   headers, so a 404 for any other name under `/crs/` is never cached as immutable.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PAGE_META } from "../apps/welcome/src/page-meta.ts";
import { APP_SLUGS } from "../packages/demo-kit/src/registry.ts";
import { CRS_FILES, CRS_PATH } from "../packages/vc-kit/src/zk/crs-pins.ts";

export const ROOT = resolve(import.meta.dirname, "..");

/** Every URL segment the site serves an app under: the demo apps, the front door and the template. */
export const SITE_SLUGS = Object.freeze([...APP_SLUGS, "_template"]);

/** The front door. */
export const HOME_SLUG = "welcome";

/** Front-door routes with their own HTML file, `<route>/index.html`: exact paths. */
export const STATIC_PAGES = Object.freeze(
  PAGE_META.filter((page) => page.path !== "").map((page) => `/${HOME_SLUG}/${page.path}`),
);

/** Routes that get cross-origin isolation headers (SharedArrayBuffer for the prover). */
export const ISOLATED_PATHS = Object.freeze(["/wallet/prove", "/wallet/lending/prove"]);

const SLUG_ALTERNATION = SITE_SLUGS.join("|");

export const BASE_HEADERS = Object.freeze({
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
});

export const IMMUTABLE = "public, max-age=31536000, immutable";
export const NO_CACHE = "no-cache";

export const ISOLATION_HEADERS = Object.freeze({
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Opener-Policy": "same-origin",
});

/**
 * Worker scripts an isolated page starts: under `require-corp` a dedicated worker whose script lacks
 * the same embedder policy is blocked (`ERR_BLOCKED_BY_RESPONSE`), so the prover's bb.js workers,
 * the pods worker and the agent workers carry it too. Only COEP: COOP applies to documents.
 */
export const WORKER_COEP_SOURCES = Object.freeze([
  "/wallet/assets/(.*)",
  "/pods-sw.js",
  "/agents/(.*)",
]);
const WORKER_COEP = Object.freeze({ "Cross-Origin-Embedder-Policy": "require-corp" });

/** The prover's CRS files (`dist/crs/`): each name carries its hash, and no other site may load them. */
export const CRS_HEADERS = Object.freeze({
  "Cache-Control": IMMUTABLE,
  "Cross-Origin-Resource-Policy": "same-origin",
});

/** The exact paths of the pinned CRS files, the only paths {@link CRS_HEADERS} apply to. */
export const CRS_URL_PATHS = Object.freeze(CRS_FILES.map((pin) => `${CRS_PATH}${pin.file}`));

/** The feedback API's functions (`api/feedback/*.ts`) and their limits. */
export const API_FUNCTIONS = Object.freeze({
  "api/feedback/*.ts": Object.freeze({ maxDuration: 90 }),
});

/** Headers on every API response, besides the base ones. */
export const API_HEADERS = Object.freeze({ "Cache-Control": "no-store" });

const toVercelHeaders = (headers) =>
  Object.entries(headers).map(([key, value]) => ({ key, value }));

/**
 * The branches whose pushes Vercel deploys. Others create no deployment at all: one skipped by an
 * `ignoreCommand` still counts towards Hobby's 100 a day. A `true` rule wins over a `false` one.
 */
export const DEPLOYED_BRANCHES = Object.freeze({ "**": false, main: true, "preview/**": true });

/** The committed `vercel.json`, as data. */
export function vercelConfig() {
  return {
    $schema: "https://openapi.vercel.sh/vercel.json",
    framework: null,
    installCommand: "pnpm install --frozen-lockfile",
    buildCommand: "pnpm run build",
    outputDirectory: "dist",
    git: { deploymentEnabled: DEPLOYED_BRANCHES },
    functions: API_FUNCTIONS,
    redirects: [
      { source: "/", destination: `/${HOME_SLUG}/`, permanent: false },
      { source: `/:app(${SLUG_ALTERNATION})`, destination: "/:app/", permanent: false },
    ],
    rewrites: [
      ...STATIC_PAGES.map((source) => ({ source, destination: `${source}/index.html` })),
      {
        source: `/:app(${SLUG_ALTERNATION})/:path((?!assets/).*)`,
        destination: "/:app/index.html",
      },
    ],
    headers: [
      { source: "/(.*)", headers: toVercelHeaders(BASE_HEADERS) },
      {
        source: "/pods-sw.js",
        headers: toVercelHeaders({ "Cache-Control": NO_CACHE, "Service-Worker-Allowed": "/" }),
      },
      { source: "/agents/(.*)", headers: toVercelHeaders({ "Cache-Control": NO_CACHE }) },
      { source: "/api/(.*)", headers: toVercelHeaders(API_HEADERS) },
      ...CRS_URL_PATHS.map((source) => ({ source, headers: toVercelHeaders(CRS_HEADERS) })),
      {
        source: `/:app(${SLUG_ALTERNATION})/assets/(.*)`,
        headers: toVercelHeaders({ "Cache-Control": IMMUTABLE }),
      },
      ...WORKER_COEP_SOURCES.map((source) => ({ source, headers: toVercelHeaders(WORKER_COEP) })),
      ...ISOLATED_PATHS.flatMap((path) => [
        { source: path, headers: toVercelHeaders(ISOLATION_HEADERS) },
        { source: `${path}/(.*)`, headers: toVercelHeaders(ISOLATION_HEADERS) },
      ]),
    ],
  };
}

/**
 * How the site answers `pathname` (already URL-decoded, no query), mirroring `vercelConfig()`:
 * `{ redirect }`, or `{ file, fallback }` where `file` is relative to `dist/` and `fallback`
 * is true when it is an app's single-page fallback rather than the file asked for.
 * `exists(relativePath)` reports whether dist/ holds a file.
 */
export function resolveRequest(pathname, exists) {
  if (pathname === "/") return { redirect: `/${HOME_SLUG}/` };
  const segments = pathname.split("/");
  const slug = segments[1] ?? "";
  if (SITE_SLUGS.includes(slug) && segments.length === 2) return { redirect: `/${slug}/` };
  const page = pathname.replace(/\/$/, "");
  if (STATIC_PAGES.includes(page) && exists(`${page.slice(1)}/index.html`)) {
    return { fallback: false, file: `${page.slice(1)}/index.html` };
  }
  const direct = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
  const relative = direct.replace(/^\/+/, "");
  if (exists(relative)) return { fallback: false, file: relative };
  if (SITE_SLUGS.includes(slug) && segments[2] !== "assets") {
    return { fallback: true, file: `${slug}/index.html` };
  }
  return { fallback: false, file: null };
}

/** Response headers for `pathname`, mirroring `vercelConfig().headers`. */
export function headersFor(pathname) {
  const headers = { ...BASE_HEADERS };
  if (pathname === "/pods-sw.js") {
    Object.assign(headers, { "Cache-Control": NO_CACHE, "Service-Worker-Allowed": "/" });
  }
  if (pathname.startsWith("/agents/")) headers["Cache-Control"] = NO_CACHE;
  if (pathname.startsWith("/api/")) Object.assign(headers, API_HEADERS);
  if (CRS_URL_PATHS.includes(pathname)) Object.assign(headers, CRS_HEADERS);
  const [, slug, second] = pathname.split("/");
  if (SITE_SLUGS.includes(slug) && second === "assets") headers["Cache-Control"] = IMMUTABLE;
  if (
    pathname === "/pods-sw.js" ||
    pathname.startsWith("/agents/") ||
    pathname.startsWith("/wallet/assets/")
  ) {
    Object.assign(headers, WORKER_COEP);
  }
  if (ISOLATED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    Object.assign(headers, ISOLATION_HEADERS);
  }
  return headers;
}

export const VERCEL_JSON = join(ROOT, "vercel.json");

export function renderVercelJson() {
  return `${JSON.stringify(vercelConfig(), null, 2)}\n`;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes("--write")) {
    writeFileSync(VERCEL_JSON, renderVercelJson());
    console.log("vercel.json written");
  } else if (readFileSync(VERCEL_JSON, "utf8") !== renderVercelJson()) {
    console.error("vercel.json is out of date: run node tools/site-routes.mjs --write");
    process.exit(1);
  } else {
    console.log("vercel.json matches tools/site-routes.mjs");
  }
}
