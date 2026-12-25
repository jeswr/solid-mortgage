import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Term } from "@rdfjs/types";
import { Parser, type Quad_Object, Store } from "n3";
import { describe, expect, test } from "vitest";
import { type MortgageResourceKind, RESOURCE_TARGET_CLASSES, validate } from "../src/shacl.js";
import { ALL_SHAPES_DOCUMENTS, SHAPES_DOCUMENT_KEYS } from "../src/shapes/shapes.js";
import { MORT, MORT_NAMESPACE } from "../src/vocab/mort.js";
import { ZK_ANCHORABLE_FIELD_IRIS, ZK_FIELD_BUDGETS } from "../src/zk-budgets.js";

const PACKAGE_ROOT = path.resolve(import.meta.dirname, "..");
const SH = "http://www.w3.org/ns/shacl#";
const RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";
const XSD = "http://www.w3.org/2001/XMLSchema#";

function fixture(name: string): string {
  return readFileSync(path.join(PACKAGE_ROOT, "test", "fixtures", `${name}.ttl`), "utf8");
}

function shapesStore(): Store {
  const store = new Store();
  for (const turtle of ALL_SHAPES_DOCUMENTS) {
    store.addQuads(new Parser({ format: "text/turtle" }).parse(turtle));
  }
  return store;
}

test("the shapes module has no unmarked top-level call, so apps' first loads leave it out", () => {
  // The package index re-exports the lists; only the lazily loaded validator reads them. A
  // top-level call a bundler cannot prove pure keeps every shape's Turtle in each app's first
  // load (acceptance test 15).
  const source = readFileSync(path.join(PACKAGE_ROOT, "src", "shapes", "shapes.ts"), "utf8");
  const calls = [...source.matchAll(/^export const \w+[^=]*=\s*(\/\* @__PURE__ \*\/ )?Object\./gm)];
  expect(calls.length).toBe(2);
  for (const call of calls) expect(call[1], call[0]).toBeDefined();
});

test("committed shapes module matches shapes/*.ttl (codegen freshness)", () => {
  execFileSync(process.execPath, ["scripts/generate-shapes.mjs", "--check"], {
    cwd: PACKAGE_ROOT,
    stdio: "pipe",
  });
});

test("every shape document is bundled", () => {
  expect([...SHAPES_DOCUMENT_KEYS].sort()).toEqual([
    "access-request",
    "address-record",
    "adverse-action-notice",
    "agent-profile",
    "allergy-intolerance",
    "appraisal-credential",
    "asset-credential",
    "borrower-profile",
    "cash-flow-credential",
    "claim-case",
    "closed-end-disclosure",
    "closing-disclosure",
    "closing-record",
    "common",
    "consent-receipt",
    "contact-details",
    "credential-pointer",
    "credit-report",
    "credit-score-credential",
    "damage-report",
    "data-product",
    "discharge-summary",
    "document",
    "employment-income-credential",
    "encounter-record",
    "escrow-statement",
    "evidence-of-insurance-credential",
    "fhir-support",
    "identity-credential",
    "inbox-message",
    "kyb-beneficial-ownership-credential",
    "kyb-cdd-decision-record",
    "kyb-common",
    "kyb-officer-authorisation-credential",
    "kyb-organisational-identity-credential",
    "kyc-attestation-credential",
    "loan-application",
    "loan-estimate",
    "medication-dispense",
    "medication-request",
    "medication-statement",
    "motor-incident-report",
    "motor-policy-credential",
    "odrl-policy",
    "other-party-details",
    "payment-mandate",
    "payout-instruction",
    "provenance-record",
    "purchase-agreement",
    "recorded-instrument",
    "recording-receipt",
    "repair-estimate",
    "repair-invoice",
    "repayment-history-credential",
    "score-notice",
    "service-order",
    "servicing-notice",
    "settlement-statement",
    "small-business-loan",
    "subject-property",
    "support",
    "title-clear-credential",
    "title-commitment-credential",
    "trusted-issuer-list",
    "underwriting-decision",
    "vehicle",
    "zk-operand-anchor",
  ]);
});

test("every targeted resource shape is closed", () => {
  const store = shapesStore();
  const targeted = store.getSubjects(`${SH}targetClass`, null, null);
  expect(targeted.length).toBe(65);
  for (const shape of targeted) {
    const closed = store.getObjects(shape, `${SH}closed`, null);
    expect(
      closed.map((term) => term.value),
      `${shape.value} must be sh:closed`,
    ).toEqual(["true"]);
  }
});

// One conforming and one violating fixture per resource shape. The expected
// constraint components pin WHICH rule failed, not just non-conformance.
const cases: readonly {
  name: string;
  expectedViolations: readonly string[];
}[] = [
  {
    name: "borrower-profile",
    expectedViolations: ["InConstraintComponent", "ClosedConstraintComponent"],
  },
  {
    name: "employment-income-credential",
    expectedViolations: ["MaxInclusiveConstraintComponent", "ClosedConstraintComponent"],
  },
  {
    name: "asset-credential",
    expectedViolations: [
      "PatternConstraintComponent",
      "InConstraintComponent",
      "LessThanConstraintComponent",
    ],
  },
  {
    name: "credit-score-credential",
    expectedViolations: ["MaxInclusiveConstraintComponent", "MinCountConstraintComponent"],
  },
  {
    name: "appraisal-credential",
    expectedViolations: ["MinCountConstraintComponent", "SPARQLConstraintComponent"],
  },
  {
    name: "title-clear-credential",
    expectedViolations: ["DatatypeConstraintComponent", "InConstraintComponent"],
  },
  {
    name: "loan-application",
    // OrConstraintComponent: refinance purpose present without a cash-out
    // status trips the conditional cash-out constraint.
    expectedViolations: [
      "QualifiedMinCountConstraintComponent",
      "QualifiedMaxCountConstraintComponent",
      "MaxInclusiveConstraintComponent",
      "OrConstraintComponent",
    ],
  },
  {
    name: "underwriting-decision",
    expectedViolations: ["MinCountConstraintComponent", "InConstraintComponent"],
  },
  {
    name: "closing-record",
    expectedViolations: ["MinCountConstraintComponent", "DatatypeConstraintComponent"],
  },
  {
    name: "consent-receipt",
    expectedViolations: ["InConstraintComponent"],
  },
  {
    name: "zk-operand-anchor",
    expectedViolations: [
      "InConstraintComponent",
      "PatternConstraintComponent",
      "MinCountConstraintComponent",
    ],
  },
  // Static rebuild (decision 0017): design.md section d.9 resources and their companions.
  {
    name: "agent-profile",
    expectedViolations: ["ClosedConstraintComponent", "MaxCountConstraintComponent"],
  },
  {
    name: "contact-details",
    expectedViolations: ["MinCountConstraintComponent", "PatternConstraintComponent"],
  },
  { name: "identity-credential", expectedViolations: ["PatternConstraintComponent"] },
  {
    name: "purchase-agreement",
    expectedViolations: [
      "ClosedConstraintComponent",
      "MinCountConstraintComponent",
      "DatatypeConstraintComponent",
    ],
  },
  {
    name: "subject-property",
    expectedViolations: ["MinInclusiveConstraintComponent", "InConstraintComponent"],
  },
  {
    name: "loan-estimate",
    expectedViolations: ["LessThanConstraintComponent", "MaxInclusiveConstraintComponent"],
  },
  { name: "closing-disclosure", expectedViolations: ["MaxInclusiveConstraintComponent"] },
  {
    name: "score-notice",
    expectedViolations: ["MaxInclusiveConstraintComponent", "InConstraintComponent"],
  },
  { name: "credit-report", expectedViolations: ["NodeKindConstraintComponent"] },
  {
    name: "title-commitment-credential",
    expectedViolations: ["ClosedConstraintComponent", "MinCountConstraintComponent"],
  },
  { name: "evidence-of-insurance-credential", expectedViolations: ["LessThanConstraintComponent"] },
  { name: "settlement-statement", expectedViolations: ["MinCountConstraintComponent"] },
  { name: "recording-receipt", expectedViolations: ["NodeKindConstraintComponent"] },
  {
    name: "recorded-instrument",
    expectedViolations: ["ClosedConstraintComponent", "MinCountConstraintComponent"],
  },
  { name: "servicing-notice", expectedViolations: ["InConstraintComponent"] },
  { name: "escrow-statement", expectedViolations: ["DatatypeConstraintComponent"] },
  { name: "payment-mandate", expectedViolations: ["MaxInclusiveConstraintComponent"] },
  { name: "access-request", expectedViolations: ["InConstraintComponent"] },
  { name: "odrl-policy", expectedViolations: ["MinCountConstraintComponent"] },
  { name: "service-order", expectedViolations: ["InConstraintComponent"] },
  { name: "inbox-message", expectedViolations: ["NodeKindConstraintComponent"] },
  { name: "credential-pointer", expectedViolations: ["PatternConstraintComponent"] },
  { name: "document", expectedViolations: ["MinCountConstraintComponent"] },
  {
    name: "kyc-attestation-credential",
    expectedViolations: ["ClosedConstraintComponent", "InConstraintComponent"],
  },
  {
    name: "trusted-issuer-list",
    expectedViolations: ["MinCountConstraintComponent", "LessThanConstraintComponent"],
  },
  // Small-dollar lending (flows.md section 4).
  {
    name: "cash-flow-credential",
    expectedViolations: ["MaxInclusiveConstraintComponent", "InConstraintComponent"],
  },
  { name: "repayment-history-credential", expectedViolations: ["MinCountConstraintComponent"] },
  { name: "closed-end-disclosure", expectedViolations: ["MaxInclusiveConstraintComponent"] },
  { name: "adverse-action-notice", expectedViolations: ["MinCountConstraintComponent"] },
  { name: "payout-instruction", expectedViolations: ["PatternConstraintComponent"] },
  // Motor claim demo (flows.md section 7).
  {
    name: "motor-incident-report",
    expectedViolations: ["LessThanOrEqualsConstraintComponent", "MinCountConstraintComponent"],
  },
  { name: "other-party-details", expectedViolations: ["PatternConstraintComponent"] },
  {
    name: "damage-report",
    expectedViolations: ["ClosedConstraintComponent", "MinCountConstraintComponent"],
  },
  {
    name: "repair-estimate",
    expectedViolations: ["MinCountConstraintComponent", "NodeConstraintComponent"],
  },
  { name: "repair-invoice", expectedViolations: ["NodeKindConstraintComponent"] },
  { name: "claim-case", expectedViolations: ["InConstraintComponent"] },
  {
    name: "motor-policy-credential",
    expectedViolations: ["NodeConstraintComponent"],
  },
  // Business KYB (demo 3).
  {
    name: "organisational-identity-credential",
    expectedViolations: ["HasValueConstraintComponent", "InConstraintComponent"],
  },
  { name: "officer-authorisation-credential", expectedViolations: ["ClosedConstraintComponent"] },
  {
    name: "beneficial-ownership-credential",
    expectedViolations: ["MaxInclusiveConstraintComponent", "DatatypeConstraintComponent"],
  },
  {
    name: "cdd-decision-record",
    expectedViolations: ["InConstraintComponent", "MinCountConstraintComponent"],
  },
  // Medication handover (flows.md section 5): FHIR R5 in RDF.
  {
    name: "medication-statement",
    expectedViolations: ["InConstraintComponent", "ClosedConstraintComponent"],
  },
  {
    name: "medication-request",
    expectedViolations: ["MinCountConstraintComponent", "InConstraintComponent"],
  },
  {
    name: "medication-dispense",
    expectedViolations: ["MinCountConstraintComponent", "NodeConstraintComponent"],
  },
  {
    name: "allergy-intolerance",
    expectedViolations: ["MinCountConstraintComponent", "InConstraintComponent"],
  },
  { name: "provenance-record", expectedViolations: ["MinCountConstraintComponent"] },
  {
    name: "discharge-summary",
    expectedViolations: ["InConstraintComponent", "MinCountConstraintComponent"],
  },
  {
    name: "encounter-record",
    expectedViolations: ["InConstraintComponent", "ClosedConstraintComponent"],
  },
  // Small business loan (demo 6).
  {
    name: "tax-compliance-credential",
    expectedViolations: ["InConstraintComponent", "PatternConstraintComponent"],
  },
  {
    name: "cash-flow-record",
    expectedViolations: ["MinInclusiveConstraintComponent", "MinCountConstraintComponent"],
  },
  {
    name: "business-loan-terms",
    expectedViolations: ["MaxInclusiveConstraintComponent", "InConstraintComponent"],
  },
  {
    name: "cash-flow-assessment",
    expectedViolations: ["MinCountConstraintComponent", "DatatypeConstraintComponent"],
  },
];

// Generous timeout: the first validation pays comunica's cold start for the
// sh:sparql constraint (over 5s on a cold cache).
const VALIDATE_TIMEOUT_MS = 60_000;

describe.each(cases)("$name", ({ name, expectedViolations }) => {
  const kind = name as MortgageResourceKind;

  test(
    "conforming fixture validates",
    async () => {
      const report = await validate(fixture(`${name}.valid`), { expect: kind });
      expect(report.violations).toEqual([]);
      expect(report.conforms).toBe(true);
    },
    VALIDATE_TIMEOUT_MS,
  );

  test(
    "violating fixture is rejected for the expected reasons",
    async () => {
      const report = await validate(fixture(`${name}.invalid`), { expect: kind });
      expect(report.conforms).toBe(false);
      const components = new Set(
        report.violations.map((violation) => violation.constraintComponent?.split("#")[1]),
      );
      for (const expected of expectedViolations) {
        expect([...components], `${name}.invalid should violate ${expected}`).toContain(expected);
      }
    },
    VALIDATE_TIMEOUT_MS,
  );
});

describe("expect option (untrusted pod RDF must not conform vacuously)", () => {
  test("an empty document fails when a resource kind is expected", async () => {
    const report = await validate("", { expect: "credit-score-credential" });
    expect(report.conforms).toBe(false);
    expect(report.violations[0]?.message).toContain("no credit-score-credential resource found");
  });

  test("a document of the WRONG type fails the expected kind", async () => {
    const report = await validate(fixture("borrower-profile.valid"), {
      expect: "employment-income-credential",
    });
    expect(report.conforms).toBe(false);
  });

  test("a decoy typed node cannot stand in for an untyped root (focusNode)", async () => {
    // The document holds a fully valid credit-score credential (the decoy),
    // but the resource the caller asked about carries no type at all.
    const decoy = fixture("credit-score-credential.valid");
    const root = "https://alex.pod.example/credentials/credit-forged";
    const data = `${decoy}\n<${root}> <https://solid-mortgage-vocab.vercel.app/mort#creditScoreValue> 9999 .`;

    const kindOnly = await validate(data, { expect: "credit-score-credential" });
    expect(kindOnly.conforms).toBe(true); // the documented residual hazard

    const bound = await validate(data, {
      expect: "credit-score-credential",
      focusNode: root,
    });
    expect(bound.conforms).toBe(false);
    expect(bound.violations[0]?.message).toContain(root);
    expect(bound.violations[0]?.focusNode).toBe(root);
  });

  test("focusNode without expect is a usage error", async () => {
    await expect(
      validate("", { focusNode: "https://alex.pod.example/credentials/credit" }),
    ).rejects.toThrow(RangeError);
  });

  test("a typed focusNode is then fully validated by targeting", async () => {
    // Root carries the right type but violates the shape: binding the root
    // must not weaken validation.
    const report = await validate(fixture("credit-score-credential.invalid"), {
      expect: "credit-score-credential",
      focusNode: "https://alex.pod.example/credentials/credit",
    });
    expect(report.conforms).toBe(false);
  });

  test(
    "without expect, an empty document conforms (the documented hazard)",
    async () => {
      const report = await validate("");
      expect(report.conforms).toBe(true);
    },
    VALIDATE_TIMEOUT_MS,
  );

  test("RESOURCE_TARGET_CLASSES matches the shapes' sh:targetClass by document", () => {
    const targetsInShapes = new Set(
      shapesStore()
        .getObjects(null, `${SH}targetClass`, null)
        .map((term) => term.value),
    );
    expect(new Set(Object.values(RESOURCE_TARGET_CLASSES))).toEqual(targetsInShapes);
  });
});

describe("ZK digit budgets (decision 0005) stay in lock-step with the shapes", () => {
  const store = shapesStore();

  function literalNumber(objects: readonly Term[]): number | undefined {
    const [term] = objects;
    return term === undefined ? undefined : Number(term.value);
  }

  test.each([...ZK_FIELD_BUDGETS])(
    "$key bounds match sh:minInclusive/sh:maxInclusive",
    (budget) => {
      const propertyShapes = store.getSubjects(`${SH}path`, budget.iri, null);
      expect(
        propertyShapes.length,
        `${budget.iri} must be constrained by at least one property shape`,
      ).toBeGreaterThanOrEqual(1);
      for (const shape of propertyShapes) {
        expect(literalNumber(store.getObjects(shape, `${SH}minInclusive`, null))).toBe(
          budget.minInclusive,
        );
        expect(literalNumber(store.getObjects(shape, `${SH}maxInclusive`, null))).toBe(
          budget.shapeMaxInclusive ?? budget.maxInclusive,
        );
        const datatypes = store.getObjects(shape, `${SH}datatype`, null);
        expect(datatypes.map((term) => term.value)).toEqual([`${XSD}integer`]);
      }
    },
  );

  test("digit budgets bound their maxima", () => {
    for (const budget of ZK_FIELD_BUDGETS) {
      expect(budget.maxInclusive).toBeLessThanOrEqual(10 ** budget.digits - 1);
      expect(budget.minInclusive).toBeGreaterThanOrEqual(0);
    }
  });

  test("the anchor's sh:in field list equals the budget table (decision 0012)", () => {
    const fieldShapes = store
      .getSubjects(`${SH}path`, MORT.field, null)
      .filter((shape) => store.countQuads(shape, `${SH}in`, null, null) > 0);
    expect(fieldShapes.length).toBe(1);
    const fieldShape = fieldShapes[0];
    expect(fieldShape).toBeDefined();
    if (fieldShape === undefined) return;
    const [listHead] = store.getObjects(fieldShape, `${SH}in`, null);
    expect(listHead).toBeDefined();
    if (listHead === undefined) return;
    const anchorable: string[] = [];
    let node: Quad_Object | undefined = listHead;
    while (node !== undefined && node.value !== `${RDF}nil`) {
      const [first] = store.getObjects(node, `${RDF}first`, null);
      if (first !== undefined) anchorable.push(first.value);
      [node] = store.getObjects(node, `${RDF}rest`, null);
    }
    expect(anchorable.sort()).toEqual([...ZK_ANCHORABLE_FIELD_IRIS].sort());
  });
});

describe("loan purpose and cash-out status", () => {
  const statuses = ["CashOut", "LimitedCashOut", "NoCashOut"];
  const purchase = "fibo-loan-reln-org:MortgageLoanPurpose-RealPropertyPurchase";

  test.each([
    "BusinessOrCommercial",
    "DwellingConstruction",
    "HomeImprovement",
    "LoanRefinancing",
    "MortgageModification",
    "RealPropertyPurchase",
  ])("%s accepts exactly the permitted combinations of cash-out codes", async (purpose) => {
    const application = fixture("loan-application.valid");
    expect(application).toContain(purchase);
    for (let mask = 0; mask < 2 ** statuses.length; mask++) {
      const selected = statuses.filter((_, i) => mask & (1 << i));
      const codes = [
        `fibo-loan-reln-org:MortgageLoanPurpose-${purpose}`,
        ...selected.map((status) => `fibo-loan-reln-org:CashOutStatus-${status}`),
      ];
      const report = await validate(application.replace(purchase, codes.join(", ")), {
        expect: "loan-application",
      });
      expect(report.conforms, codes.join(", ")).toBe(
        selected.length === (purpose === "LoanRefinancing" ? 1 : 0),
      );
      const reasons = report.violations.map((v) => v.message);
      if (purpose === "LoanRefinancing" && !selected.length)
        expect(reasons).toContain("A refinance needs a cash-out status.");
      if (purpose !== "LoanRefinancing" && selected.length)
        expect(reasons).toContain("Only a refinance can have a cash-out status.");
      if (selected.length > 1) expect(reasons).toContain("Choose at most one cash-out status.");
    }
  });
});

// These rules used to be written here, where pulling a release could not remove them. They now come
// from Concord, so a release that lost one would otherwise drop it unnoticed.
describe("the release still holds the rules that used to be written by hand", () => {
  const store = shapesStore();
  const CRED = "https://www.w3.org/2018/credentials#";
  const SCHEMA = "https://schema.org/";
  const DCTERMS = "http://purl.org/dc/terms/";
  const MSHAPE = "https://solid-mortgage-vocab.vercel.app/shapes#";

  function items(head: Term): string[] {
    const found: string[] = [];
    let node: Term | undefined = head;
    while (node !== undefined && node.value !== `${RDF}nil`) {
      const at: Term = node;
      found.push(...store.getObjects(at, `${RDF}first`, null).map((term) => term.value));
      [node] = store.getObjects(at, `${RDF}rest`, null);
    }
    return found.sort();
  }

  /** Every value of one rule about one property of a record. */
  const rules = (shape: string, property: string, rule: string): Term[] =>
    store
      .getObjects(`${MSHAPE}${shape}`, `${SH}property`, null)
      .filter((p) => store.countQuads(p, `${SH}path`, property, null) > 0)
      .flatMap((p) => store.getObjects(p, `${SH}${rule}`, null));
  const values = (shape: string, property: string, rule: string) =>
    rules(shape, property, rule).map((term) => term.value);

  test.each([
    "AppraisalCredentialShape",
    "AssetCredentialShape",
    "BeneficialOwnershipCredentialShape",
    "CashFlowCredentialShape",
    "CreditScoreCredentialShape",
    "EmploymentIncomeCredentialShape",
    "EvidenceOfInsuranceCredentialShape",
    "IdentityCredentialShape",
    "KycAttestationCredentialShape",
    "MotorPolicyCredentialShape",
    "OfficerAuthorisationCredentialShape",
    "OrganisationalIdentityCredentialShape",
    "RepaymentHistoryCredentialShape",
    "TaxComplianceCredentialShape",
    "TitleClearCredentialShape",
    "TitleCommitmentCredentialShape",
    "ZkOperandAnchorShape",
  ])("%s ends after it starts", (shape) => {
    expect(values(shape, `${CRED}validFrom`, "lessThan")).toEqual([`${CRED}validUntil`]);
  });

  test.each([
    ["EvidenceOfInsuranceSubjectShape", `${SCHEMA}validFrom`, "lessThan", `${SCHEMA}validThrough`],
    ["LoanEstimateShape", MORT.applicationDate, "lessThan", `${SCHEMA}expires`],
    ["MotorIncidentReportShape", MORT.occurredAt, "lessThanOrEquals", `${DCTERMS}created`],
    ["MotorPolicySubjectShape", `${SCHEMA}validFrom`, "lessThan", `${SCHEMA}validThrough`],
    ["PaymentHistoryShape", `${SCHEMA}startDate`, "lessThan", `${SCHEMA}endDate`],
    ["TrustedIssuerEntryShape", `${SCHEMA}validFrom`, "lessThan", `${SCHEMA}validThrough`],
    ["TrustedIssuerListShape", `${SCHEMA}datePublished`, "lessThan", `${SCHEMA}validThrough`],
    ["LegalEntityIdentifierShape", MORT.isIllustrativeLei, "hasValue", "true"],
    [
      "BitstringStatusListEntryShape",
      "https://www.w3.org/ns/credentials/status#statusListCredential",
      "pattern",
      "^https?://",
    ],
    ["ConstraintShape", "http://www.w3.org/ns/odrl/2/rightOperand", "minCount", "1"],
    ["ConstraintShape", "http://www.w3.org/ns/odrl/2/rightOperand", "maxCount", "1"],
  ])("%s: %s %s %s", (shape, property, rule, value) => {
    expect(values(shape, property, rule)).toEqual([value]);
  });

  test("an identity check names only attributes the demo discloses", () => {
    const lists = rules("IdentityCheckShape", MORT.checkedAttribute, "in").map(items);
    expect(lists).toEqual([
      [
        `${SCHEMA}address`,
        `${SCHEMA}birthDate`,
        `${SCHEMA}name`,
        "https://solid-mortgage-vocab.vercel.app/mort#taxIdLast4",
      ],
    ]);
  });

  test("the application counts purpose, cash-out status, occupancy and amortization separately", () => {
    const counts = store
      .getObjects(`${MSHAPE}LoanApplicationShape`, `${SH}property`, null)
      .flatMap((p) =>
        store.getObjects(p, `${SH}qualifiedValueShape`, null).map((shape) => {
          const [list] = store.getObjects(shape, `${SH}in`, null);
          const codes = list === undefined ? [] : items(list);
          const [family] = new Set(codes.map((code) => code.replace(/^.*\/|-[^-]*$/g, "")));
          const [min] = store.getObjects(p, `${SH}qualifiedMinCount`, null);
          const [max] = store.getObjects(p, `${SH}qualifiedMaxCount`, null);
          return `${family} ${codes.length} codes: ${min?.value ?? "0"} to ${max?.value}`;
        }),
      );
    expect(counts.sort()).toEqual([
      "AmortizationType 7 codes: 1 to 1",
      "CashOutStatus 3 codes: 0 to 1",
      "MortgageLoanPurpose 6 codes: 1 to 1",
      "PropertyUsage 3 codes: 1 to 1",
    ]);
  });
});

// Pin the handover independently of the release. These tables describe the pod data, including
// linked primitives, and deliberately do not read the generator's bindings.
describe("medication handover (FHIR R5 RDF)", () => {
  const store = shapesStore();
  const lists = store.extractLists();
  const FHIR = "http://hl7.org/fhir/";
  const shape = (name: string) => `https://solid-mortgage-vocab.vercel.app/shapes#${name}Shape`;
  const get = (node: string | Term, rule: string) => store.getObjects(node, SH + rule, null);
  const values = (node: string | Term, rule: string) => get(node, rule).map((t) => t.value);
  const members = (head: Term) => lists[head.value] ?? [];
  function property(name: string, field: string, kind: "direct" | "list" | "linked" = "direct") {
    const found = get(shape(name), "property").filter((p) => {
      const [path] = get(p, "path");
      if (!path) return false;
      if (kind === "direct")
        return path.value === (field === "rdf:type" ? `${RDF}type` : FHIR + field);
      const steps = members(path);
      if (steps[0]?.value !== FHIR + field) return false;
      if (kind === "linked") return steps.length === 2 && steps[1]?.value === `${FHIR}v`;
      return (
        steps.length === 3 &&
        steps[1] &&
        values(steps[1], "zeroOrMorePath").join() === `${RDF}rest` &&
        steps[2]?.value === `${RDF}first`
      );
    });
    const [match] = found;
    if (!match || found.length !== 1)
      throw new Error(`Expected one ${name} ${field} (${kind}) rule, found ${found.length}`);
    return match;
  }

  function single(node: Term, required: boolean) {
    expect(values(node, "minCount")).toEqual(required ? ["1"] : []);
    expect(values(node, "maxCount")).toEqual(["1"]);
  }
  const allowed = (node: Term) => get(node, "in").flatMap(members);

  test("only local terms are ordered and the release makes no assertions about FHIR terms", () => {
    const ontology = new Store(
      new Parser().parse(readFileSync(path.resolve(PACKAGE_ROOT, "../../vocab/mort.ttl"), "utf8")),
    );
    const ordered = ontology.getQuads(
      null,
      "https://w3id.org/linkml/list_elements_ordered",
      null,
      null,
    );
    expect(ordered.map((q) => q.subject.value).sort()).toEqual(
      [
        "Agent",
        "Author",
        "AuthorizingPrescription",
        "Category",
        "Coding",
        "Dosage",
        "DosageInstruction",
        "Entry",
        "Note",
        "Performer",
        "Section",
        "SummarySubject",
        "Target",
      ].map((key) => `${MORT_NAMESPACE}handover${key}`),
    );
    expect(ordered.every((q) => q.object.value === "true")).toBe(true);
    const fhirTerms = ontology
      .getQuads(null, null, null, null)
      .filter((q) =>
        [q.subject, q.predicate, q.object].some(
          (term) => term.termType === "NamedNode" && term.value.startsWith(FHIR),
        ),
      );
    expect(fhirTerms).toEqual([]);
    expect(Object.keys(MORT).filter((key) => /^handover/i.test(key))).toEqual([]);
  });

  test.each([
    ["AllergyIntolerance", "AllergyIntolerance"],
    ["DischargeSummary", "Composition"],
    ["EncounterRecord", "Encounter"],
    ["MedicationDispense", "MedicationDispense"],
    ["MedicationRequest", "MedicationRequest"],
    ["MedicationStatement", "MedicationStatement"],
    ["ProvenanceRecord", "Provenance"],
  ])(
    "%s has only the resource type, a required id and an optional tree root marker",
    (name, type) => {
      expect(values(shape(name), "targetClass")).toEqual([FHIR + type]);
      expect(allowed(property(name, "rdf:type")).map((t) => t.value)).toEqual([FHIR + type]);
      const id = property(name, "id");
      single(id, true);
      expect(values(id, "node")).toEqual([shape("FhirId")]);
      const role = property(name, "nodeRole");
      single(role, false);
      expect(allowed(role).map((t) => t.value)).toEqual([`${FHIR}treeRoot`]);
    },
  );

  test.each([
    "FhirString",
    "FhirId",
    "FhirDateTime",
    "FhirUri",
    "FhirDecimal",
    "FhirCoding",
    "FhirCodeableConcept",
    "FhirRxNormConcept",
    "FhirReference",
    "FhirMedicine",
    "FhirDosage",
    "FhirAnnotation",
    "FhirQuantity",
    "FhirPeriod",
    "CompositionSection",
    "DispensePerformer",
    "MedicationAdherence",
    "ProvenanceAgent",
  ])("%s is closed even to rdf:type and checked only where referenced", (name) => {
    expect(values(shape(name), "closed")).toEqual(["true"]);
    expect(values(shape(name), "ignoredProperties")).toEqual([]);
    expect(values(shape(name), "targetClass")).toEqual([]);
    expect(get(shape(name), "property").flatMap((p) => values(p, "path"))).not.toContain(
      `${RDF}type`,
    );
  });

  test.each([
    ["FhirString", "string"],
    ["FhirId", "string"],
    ["FhirDateTime", "dateTime"],
    ["FhirUri", "anyURI"],
    ["FhirDecimal", "decimal"],
  ])("%s holds one literal of the stated datatype", (name, datatype) => {
    const value = property(name, "v");
    single(value, true);
    expect(values(value, "datatype")).toEqual([XSD + datatype]);
  });

  test("strings are nonempty, identifiers have a restricted alphabet and quantities cannot be negative", () => {
    expect(values(property("FhirString", "v"), "minLength")).toEqual(["1"]);
    expect(values(property("FhirId", "v"), "pattern")).toEqual(["^([A-Za-z0-9.-]{1,64})$"]);
    expect(values(property("FhirDecimal", "v"), "minInclusive").map(Number)).toEqual([0]);
  });

  test.each([
    ["FhirCoding", "system", "FhirUri", true],
    ["FhirCoding", "code", "FhirString", true],
    ["FhirCoding", "display", "FhirString", false],
    ["FhirCodeableConcept", "text", "FhirString", false],
    ["FhirRxNormConcept", "text", "FhirString", true],
    ["FhirReference", "reference", "FhirString", false],
    ["FhirReference", "display", "FhirString", true],
    ["FhirMedicine", "concept", "FhirRxNormConcept", true],
    ["FhirDosage", "text", "FhirString", true],
    ["FhirAnnotation", "text", "FhirString", true],
    ["FhirQuantity", "value", "FhirDecimal", true],
    ["FhirQuantity", "unit", "FhirString", false],
    ["FhirPeriod", "start", "FhirDateTime", true],
    ["FhirPeriod", "end", "FhirDateTime", false],
    ["AllergyIntolerance", "clinicalStatus", "FhirCodeableConcept", true],
    ["AllergyIntolerance", "verificationStatus", "FhirCodeableConcept", false],
    ["AllergyIntolerance", "criticality", "FhirString", false],
    ["AllergyIntolerance", "code", "FhirRxNormConcept", true],
    ["AllergyIntolerance", "patient", "FhirLinkedReference", true],
    ["AllergyIntolerance", "recordedDate", "FhirDateTime", true],
    ["DischargeSummary", "status", "FhirString", true],
    ["DischargeSummary", "type", "DischargeSummaryType", true],
    ["DischargeSummary", "date", "FhirDateTime", true],
    ["DischargeSummary", "title", "FhirString", true],
    ["CompositionSection", "title", "FhirString", true],
    ["EncounterRecord", "status", "FhirString", true],
    ["EncounterRecord", "subject", "FhirLinkedReference", true],
    ["EncounterRecord", "serviceProvider", "FhirLinkedReference", true],
    ["EncounterRecord", "actualPeriod", "FhirPeriod", true],
    ["MedicationDispense", "status", "FhirString", true],
    ["MedicationDispense", "medication", "FhirMedicine", true],
    ["MedicationDispense", "subject", "FhirLinkedReference", true],
    ["MedicationDispense", "quantity", "FhirQuantity", true],
    ["MedicationDispense", "whenHandedOver", "FhirDateTime", true],
    ["DispensePerformer", "actor", "FhirLinkedReference", true],
    ["MedicationRequest", "status", "FhirString", true],
    ["MedicationRequest", "intent", "FhirString", true],
    ["MedicationRequest", "medication", "FhirMedicine", true],
    ["MedicationRequest", "subject", "FhirLinkedReference", true],
    ["MedicationRequest", "authoredOn", "FhirDateTime", true],
    ["MedicationRequest", "requester", "FhirLinkedReference", true],
    ["MedicationStatement", "status", "FhirString", true],
    ["MedicationStatement", "medication", "FhirMedicine", true],
    ["MedicationStatement", "subject", "FhirLinkedReference", true],
    ["MedicationStatement", "dateAsserted", "FhirDateTime", true],
    ["MedicationStatement", "adherence", "MedicationAdherence", true],
    ["MedicationAdherence", "code", "MedicationAdherenceStatus", true],
    ["MedicationAdherence", "reason", "FhirCodeableConcept", false],
    ["ProvenanceRecord", "recorded", "FhirDateTime", true],
    ["ProvenanceRecord", "why", "FhirString", true],
    ["ProvenanceRecord", "activity", "ProvenanceActivity", true],
    ["ProvenanceRecord", "patient", "FhirLinkedReference", true],
    ["ProvenanceAgent", "type", "FhirCodeableConcept", false],
    ["ProvenanceAgent", "who", "FhirReference", true],
    ["ProvenanceAgent", "onBehalfOf", "FhirLinkedReference", true],
  ] as const)("%s.%s points to a single %s (required %s)", (name, field, expected, required) => {
    const p = property(name, field);
    single(p, required);
    expect(values(p, "node")).toEqual([shape(expected)]);
  });

  test("references take at most one IRI, resolved references need both link and reference", () => {
    const link = property("FhirReference", "link");
    single(link, false);
    expect(values(link, "nodeKind")).toEqual([`${SH}IRI`]);
    for (const field of ["link", "reference"])
      expect(values(property("FhirLinkedReference", field), "minCount")).toEqual(["1"]);
  });

  test.each([
    ["FhirLinkedReference", "FhirReference"],
    ["FhirRxNormCoding", "FhirCoding"],
    ["DischargeSummaryType", "FhirCodeableConcept"],
    ["DischargeSummaryCoding", "FhirCoding"],
    ["MedicationAdherenceStatus", "FhirCodeableConcept"],
    ["MedicationAdherenceCoding", "FhirCoding"],
    ["ProvenanceActivity", "FhirCodeableConcept"],
    ["ProvenanceActivityCoding", "FhirCoding"],
  ])("%s still requires the full %s", (name, parent) => {
    expect(values(shape(name), "node")).toEqual([shape(parent)]);
    expect(values(shape(name), "targetClass")).toEqual([]);
  });

  test.each([
    ["FhirCodeableConcept", "coding", "FhirCoding", false],
    ["FhirRxNormConcept", "coding", "FhirRxNormCoding", true],
    ["AllergyIntolerance", "category", "AllergyCategory", false],
    ["AllergyIntolerance", "note", "FhirAnnotation", false],
    ["DischargeSummary", "subject", "FhirLinkedReference", true],
    ["DischargeSummary", "author", "FhirReference", true],
    ["DischargeSummary", "note", "FhirAnnotation", false],
    ["DischargeSummary", "section", "CompositionSection", true],
    ["DischargeSummaryType", "coding", "DischargeSummaryCoding", true],
    ["CompositionSection", "entry", "FhirLinkedReference", false],
    ["MedicationDispense", "performer", "DispensePerformer", true],
    ["MedicationDispense", "authorizingPrescription", "FhirLinkedReference", false],
    ["MedicationDispense", "dosageInstruction", "FhirDosage", false],
    ["MedicationRequest", "dosageInstruction", "FhirDosage", true],
    ["MedicationStatement", "dosage", "FhirDosage", true],
    ["MedicationAdherenceStatus", "coding", "MedicationAdherenceCoding", true],
    ["ProvenanceRecord", "target", "FhirLinkedReference", true],
    ["ProvenanceRecord", "agent", "ProvenanceAgent", true],
    ["ProvenanceActivity", "coding", "ProvenanceActivityCoding", true],
  ] as const)(
    "%s.%s has one list head and checks each %s (required %s)",
    (name, field, expected, required) => {
      const head = property(name, field);
      single(head, required);
      expect(values(head, "node")).toEqual([]);
      const item = property(name, field, "list");
      expect(values(item, "minCount")).toEqual(required ? ["1"] : []);
      expect(values(item, "maxCount")).toEqual([]);
      expect(values(item, "node")).toEqual([shape(expected)]);
    },
  );

  test("allergy category restricts only the values present", () => {
    expect(values(shape("AllergyCategory"), "closed")).toEqual([]);
    const v = property("AllergyCategory", "v");
    for (const rule of ["minCount", "maxCount"]) expect(values(v, rule)).toEqual([]);
    expect(
      allowed(v)
        .map((t) => t.value)
        .sort(),
    ).toEqual(["biologic", "environment", "food", "medication"]);
  });

  test.each([
    ["AllergyIntolerance", "criticality", "high low unable-to-assess"],
    ["DischargeSummary", "status", "amended final preliminary"],
    ["EncounterRecord", "status", "cancelled completed in-progress planned"],
    ["MedicationDispense", "status", "completed declined in-progress"],
    [
      "MedicationRequest",
      "status",
      "active cancelled completed draft ended entered-in-error on-hold stopped unknown",
    ],
    ["MedicationRequest", "intent", "order plan proposal"],
    ["MedicationStatement", "status", "draft entered-in-error recorded"],
    ["MedicationAdherenceCoding", "code", "stopped-as-directed taking-as-directed"],
    ["DischargeSummaryCoding", "code", "18842-5"],
    ["ProvenanceActivityCoding", "code", "CREATE UPDATE"],
    ["FhirRxNormCoding", "system", "http://www.nlm.nih.gov/research/umls/rxnorm"],
  ])("%s restricts the primitive value of %s", (name, field, codes) => {
    const linked = property(name, field, "linked");
    const terms = allowed(linked);
    expect(terms.map((t) => t.value).sort()).toEqual(codes.split(" "));
    for (const term of terms)
      expect(term.termType === "Literal" && term.datatype.value).toBe(
        XSD + (field === "system" ? "anyURI" : "string"),
      );
    expect(values(linked, "message")).toHaveLength(1);
  });

  test.each([
    [
      "medication-statement",
      "taking-as-directed",
      "stopped-as-directed",
      "http://hl7.org/fhir/CodeSystem/medication-statement-adherence",
    ],
    ["discharge-summary", "Discharge summary", "18842-5", "http://loinc.org"],
    [
      "provenance-record",
      "UPDATE",
      "CREATE",
      "http://terminology.hl7.org/CodeSystem/v3-DataOperation",
    ],
    ["medication-request", "atorvastatin", "83367", "http://www.nlm.nih.gov/research/umls/rxnorm"],
  ] as const)(
    "%s checks every coding, including a second one",
    async (kind, last, code, system) => {
      const source = fixture(`${kind}.valid`);
      const end = `fhir:v "${last}" ] ] )`;
      expect(source).toContain(end);
      const two = (uri: string, value: string) =>
        source.replace(
          end,
          `fhir:v "${last}" ] ] [ fhir:system [ fhir:v "${uri}"^^xsd:anyURI ]; fhir:code [ fhir:v "${value}" ] ] )`,
        );
      expect((await validate(two(system, code), { expect: kind })).conforms).toBe(true);
      const invalid =
        kind === "medication-request" ? two("http://loinc.org", code) : two(system, "wrong");
      const report = await validate(invalid, { expect: kind });
      expect(report.conforms).toBe(false);
      expect(report.violations.map((v) => v.constraintComponent)).toContain(
        `${SH}InConstraintComponent`,
      );
    },
  );

  test("a required dosage list has one head and at least one reachable member", async () => {
    const source = fixture("medication-statement.valid");
    const item = '[ fhir:text [ fhir:v "One tablet each morning" ] ]';
    const list = `( ${item} )`;
    expect(source).toContain(list);
    for (const [replacement, expected] of [
      ["()", false],
      [`${list}, ${list}`, false],
      [`( ${item} ${item} )`, true],
      [`( ${item} [] )`, false],
      // The original member path did not require a final rdf:rest rdf:nil.
      [`[ <${RDF}first> ${item} ]`, true],
    ] as const) {
      const report = await validate(source.replace(list, replacement), {
        expect: "medication-statement",
      });
      expect(report.conforms, replacement).toBe(expected);
    }
  });

  test("category checks each available value without closing the member or requiring a value", async () => {
    const source = fixture("allergy-intolerance.valid");
    const list = '( [ fhir:v "medication" ] )';
    expect(source).toContain(list);
    for (const [replacement, expected] of [
      ["()", true],
      ['( [] [ fhir:v "food", "biologic"; fhir:text "more" ] )', true],
      ['( [ fhir:v "food" ] [ fhir:v "unknown" ] )', false],
      ['( [ fhir:v "food"@en ] )', false],
    ] as const) {
      const report = await validate(source.replace(list, replacement), {
        expect: "allergy-intolerance",
      });
      expect(report.conforms, replacement).toBe(expected);
    }
  });
});

// Holder binding (decision 0012): a verifier compares the subject with the authenticated WebID, so a
// credential about a blank node must never conform. The rule comes from the Concord release.
test("every credential's subject must have a web address", () => {
  const store = shapesStore();
  const CRED = "https://www.w3.org/2018/credentials#";
  const credentials = store
    .getSubjects(`${SH}hasValue`, `${CRED}VerifiableCredential`, null)
    .flatMap((type) => store.getSubjects(`${SH}property`, type, null));
  expect(credentials.length).toBeGreaterThanOrEqual(17);
  for (const credential of credentials) {
    const kinds = store
      .getObjects(credential, `${SH}property`, null)
      .filter((p) => store.countQuads(p, `${SH}path`, `${CRED}credentialSubject`, null) > 0)
      .flatMap((p) => store.getObjects(p, `${SH}nodeKind`, null).map((kind) => kind.value));
    expect(kinds, credential.value).toContain(`${SH}IRI`);
  }
});

// sm-3x0: every credential's cred:credentialStatus must be the W3C Bitstring
// Status List entry vc-kit issues (mshape:BitstringStatusListEntryShape).
describe("credentialStatus entry (mshape:BitstringStatusListEntryShape)", () => {
  const STATUS = "https://www.w3.org/ns/credentials/status#";

  test(
    "an IRI-node entry with a suspension purpose conforms",
    async () => {
      const report = await validate(fixture("credential-status-entry.valid"), {
        expect: "identity-credential",
      });
      expect(report.violations).toEqual([]);
    },
    VALIDATE_TIMEOUT_MS,
  );

  test(
    "a half-shaped entry is rejected on each of its faults",
    async () => {
      const report = await validate(fixture("credential-status-entry.invalid"), {
        expect: "identity-credential",
      });
      expect(report.conforms).toBe(false);
      const found = report.violations.map(
        (violation) => `${violation.constraintComponent?.split("#")[1]} ${violation.path.join()}`,
      );
      expect(found).toEqual(
        expect.arrayContaining([
          "NodeConstraintComponent https://www.w3.org/2018/credentials#credentialStatus",
          `ClosedConstraintComponent ${STATUS}statusSize`,
          `InConstraintComponent ${STATUS}statusPurpose`,
          `PatternConstraintComponent ${STATUS}statusListIndex`,
          `NodeKindConstraintComponent ${STATUS}statusListCredential`,
        ]),
      );
    },
    VALIDATE_TIMEOUT_MS,
  );

  test(
    "a bare status IRI with no entry node no longer conforms",
    async () => {
      const bare = fixture("identity-credential.valid").replace(
        /cred:credentialStatus \[[^\]]*\]/,
        "cred:credentialStatus <https://issuer.example/status/1#7>",
      );
      expect(bare).not.toEqual(fixture("identity-credential.valid"));
      const report = await validate(bare, { expect: "identity-credential" });
      expect(report.conforms).toBe(false);
      expect(report.violations.map((violation) => violation.constraintComponent)).toContain(
        `${SH}NodeConstraintComponent`,
      );
    },
    VALIDATE_TIMEOUT_MS,
  );
});
