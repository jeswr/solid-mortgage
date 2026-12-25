#!/usr/bin/env node
// AUTHORED-BY Claude Opus 5.6
/**
 * Writes shapes/<document>.ttl from the Concord release in vocab/.
 *
 * Concord derives SHACL from the ontology: which properties each record has, how many, their
 * datatypes, ranges and codes, and what to tell someone whose data breaks a rule. That is the
 * rules' source of truth. This script turns it into the closed resource contracts the demos
 * validate against, and adds what the ontology can't say:
 *
 *   vocab/mort.shacl.ttl      the release's shapes (never edited)
 *   vocab/mort.ttl            the release's ontology, read for each record's superclasses
 *   shapes/records.json       which shape and document each record becomes, and its target class
 *   shapes/additions/*.ttl    extra SHACL: rules about types, a condition, SPARQL
 *
 *   node scripts/build-shapes.mjs          # (re)write the shape documents
 *   node scripts/build-shapes.mjs --check  # exit 1 if a committed document drifted
 *
 * It refuses anything it does not understand instead of dropping it. The FHIR documents are
 * written by hand (see shapes/README.md) and are left alone.
 */
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Parser, Store } from "n3";
import { checkOrderedList, FHIR, handoverProperties, ORDERED_LIST } from "./handover.mjs";
import { readRelease } from "./release.mjs";

const PACKAGE_ROOT = path.resolve(import.meta.dirname, "..");
const SHAPES_DIR = path.join(PACKAGE_ROOT, "shapes");
const ADDITIONS_DIR = path.join(SHAPES_DIR, "additions");

const SH = "http://www.w3.org/ns/shacl#";
const XSD = "http://www.w3.org/2001/XMLSchema#";
const RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";
const RDF_TYPE = `${RDF}type`;
const SUB_CLASS_OF = "http://www.w3.org/2000/01/rdf-schema#subClassOf";
const MORT = "https://solid-mortgage-vocab.vercel.app/mort#";
const MSHAPE = "https://solid-mortgage-vocab.vercel.app/shapes#";
const VERIFIABLE_CREDENTIAL = "https://www.w3.org/2018/credentials#VerifiableCredential";
const PROOF = "https://w3id.org/security#proof";

const HEADER = `# Generated from the Concord release in vocab/ by packages/data-model/scripts/build-shapes.mjs.
# DO NOT EDIT: change the model in Concord, or shapes/additions/ for what Concord can't say.
`;

/** Prefixes of the written documents. A document declares only those it uses. */
const PREFIXES = {
  sh: SH,
  xsd: XSD,
  rdf: RDF,
  mort: MORT,
  mshape: MSHAPE,
  fhir: FHIR,
  schema: "https://schema.org/",
  dcterms: "http://purl.org/dc/terms/",
  cred: "https://www.w3.org/2018/credentials#",
  status: "https://www.w3.org/ns/credentials/status#",
  sec: "https://w3id.org/security#",
  odrl: "http://www.w3.org/ns/odrl/2/",
  dpv: "https://w3id.org/dpv#",
  prov: "http://www.w3.org/ns/prov#",
  foaf: "http://xmlns.com/foaf/0.1/",
  ldp: "http://www.w3.org/ns/ldp#",
  pim: "http://www.w3.org/ns/pim/space#",
  as: "https://www.w3.org/ns/activitystreams#",
  dcat: "http://www.w3.org/ns/dcat#",
  dprod: "https://ekgf.github.io/dprod/",
  locn: "http://www.w3.org/ns/locn#",
  "cmns-id": "https://www.omg.org/spec/Commons/Identifiers/",
  "cmns-txt": "https://www.omg.org/spec/Commons/TextDatatype/",
  "fibo-be-le-lei": "https://spec.edmcouncil.org/fibo/ontology/BE/LegalEntities/LEIEntities/",
  "fibo-be-le-lp": "https://spec.edmcouncil.org/fibo/ontology/BE/LegalEntities/LegalPersons/",
  "fibo-be-oac-exec":
    "https://spec.edmcouncil.org/fibo/ontology/BE/OwnershipAndControl/Executives/",
  "fibo-be-oac-opty":
    "https://spec.edmcouncil.org/fibo/ontology/BE/OwnershipAndControl/OwnershipParties/",
  "fibo-fbc-dae-dbt": "https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/",
  "fibo-fnd-arr-asmt": "https://spec.edmcouncil.org/fibo/ontology/FND/Arrangements/Assessments/",
  "fibo-fnd-arr-rep": "https://spec.edmcouncil.org/fibo/ontology/FND/Arrangements/Reporting/",
  "fibo-fnd-plc-rp": "https://spec.edmcouncil.org/fibo/ontology/FND/Places/RealProperty/",
  "fibo-fnd-rel-rel": "https://spec.edmcouncil.org/fibo/ontology/FND/Relations/Relations/",
  "fibo-loan-ln-app":
    "https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/LoanApplications/",
  "fibo-loan-ln-ln": "https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/Loans/",
  "fibo-loan-reln-mtg": "https://spec.edmcouncil.org/fibo/ontology/LOAN/RealEstateLoans/Mortgages/",
  "fibo-loan-reln-org":
    "https://spec.edmcouncil.org/fibo/ontology/LOAN/RealEstateLoans/MortgageOrigination/",
};

/**
 * Concord lists beside a datatype every one derived from it, because OWL compares values. The
 * demos write one datatype per property, so a list becomes the type the others derive from.
 */
const FAMILIES = {
  decimal:
    "integer nonPositiveInteger negativeInteger long int short byte nonNegativeInteger unsignedLong unsignedInt unsignedShort unsignedByte positiveInteger",
  integer:
    "nonPositiveInteger negativeInteger long int short byte nonNegativeInteger unsignedLong unsignedInt unsignedShort unsignedByte positiveInteger",
  dateTime: "dateTimeStamp",
  string: "normalizedString token language NMTOKEN Name NCName ID IDREF ENTITY",
};

/** How Concord writes "a whole number": a decimal whose text matches this. Here, xsd:integer. */
const WHOLE_NUMBER = "^[+-]?([0-9]+(\\.0*)?|\\.0+)$";

/** Documents written by hand, because their rules follow RDF lists (see shapes/README.md). */
const HAND_WRITTEN = new Set([
  "allergy-intolerance",
  "discharge-summary",
  "encounter-record",
  "fhir-support",
  "medication-dispense",
  "medication-request",
  "medication-statement",
  "provenance-record",
]);

/** What a shape of the release may hold. */
const RELEASE_PREDICATES = new Set([
  RDF_TYPE,
  ...["targetClass", "name", "codeIdentifier", "property"].map((name) => SH + name),
]);

/** What an addition may say about a whole record. Each can only refuse more. */
const ADDABLE_TO_RECORD = new Set(["property", "sparql", "or", "not"]);

const iri = (value) => ({ termType: "NamedNode", value });
const list = (items) => ({ termType: "List", items });
const isIri = (term) => term?.termType === "NamedNode";

/** A parsed file whose blank nodes are read as trees: {predicate: [value]} and lists. */
function open(turtle, source) {
  let quads;
  try {
    quads = new Parser({ format: "text/turtle" }).parse(turtle);
  } catch (error) {
    throw new Error(`${source} does not parse: ${error.message}`);
  }
  const store = new Store(quads);
  const lists = store.extractLists();
  const read = (term) => {
    if (term.termType !== "BlankNode") return term;
    if (lists[term.value]) return list(lists[term.value].map(read));
    return { termType: "Node", entries: entriesOf(term) };
  };
  const entriesOf = (subject) =>
    store
      .getQuads(subject, null, null, null)
      .map((quad) => [quad.predicate.value, read(quad.object)]);
  return { store, entriesOf };
}

const valuesOf = (entries, name) => entries.filter(([p]) => p === SH + name).map(([, o]) => o);

function only(entries, name, where) {
  const values = valuesOf(entries, name);
  if (values.length > 1) throw new Error(`${where} has more than one sh:${name}`);
  return values[0];
}

function checkCodes(shape, where) {
  const [codes, ...rest] = shape?.entries ?? [];
  if (codes?.[0] !== `${SH}in` || rest.length || !codes[1].items?.every(isIri))
    throw new Error(`${where} counts values that are not a list of codes`);
}

/**
 * Concord gives each implication its own node shape with the record's target. Keep the two
 * branches together on their own member of sh:and. shacl-engine flattens all sh:or lists
 * on the same node into one choice, which would let either implication stand in for both.
 */
function condition(entries, target) {
  const allowed = [RDF_TYPE, `${SH}targetClass`, `${SH}description`, `${SH}message`, `${SH}or`];
  const branches = only(entries, "or", target);
  if (entries.some(([p]) => !allowed.includes(p)) || branches.items?.length !== 2)
    throw new Error(`unsupported condition on ${target}`);
  // "When a code is present, include another" is "zero of these OR at least one of those".
  for (const [i, branch] of branches.items.entries()) {
    const count = i === 0 ? "qualifiedMaxCount" : "qualifiedMinCount";
    const rules = branch.entries ?? [];
    const number = only(rules, count, target);
    if (
      rules.length !== 3 ||
      !isIri(only(rules, "path", target)) ||
      number?.datatype?.value !== `${XSD}integer` ||
      number.value !== (i === 0 ? "0" : "1")
    )
      throw new Error(`unsupported branch of a condition on ${target}`);
    checkCodes(only(rules, "qualifiedValueShape", target), target);
  }
  return {
    termType: "Node",
    entries: entries.filter(([p]) => p === `${SH}or` || p === `${SH}message`),
  };
}

/** The datatype a list of alternatives stands for. */
function datatypeOf(alternatives, whole, where) {
  const types = alternatives.items.map((item) => {
    const [entry, ...rest] = item.termType === "Node" ? item.entries : [];
    if (!entry || rest.length || entry[0] !== `${SH}datatype` || !entry[1].value.startsWith(XSD))
      throw new Error(`${where} allows alternatives that are not plain datatypes`);
    return entry[1].value.slice(XSD.length);
  });
  const [base, ...derived] = types;
  const family = FAMILIES[base]?.split(" ") ?? [];
  if (!derived.every((type) => family.includes(type)))
    throw new Error(`${where} allows unrelated datatypes: ${types.join(", ")}`);
  if (whole && base !== "decimal") throw new Error(`${where} is a whole number of xsd:${base}`);
  return iri(XSD + (whole ? "integer" : base));
}

/** One of Concord's property shapes as this package writes it, by rule. */
function fromConcord(entries, records, where) {
  const out = new Map();
  const pattern = only(entries, "pattern", where)?.value;
  const whole = pattern === WHOLE_NUMBER;
  if (whole && !only(entries, "or", where)) throw new Error(`${where} has no datatype`);
  for (const [predicate, object] of entries) {
    const rule = predicate.startsWith(SH) ? predicate.slice(SH.length) : predicate;
    if (["codeIdentifier", "name", "description"].includes(rule)) continue;
    if (out.has(rule)) throw new Error(`${where} has more than one sh:${rule}`);
    switch (rule) {
      case "path":
      case "minCount":
      case "maxCount":
      case "datatype":
      case "minInclusive":
      case "maxInclusive":
      case "minLength":
      case "maxLength":
      case "message":
      case "hasValue":
      case "qualifiedMinCount":
      case "qualifiedMaxCount":
        out.set(rule, object);
        break;
      case "lessThan":
      case "lessThanOrEquals":
        if (!isIri(object)) throw new Error(`${where} is compared with something not a property`);
        out.set(rule, object);
        break;
      case "qualifiedValueShape":
        checkCodes(object, where);
        out.set(rule, object);
        break;
      case "or":
        if (out.has("datatype") || valuesOf(entries, "datatype").length)
          throw new Error(`${where} asks for a datatype twice`);
        out.set("datatype", datatypeOf(object, whole, where));
        break;
      case "pattern":
        if (!whole) out.set("pattern", object);
        break;
      case "in":
        out.set("in", object);
        if (object.items.every(isIri)) out.set("nodeKind", iri(`${SH}IRI`));
        break;
      case "nodeKind":
        if (![`${SH}IRI`, `${SH}BlankNodeOrIRI`].includes(object.value))
          throw new Error(`${where}: ${object.value}`);
        out.set("nodeKind", object);
        break;
      case "class": {
        // Data never says it is one of the model's records, so the record's shape is checked.
        const record = records.get(object.value);
        if (!record) throw new Error(`${where} links to ${object.value}, which is not a record`);
        // The handover contracts check the nested shape itself. A concept can have no
        // required fields, so adding an implicit node kind here would change verdicts.
        if (record.role !== "fhir" && !only(entries, "nodeKind", where))
          out.set("nodeKind", iri(`${SH}BlankNodeOrIRI`));
        out.set("node", iri(MSHAPE + record.shape));
        break;
      }
      default:
        throw new Error(`${where} uses ${predicate}, which this script can't take`);
    }
  }
  // Either half alone is SHACL that checks nothing.
  const counts = out.has("qualifiedMinCount") || out.has("qualifiedMaxCount");
  if (counts !== out.has("qualifiedValueShape"))
    throw new Error(`${where} has a count without its list of codes, or a list without a count`);
  return out;
}

/** Whether an addition says which types a record has. */
const saysTypes = (entries = []) =>
  valuesOf(entries, "property").some((p) => valuesOf(p.entries, "path")[0]?.value === RDF_TYPE);

/**
 * The property shapes of one property. Concord gives each message a shape of its own, and rules
 * with the same words are one shape here. Asking for a web address twice is no contradiction: a
 * list of codes asks for it, and Concord may too.
 */
function gather(shapes, where) {
  const byMessage = new Map();
  for (const shape of shapes) {
    const words = shape.get("message")?.value ?? "";
    const together = byMessage.get(words) ?? new Map();
    byMessage.set(words, together);
    for (const [rule, object] of shape) {
      if (rule === "message") {
        together.set(rule, object);
        continue;
      }
      const before = together.get(rule);
      if (before && !(isIri(before) && isIri(object) && before.value === object.value))
        throw new Error(`${where} has more than one sh:${rule}`);
      together.set(rule, object);
    }
  }
  return [...byMessage.values()];
}

/** An addition's property shape, by rule. Refuses a repeated rule, as only one could be kept. */
function fromAddition(entries, where) {
  const property = new Map();
  for (const [predicate, object] of entries) {
    const rule = predicate.slice(SH.length);
    if (property.has(rule)) throw new Error(`${where} has more than one sh:${rule}`);
    property.set(rule, object);
  }
  return property;
}

/** Refuses rules that would switch off the shape they are in, at any depth. */
function refuseSwitches(entries, where) {
  for (const [predicate, object] of entries) {
    if (predicate === `${SH}deactivated` || predicate === `${SH}severity`)
      throw new Error(`${where} uses ${predicate}`);
    const nodes = object.termType === "List" ? object.items : [object];
    for (const node of nodes) if (node.termType === "Node") refuseSwitches(node.entries, where);
  }
}

/**
 * Every shape document, as Turtle by file stem.
 * @param {{ontology: string, shacl: string, records: Record<string, {shape: string, document: string, target?: string, role?: boolean | "fhir", open?: boolean}>, additions: Record<string, string>}} input
 */
export function buildDocuments({ ontology, shacl, records: bindings, additions }) {
  const note = /^# Note: .*/m.exec(shacl)?.[0];
  if (note) throw new Error(`the release's shapes are incomplete: ${note}`);
  const model = open(ontology, "mort.ttl").store;
  const derived = open(shacl, "mort.shacl.ttl");
  const records = new Map(Object.entries(bindings).map(([name, r]) => [MORT + name, r]));

  const extra = new Map();
  for (const [document, turtle] of Object.entries(additions)) {
    const file = open(turtle, `additions/${document}.ttl`);
    for (const subject of file.store.getSubjects(null, null, null)) {
      if (subject.termType === "BlankNode") continue;
      const record = [...records.values()].find((r) => MSHAPE + r.shape === subject.value);
      if (record?.document !== document)
        throw new Error(`additions/${document}.ttl adds to ${subject.value}, which is not there`);
      extra.set(subject.value, file.entriesOf(subject));
    }
  }

  const concordShapes = new Map();
  const conditions = new Map();
  let hasListShape = false;
  for (const subject of derived.store.getSubjects(RDF_TYPE, `${SH}NodeShape`, null)) {
    const entries = derived.entriesOf(subject);
    if (subject.value === ORDERED_LIST) {
      checkOrderedList(entries);
      hasListShape = true;
      continue;
    }
    const target = only(entries, "targetClass", subject.value)?.value;
    if (!target) throw new Error(`${subject.value} in the release has no target class`);
    if (only(entries, "or", target)) {
      if (!records.has(target)) throw new Error(`condition on ${target} is not in records.json`);
      conditions.set(target, [...(conditions.get(target) ?? []), condition(entries, target)]);
      continue;
    }
    if (concordShapes.has(target)) throw new Error(`two shapes in the release target ${target}`);
    const unknown = entries.find(([predicate]) => !RELEASE_PREDICATES.has(predicate));
    if (unknown) throw new Error(`${target} uses ${unknown[0]}, which this script can't take`);
    if (!records.has(target) && valuesOf(entries, "property").length)
      throw new Error(`${target} is described in Concord but is not in records.json`);
    concordShapes.set(target, entries);
  }

  const documents = new Map();
  for (const [name, record] of records) {
    const shape = concordShapes.get(name);
    if (!shape) throw new Error(`records.json names ${name}, which the release does not describe`);
    const superclasses = model.getObjects(name, SUB_CLASS_OF, null).filter(isIri);
    const parents = superclasses.filter((s) => records.has(s.value));
    const isCredential = superclasses.some((s) => s.value === VERIFIABLE_CREDENTIAL);
    const handover = record.role === "fhir";
    if (record.open && (!handover || record.target))
      throw new Error(`only a nested handover value can be open: ${name}`);

    const entries = [[RDF_TYPE, iri(`${SH}NodeShape`)]];
    if (record.target) entries.push([`${SH}targetClass`, iri(record.target)]);
    // A role is a part something plays in a record. Data gives its other types, not the role.
    const types = record.role
      ? superclasses.filter((s) => !records.has(s.value))
      : [iri(name), ...superclasses.filter((s) => s.value === VERIFIABLE_CREDENTIAL)];
    if (parents.length) {
      // Closed by the record it is a kind of, which knows all the properties.
      for (const parent of parents)
        entries.push([`${SH}node`, iri(MSHAPE + records.get(parent.value).shape)]);
    } else if (!record.open) {
      entries.push([`${SH}closed`, { termType: "Raw", text: "true" }]);
      // Handover resources accept only the stated FHIR type. Their parts forbid rdf:type.
      const typed = handover || types.length > 0 || saysTypes(extra.get(MSHAPE + record.shape));
      const ignored = [...(typed ? [] : [iri(RDF_TYPE)]), ...(isCredential ? [iri(PROOF)] : [])];
      if (ignored.length) entries.push([`${SH}ignoredProperties`, list(ignored)]);
    }

    const checks = conditions.get(name);
    if (checks) entries.push([`${SH}and`, list(checks)]);
    const properties = [];
    if (handover && record.target)
      properties.push(
        new Map([
          ["path", iri(RDF_TYPE)],
          ["in", list([iri(record.target)])],
        ]),
      );
    if (!parents.length)
      for (const type of types)
        properties.push(
          new Map([
            ["path", iri(RDF_TYPE)],
            ["hasValue", type],
          ]),
        );
    const byPath = new Map();
    const fields = valuesOf(shape, "property");
    const bound = handover ? handoverProperties(fields, model, hasListShape) : fields;
    for (const { entries: rules } of bound) {
      const path = only(rules, "path", name);
      if (!isIri(path) && !(handover && path?.items))
        throw new Error(`${name} has a rule about no single property`);
      const at = path.value ?? path.items.map((step) => step.value ?? "*").join("/");
      const property = fromConcord(rules, records, `${at} on ${name}`);
      byPath.set(at, [...(byPath.get(at) ?? []), property]);
    }
    for (const at of [...byPath.keys()].sort())
      properties.push(...gather(byPath.get(at), `${at} on ${name}`));

    const additionsHere = extra.get(MSHAPE + record.shape) ?? [];
    refuseSwitches(additionsHere, `the addition to ${record.shape}`);
    for (const [predicate, object] of additionsHere) {
      if (!ADDABLE_TO_RECORD.has(predicate.slice(SH.length)))
        throw new Error(`${predicate} of ${record.shape} is not an addition`);
      if (predicate !== `${SH}property`) {
        entries.push([predicate, object]);
        continue;
      }
      const at = only(object.entries, "path", record.shape);
      if (at?.value !== RDF_TYPE)
        throw new Error(`the rule about ${at?.value} of ${record.shape} belongs in Concord`);
      const where = `${at.value} on ${record.shape}`;
      properties.push(fromAddition(object.entries, where));
    }
    for (const property of properties)
      entries.push([
        `${SH}property`,
        { termType: "Node", entries: [...property].map(([rule, o]) => [SH + rule, o]) },
      ]);
    const blocks = documents.get(record.document) ?? [];
    blocks.push([MSHAPE + record.shape, entries]);
    documents.set(record.document, blocks);
  }
  return Object.fromEntries([...documents].sort().map(([name, blocks]) => [name, write(blocks)]));
}

const RULE_ORDER = ["path", "minCount", "maxCount", "datatype", "nodeKind", "node"];
const ruleRank = ([predicate]) => {
  const at = RULE_ORDER.indexOf(predicate.slice(SH.length));
  return predicate === `${SH}message` ? 99 : at < 0 ? RULE_ORDER.length : at;
};

/** Turtle of one document, in the layout the hand-written files used. */
function write(blocks) {
  const used = new Set();
  const compact = (value) => {
    let best;
    for (const [prefix, namespace] of Object.entries(PREFIXES))
      if (value.startsWith(namespace) && /^[A-Za-z][\w-]*$/.test(value.slice(namespace.length)))
        if (!best || namespace.length > PREFIXES[best].length) best = prefix;
    if (!best) return `<${value}>`;
    used.add(best);
    return `${best}:${value.slice(PREFIXES[best].length)}`;
  };
  const escapeText = (text) =>
    text
      .replaceAll("\\", "\\\\")
      .replaceAll('"', '\\"')
      .replaceAll("\n", "\\n")
      .replaceAll("\r", "\\r")
      .replaceAll("\t", "\\t");
  const term = (node, indent) => {
    switch (node.termType) {
      case "Raw":
        return node.text;
      case "NamedNode":
        return compact(node.value);
      case "Literal": {
        const type = node.datatype.value;
        if (type === `${XSD}integer` && /^-?\d+$/.test(node.value)) return node.value;
        if (type === `${XSD}decimal` && /^-?\d+\.\d+$/.test(node.value)) return node.value;
        if (type === `${XSD}boolean`) return node.value;
        const isBlock = /\n/.test(node.value) && !/["\\\r\t]/.test(node.value);
        const text = isBlock ? `"""${node.value}"""` : `"${escapeText(node.value)}"`;
        if (node.language) return `${text}@${node.language}`;
        return type === `${XSD}string` ? text : `${text}^^${compact(type)}`;
      }
      case "List": {
        const items = node.items.map((item) => term(item, `${indent}  `));
        const line = `( ${items.join(" ")} )`;
        if (indent.length + line.length <= 90 && !line.includes("\n")) return line;
        return `(\n${items.map((item) => `${indent}  ${item}`).join("\n")}\n${indent})`;
      }
      case "Node":
        return `[\n${body(
          [...node.entries].sort((a, b) => ruleRank(a) - ruleRank(b)),
          `${indent}  `,
        )}\n${indent}]`;
      default:
        throw new Error(`cannot write a ${node.termType}`);
    }
  };
  const body = (entries, indent) =>
    entries
      .map(([p, o]) => `${indent}${p === RDF_TYPE ? "a" : compact(p)} ${term(o, indent)} ;`)
      .join("\n");
  const text = blocks
    .map(([subject, entries]) => `${compact(subject)}\n${body(entries, "  ").slice(0, -1)}.\n`)
    .join("\n");
  const prefixes = Object.entries(PREFIXES).filter(([prefix]) => used.has(prefix));
  return `${HEADER}${prefixes.map(([p, ns]) => `@prefix ${p}: <${ns}> .`).join("\n")}\n\n${text}`;
}

async function readInput() {
  const additions = {};
  for (const file of (await readdir(ADDITIONS_DIR)).filter((f) => f.endsWith(".ttl")).sort())
    additions[file.slice(0, -4)] = await readFile(path.join(ADDITIONS_DIR, file), "utf8");
  return {
    ...(await readRelease()),
    records: JSON.parse(await readFile(path.join(SHAPES_DIR, "records.json"), "utf8")),
    additions,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const isCheck = process.argv.includes("--check");
  const stale = [];
  const documents = buildDocuments(await readInput());
  for (const file of (await readdir(SHAPES_DIR)).filter((name) => name.endsWith(".ttl"))) {
    const name = file.slice(0, -4);
    if (name in documents || HAND_WRITTEN.has(name)) continue;
    // Left behind, it would still be bundled and enforced.
    const wasBuilt = (await readFile(path.join(SHAPES_DIR, file), "utf8")).startsWith(HEADER);
    if (!wasBuilt) throw new Error(`shapes/${file} is neither built nor listed as hand-written`);
    stale.push(file);
    if (!isCheck) await rm(path.join(SHAPES_DIR, file));
  }
  for (const [name, turtle] of Object.entries(documents)) {
    const file = path.join(SHAPES_DIR, `${name}.ttl`);
    if ((await readFile(file, "utf8").catch(() => "")) === turtle) continue;
    stale.push(`${name}.ttl`);
    if (!isCheck) await writeFile(file, turtle);
  }
  if (isCheck && stale.length) {
    console.error(`stale: ${stale.join(", ")} - run: node scripts/build-shapes.mjs`);
    process.exit(1);
  }
  console.log(
    isCheck ? "shape documents are up to date" : `updated ${stale.length} shape documents`,
  );
}
