// AUTHORED-BY Claude Opus 5.5
/**
 * sm-cni: every mshape: IRI the demo uses must be defined in the /shapes
 * document the vocab site serves. Builds the document exactly as the
 * generator does (lib/shapes-model.mjs), parses the served Turtle back, and
 * checks it against every shape IRI referenced in the Git-tracked sources.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { Parser } from "n3";
import { beforeAll, expect, test } from "vitest";
import {
  buildShapeModel,
  bundleShapes,
  readShapeSources,
  SHAPES_NAMESPACE,
  toTurtle,
} from "../lib/shapes-model.mjs";

const APP_ROOT = path.resolve(import.meta.dirname, "..");
const REPO_ROOT = path.resolve(APP_ROOT, "..", "..");
const SHAPES_DIR = path.join(REPO_ROOT, "packages", "data-model", "shapes");
const GENERATED = path.join(APP_ROOT, "generated", "shapes-artifacts.json");
const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const NODE_SHAPE = "http://www.w3.org/ns/shacl#NodeShape";

const FULL_IRI = /https:\/\/solid-mortgage-vocab\.vercel\.app\/shapes#([A-Za-z][\w-]*)/g;
const PREFIXED = /\bmshape:([A-Za-z][\w-]*)/g;
// vc-kit builds credentialSchema IRIs from local names: MSHAPE + "<Name>Shape".
const VC_KIT_VOCAB = "packages/vc-kit/src/vocab.ts";
const VC_KIT_LOCAL_NAME = /"([A-Za-z]\w*Shape)"/g;

let servedTurtle = "";
let servedShapes = new Set<string>();

beforeAll(async () => {
  const bundle = bundleShapes(await readShapeSources(SHAPES_DIR));
  servedTurtle = await toTurtle(bundle.quads, bundle.prefixes);
  const quads = new Parser({ format: "text/turtle" }).parse(servedTurtle);
  servedShapes = new Set(
    quads
      .filter(
        (quad) =>
          quad.predicate.value === RDF_TYPE &&
          quad.object.value === NODE_SHAPE &&
          quad.subject.value.startsWith(SHAPES_NAMESPACE),
      )
      .map((quad) => quad.subject.value),
  );
  expect(buildShapeModel(bundle.quads, bundle.shapeFiles).length).toBe(servedShapes.size);
});

function trackedFiles(): string[] {
  return execFileSync("git", ["ls-files", "-z", "--", "packages", "apps", "content"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean)
    .filter((file) => !file.startsWith("apps/vocab/generated/"));
}

/** Every mshape: IRI referenced in the tracked sources, with one place it is used. */
function referencedShapes(): Map<string, string> {
  const used = new Map<string, string>();
  for (const file of trackedFiles()) {
    const extension = path.extname(file);
    if (![".ttl", ".ts", ".tsx", ".mjs", ".js", ".json", ".jsonld"].includes(extension)) continue;
    let text: string;
    try {
      text = readFileSync(path.join(REPO_ROOT, file), "utf8");
    } catch {
      continue;
    }
    const patterns = extension === ".ttl" ? [FULL_IRI, PREFIXED] : [FULL_IRI];
    if (file === VC_KIT_VOCAB) patterns.push(VC_KIT_LOCAL_NAME);
    for (const pattern of patterns) {
      for (const match of text.matchAll(pattern)) {
        const iri = `${SHAPES_NAMESPACE}${match[1]}`;
        if (!used.has(iri)) used.set(iri, file);
      }
    }
  }
  return used;
}

test("the served document defines at least one shape per source file", () => {
  expect(servedShapes.size).toBeGreaterThanOrEqual(
    60, // 130 shapes in 67 documents today; guards against an empty bundle
  );
  expect(servedShapes).toContain(`${SHAPES_NAMESPACE}BitstringStatusListEntryShape`);
});

test("every mshape: IRI used in packages/, apps/ and content/ is served", () => {
  const used = referencedShapes();
  expect(used.size).toBeGreaterThan(100);
  const missing = [...used]
    .filter(([iri]) => !servedShapes.has(iri))
    .map(([iri, file]) => `${iri} (used in ${file})`);
  expect(missing).toEqual([]);
});

test("the served Turtle carries no source comments", () => {
  expect(servedTurtle).not.toMatch(/^\s*#/m);
});

test.skipIf(!existsSync(GENERATED))("generated/shapes-artifacts.json is up to date", () => {
  const artifacts = JSON.parse(readFileSync(GENERATED, "utf8"));
  expect(artifacts.turtle).toBe(servedTurtle);
  expect(artifacts.shapeCount).toBe(servedShapes.size);
  for (const iri of servedShapes) {
    expect(artifacts.html).toContain(`id="${iri.slice(SHAPES_NAMESPACE.length)}"`);
  }
});
