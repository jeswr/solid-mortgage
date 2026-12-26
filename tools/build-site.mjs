#!/usr/bin/env node
// AUTHORED-BY Claude Opus 5.5
/**
 * Build every site app and assemble the static site in `dist/` (design.md §d.8):
 *
 *   dist/<slug>/      each app's Vite build (an app is a directory under apps/ with a
 *                     vite.config.ts; apps/vocab is a separate Vercel project and is skipped)
 *   dist/pods-sw.js   the pod runtime's service worker, from packages/pod-runtime/dist/
 *   dist/agents/      one bundle per app that has src/agent.ts (organisation back offices)
 *   dist/crs/         the prover's CRS files, from packages/vc-kit/crs/ (pinned in vc-kit's zk/crs.ts)
 *   dist/video/       demo videos: the committed web copies in video/published/, overlaid by
 *                     a fresh local recording in video/dist/ when present
 *   dist/site.json    what was assembled, for tests
 *
 * After assembling, what every app's index.html loads up front is held to a gzip budget (build-plan.md
 * acceptance test 15): see {@link checkEntryBudgets}. A build that breaks the budget fails.
 *
 * Usage: node tools/build-site.mjs [--skip-build]   (--skip-build reuses existing app builds)
 *        node tools/build-site.mjs --check-budget   (only checks the budget of the existing dist/)
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  constants,
  cpSync,
  existsSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { CRS_FILES } from "../packages/vc-kit/src/zk/crs-pins.ts";
import { SITE_SLUGS } from "./site-routes.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const BIN = join(ROOT, "node_modules", ".bin");

/** Site apps: apps/<slug> directories with a Vite config, in a stable order. */
export function siteApps(root = ROOT) {
  const appsDir = join(root, "apps");
  return readdirSync(appsDir, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(appsDir, entry.name, "vite.config.ts")),
    )
    .map((entry) => {
      const dir = join(appsDir, entry.name);
      const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      return { dir, name: manifest.name, slug: entry.name };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    cwd: ROOT,
    env: { ...process.env, PATH: `${BIN}:${process.env.PATH ?? ""}` },
    stdio: "inherit",
    ...options,
  });

/** Fail if an app's index.html loads anything from outside its own `/<slug>/` base. */
function checkBase(app, html) {
  for (const match of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
    const url = match[1];
    if (!url.startsWith(`/${app.slug}/`)) {
      throw new Error(
        `apps/${app.slug}/dist/index.html references ${url}: set base: "/${app.slug}/" in its vite.config.ts`,
      );
    }
  }
}

/** A connection can fail after navigation succeeds but before the app's entry module arrives.
 * Use the same self-contained page as the worker. A template keeps it inert (including the
 * banner, styles and links) unless loading that module actually fails. No timeout on slow Wi-Fi.
 */
async function addMortgageRetry() {
  const { TOUR } = await import("../content/dist/mortgage/tour.js");
  const help = readFileSync(join(DIST, "welcome", "offline.html"), "utf8");
  const style = help.match(/<style>[\s\S]*?<\/style>/)?.[0];
  const body = help.match(/<body data-tour-connection-help>([\s\S]*?)<\/body>/)?.[1];
  if (!style || !body) throw new Error("Missing connection help in the welcome build");
  const template = `<template id="tour-retry">${style}${body}</template>`;
  const show = "document.body.replaceChildren(document.getElementById('tour-retry').content)";
  // The download can fail before the parser reaches the body.
  const onError = `window.addEventListener('load',function(){${show}},{once:true})`;
  for (const slug of new Set(TOUR.map((step) => step.app))) {
    const index = join(DIST, slug, "index.html");
    const html = readFileSync(index, "utf8");
    // Preserve the external entry and its attributes for the gzip budget and asset checks.
    const entry = html.match(/<script type="module"[^>]* src="[^"]*"[^>]*>/)?.[0];
    if (!entry) throw new Error(`Missing app module in ${slug}`);
    writeFileSync(
      index,
      html.replace(entry, () => `${template}\n    ${entry.slice(0, -1)} onerror="${onError}">`),
    );
  }
}

// --- The entry-chunk budget ------------------------------------------------------------------------

/**
 * Most gzip bytes an app's index.html may load before anything is lazy-loaded (build-plan.md
 * acceptance test 15: "first load of any app under 400 kB compressed excluding the wasm").
 */
export const ENTRY_GZIP_BUDGET = 400_000;

/**
 * What `dist/<slug>/index.html` loads up front: every `<script src>`, `<link rel="modulepreload">`
 * and `<link rel="stylesheet">` it names under `/<slug>/`, plus every chunk that JavaScript imports
 * statically (`import ... from "./x.js"`, `export ... from "./x.js"`). A dynamic `import("./x.js")`
 * is lazy and is not counted, nor are the fonts and images a stylesheet asks for. Returns absolute
 * paths, the entry first.
 */
export function entryAssets(siteDir, slug) {
  const appDir = join(siteDir, slug);
  const html = readFileSync(join(appDir, "index.html"), "utf8");
  const queue = [];
  for (const tag of html.matchAll(/<(script|link)\b[^>]*>/g)) {
    const attrs = tag[0];
    const rel = attrs.match(/\srel="([^"]+)"/)?.[1];
    const url =
      tag[1] === "script"
        ? attrs.match(/\ssrc="([^"]+)"/)?.[1]
        : rel === "modulepreload" || rel === "stylesheet"
          ? attrs.match(/\shref="([^"]+)"/)?.[1]
          : undefined;
    if (url === undefined || !url.startsWith(`/${slug}/`) || !/\.(?:js|css)$/.test(url)) continue;
    queue.push(join(appDir, url.slice(slug.length + 2)));
  }
  const seen = new Set();
  while (queue.length > 0) {
    const file = queue.shift();
    if (seen.has(file) || !existsSync(file)) continue;
    seen.add(file);
    if (!file.endsWith(".js")) continue;
    const code = readFileSync(file, "utf8");
    for (const match of code.matchAll(
      /\b(?:import|export)\s*(?:[\w$*{}\s,]*?\bfrom\s*)?["'](\.{1,2}\/[^"']+\.js)["']/g,
    )) {
      queue.push(resolve(dirname(file), match[1]));
    }
  }
  return [...seen];
}

/**
 * Measure every app in `siteDir` (each directory with an index.html) against `budget`: the summed
 * gzip size of its {@link entryAssets}. Returns one row per app; `over` lists the apps that break it.
 */
export function checkEntryBudgets(siteDir = DIST, budget = ENTRY_GZIP_BUDGET) {
  const rows = readdirSync(siteDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(siteDir, entry.name, "index.html")))
    .map((entry) => {
      const files = entryAssets(siteDir, entry.name);
      const gzip = files.reduce((sum, file) => sum + gzipSync(readFileSync(file)).length, 0);
      return { files: files.length, gzip, slug: entry.name };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
  return { budget, over: rows.filter((row) => row.gzip > budget), rows };
}

/** Print every app's first load and throw if any is over budget. */
function enforceEntryBudgets({ budget, over, rows }) {
  const kB = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
  for (const row of rows) {
    console.log(
      `build-site: ${row.slug.padEnd(14)} first load ${kB(row.gzip).padStart(9)} gzip (${row.files} file(s))`,
    );
  }
  if (over.length > 0) {
    throw new Error(
      `first load over the ${kB(budget)} gzip budget: ${over
        .map((row) => `${row.slug} ${kB(row.gzip)}`)
        .join(", ")}. Load heavy code with a dynamic import() at the point of use.`,
    );
  }
}

async function bundleAgents(apps) {
  const withAgents = apps.filter((app) => existsSync(join(app.dir, "src", "agent.ts")));
  if (withAgents.length === 0) return [];
  const { build } = await import("vite");
  for (const app of withAgents) {
    await build({
      build: {
        emptyOutDir: false,
        lib: {
          entry: join(app.dir, "src", "agent.ts"),
          fileName: () => `${app.slug}.js`,
          formats: ["es"],
        },
        outDir: join(DIST, "agents"),
        sourcemap: true,
      },
      // The app's own config supplies resolve.alias (the vc-kit browser stand-ins for the Node
      // modules @jeswr/solid-vc imports); the inline lib build above takes precedence.
      configFile: existsSync(join(app.dir, "vite.config.ts"))
        ? join(app.dir, "vite.config.ts")
        : false,
      publicDir: false,
      logLevel: "warn",
      root: app.dir,
    });
  }
  return withAgents.map((app) => app.slug);
}

/**
 * Read `path` only if it is a regular file, never through a symbolic link: O_NOFOLLOW refuses a link
 * at open, and fstat checks the very file that was opened, so nothing can swap it in between.
 */
function readRegularFile(path) {
  let fd;
  try {
    fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  } catch (error) {
    if (error?.code === "ELOOP") throw new Error(`build-site: CRS file ${path} is a symbolic link`);
    throw error;
  }
  try {
    if (!fstatSync(fd).isFile())
      throw new Error(`build-site: CRS file ${path} is not a regular file`);
    return readFileSync(fd);
  } finally {
    closeSync(fd);
  }
}

/**
 * The CRS files for `dist/crs/`: exactly the files vc-kit pins (`zk/crs-pins.ts`), each a regular
 * file (not a symbolic link) with its pinned length and SHA-256. Returns the bytes it checked, and
 * the build writes those bytes, so what ships is what was checked. Throws when a file is missing,
 * differs from its pin or is not a regular file, when the directory is a link or holds anything
 * else, so a build never ships a CRS the prover would refuse, nor anything else under `/crs/`.
 */
export function collectCrs(source, pins = CRS_FILES) {
  if (existsSync(source) && !lstatSync(source).isDirectory()) {
    throw new Error(`build-site: ${source} is not a directory (a symbolic link is refused)`);
  }
  const present = existsSync(source) ? readdirSync(source).sort() : [];
  const pinned = pins.map((pin) => pin.file);
  const missing = pinned.filter((name) => !present.includes(name));
  if (missing.length > 0) {
    throw new Error(`build-site: ${source} lacks the pinned CRS file(s) ${missing.join(", ")}`);
  }
  const extra = present.filter((name) => !pinned.includes(name));
  if (extra.length > 0) {
    throw new Error(
      `build-site: ${source} holds file(s) vc-kit does not pin: ${extra.join(", ")} (pins: packages/vc-kit/src/zk/crs-pins.ts)`,
    );
  }
  return pins.map((pin) => {
    const bytes = readRegularFile(join(source, pin.file));
    if (bytes.length !== pin.bytes) {
      throw new Error(
        `build-site: CRS file ${pin.file} is ${bytes.length} bytes, not the pinned ${pin.bytes}`,
      );
    }
    if (createHash("sha256").update(bytes).digest("hex") !== pin.sha256) {
      throw new Error(`build-site: CRS file ${pin.file} does not match its pinned SHA-256`);
    }
    return { bytes, file: pin.file };
  });
}

async function main() {
  if (process.argv.includes("--check-budget")) {
    enforceEntryBudgets(checkEntryBudgets());
    return;
  }
  const skipBuild = process.argv.includes("--skip-build");
  const apps = siteApps();
  if (apps.length === 0) throw new Error("no site apps found under apps/");
  for (const app of apps) {
    if (!SITE_SLUGS.includes(app.slug)) {
      throw new Error(
        `apps/${app.slug} is not a site slug; add it to APP_SLUGS (demo-kit) and regenerate vercel.json`,
      );
    }
  }
  if (!skipBuild) {
    run("turbo", [
      "run",
      "build",
      "--concurrency=4",
      ...apps.map((app) => `--filter=${app.name}...`),
    ]);
  }

  rmSync(DIST, { force: true, recursive: true });
  mkdirSync(DIST, { recursive: true });
  for (const app of apps) {
    const built = join(app.dir, "dist");
    const index = join(built, "index.html");
    if (!existsSync(index))
      throw new Error(`apps/${app.slug} has no dist/index.html after its build`);
    checkBase(app, readFileSync(index, "utf8"));
    cpSync(built, join(DIST, app.slug), { recursive: true });
  }
  await addMortgageRetry();

  const serviceWorker = join(ROOT, "packages", "pod-runtime", "dist", "pods-sw.js");
  const hasServiceWorker = existsSync(serviceWorker);
  if (hasServiceWorker) {
    cpSync(serviceWorker, join(DIST, "pods-sw.js"));
    if (existsSync(`${serviceWorker}.map`))
      cpSync(`${serviceWorker}.map`, join(DIST, "pods-sw.js.map"));
  } else {
    console.warn(
      "build-site: packages/pod-runtime/dist/pods-sw.js not found; dist/ has no pod service worker yet",
    );
  }

  // The prover loads its CRS from the site, never from a CDN; vc-kit checks each file's SHA-256.
  const crsSource = join(ROOT, "packages", "vc-kit", "crs");
  const crsFiles = collectCrs(crsSource);
  mkdirSync(join(DIST, "crs"), { recursive: true });
  // Write the bytes collectCrs checked, rather than copy the paths again.
  for (const { file, bytes } of crsFiles) writeFileSync(join(DIST, "crs", file), bytes);
  const crs = crsFiles.map(({ file }) => file);

  const agents = await bundleAgents(apps);

  // The committed web copies (video/publish.ts), then any local recording over them.
  const videoSources = [join(ROOT, "video", "published"), join(ROOT, "video", "dist")].filter(
    (dir) => existsSync(dir),
  );
  for (const dir of videoSources) cpSync(dir, join(DIST, "video"), { recursive: true });
  const hasVideo = videoSources.length > 0;

  const budgets = checkEntryBudgets();
  const site = {
    agents,
    apps: apps.map((app) => app.slug),
    crs,
    firstLoadGzip: Object.fromEntries(budgets.rows.map((row) => [row.slug, row.gzip])),
    podServiceWorker: hasServiceWorker,
    video: hasVideo,
  };
  writeFileSync(join(DIST, "site.json"), `${JSON.stringify(site, null, 2)}\n`);
  enforceEntryBudgets(budgets);
  console.log(
    `build-site: dist/ assembled with ${site.apps.length} app(s): ${site.apps.join(", ")}`,
  );
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`build-site: ${error.message}`);
    process.exit(1);
  });
}
