// AUTHORED-BY Claude Opus 5.6
/** The shapes come from the pinned Concord release, and nothing it says is dropped unnoticed. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DataFactory, Parser, Store } from "n3";
import { Validator } from "shacl-engine";
import { describe, expect, test } from "vitest";
import { buildDocuments } from "../scripts/build-shapes.mjs";
import { assertPinned, nextPin, pinFor } from "../scripts/release.mjs";

const PACKAGE_ROOT = path.resolve(import.meta.dirname, "..");
const VOCAB = path.resolve(PACKAGE_ROOT, "..", "..", "vocab");

test("the shape documents match the pinned release and its additions", () => {
  execFileSync(process.execPath, ["scripts/build-shapes.mjs", "--check"], {
    cwd: PACKAGE_ROOT,
    stdio: "pipe",
  });
});

describe("the pin", () => {
  const files = {
    ontology: readFileSync(path.join(VOCAB, "mort.ttl"), "utf8"),
    shacl: readFileSync(path.join(VOCAB, "mort.shacl.ttl"), "utf8"),
  };
  const pin = JSON.parse(readFileSync(path.join(VOCAB, "concord.json"), "utf8"));

  test("refuses an edited copy", () => {
    expect(() => assertPinned(files, pin)).not.toThrow();
    for (const name of ["ontology", "shacl"] as const)
      expect(() => assertPinned({ ...files, [name]: `${files[name]}# edited\n` }, pin)).toThrow(
        /is not the file of release/,
      );
  });

  test("refuses the shapes of another release", () => {
    const shacl = files.shacl.replace(`/mort/${pin.version}>`, "/mort/0.0.1>");
    expect(() => pinFor({ ...files, shacl })).toThrow(/derived from .*0\.0\.1/);
  });

  test("refuses other files under a version already pinned", () => {
    expect(nextPin(files, pin)).toEqual(pin);
    const ontology = `${files.ontology}# another\n`;
    expect(() => nextPin({ ...files, ontology }, pin)).toThrow(/already pinned/);
  });
});

test("a release can't replace a later one", () => {
  const files = {
    ontology: readFileSync(path.join(VOCAB, "mort.ttl"), "utf8"),
    shacl: readFileSync(path.join(VOCAB, "mort.shacl.ttl"), "utf8"),
  };
  const { version, ...rest } = pinFor(files);
  expect(() => nextPin(files, { ...rest, version: `10.${version}` })).toThrow(/is older than/);
});

describe("building shapes", () => {
  const PREFIXES = `
    @prefix sh: <http://www.w3.org/ns/shacl#> .
    @prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
    @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
    @prefix schema: <https://schema.org/> .
    @prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#> .
    @prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#> .`;
  const build = (
    rules: string,
    { additions = "", role = false, extraShapes = "" } = {},
  ): string | undefined =>
    buildDocuments({
      ontology: `${PREFIXES} mort:ServiceOrder rdfs:subClassOf schema:Order .`,
      shacl: `${PREFIXES} [] a sh:NodeShape ; sh:targetClass mort:ServiceOrder ;
        sh:property [ sh:path schema:name ; ${rules} ] . ${extraShapes}`,
      records: {
        ServiceOrder: {
          shape: "OrderShape",
          document: "order",
          target: "https://schema.org/Order",
          role,
        },
      },
      additions: additions ? { order: `${PREFIXES} ${additions}` } : {},
    }).order;

  test("closes the record and requires the types its data states", () => {
    const own = build("sh:datatype xsd:string ; sh:maxCount 1");
    expect(own).toContain("sh:closed true");
    expect(own).toContain("sh:hasValue mort:ServiceOrder");
    // A role is the model's word for a part something plays, so data states the borrowed type.
    const role = build("sh:datatype xsd:string", { role: true });
    expect(role).toContain("sh:hasValue schema:Order");
    expect(role).not.toContain("mort:ServiceOrder");
  });

  test("reads a whole number and a datatype's family as the one datatype data uses", () => {
    expect(
      build("sh:or ( [ sh:datatype xsd:dateTime ] [ sh:datatype xsd:dateTimeStamp ] )"),
    ).toContain("sh:datatype xsd:dateTime ;");
    expect(() =>
      build("sh:or ( [ sh:datatype xsd:dateTime ] [ sh:datatype xsd:string ] )"),
    ).toThrow(/unrelated datatypes/);
  });

  test.each([
    ["a rule it does not know", "sh:maxExclusive 5", /maxExclusive, which this script can't take/],
    ["a link to something undescribed", "sh:class mort:LoanEstimate", /which is not a record/],
    ["the same rule twice", "sh:maxCount 1, 2", /more than one sh:maxCount/],
    [
      "a rule about a path",
      "sh:maxCount 1 ] ; sh:property [ sh:path [ sh:inversePath schema:url ] ; sh:maxCount 1",
      /about no single property/,
    ],
  ])("refuses %s", (_, rules, message) => {
    expect(() => build(rules)).toThrow(message);
  });

  test("keeps the words Concord gives a rule, and gives other rules none", () => {
    const more = `sh:maxCount 1 ; sh:message "Name it"@en ] ;
      sh:property [ sh:path schema:name ; sh:minCount 1 ; sh:message "Name it"@en ] ;
      sh:property [ sh:path schema:name ; sh:datatype xsd:string`;
    const shapes = build(more)
      ?.split("sh:property")
      .filter((text) => text.includes("schema:name"));
    expect(shapes).toHaveLength(2);
    const [worded] = shapes?.filter((text) => text.includes('sh:message "Name it"@en')) ?? [];
    expect(worded).toContain("sh:minCount 1");
    expect(worded).toContain("sh:maxCount 1");
    expect(worded).not.toContain("sh:datatype");
    // The same rule under the same words is a contradiction, not something to choose from.
    const twice = "sh:maxCount 1 ] ; sh:property [ sh:path schema:name ; sh:maxCount 2";
    expect(() => build(twice)).toThrow(/more than one sh:maxCount/);
  });

  test("asks for a web address only where Concord does", () => {
    expect(build("sh:nodeKind sh:IRI")).toContain("sh:nodeKind sh:IRI");
    expect(build("sh:nodeKind sh:BlankNodeOrIRI")).toContain("sh:nodeKind sh:BlankNodeOrIRI");
    const record = build("sh:class mort:ServiceOrder ; sh:nodeKind sh:IRI");
    expect(record).toContain("sh:node mshape:OrderShape");
    expect(record).toContain("sh:nodeKind sh:IRI");
    expect(build("sh:class mort:ServiceOrder")).toContain("sh:nodeKind sh:BlankNodeOrIRI");
  });

  test("refuses a record in the release that no document takes", () => {
    const extraShapes = `[] a sh:NodeShape ; sh:targetClass mort:LoanEstimate ;
      sh:property [ sh:path schema:name ; sh:minCount 1 ] .`;
    expect(() => build("sh:minCount 1", { extraShapes })).toThrow(/not in records\.json/);
  });

  test.each([
    ["a rule about the whole record", "sh:not [ sh:minCount 1 ]", /shacl#not, which/],
    [
      "a second shape for a record",
      "sh:name 'x' . [] a sh:NodeShape ; sh:targetClass mort:ServiceOrder",
      /two shapes in the release target/,
    ],
    ["a shape without a target", "sh:name 'x' . [] a sh:NodeShape", /has no target class/],
  ])("refuses %s in the release instead of dropping it", (_, text, message) => {
    const extraShapes = `[] a sh:NodeShape ; sh:targetClass mort:LineItem ; ${text} .`;
    expect(() => build("sh:minCount 1", { extraShapes })).toThrow(message);
  });

  test.each([
    ["switch the record off", "sh:deactivated true", /shacl#deactivated/],
    ["add an alternative", "sh:or ( [ ] [ ] )", /is not an addition/],
    ["negate a condition", "sh:not [ ]", /is not an addition/],
    ["lower its severity", "sh:severity sh:Info", /shacl#severity/],
    [
      "switch a nested rule off",
      "sh:not [ sh:property [ sh:path schema:name ; sh:deactivated true ] ]",
      /shacl#deactivated/,
    ],
    [
      "allow another property",
      "sh:property [ sh:path schema:url ]",
      /schema\.org\/url of OrderShape belongs in Concord/,
    ],
    [
      "make a rule about a path",
      "sh:property [ sh:path [ sh:inversePath schema:url ] ; sh:maxCount 1 ]",
      /belongs in Concord/,
    ],
    [
      "give a type rule twice",
      "sh:property [ sh:path <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> ; sh:hasValue schema:A, schema:B ]",
      /more than one sh:hasValue/,
    ],
  ])("an addition can't %s", (_, rule, message) => {
    const additions = `mshape:OrderShape ${rule} .`;
    expect(() => build("sh:nodeKind sh:BlankNodeOrIRI", { additions })).toThrow(message);
  });

  test("refuses shapes Concord marks incomplete", () => {
    expect(() =>
      buildDocuments({
        ontology: "",
        shacl: "# Note: a rule could not be derived\n",
        records: {},
        additions: {},
      }),
    ).toThrow(/incomplete/);
  });

  test("keeps conditions for the same record separate, including their messages", () => {
    const condition = (when: string, then: string) => `
      [] a sh:NodeShape ; sh:targetClass mort:ServiceOrder ;
        sh:description "A condition"@en ; sh:message "${when} needs ${then}"@en ;
        sh:or (
          [ sh:path schema:name ; sh:qualifiedMaxCount 0 ;
            sh:qualifiedValueShape [ sh:in ( schema:${when} ) ] ]
          [ sh:path schema:name ; sh:qualifiedMinCount 1 ;
            sh:qualifiedValueShape [ sh:in ( schema:${then} ) ] ]
        ) .`;
    const extraShapes = condition("A", "B") + condition("B", "A");
    const result = build("sh:maxCount 3", { extraShapes });
    // The vocabulary page lists top-level sh:node values as named parent shapes. Exposing
    // anonymous nodes there would show internal blank-node IDs to the reader.
    expect(result).not.toContain("sh:node [");
    expect(result?.match(/sh:and \(/g)).toHaveLength(1);
    expect(result?.match(/sh:or \(/g)).toHaveLength(2);
    expect(result).toContain('"A needs B"@en');
    expect(result).toContain('"B needs A"@en');
    for (const bad of [
      extraShapes.replace("mort:ServiceOrder", "mort:LineItem"),
      extraShapes.replace("sh:description", "sh:severity sh:Info ; sh:description"),
      extraShapes.replace("sh:path", "sh:deactivated true ; sh:path"),
      extraShapes.replace("sh:qualifiedMinCount 1", "sh:name 'no count'"),
      extraShapes.replace("sh:in", "sh:class schema:Order ; sh:in"),
      extraShapes.replace("sh:or (", "sh:or ( [ ]"),
    ])
      expect(() => build("sh:maxCount 3", { extraShapes: bad })).toThrow();
  });

  test.each([
    ["requires", "sh:hasValue mort:HandoverTreeRoot", true],
    [
      "forbids",
      "sh:qualifiedMaxCount 0 ; sh:qualifiedValueShape [ sh:in ( mort:HandoverTreeRoot ) ]",
      false,
    ],
  ] as const)(
    "a handover rule that %s the tree root checks the FHIR marker",
    async (_, rule, required) => {
      const buildStatement = (restriction: string) =>
        buildDocuments({
          ontology: "",
          shacl: `${PREFIXES} [] a sh:NodeShape ; sh:targetClass mort:HandoverStatement ;
          sh:property [ sh:path mort:handoverNodeRole ; ${restriction} ] .`,
          records: {
            HandoverStatement: {
              shape: "MedicationStatementShape",
              document: "statement",
              target: "http://hl7.org/fhir/MedicationStatement",
              role: "fhir",
            },
          },
          additions: {},
        }).statement;
      const shapes = new Store(new Parser().parse(buildStatement(rule)));
      const validator = new Validator(shapes, {
        factory: { ...DataFactory, dataset: () => new Store() },
      });
      for (const present of [true, false]) {
        const marker = present ? "; fhir:nodeRole fhir:treeRoot" : "";
        const dataset = new Store(
          new Parser().parse(`@prefix fhir: <http://hl7.org/fhir/> .
        [] a fhir:MedicationStatement ${marker} .`),
        );
        expect((await validator.validate({ dataset })).conforms).toBe(present === required);
      }
      expect(() =>
        buildStatement(rule.replace("mort:HandoverTreeRoot", "mort:ServiceOrder")),
      ).toThrow(/no FHIR binding/);
    },
  );

  test("a handover list checks its one head and its members, including linked values", () => {
    const prefixes = `${PREFIXES}
      @prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
      @prefix mortsh: <https://solid-mortgage-vocab.vercel.app/mort/shapes#> .`;
    const ordered = "https://w3id.org/linkml/list_elements_ordered";
    const ontology = `${prefixes} mort:handoverNote <${ordered}> true .`;
    const shacl = `${prefixes}
      mortsh:OrderedList a sh:NodeShape ;
        sh:property [ sh:path [ sh:zeroOrMorePath rdf:rest ] ; sh:hasValue rdf:nil ;
          sh:node [ sh:property [ sh:path rdf:first ; sh:maxCount 1 ] ,
                                [ sh:path rdf:rest ; sh:maxCount 1 ] ] ] ,
          [ sh:path [ sh:zeroOrMorePath rdf:rest ] ; sh:qualifiedMaxCount 1 ;
            sh:qualifiedValueShape [ sh:property [ sh:path rdf:first ; sh:maxCount 0 ] ] ] .
      [] a sh:NodeShape ; sh:targetClass mort:HandoverAnnotation ;
        sh:property [ sh:path mort:handoverNote ; sh:maxCount 1 ; sh:node mortsh:OrderedList ;
                      sh:message "A complete list" ] ,
          [ sh:path ( mort:handoverNote [ sh:zeroOrMorePath rdf:rest ] rdf:first ) ;
            sh:minCount 1 ; sh:class mort:HandoverAnnotation ] ,
          [ sh:path ( mort:handoverText mort:handoverPrimitive ) ; sh:in ( "a" "b" ) ] .`;
    const buildNotes = (source: string, model = ontology) =>
      buildDocuments({
        ontology: model,
        shacl: source,
        records: {
          HandoverAnnotation: { shape: "FhirAnnotationShape", document: "notes", role: "fhir" },
        },
        additions: {},
      }).notes;
    const notes = buildNotes(shacl);
    expect(notes).toContain("sh:path fhir:note");
    expect(notes).toContain("sh:zeroOrMorePath rdf:rest");
    expect(notes).toContain("rdf:first");
    expect(notes).toContain("sh:node mshape:FhirAnnotationShape");
    expect(notes).toContain("sh:path ( fhir:text fhir:v )");
    expect(notes).toContain('sh:in ( "a" "b" )');
    expect(notes).not.toContain("OrderedList");
    expect(notes).not.toContain("A complete list");
    expect(notes).not.toContain("ignoredProperties");
    expect(notes).not.toContain("nodeKind");
    for (const bad of [
      shacl.replace("rdf:nil", "rdf:rest"),
      shacl.replace("sh:maxCount 0", 'sh:maxCount ""^^xsd:integer'),
      shacl.replace("sh:maxCount 0", "sh:maxCount 1"),
      shacl.replace("sh:node mortsh:OrderedList", "sh:node schema:Order"),
      shacl.replace(
        "sh:node mortsh:OrderedList",
        'sh:node "https://solid-mortgage-vocab.vercel.app/mort/shapes#OrderedList"',
      ),
      shacl.replace(
        "sh:node mortsh:OrderedList",
        "sh:deactivated true ; sh:node mortsh:OrderedList",
      ),
      shacl.replace("rdf:rest ] rdf:first", "rdf:first ] rdf:first"),
      shacl.replace(
        "rdf:rest ] rdf:first",
        'rdf:rest ] "http://www.w3.org/1999/02/22-rdf-syntax-ns#first"',
      ),
      shacl.replace("rdf:rest ] rdf:first", "rdf:rest ]"),
      shacl.replace(
        "mort:handoverText mort:handoverPrimitive",
        "mort:handoverNote mort:handoverPrimitive",
      ),
      shacl.replace(
        "mort:handoverText mort:handoverPrimitive",
        "schema:name mort:handoverPrimitive",
      ),
    ])
      expect(() => buildNotes(bad)).toThrow();
    expect(() => buildNotes(shacl, "")).toThrow();
    expect(() => buildNotes(shacl, ontology.replace("true", '"true"'))).toThrow();
  });

  test("additions say which types a record has, and nothing about its other properties", () => {
    const type = "<http://www.w3.org/1999/02/22-rdf-syntax-ns#type>";
    const add = (path: string, rule: string) =>
      `mshape:OrderShape sh:property [ sh:path ${path} ; ${rule} ] .`;
    const typed = build("sh:maxCount 1", { additions: add(type, "sh:in ( schema:Order )") });
    expect(typed).toContain("sh:in ( schema:Order )");
    for (const rule of ["sh:lessThan schema:url", "sh:maxCount 2", 'sh:in ( "a" )'])
      expect(() => build("sh:maxCount 1", { additions: add("schema:name", rule) })).toThrow(
        /belongs in Concord/,
      );
    expect(() =>
      build("sh:maxCount 1", {
        additions: "mshape:OtherShape sh:property [ sh:path schema:name ] .",
      }),
    ).toThrow(/which is not there/);
    expect(() =>
      build("sh:maxCount 1", { additions: "mshape:OrderShape sh:closed false ." }),
    ).toThrow(/is not an addition/);
  });

  test("keeps rules between fields, fixed values and counts per list of codes", () => {
    const built = build(`sh:maxCount 4 ; sh:hasValue true ] ;
      sh:property [ sh:path schema:name ; sh:lessThan schema:url ; sh:message "a"@en ] ;
      sh:property [ sh:path schema:name ; sh:lessThanOrEquals schema:text ; sh:message "b"@en ] ;
      sh:property [ sh:path schema:name ; sh:message "c"@en ; sh:qualifiedMinCount 1 ;
        sh:qualifiedMaxCount 2 ; sh:qualifiedValueShape [ sh:in ( schema:A schema:B ) ]`);
    for (const rule of [
      "sh:hasValue true",
      "sh:lessThan schema:url",
      "sh:lessThanOrEquals schema:text",
      "sh:in ( schema:A schema:B )",
      "sh:qualifiedMinCount 1",
      "sh:qualifiedMaxCount 2",
    ])
      expect(built).toContain(rule);
    // The whole list of codes is not the property's own list.
    expect(built).not.toContain("sh:nodeKind sh:IRI");
    const counts = (shape: string) =>
      build(`sh:qualifiedMinCount 1 ; sh:qualifiedValueShape [ ${shape} ]`);
    expect(() => counts("sh:nodeKind sh:IRI")).toThrow(/not a list of codes/);
    expect(() => counts("sh:in ( schema:A ) ; sh:minLength 9")).toThrow(/not a list of codes/);
    expect(() => counts('sh:in ( "a" )')).toThrow(/not a list of codes/);
    expect(() => counts("sh:in ()")).toThrow(/not a list of codes/);
    // Half a count, or a comparison with a value, is SHACL that checks nothing.
    expect(() => build("sh:qualifiedMinCount 1")).toThrow(/count without its list/);
    expect(() => build("sh:qualifiedValueShape [ sh:in ( schema:A ) ]")).toThrow(
      /list without a count/,
    );
    expect(() => build('sh:lessThan "x"')).toThrow(/not a property/);
  });

  test("takes a web address asked for twice, by a list of codes and by a rule", () => {
    const built = build(
      "sh:nodeKind sh:IRI ] ; sh:property [ sh:path schema:name ; sh:in ( schema:A )",
    );
    expect(built?.match(/sh:nodeKind sh:IRI/g)).toHaveLength(1);
    expect(() =>
      build(
        "sh:nodeKind sh:BlankNodeOrIRI ] ; sh:property [ sh:path schema:name ; sh:in ( schema:A )",
      ),
    ).toThrow(/more than one sh:nodeKind/);
  });
});
