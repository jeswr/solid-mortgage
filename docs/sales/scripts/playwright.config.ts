// AUTHORED-BY Claude Opus 5.5
/**
 * Screenshots for the sales one-pagers (sm-hle): drives the guided paths against the assembled
 * static site (`pnpm run build` → dist/), served on loopback by tools/serve-dist.mjs with the
 * production routing rules, and writes PNGs to docs/sales/one-pagers/img/.
 *
 *   pnpm exec playwright test -c docs/sales/scripts/playwright.config.ts
 */
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const REPO_ROOT = resolve(import.meta.dirname, "..", "..", "..");
const FREE_PORT =
  "const s=require('node:net').createServer();s.listen(0,'127.0.0.1',()=>{process.stdout.write(String(s.address().port));s.close()})";
// The e2e helpers this script reuses read the port from SITE_E2E_PORT.
process.env.SITE_E2E_PORT ??= execFileSync(process.execPath, ["-e", FREE_PORT], {
  encoding: "utf8",
});
const origin = `http://127.0.0.1:${process.env.SITE_E2E_PORT}`;

export default defineConfig({
  testDir: ".",
  testMatch: "capture-screenshots.spec.ts",
  snapshotPathTemplate: "{testDir}/../one-pagers/img/{arg}{ext}",
  fullyParallel: true,
  retries: 0,
  workers: 2,
  timeout: 15 * 60_000,
  reporter: "list",
  outputDir: resolve(REPO_ROOT, "test-results", "sales-screenshots"),
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `${origin}/`,
    viewport: { width: 1200, height: 720 },
    deviceScaleFactor: 2,
  },
  webServer: {
    command: `node tools/serve-dist.mjs --port ${process.env.SITE_E2E_PORT}`,
    cwd: REPO_ROOT,
    url: `${origin}/_template/`,
    reuseExistingServer: false,
  },
});
