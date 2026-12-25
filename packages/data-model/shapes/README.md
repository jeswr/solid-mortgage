# SHACL shapes — pod resource contracts

All 67 top-level Turtle documents are generated, including the eight for the medication
handover. Each targeted resource has a closed shape. The rules come from the pinned Concord
release ([decision 0018](../../../decisions/0018-data-model-in-concord.md)).

```
vocab/mort.shacl.ttl + vocab/mort.ttl   the pinned Concord release, never edited
  + records.json                        which shape, document and target class each record gets
  + additions/*.ttl                     six rules about types and one SPARQL query
  -> scripts/build-shapes.mjs    ->  *.ttl in this directory
  -> scripts/generate-shapes.mjs ->  src/shapes/shapes.ts
```

## Changing a record

1. Start [Concord](https://github.com/standards-concord/standards-concord) (`pnpm dev`) and create
   an ontology from the file `vocab/mort.ttl`, with prefix `mort`, its namespace and the
   Solo maintainer policy. Release 4.0.0 used Concord 0.76.0.
2. Make the change there and cut a release. For a link, choose whether its values must have a
   web address. Without that rule a blank node passes. `credentialSubject` always needs it.
3. In `packages/data-model`, run `node scripts/release.mjs pull <path>`. Use the common stem of
   the release's `.ttl` and `.shacl.ttl` files, either a local path or a URL. This copies the
   files unchanged into `vocab/` and pins both hashes.
4. Give each new record a shape and document in `shapes/records.json`. Use `"role": true` when
   data states only borrowed types. For handover roles see [below](#medication-handover-fhir-r5-in-rdf).
5. Run `pnpm run generate` in `packages/data-model`. Add fixtures and cover each rule in
   `test/shapes.test.ts`. Never edit the pinned files or generated shapes directly.

`pnpm run check:shapes` fails if a copy was edited, a document is stale or a fixture misbehaves.

Everything is committed codegen, freshness-tested, so
`validate()` works everywhere, filesystem or browser. `pnpm run check:shapes`
(root gate) revalidates every shape and fixture; the vitest suite additionally
pins WHICH constraint each violating fixture trips and that the digit budgets
in `src/zk-budgets.ts` equal the `sh:minInclusive`/`sh:maxInclusive` bounds in
the shapes — the budget table and the shapes cannot drift.

### What remains in additions

Most files in `additions/` contain only notes. Six shapes restrict the set or count of explicit
`rdf:type` values. They are `AddressRecordShape`, `AgentShape`, `BitstringStatusListEntryShape`,
`IdentityCheckShape`, `TrustedIssuerListShape` and `TrustedIssuerEntryShape`. Concord's `types`
rule can require or exclude named types, but it cannot limit all types to an allowed set or
count them. The appraisal's `sh:sparql` compares the property reached through `cred:evidence`
with the one reached through `cred:credentialSubject`. Concord can follow only one of those
links in a comparison. The build rejects other property additions and hand-written conditions.

## Shape → scene → issuer/writer

| Shape (document) | Resource | Scene | Issuer / writer |
|---|---|---|---|
| `BorrowerProfileShape` (`borrower-profile`) | `/mortgage/profile` | 1 | wallet app (borrower) |
| `EmploymentIncomeCredentialShape` (`employment-income-credential`) | `/credentials/income` | 1, 4 (re-issue) | employment verifier (The Work Number-modelled) |
| `AssetCredentialShape` (`asset-credential`) | `/credentials/assets` | 1 | depository aggregator (Finicity-modelled) |
| `CreditScoreCredentialShape` (`credit-score-credential`) | `/credentials/credit` | 1, 2 (ZK operands) | credit bureau (Equifax-modelled) |
| `ZkOperandAnchorShape` (`zk-operand-anchor`) | `/credentials/*-anchor` | 2 | same issuer as the anchored credential (decision 0012) |
| `AppraisalCredentialShape` (`appraisal-credential`) | `/credentials/appraisal` | 3–4 | AMC (Cotality-modelled property app) |
| `TitleClearCredentialShape` (`title-clear-credential`) | `/credentials/title` | 4–5 | title company (First American-modelled property app) |
| `LoanApplicationShape` (`loan-application`) | `/mortgage/application` | 3 | lender app, prefilled from the pod |
| `UnderwritingDecisionShape` (`underwriting-decision`) | `/mortgage/decision` | 3–4 | lender app; AUS code from the gse app (Freddie-LPA-modelled) |
| `ClosingRecordShape` (`closing-record`) | `/mortgage/closing` | 5 | eClose app (eOriginal-modelled); servicer transfer (Truist-modelled) |

`common` holds the shared support shapes (`PostalAddressShape`,
`OrganizationShape`, `MonetaryAmountShape`, `PropertyShape`,
`AppraisedValueShape`, `AppraisedPropertyShape`, `BitstringStatusListEntryShape`)
referenced via `sh:node`. Every credential shape points `cred:credentialStatus` at
`BitstringStatusListEntryShape`: the W3C Bitstring Status List v1.0 entry that
`@mortgage/vc-kit` issues (type, `statusPurpose` revocation or suspension, integer
`statusListIndex` string, http(s) `statusListCredential` IRI).

## Modeling decisions

- **Closed shapes everywhere.** Every targeted resource shape is `sh:closed
  true` (test-enforced). Credential envelopes ignore only `sec:proof`
  (eddsa-rdfc-2022 Data Integrity proofs land there); subject shapes ignore
  only `rdf:type`.
- **ZK fields carry their digit budgets in-shape** (decision 0005):
  `mort:monthlyGrossIncomeUsd` 0–9999 (d4), `mort:totalMonthlyDebtUsd` 0–9999
  (d4, on the credit credential — the bureau sees tradeline obligations),
  `mort:creditScoreValue` 300–850 (d3). No cents fields, plain `xsd:integer`.
- **No disclosed derivative of a hidden operand.** The income credential has no
  `schema:baseSalary`; the credit credential has no FIBO `RatingScore` node.
  The closed shapes make this foot-gun a validation error (decision 0005).
- **VC 2.0 envelope**: `credentialSubject` must be an IRI (the borrower WebID —
  holder binding, decision 0012), `validFrom`/`validUntil` are `xsd:dateTime`
  with `sh:lessThan` guarding against inverted validity windows,
  `credentialStatus` is required (Bitstring Status List per issuer; the
  anchor's status points at the ZK rail's own Schnorr-bound list, so no entry
  type is pinned yet).
- **Cross-node equality via `sh:sparql`** (shacl-engine's SPARQL validations
  are registered by `validate()` and `check:shapes`): the appraisal evidence
  must `evaluates` the same property node the `credentialSubject` claims as
  `mort:subjectProperty` — inexpressible in core SHACL.
- **Vacuous-pass guard**: SHACL targeting means a document with no node of the
  expected type conforms trivially. `validate(data, { expect: "<kind>" })`
  fails instead, and `focusNode: "<root IRI>"` binds the guard to the intended
  resource so a decoy typed node cannot stand in for an untyped root. ALWAYS
  pass `expect` when validating untrusted pod RDF, plus `focusNode` whenever
  the root IRI is known (`RESOURCE_TARGET_CLASSES` is test-locked to the
  shapes' `sh:targetClass`).
- **Conditional cash-out** (URLA §4a). On `mort:MortgageApplication`, two Concord `condition`
  rules use `oneOf` and `includes` on `dcterms:type`. A refinance includes a cash-out code and
  the presence of any cash-out code requires refinance. A qualified maximum of one covers
  just the three `CashOutStatus-*` codes. The builder preserves both `sh:or` shapes, each
  with its own message, as separate members of `sh:and`.
- **URLA controlled vocabularies are FIBO named individuals** (loan purpose,
  occupancy, amortization type, cash-out status) attached via `dcterms:type`
  with one qualified constraint per facet: FIBO's own
  `hasIntendedLoanPurpose` is an `xsd:string` DatatypeProperty and the OMG
  Commons classifier property (`cmns-cls:isClassifiedBy`) has non-dereferencing
  term IRIs, which `lint:iris` rejects.
- **Dates**: OMG Commons `ExplicitDate` term IRIs do not dereference, so FIBO
  object properties that require structured dates are replaced by
  `dcterms:created`/`dcterms:issued` literals and `mort:closingDate`/
  `mort:searchedThrough` (`xsd:date`). The `xsd:date` datatype constraints also
  catch the `@rdfjs/wrapper` `LiteralFrom.date` regression (malformed dateTime
  lexical) — use `LiteralFrom.dateTime` for dateTime fields.
- **Money** is `schema:MonetaryAmount` (`schema:value` `xsd:decimal` +
  `schema:currency "USD"`); the appraised value is double-typed
  `fibo-fnd-arr-asmt:AppraisedValue` and DISCLOSED, never ZK-proved.
- **`mort:subjectProperty`** (URLA §4a) links application/appraisal/title/
  closing resources to the `fibo-fnd-plc-rp:RealEstate` node — verified against
  the released FIBO LOAN/FND modules, which have no such link.
- **Deferred** to the sm-ea6 vocab round: URLA §5 declarations booleans and
  §4b down-payment source (both join `BorrowerProfileShape` /
  `LoanApplicationShape` once minted).

## Shape IRIs

Shapes live in the `https://solid-mortgage-vocab.vercel.app/shapes#` hash
namespace, served by the vocab site alongside `/mort` (decision 0010) so
`cred:credentialSchema` can reference them once the site deploys.

## Static rebuild shapes (decision 0017, design.md §d.9)

Every RDF resource the 24-step mortgage tour reads or writes has a closed
shape. `support` holds the node shapes they share (`NamedPartyShape`,
`LineItemShape`, `FloorSizeShape`, `ScoreDisclosureShape`, `ConstraintShape`,
`PermissionShape`, `AgentShape`).

| Shape document | Target class | Where it lives |
|---|---|---|
| `agent-profile` | `foaf:PersonalProfileDocument` | `profile/card` in every pod |
| `contact-details` | `schema:ContactPoint` | Alex `profile/contact` |
| `identity-credential` | `mort:IdentityCredential` | Alex `identity/identity-credential` |
| `purchase-agreement` | `mort:PurchaseAgreement` | Alex `property/purchase-agreement` |
| `subject-property` | `schema:SingleFamilyResidence` | Alex `property/subject-property` |
| `loan-estimate` | `mort:LoanEstimate` | Alex `mortgage/juniper/loan-estimate` |
| `closing-disclosure` | `mort:ClosingDisclosure` | Alex `mortgage/juniper/closing-disclosure` |
| `score-notice` | `mort:CreditScoreNotice` | Alex `mortgage/juniper/score-notice` |
| `credit-report` | `mort:CreditReport` | bureau pod, read by the lender |
| `title-commitment-credential` | `mort:TitleCommitmentCredential` | Alex `mortgage/closing/title-commitment` |
| `evidence-of-insurance-credential` | `mort:EvidenceOfInsuranceCredential` | Alex `insurance/evidence-of-insurance` |
| `settlement-statement` | `mort:SettlementStatement` | Alex `mortgage/closing/settlement-statement` |
| `recording-receipt` | `mort:RecordingReceipt` | Alex `mortgage/closing/recording-receipt` |
| `recorded-instrument` | `mort:RecordedInstrument` | county `records/` (public) |
| `servicing-notice` | `mort:LoanTransferNotice` | Alex `mortgage/juniper/sale-notice`, `mortgage/juniper/servicing-transfer-notice`, `mortgage/servicing/transfer-notice` |
| `escrow-statement` | `mort:EscrowAccountStatement` | Alex `mortgage/juniper/initial-escrow-statement`, `mortgage/servicing/escrow-statement` |
| `payment-mandate` | `mort:PaymentMandate` | Alex `banking/payment-mandate` |
| `access-request` | `odrl:Request` | Alex `inbox/` |
| `odrl-policy` | `odrl:Agreement` | Alex `policies/` |
| `consent-receipt` (extended) | `dpv:ConsentReceipt` | Alex `consents/` |
| `service-order` | `schema:Order` | an organisation's own pod |
| `inbox-message` | `as:Announce` | any organisation `inbox/` |
| `credential-pointer` | `mort:CredentialPointer` | reader's record of a source check |
| `document` | `schema:DigitalDocument` | generic delivered report (appraisal report, findings) |

Decisions specific to these shapes:

- **Title commitment replaces "title clear".** A title agent issues a
  commitment with Schedule A (vested owner, proposed insured, policy amounts)
  and Schedule B (requirements, then exceptions); nobody issues a "title clear"
  credential. `title-clear-credential` has had no importer since
  `packages/solid-kit` was deleted and is due for removal.
- **Grants are three records.** The request (`odrl:Request`) and the agreement
  (`odrl:Agreement`) share one permission shape: assignee, targets, actions
  (`odrl:read`/`write`/`append` only), a DPV purpose, and exactly one end
  constraint, either an `odrl:dateTime` bound or an `odrl:event` drawn from
  `mort:GrantEndScheme`. A permission whose assignee is not the policy's
  assignee is an onward recipient, named individually. The consent record
  links the agreement with `dpv:hasPolicy` and may be `dpv:ConsentExpired`.
- **No full tax identifier anywhere.** The identity credential carries
  `mort:taxIdLast4` (four digits, pattern-checked) and nothing longer.
- **Disclosures carry their clock dates.** `mort:applicationDate` on the Loan
  Estimate, `mort:receivedDate` and `mort:closingDate` on the
  Closing Disclosure, so a reader can re-derive the Regulation Z timing checks
  from the pod alone.
- **Inbox messages are pointers.** An `as:Announce` names its sender, a
  `mort:MessageKindScheme` concept and the IRIs of the resources it is about.
  The payload stays in the sender's pod under the sender's ACL.

## Medication handover (FHIR R5 in RDF)

The seven resources share the primitive, coding, reference and other nested shapes in
`fhir-support`. Only the resource shapes have targets. Each accepts just the corresponding
FHIR type. Closed nested shapes reject extra properties, including `rdf:type`.

| Document | Target | In the demo |
|---|---|---|
| `medication-statement` | `fhir:MedicationStatement` | A medicine in Rosa's list, with dosage and adherence |
| `medication-request` | `fhir:MedicationRequest` | The ward's discharge prescription |
| `medication-dispense` | `fhir:MedicationDispense` | A supply of medicine recorded by the pharmacy |
| `allergy-intolerance` | `fhir:AllergyIntolerance` | An allergy or intolerance, with an RxNorm coding for the substance |
| `provenance-record` | `fhir:Provenance` | Who decided on a change and why (`fhir:why`), alongside the pod log of who wrote it |
| `discharge-summary` | `fhir:Composition` | The ward's summary (LOINC 18842-5), with references to statements in Rosa's pod |
| `encounter-record` | `fhir:Encounter` | The practice's own record of the consultation |

**Local model.** Declare handover roles and fields in `mort` and mark the roles with
`"role": "fhir"` in `records.json`. Bind new fields in `scripts/handover.mjs`. It maps the
local properties to the FHIR paths in pod data, `mort:handoverPrimitive` to `fhir:v` and
`mort:HandoverTreeRoot` to `fhir:treeRoot`. The local names stay out of the app's vocabulary
constants. This keeps the model's claims about these demo records separate from FHIR itself.

**Repeating elements.** In Concord, use `setOrdered` on the local property. It applies to every
use of the property, so the summary uses ordered `mort:handoverSummarySubject` while other
records use scalar `mort:handoverSubject`. Both become `fhir:subject`. The build allows at most
one list head and checks members along `( <element> [ sh:zeroOrMorePath rdf:rest ] rdf:first )`.
A required list must have a head and at least one member. As before, a reachable member can
pass even if the last cell lacks `rdf:rest rdf:nil`. The build checks the exact definition of
Concord's stricter `OrderedList` helper before omitting that completeness check. A different
helper or an unpaired head or member path stops generation.

**Linked values.** A Concord `linked` rule checks a primitive through one link, for example
`( fhir:status fhir:v )`. It cannot cross a list. For a summary type, adherence status or
provenance activity, require at least one coding and check `( fhir:code fhir:v )` on *each*
coding. Medicines and allergens check the RxNorm system on every coding in the same way.
The parent shapes still check the complete concept or coding. Only `HandoverAllergyCategory`
uses `"open": true`. Its old path checked each existing `fhir:v` against the four category
codes and allowed missing values, multiple values and other properties on the member.
