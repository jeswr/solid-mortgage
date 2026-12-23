// AUTHORED-BY Claude Opus 5.5
/**
 * The published SHACL shapes document (sm-cni).
 *
 * Every pod resource the demo writes names its shape with an IRI in the
 * `mshape:` hash namespace (credentials carry it as `cred:credentialSchema`),
 * so `https://solid-mortgage-vocab.vercel.app/shapes` must serve one document
 * that defines every such shape. The source of truth is
 * packages/data-model/shapes/*.ttl; this module parses each file with n3 and
 * re-serialises the merged quads with n3.Writer. Re-serialising drops source
 * comments, which may name the organisations a shape was modelled on.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { DataFactory, Parser, Writer } from "n3";

export const SHAPES_NAMESPACE = "https://solid-mortgage-vocab.vercel.app/shapes#";
export const SHAPES_DOCUMENT_IRI = "https://solid-mortgage-vocab.vercel.app/shapes";
/** The SHACL a Concord release carries, from which the shapes above are built. */
export const RELEASE_SHAPES_NAMESPACE = "https://solid-mortgage-vocab.vercel.app/mort/shapes#";
export const RELEASE_SHAPES_DOCUMENT_IRI = "https://solid-mortgage-vocab.vercel.app/mort/shapes";

const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const SH = "http://www.w3.org/ns/shacl#";

/** Reads every `*.ttl` file of a shapes directory, sorted by file name. */
export async function readShapeSources(directory) {
  const files = (await readdir(directory)).filter((file) => file.endsWith(".ttl")).sort();
  if (files.length === 0) throw new Error(`no .ttl shape documents found in ${directory}`);
  return Promise.all(
    files.map(async (file) => ({
      file,
      turtle: await readFile(path.join(directory, file), "utf8"),
    })),
  );
}

/**
 * Parses and merges shape sources. A prefix bound to two different namespaces
 * is an error: the bundled document could not declare both. Blank nodes are
 * relabelled `s<file index>_<n>` in order of appearance: unique across files,
 * and independent of n3's process-wide blank-node counter, so the served
 * document is byte-stable whatever else the process parsed first.
 */
export function bundleShapes(sources, namespace = SHAPES_NAMESPACE) {
  const quads = [];
  const prefixes = {};
  const shapeFiles = new Map();
  for (const [index, { file, turtle }] of sources.entries()) {
    const labels = new Map();
    const relabel = (term) => {
      if (term.termType !== "BlankNode") return term;
      if (!labels.has(term.value)) {
        labels.set(term.value, DataFactory.blankNode(`s${index}_${labels.size}`));
      }
      return labels.get(term.value);
    };
    const parsed = new Parser({ format: "text/turtle" }).parse(turtle, null, (prefix, iri) => {
      const existing = prefixes[prefix];
      if (existing !== undefined && existing !== iri.value) {
        throw new Error(`prefix ${prefix}: is bound to ${existing} and ${iri.value} (${file})`);
      }
      prefixes[prefix] = iri.value;
    });
    for (const quad of parsed) {
      if (
        quad.subject.termType === "NamedNode" &&
        quad.subject.value.startsWith(namespace) &&
        quad.predicate.value === RDF_TYPE &&
        quad.object.value === `${SH}NodeShape`
      ) {
        const previous = shapeFiles.get(quad.subject.value);
        if (previous !== undefined && previous !== file) {
          throw new Error(`${quad.subject.value} is declared in ${previous} and ${file}`);
        }
        shapeFiles.set(quad.subject.value, file);
      }
    }
    for (const quad of parsed) {
      quads.push(
        DataFactory.quad(relabel(quad.subject), quad.predicate, relabel(quad.object), quad.graph),
      );
    }
  }
  return { quads, prefixes, shapeFiles };
}

/** Serialises quads to Turtle with n3.Writer. */
export function toTurtle(quads, prefixes) {
  return new Promise((resolve, reject) => {
    const writer = new Writer({ format: "text/turtle", prefixes });
    writer.addQuads(quads);
    writer.end((error, result) => (error ? reject(error) : resolve(result)));
  });
}

/** Every node shape the bundle declares, in IRI order, for the HTML page. */
export function buildShapeModel(quads, shapeFiles, namespace = SHAPES_NAMESPACE) {
  const objectsOf = (subject, predicate) =>
    quads
      .filter((quad) => quad.subject.value === subject && quad.predicate.value === predicate)
      .map((quad) => quad.object.value);
  return [...shapeFiles.keys()]
    .sort((a, b) => a.localeCompare(b))
    .map((iri) => ({
      iri,
      localName: iri.slice(namespace.length),
      file: shapeFiles.get(iri),
      targetClasses: objectsOf(iri, `${SH}targetClass`),
      closed: objectsOf(iri, `${SH}closed`).includes("true"),
      propertyCount: objectsOf(iri, `${SH}property`).length,
      nodes: objectsOf(iri, `${SH}node`),
    }));
}
