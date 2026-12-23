#!/usr/bin/env node
// AUTHORED-BY Claude Opus 5.6
/**
 * The Concord release this repository uses: vocab/mort.ttl and vocab/mort.shacl.ttl are exact
 * copies of its two files, and vocab/concord.json pins its version and their SHA-256 hashes.
 *
 *   node scripts/release.mjs                  # exit 1 if a copy is not the pinned file
 *   node scripts/release.mjs pull <address>   # take a release and pin it
 *
 * The address is a release's URL or path without its ending: `.ttl` and `.shacl.ttl` are added.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Parser, Store } from "n3";

export const VOCAB_DIR = path.resolve(import.meta.dirname, "..", "..", "..", "vocab");
const PIN_FILE = path.join(VOCAB_DIR, "concord.json");
const ONTOLOGY = "https://solid-mortgage-vocab.vercel.app/mort";
const OWL = "http://www.w3.org/2002/07/owl#";
const SOURCE = "http://purl.org/dc/terms/source";
const FILES = { ontology: "mort.ttl", shacl: "mort.shacl.ttl" };

const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const parse = (turtle) => new Store(new Parser({ format: "text/turtle" }).parse(turtle));

/** The pin two files deserve. Throws unless they are one release of the mort ontology. */
export function pinFor({ ontology, shacl }) {
  const store = parse(ontology);
  const said = (predicate) => store.getObjects(ONTOLOGY, OWL + predicate, null)[0]?.value;
  const version = said("versionInfo");
  if (!version) throw new Error(`the ontology is not a release of ${ONTOLOGY}`);
  const source = parse(shacl).getObjects(null, SOURCE, null)[0]?.value;
  if (!source || source !== said("versionIRI"))
    throw new Error(`the shapes are derived from ${source}, not from ${said("versionIRI")}`);
  return {
    ontology: ONTOLOGY,
    version,
    sha256: { [FILES.ontology]: sha256(ontology), [FILES.shacl]: sha256(shacl) },
  };
}

/** Throws unless the files are the ones the pin names. */
export function assertPinned(files, pin) {
  const found = pinFor(files);
  for (const [name, hash] of Object.entries(found.sha256))
    if (pin.sha256[name] !== hash)
      throw new Error(
        `vocab/${name} is not the file of release ${pin.version} that vocab/concord.json pins. Change the model in Concord and pull the new release.`,
      );
  for (const key of ["ontology", "version"])
    if (found[key] !== pin[key])
      throw new Error(`vocab/concord.json says ${pin[key]}, but the files are ${found[key]}`);
}

const isOlder = (a, b) => a.localeCompare(b, "en", { numeric: true }) < 0;

/** A release replacing the pinned one: a later version, since a published one never changes. */
export function nextPin(files, before) {
  const pin = pinFor(files);
  if (before?.version === pin.version && JSON.stringify(before) !== JSON.stringify(pin))
    throw new Error(`release ${pin.version} is already pinned with different files`);
  if (before && isOlder(pin.version, before.version))
    throw new Error(`release ${pin.version} is older than ${before.version}, which is pinned`);
  return pin;
}

/** The pinned release's files, checked. */
export async function readRelease() {
  const [ontology, shacl, pin] = await Promise.all(
    [path.join(VOCAB_DIR, FILES.ontology), path.join(VOCAB_DIR, FILES.shacl), PIN_FILE].map(
      (file) => readFile(file, "utf8"),
    ),
  );
  assertPinned({ ontology, shacl }, JSON.parse(pin));
  return { ontology, shacl };
}

async function load(address) {
  if (!/^https?:/.test(address)) return readFile(address, "utf8");
  const response = await fetch(address);
  if (!response.ok) throw new Error(`${address} answered ${response.status}`);
  return response.text();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, address] = process.argv.slice(2);
  if (command === "pull" && address) {
    const files = {
      ontology: await load(`${address}.ttl`),
      shacl: await load(`${address}.shacl.ttl`),
    };
    const before = await readFile(PIN_FILE, "utf8").catch(() => "null");
    const pin = nextPin(files, JSON.parse(before));
    for (const [key, name] of Object.entries(FILES))
      await writeFile(path.join(VOCAB_DIR, name), files[key]);
    await writeFile(PIN_FILE, `${JSON.stringify(pin, null, 2)}\n`);
    console.log(`pinned ${pin.ontology} ${pin.version}; now run: pnpm run generate`);
  } else if (command === undefined) {
    await readRelease();
    console.log("vocab/ holds the pinned Concord release");
  } else {
    console.error("usage: node scripts/release.mjs [pull <address>]");
    process.exit(2);
  }
}
