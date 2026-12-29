#!/usr/bin/env node
// AUTHORED-BY Claude Opus 5.5
// Refresh one checkout's packages and its line in vendor/SOURCE, preserving the other checkout.
//
// node tools/vendor-sdk.mjs <path-to-solid-sdk>
//   Install the SDK dependencies first (pnpm install --frozen-lockfile --filter
//   "@jeswr/solid-showcase-kit..."). pnpm pack rewrites workspace: versions.
// node tools/vendor-sdk.mjs --feedback-loop <path-to-feedback-loop>
//   Run npm ci and npm run build in feedback-loop first. Pack the built checkout read-only.
//
// Afterwards run `pnpm install`, then `pnpm run gate`.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

/** solid-sdk package directories, dependencies first. */
export const SDK_PACKAGES = ["app-shell", "solid-showcase-kit"];

const args = process.argv.slice(2);
const feedback = args[0] === "--feedback-loop";
if (feedback) args.shift();
const [directory] = args;
if (args.length !== 1 || !directory || directory.startsWith("-")) {
  console.error(
    "usage: node tools/vendor-sdk.mjs <path-to-solid-sdk> | --feedback-loop <path-to-feedback-loop>",
  );
  process.exit(1);
}

const vendor = resolve(import.meta.dirname, "../vendor");
const source = join(vendor, "SOURCE");
const repo = feedback ? "jeswr/feedback-loop" : "jeswr/solid-sdk";
const checkout = resolve(directory);
const names = feedback ? ["feedback-loop"] : SDK_PACKAGES;
const paths = feedback ? ["."] : names.map((name) => `packages/${name}`);
const git = (...command) =>
  execFileSync("git", ["--no-optional-locks", ...command], {
    cwd: checkout,
    encoding: "utf8",
  }).trim();

const sha = git("rev-parse", "HEAD");
const dirty = git("status", "--porcelain", "--", ...paths);
const sources = readFileSync(source, "utf8").trimEnd().split("\n");
const entry = `${repo} ${sha}${dirty ? " (with local changes)" : ""}`;
const index = sources.findIndex((line) => line.startsWith(`${repo} `));
if (index === -1) sources.push(entry);
else sources[index] = entry;

// Finish packing before replacing any tarballs. A refresh must only prune its own old versions.
const staged = mkdtempSync(join(tmpdir(), "vendor-sdk-"));
try {
  const pack = ["pack", "--pack-destination", staged];
  if (feedback) {
    // npm's prepare would rebuild in the source tree. Check the actual pack for missing output.
    const [result] = JSON.parse(
      execFileSync("npm", [...pack, "--ignore-scripts", "--json"], {
        cwd: checkout,
        encoding: "utf8",
      }),
    );
    const files = new Set(result.files.map((file) => file.path));
    const manifest = JSON.parse(readFileSync(join(checkout, "package.json"), "utf8"));
    for (const key of ["./interview", "./collect"]) {
      const entry = manifest.exports?.[key]?.replace(/^\.\//, "");
      if (!files.has(entry) || !files.has(entry.replace(/\.js$/, ".d.ts"))) {
        throw new Error(
          `Missing ${key} in the feedback-loop pack. Run npm run build in ${checkout}.`,
        );
      }
    }
  } else {
    execFileSync("pnpm", ["--filter", "@jeswr/solid-showcase-kit...", "run", "build"], {
      cwd: checkout,
      stdio: "inherit",
    });
    for (const path of paths) {
      execFileSync("pnpm", pack, { cwd: join(checkout, path), stdio: "inherit" });
    }
  }
  const packed = readdirSync(staged);
  const owns = (file) => {
    const match = /^jeswr-(.+?)-\d+\.\d+\.\d+.*\.tgz$/.exec(file);
    return match && names.includes(match[1]);
  };
  if (packed.length !== names.length || !packed.every(owns)) {
    throw new Error(`Unexpected packages from ${repo}: ${packed.join(", ")}`);
  }
  for (const file of packed) copyFileSync(join(staged, file), join(vendor, file));
  for (const file of readdirSync(vendor)) {
    if (owns(file) && !packed.includes(file)) rmSync(join(vendor, file));
  }
  writeFileSync(source, `${sources.join("\n")}\n`);
} finally {
  rmSync(staged, { recursive: true, force: true });
}
console.log(`Vendored ${entry}. Run pnpm install, then pnpm run gate.`);
