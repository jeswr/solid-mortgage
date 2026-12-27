// AUTHORED-BY Claude Opus 5.6
//
// Runs the browser suites against the built site.
//
//   node tools/e2e.mjs site [playwright options]   the acceptance suite in e2e/
//   node tools/e2e.mjs apps                        each app's and package's own suite
//
// CI runs the two as separate jobs. All the apps' suites no longer fit the time limit of theirs
// (30 minutes, shared with lint, build, typecheck and unit tests), so the longest ones run after
// the acceptance suite, whose job has room. The cross-browser jobs pass options to `site`: they
// run only their share of the acceptance suite, because the apps' suites use Chromium.

import { spawnSync } from "node:child_process";

/** App suites that run with the acceptance suite. Everything else runs under `apps`. */
const WITH_SITE = ["wallet", "business-lender", "card-issuer", "state"].map(
  (slug) => `@mortgage/app-${slug}`,
);

const [suite, ...options] = process.argv.slice(2);

if (suite === "site") {
  run("playwright", ["test", "--pass-with-no-tests", ...options]);
  if (options.length === 0) runAppSuites(WITH_SITE);
} else if (suite === "apps") {
  runAppSuites(WITH_SITE.map((name) => `!${name}`));
} else {
  console.error("Usage: node tools/e2e.mjs site [playwright options] | apps");
  process.exit(2);
}

/** Two at a time: the suites mostly wait on a browser. @param {string[]} filters */
function runAppSuites(filters) {
  run("turbo", ["run", "test:e2e", "--concurrency=2", ...filters.map((f) => `--filter=${f}`)]);
}

/** @param {string} command @param {string[]} args */
function run(command, args) {
  const { status, error } = spawnSync(command, args, { stdio: "inherit" });
  if (error) throw error;
  if (status !== 0) process.exit(status ?? 1);
}
