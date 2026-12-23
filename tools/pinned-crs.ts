// AUTHORED-BY Claude Opus 5.6
/**
 * Points Barretenberg's Node backend at the proving keys this repository already pins
 * (`packages/vc-kit/crs/`), so tests that prove never depend on crs.aztec-labs.com being up.
 * Barretenberg looks in `$CRS_PATH` for files with names of its own, so they are copied under those
 * names into the cache directory. A `CRS_PATH` that is already set wins.
 */
import { copyFileSync, mkdirSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CRS_G1, CRS_G2 } from "../packages/vc-kit/src/zk/crs-pins.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** The directory for `CRS_PATH`, created when it is not there yet. */
export function pinnedCrs(): string {
  if (process.env.CRS_PATH) return process.env.CRS_PATH;
  const dir = join(ROOT, "node_modules/.cache/crs");
  mkdirSync(dir, { recursive: true });
  for (const [pin, name] of [
    [CRS_G1, "bn254_g1.dat"],
    [CRS_G2, "bn254_g2.dat"],
  ] as const) {
    const to = join(dir, name);
    if (statSync(to, { throwIfNoEntry: false })?.size === pin.bytes) continue;
    // Copied aside, then renamed: several test runs may start at once.
    const partial = `${to}.${process.pid}`;
    copyFileSync(join(ROOT, "packages/vc-kit/crs", pin.file), partial);
    renameSync(partial, to);
  }
  return dir;
}
