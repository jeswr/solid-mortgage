// AUTHORED-BY Claude Opus 5.5
/**
 * Acceptance test 11, second half (build-plan.md §4): `lint:iris` passes, so every IRI in the
 * repository's RDF dereferences, or was verified within 120 days per tools/iri-verified.json
 * (on the base branch) and its host is unreachable now. Fallback warnings are printed. The first half (every pod resource validates against its SHACL
 * shape after a full run) is in guided-path.spec.ts, judged on the browser run's pods. It needs
 * network access to the vocabularies' hosts.
 */
import { spawnSync } from "node:child_process";
import { test } from "@playwright/test";
import { REPO_ROOT } from "./support/site.ts";

test("11 Data: lint:iris passes", () => {
  test.setTimeout(10 * 60_000);
  const result = spawnSync(process.execPath, ["tools/lint-iris.mjs"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    timeout: 9 * 60_000,
  });
  if (result.error) throw new Error(`tools/lint-iris.mjs did not run: ${result.error.message}`);
  const output = `${result.stdout}${result.stderr}`.trim().split("\n").slice(-40).join("\n");
  if (result.status !== 0) throw new Error(`tools/lint-iris.mjs failed:\n${output}`);
  // stderr carries the record-fallback warnings: surface them in the acceptance output.
  const warnings = result.stderr.trim();
  if (warnings) {
    console.log(warnings);
    test.info().annotations.push({ type: "lint:iris fallback", description: warnings });
  }
});
