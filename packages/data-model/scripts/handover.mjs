// AUTHORED-BY GPT-6.3 Astra
/** Bind the medication handover model to the FHIR R5 RDF the pods already contain. */
import { isDeepStrictEqual } from "node:util";

const SH = "http://www.w3.org/ns/shacl#";
const RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";
const INTEGER = "http://www.w3.org/2001/XMLSchema#integer";
const BOOLEAN = "http://www.w3.org/2001/XMLSchema#boolean";
const MORT = "https://solid-mortgage-vocab.vercel.app/mort#";
export const FHIR = "http://hl7.org/fhir/";
export const ORDERED_LIST = "https://solid-mortgage-vocab.vercel.app/mort/shapes#OrderedList";
const ORDERED = "https://w3id.org/linkml/list_elements_ordered";

// Only these names cross the boundary. In particular, the summary has a list of subjects
// while a statement has one subject. Concord sets order on a property across all records.
const fields = `activity actor actualPeriod adherence agent author authoredOn authorizingPrescription
  category clinicalStatus code coding concept criticality date dateAsserted display dosage
  dosageInstruction end entry id intent link medication nodeRole note onBehalfOf patient performer
  quantity reason recorded recordedDate reference requester section serviceProvider start status
  subject system target text title type unit value verificationStatus whenHandedOver who why`;
const elements = new Map(
  fields.split(/\s+/).map((key) => [`handover${key[0].toUpperCase()}${key.slice(1)}`, key]),
);
elements.set("handoverSummarySubject", "subject");
elements.set("handoverPrimitive", "v");
elements.set("HandoverTreeRoot", "treeRoot");
export const isHandoverTerm = (name) => elements.has(name);

function element(term) {
  const key =
    term.termType === "NamedNode" && term.value.startsWith(MORT)
      ? elements.get(term.value.slice(MORT.length))
      : undefined;
  if (!key) throw new Error(`no FHIR binding for ${term.value}`);
  return { termType: "NamedNode", value: FHIR + key };
}

const dataValue = (term) => (term.termType === "Literal" ? term : element(term));

// A qualified count puts its code list one level below the property shape.
function bindValues([predicate, object]) {
  switch (predicate) {
    case `${SH}hasValue`:
      return [predicate, dataValue(object)];
    case `${SH}in`:
      return [predicate, { termType: "List", items: object.items.map(dataValue) }];
    case `${SH}qualifiedValueShape`:
      return [predicate, { termType: "Node", entries: object.entries.map(bindValues) }];
    default:
      return [predicate, object];
  }
}

const restStar = new Set([[`${SH}zeroOrMorePath`, `${RDF}rest`]]);

// Compare a blank-node tree by its statements, independent of blank-node IDs and triple order.
function tree(entries) {
  return new Set(
    entries.map(([p, o]) => {
      if (o.termType === "Node") return [p, tree(o.entries)];
      if (o.termType === "NamedNode") return [p, o.value];
      if (o.datatype?.value === INTEGER && ["0", "1"].includes(o.value))
        return [p, Number(o.value)];
      throw new Error("unrecognised term in Concord's ordered list check");
    }),
  );
}

/**
 * Concord 0.76 also requires complete list cells ending at rdf:nil. The handover contract
 * checks the head and reachable values only. Recognise precisely the extra check we omit,
 * so a changed helper or any other untargeted shape is never silently discarded.
 */
export function checkOrderedList(entries) {
  const max = (name, count) => [
    `${SH}property`,
    new Set([
      [`${SH}path`, RDF + name],
      [`${SH}maxCount`, count],
    ]),
  ];
  const expected = new Set([
    [`${RDF}type`, `${SH}NodeShape`],
    [
      `${SH}property`,
      new Set([
        [`${SH}path`, restStar],
        [`${SH}hasValue`, `${RDF}nil`],
        [`${SH}node`, new Set([max("first", 1), max("rest", 1)])],
      ]),
    ],
    [
      `${SH}property`,
      new Set([
        [`${SH}path`, restStar],
        [`${SH}qualifiedMaxCount`, 1],
        [`${SH}qualifiedValueShape`, new Set([max("first", 0)])],
      ]),
    ],
  ]);
  if (!isDeepStrictEqual(tree(entries), expected))
    throw new Error("unrecognised Concord ordered list check");
}

/** Translate the two path forms used by the handover, retaining each list's head separately. */
export function handoverProperties(properties, model, hasListShape) {
  const ordered = (iri) =>
    model
      .getObjects(iri, ORDERED, null)
      .some((t) => t.datatype?.value === BOOLEAN && ["true", "1"].includes(t.value));
  const heads = new Map();
  const members = new Map();
  const result = [];
  for (const { entries } of properties) {
    const rules = new Map(entries);
    if (rules.size !== entries.length) throw new Error("repeated rule on a handover field");
    const path = rules.get(`${SH}path`);
    if (!path) throw new Error("missing path on a handover field");
    const steps = path.items;
    const first = steps?.[0] ?? path;
    const at = first.value;
    const field = element(first);
    if (ordered(at)) {
      if (!steps) {
        const max = rules.get(`${SH}maxCount`);
        const check = rules.get(`${SH}node`);
        if (
          !hasListShape ||
          heads.has(at) ||
          check?.termType !== "NamedNode" ||
          check.value !== ORDERED_LIST ||
          max?.datatype?.value !== INTEGER ||
          max.value !== "1" ||
          entries.some(
            ([p]) => ![`${SH}path`, `${SH}maxCount`, `${SH}node`, `${SH}message`].includes(p),
          )
        )
          throw new Error(`unexpected list head for ${at}`);
        heads.set(at, rules);
        rules.delete(`${SH}node`);
        rules.delete(`${SH}message`);
      } else {
        if (
          members.has(at) ||
          steps.length !== 3 ||
          steps[2].termType !== "NamedNode" ||
          steps[2].value !== `${RDF}first` ||
          !isDeepStrictEqual(tree(steps[1].entries ?? []), restStar)
        )
          throw new Error(`unexpected list member path for ${at}`);
        members.set(at, rules);
      }
    } else if (steps) {
      if (
        steps.length !== 2 ||
        steps.some((step) => step.termType !== "NamedNode" || ordered(step.value)) ||
        !rules.has(`${SH}in`)
      )
        throw new Error(`unexpected linked field path for ${at}`);
    }
    rules.set(
      `${SH}path`,
      steps
        ? {
            termType: "List",
            items: steps.length === 2 ? steps.map(element) : [field, ...steps.slice(1)],
          }
        : field,
    );
    result.push(rules);
  }
  for (const at of new Set([...heads.keys(), ...members.keys()])) {
    if (!heads.has(at) || !members.has(at)) throw new Error(`incomplete list rules for ${at}`);
    // A required member implies a required head. Keep both diagnostics on a missing list.
    const min = members.get(at).get(`${SH}minCount`);
    if (min?.value === "1") heads.get(at).set(`${SH}minCount`, min);
  }
  return result.map((rules) => ({ entries: [...rules].map(bindValues) }));
}
