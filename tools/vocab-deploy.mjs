#!/usr/bin/env node
// AUTHORED-BY Claude Opus 5.6
/**
 * Decides whether the vocabulary site needs deploying, for .github/workflows/vocab-deploy.yml.
 *
 * It compares what https://solid-mortgage-vocab.vercel.app serves with this checkout. When they
 * differ it looks up the site's Vercel project and hands its id to the steps that deploy. A
 * deployment refused by Vercel's daily limit leaves the site different, so the next run retries.
 *
 *   node tools/vocab-deploy.mjs          # prints which documents are out of date
 */
import { appendFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { bundleShapes, readShapeSources, toTurtle } from "../apps/vocab/lib/shapes-model.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const SITE = "https://solid-mortgage-vocab.vercel.app";
const PROJECT = "solid-mortgage-vocab";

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
    // An outage says nothing about the deployed version, and deploying would not end it.
    if (response.status >= 500 || response.status === 429)
      throw new Error(`${SITE}${at} answered ${response.status}`);
    if (!response.ok || (await response.text()) !== turtle) stale.push(at);
  }
  return stale;
}

async function projectId(token, team) {
  const url = `https://api.vercel.com/v9/projects/${PROJECT}?teamId=${encodeURIComponent(team)}`;
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`Vercel answered ${response.status} for project ${PROJECT}`);
  return (await response.json()).id;
}

async function main({ FORCE, GITHUB_OUTPUT, VERCEL_ORG_ID, VERCEL_TOKEN } = process.env) {
  const stale = await staleDocuments(await expectedDocuments());
  console.log(stale.length ? `out of date: ${stale.join(", ")}` : "the site is up to date");
  if (!GITHUB_OUTPUT || (stale.length === 0 && FORCE !== "true")) return;
  if (!VERCEL_TOKEN) {
    console.log("::warning::The site needs deploying, but the VERCEL_TOKEN secret is not set.");
    return;
  }
  const id = await projectId(VERCEL_TOKEN, VERCEL_ORG_ID);
  appendFileSync(GITHUB_OUTPUT, `project=${id}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
