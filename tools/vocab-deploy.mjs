#!/usr/bin/env node
// AUTHORED-BY Claude Opus 5.6
/**
 * Decides whether the vocabulary site needs deploying, for .github/workflows/vocab-deploy.yml.
 *
 * It compares what https://solid-mortgage-vocab.vercel.app serves with this checkout. When they
 * differ it looks up the site's Vercel project and hands its id to the steps that deploy. A
 * deployment refused by Vercel's daily limit leaves the site different, so the next run retries.
 *
 *   node tools/vocab-deploy.mjs --check  # exit 1 if the site is out of date
 *   node tools/vocab-deploy.mjs plan     # in the workflow: also decide whether to deploy
 */
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { bundleShapes, readShapeSources, toTurtle } from "../apps/vocab/lib/shapes-model.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const SITE = "https://solid-mortgage-vocab.vercel.app";
const PROJECT = "solid-mortgage-vocab";
/** Set on each deployment by the workflow. */
const COMMIT_META = "vocabCommitSha";

/** What the site should answer with, as Turtle, by path. */
export async function expectedDocuments() {
  const read = (file) => readFile(path.join(ROOT, "vocab", file), "utf8");
  const shapes = bundleShapes(
    await readShapeSources(path.join(ROOT, "packages", "data-model", "shapes")),
  );
  return {
    "/mort": await read("mort.ttl"),
    "/mort/shapes": await read("mort.shacl.ttl"),
    "/shapes": await toTurtle(shapes.quads, shapes.prefixes),
  };
}

/** The paths where the site does not serve the expected Turtle. */
export async function staleDocuments(expected, fetchImpl = fetch) {
  const stale = [];
  for (const [at, turtle] of Object.entries(expected)) {
    const response = await fetchImpl(`${SITE}${at}`, {
      headers: { accept: "text/turtle", "cache-control": "no-cache" },
      signal: AbortSignal.timeout(30_000),
    });
    // Only a missing page or other text shows an old version. A refusal or an outage says nothing
    // about it, and deploying would not end one.
    if (!response.ok && response.status !== 404)
      throw new Error(`${SITE}${at} answered ${response.status}`);
    if (!response.ok || (await response.text()) !== turtle) stale.push(at);
  }
  return stale;
}

const IN_FLIGHT = new Set(["BUILDING", "INITIALIZING", "QUEUED"]);

/** Why not to deploy `commit` now, given the project's recent production deployments, or null. */
export function reasonToWait(deployments, commit) {
  const stateOf = (deployment) => deployment.state ?? deployment.readyState;
  if (deployments.some((deployment) => IN_FLIGHT.has(stateOf(deployment))))
    return "a deployment is in progress";
  // Vercel is then serving another deployment on purpose, for example after a rollback.
  if (deployments.some((d) => stateOf(d) === "READY" && d.meta?.[COMMIT_META] === commit))
    return `${commit} is already deployed, but the site does not serve it: check it in Vercel`;
  return null;
}

async function vercel(at, query, token) {
  const url = `https://api.vercel.com${at}?${new URLSearchParams(query)}`;
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`Vercel answered ${response.status} for ${at}`);
  return response.json();
}

async function plan({ FORCE, GITHUB_OUTPUT, VERCEL_ORG_ID: teamId, VERCEL_TOKEN: token }) {
  const stale = await report();
  const isForced = FORCE === "true";
  if (stale.length === 0 && !isForced) return;
  if (!token) {
    console.log("::warning::The site needs deploying, but the VERCEL_TOKEN secret is not set.");
    return;
  }
  const { id } = await vercel(`/v9/projects/${PROJECT}`, { teamId }, token);
  const query = { teamId, projectId: id, target: "production", limit: "20" };
  const { deployments } = await vercel("/v6/deployments", query, token);
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  const reason = isForced ? null : reasonToWait(deployments, commit);
  if (reason) {
    console.log(`::warning::Not deploying: ${reason}`);
    return;
  }
  appendFileSync(GITHUB_OUTPUT, `project=${id}\ncommit=${commit}\n`);
}

async function report() {
  const stale = await staleDocuments(await expectedDocuments());
  console.log(stale.length ? `out of date: ${stale.join(", ")}` : "the site is up to date");
  return stale;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === "plan") await plan(process.env);
  else if ((await report()).length > 0) process.exitCode = 1;
}
