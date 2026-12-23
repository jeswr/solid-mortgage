#!/usr/bin/env node
/**
 * Build-time generator for the vocab publication app.
 *
 * Reads vocab/mort.ttl (the single source of truth), parses it with n3, and
 * emits generated/vocab-artifacts.json holding the three representations the
 * /mort route serves via content negotiation. It also bundles
 * packages/data-model/shapes/*.ttl into generated/shapes-artifacts.json, the
 * same three representations for the /shapes route (sm-cni):
 * It does the same for vocab/mort.shacl.ttl, the shapes Concord derives from the ontology, in
 * generated/release-shapes-artifacts.json for /mort/shapes.
 *   - turtle:  the source file verbatim (canonical)
 *   - jsonld:  produced via @jeswr/rdf-serialize (N-Quads) -> jsonld.fromRDF -> compact
 *   - html:    a labels/comments documentation table with per-term fragment anchors
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { serialize } from "@jeswr/rdf-serialize";
import jsonld from "jsonld";
import {
  buildShapeModel,
  bundleShapes,
  RELEASE_SHAPES_DOCUMENT_IRI,
  RELEASE_SHAPES_NAMESPACE,
  readShapeSources,
  SHAPES_DOCUMENT_IRI,
  SHAPES_NAMESPACE,
  toTurtle,
} from "../lib/shapes-model.mjs";
import {
  buildTermModel,
  MORT_NAMESPACE,
  MORT_ONTOLOGY_IRI,
  ontologyFacts,
  parseVocab,
} from "../lib/vocab-model.mjs";

const APP_ROOT = path.resolve(import.meta.dirname, "..");
const VOCAB_TTL = path.resolve(APP_ROOT, "..", "..", "vocab", "mort.ttl");
const RELEASE_SHAPES_TTL = path.resolve(APP_ROOT, "..", "..", "vocab", "mort.shacl.ttl");
const RELEASE_SHAPES_OUTPUT = path.join(APP_ROOT, "generated", "release-shapes-artifacts.json");
const OUTPUT = path.join(APP_ROOT, "generated", "vocab-artifacts.json");
const SHAPES_DIR = path.resolve(APP_ROOT, "..", "..", "packages", "data-model", "shapes");
const SHAPES_OUTPUT = path.join(APP_ROOT, "generated", "shapes-artifacts.json");

const JSONLD_CONTEXT = {
  cred: "https://www.w3.org/2018/credentials#",
  dcterms: "http://purl.org/dc/terms/",
  mort: MORT_NAMESPACE,
  owl: "http://www.w3.org/2002/07/owl#",
  rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
  rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  skos: "http://www.w3.org/2004/02/skos/core#",
  xsd: "http://www.w3.org/2001/XMLSchema#",
};

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function compactIri(iri) {
  for (const [prefix, namespace] of Object.entries(JSONLD_CONTEXT)) {
    if (iri.startsWith(namespace)) return `${prefix}:${iri.slice(namespace.length)}`;
  }
  return iri;
}

function termRow(term) {
  const details = [];
  if (term.subClassOf.length > 0) {
    details.push(`subclass of ${term.subClassOf.map(compactIri).join(", ")}`);
  }
  if (term.range) details.push(`range ${compactIri(term.range)}`);
  if (term.inScheme) details.push(`in scheme ${compactIri(term.inScheme)}`);
  const seeAlso = term.seeAlso
    .map((iri) => `<a href="${escapeHtml(iri)}">${escapeHtml(compactIri(iri))}</a>`)
    .join(", ");
  return `      <tr id="${escapeHtml(term.localName)}">
        <td><a href="#${escapeHtml(term.localName)}"><code>mort:${escapeHtml(term.localName)}</code></a></td>
        <td>${escapeHtml(term.kind)}</td>
        <td>${escapeHtml(term.label)}</td>
        <td>${escapeHtml(term.comment)}${details.length > 0 ? `<br /><small>${escapeHtml(details.join(" · "))}</small>` : ""}${seeAlso ? `<br /><small>See also: ${seeAlso}</small>` : ""}</td>
      </tr>`;
}

function htmlDocument(terms, { version, license }) {
  const rows = terms.map(termRow).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>Solid Mortgage Showcase vocabulary and data model (mort)</title>
  <style>
    :root { color-scheme: light dark; }
    body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 72rem; padding: 0 1rem; line-height: 1.5; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid color-mix(in srgb, currentColor 25%, transparent); padding: 0.5rem; text-align: left; vertical-align: top; }
    code { word-break: break-all; }
    tr:target { outline: 2px solid currentColor; }
    .formats { font-size: 0.9rem; }
  </style>
</head>
<body>
  <main>
    <h1>Solid Mortgage Showcase vocabulary and data model</h1>
    <p>
      Namespace <code>${escapeHtml(MORT_NAMESPACE)}</code> (prefix <code>mort:</code>).
      This is a hash namespace: every term is a fragment of this document, so dereferencing a
      term IRI returns this document with the term&#39;s definition addressable by its anchor.
    </p>
    <p class="formats">
      Also available as <a href="/mort" type="text/turtle">Turtle</a> and
      <a href="/mort" type="application/ld+json">JSON-LD</a> via content negotiation on
      <code>${escapeHtml(MORT_ONTOLOGY_IRI)}</code> (<code>Accept: text/turtle</code> or
      <code>Accept: application/ld+json</code>).
    </p>
    <p>
      It defines the terms that FIBO, schema.org, W3C VC&#160;2.0, DPV and ODRL do not provide,
      and describes the records the demonstrations keep in pods. The rules for each record are in
      the <a href="/mort/shapes">shapes derived from this ontology</a>; the
      <a href="/shapes">shapes the demonstrations check against</a> are built from those.
      Part of a concept demonstration, not affiliated with or endorsed by any organisation
      named in term documentation.
    </p>
    <p>
      Version <a href="/mort/${escapeHtml(version)}">${escapeHtml(version)}</a>, modelled and
      released with <a href="https://github.com/standards-concord/standards-concord">Concord</a>.${
        license
          ? `\n      Licence: <a href="${escapeHtml(license)}">${escapeHtml(license)}</a>.`
          : ""
      }
    </p>
    <table>
      <thead>
        <tr><th scope="col">Term</th><th scope="col">Kind</th><th scope="col">Label</th><th scope="col">Definition</th></tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </main>
</body>
</html>
`;
}

const turtle = await readFile(VOCAB_TTL, "utf8");
const quads = parseVocab(turtle);
const terms = buildTermModel(quads);
const facts = ontologyFacts(quads);
if (terms.length === 0) throw new Error(`no mort: terms found in ${VOCAB_TTL}`);

const nquads = await serialize(quads, { format: "application/n-quads" });
const expanded = await jsonld.fromRDF(nquads);
const compacted = await jsonld.compact(expanded, JSONLD_CONTEXT);

await mkdir(path.dirname(OUTPUT), { recursive: true });
await writeFile(
  OUTPUT,
  `${JSON.stringify(
    {
      turtle,
      jsonld: `${JSON.stringify(compacted, null, 2)}\n`,
      html: htmlDocument(terms, facts),
      version: facts.version,
      termCount: terms.length,
    },
    null,
    2,
  )}\n`,
);
console.log(`generated ${path.relative(APP_ROOT, OUTPUT)} (${terms.length} terms)`);

function shapeRow(shape, prefix) {
  const details = [];
  if (shape.targetClasses.length > 0) {
    details.push(`targets ${shape.targetClasses.map(compactIri).join(", ")}`);
  }
  if (shape.nodes.length > 0) details.push(`conforms to ${shape.nodes.map(compactIri).join(", ")}`);
  return `      <tr id="${escapeHtml(shape.localName)}">
        <td><a href="#${escapeHtml(shape.localName)}"><code>${prefix}:${escapeHtml(shape.localName)}</code></a></td>
        <td>${escapeHtml(details.join(" · "))}</td>
        <td>${shape.closed ? "closed" : "open"}</td>
        <td>${shape.propertyCount}</td>
        <td><code>${escapeHtml(shape.file)}</code></td>
      </tr>`;
}

function shapesHtmlDocument(shapes, { title, prefix, namespace, documentIri, intro }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>${title} (${prefix})</title>
  <style>
    :root { color-scheme: light dark; }
    body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 72rem; padding: 0 1rem; line-height: 1.5; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid color-mix(in srgb, currentColor 25%, transparent); padding: 0.5rem; text-align: left; vertical-align: top; }
    code { word-break: break-all; }
    tr:target { outline: 2px solid currentColor; }
    .formats { font-size: 0.9rem; }
  </style>
</head>
<body>
  <main>
    <h1>${title}</h1>
    <p>
      Namespace <code>${escapeHtml(namespace)}</code> (prefix <code>${prefix}:</code>).
      ${intro} This is a hash namespace: every shape is a fragment of this document.
    </p>
    <p class="formats">
      Also available as <a href="${escapeHtml(new URL(documentIri).pathname)}" type="text/turtle">Turtle</a> and
      <a href="${escapeHtml(new URL(documentIri).pathname)}" type="application/ld+json">JSON-LD</a> via content negotiation on
      <code>${escapeHtml(documentIri)}</code>. Terms: <a href="/mort">mort vocabulary</a>.
      Part of a concept demonstration with fictional organisations.
    </p>
    <table>
      <thead>
        <tr><th scope="col">Shape</th><th scope="col">Targets and references</th><th scope="col">Closed</th><th scope="col">Properties</th><th scope="col">Source</th></tr>
      </thead>
      <tbody>
${shapes.map((shape) => shapeRow(shape, prefix)).join("\n")}
      </tbody>
    </table>
  </main>
</body>
</html>
`;
}

async function writeShapes(output, sources, page) {
  const bundle = bundleShapes(sources, page.namespace);
  const shapes = buildShapeModel(bundle.quads, bundle.shapeFiles, page.namespace);
  if (shapes.length === 0) throw new Error(`no node shapes of ${page.namespace} found`);
  const expanded = await jsonld.fromRDF(
    await serialize(bundle.quads, { format: "application/n-quads" }),
  );
  const compacted = await jsonld.compact(expanded, bundle.prefixes);
  const artifacts = {
    turtle: page.verbatim ? sources[0].turtle : await toTurtle(bundle.quads, bundle.prefixes),
    jsonld: `${JSON.stringify(compacted, null, 2)}\n`,
    html: shapesHtmlDocument(shapes, page),
    shapeCount: shapes.length,
  };
  await writeFile(output, `${JSON.stringify(artifacts, null, 2)}\n`);
  console.log(`generated ${path.relative(APP_ROOT, output)} (${shapes.length} shapes)`);
}

await writeShapes(SHAPES_OUTPUT, await readShapeSources(SHAPES_DIR), {
  title: "Solid Mortgage Showcase SHACL shapes",
  prefix: "mshape",
  namespace: SHAPES_NAMESPACE,
  documentIri: SHAPES_DOCUMENT_IRI,
  intro: `Every pod resource the demo writes must conform to one of these shapes; credentials name
      theirs with <code>cred:credentialSchema</code>.`,
});
await writeShapes(
  RELEASE_SHAPES_OUTPUT,
  [
    {
      file: path.basename(RELEASE_SHAPES_TTL),
      turtle: await readFile(RELEASE_SHAPES_TTL, "utf8"),
    },
  ],
  {
    title: "Shapes derived from the Solid Mortgage Showcase ontology",
    prefix: "mortsh",
    namespace: RELEASE_SHAPES_NAMESPACE,
    documentIri: RELEASE_SHAPES_DOCUMENT_IRI,
    intro: `Concord derives these shapes from the ontology. The <a href="/shapes">shapes the
      demonstrations check against</a> are built from them.`,
    verbatim: true,
  },
);
