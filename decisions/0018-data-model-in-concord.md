<!-- AUTHORED-BY Claude Opus 5.6 -->

# 0018 — The data model is declared in Concord

**Status:** accepted (2026-12-23). Jesse asked for the data models of every demo and app to be
declared in [Concord](https://github.com/standards-concord/standards-concord), and chose CC BY 4.0
for this one. **Amends:** 0010 (what `vocab/mort.ttl` is and how it changes).

## Decision

- One Concord ontology, `mort`, holds the vocabulary **and** what each record contains: how many
  of each property, which datatypes and ranges, which code lists. `vocab/mort.ttl` and
  `vocab/mort.shacl.ttl` are the two files of a Concord release, copied unchanged and pinned by
  version and SHA-256 in `vocab/concord.json`.
- `packages/data-model/shapes/*.ttl` are built from that release. They stay the closed contracts
  the demos validate against, with the same shape IRIs and target classes.
- A record whose data states only borrowed types (`schema:Order`, `odrl:Agreement`) gets a class of
  its own in `mort` (`mort:ServiceOrder ⊑ schema:Order`), so the rules are about our records and
  claim nothing about other people's terms. Such a class is a *role*: data never states it.
- The medication handover has its own roles and fields in `mort`. The build maps these to the
  FHIR RDF in the pods. The ontology makes no assertions about FHIR's terms.
- `packages/data-model/shapes/additions/` holds notes and the remaining checks on stated types
  and appraisal evidence. An addition can refuse more and never less.

## Check that nothing changed

The built shapes were compared with the hand-written ones rule by rule (2,984 rules in 130 shapes:
two differences, both a rule stated twice), and by behaviour: 10,283 changed copies of the sample
records got the same verdict from both.

## Release 2.0.0 (2026-12-24)

Concord 0.71.0 can give a rule a message, ask that a link's value has a web address, and allow
part of a code list. The 45 messages, the 146 properties whose value must be an address and three
shorter code lists moved from `additions/` and the build script into the model. Concord counts
asking for an address as a breaking change, hence 2.0.0. The built shapes hold the same 2,986
rules as before, and the 10,283 changed records got the same verdict from both. The words changed for one property:
a loan payment history's missing start date is no longer reported as a period that ends too early.

## Release 3.0.0 (2026-12-25)

Concord 0.74.0 can compare two fields, fix a yes/no value, ask how an address starts, count the
values from one list of codes, use properties as codes, and give a property a link or text. The 24
date orders and eight other rules moved from `additions/` into the model. New rules can refuse data
the published 2.0.0 allowed, hence 3.0.0. The built shapes hold the same 2,986 rules, and the 10,283
changed records got the same verdict from both. 23 date orders now say in words what is wrong.

`additions/` still held rules about `rdf:type` (six records), the cash-out status that only
a refinance states, and the SPARQL rule that an appraisal's evidence is about the credential's
property. The build refuses any other `sh:property` addition, and tests list the 32 moved rules, so
a later release can't drop one unnoticed. A comparison between two dates is
checked only where both are present, as before.

## Release 4.0.0 (2026-12-25)

Concord 0.76.0 classified the two new conditions and the count on the existing mortgage
application as a breaking change to the released model. The pod validator already enforced them.
The handover adds new terms. Both changes went into the same major release.

On `dcterms:type`, a refinance requires a cash-out code and any cash-out code requires a
refinance. A qualified maximum of one counts just the three cash-out codes. Concord gives each
condition a separate `sh:or` node shape with the application's target. The build puts both
inside one `sh:and`. Putting both lists directly on one node lets the validator accept either
condition on its own.

All eight handover documents now come from the release. Order is a property-wide setting, so
the summary's list of subjects and the single subject of other records need distinct local
properties. Both map to `fhir:subject`. The 13 properties marked with `setOrdered` give 19 list
paths. The pod shapes keep the original single head and reachable member checks. The build
recognises Concord's exact list helper and omits its extra requirement for complete cells ending
at `rdf:nil`. Enforcing that would reject some graphs the original shapes accept.

### Comparison with 3.0.0

`cmp.mjs` compared all 67 documents. It counted 3,009 rules on main, including the 23 new
date messages from 3.0.0, and 3,054 here. Of these, 2,994 matched directly. All 130 previous
shapes and 65 targets remain. The counts below include messages, document names and declarations
for the eight new shapes, all reached through `sh:node` and none with a target of its own.

| Changed rules | Before | After | Why the verdict is the same |
|---|---:|---:|---|
| Cash-out status | 1 | 2 | The two implications and the maximum express the original two cases. |
| Summary type, adherence and provenance activity | 9 | 39 | Each required concept still checks every coding. Three pairs of support shapes require a nonempty list and check each linked code. Every coding already requires exactly one code with exactly one value. |
| Medicine and allergen codings | 2 | 6 | Every coding still satisfies the coding shape and uses the RxNorm system, now checked on that coding. |
| Allergy category | 1 | 4 | The open member shape checks only the values present, just as the longer path did. |
| Linked reference | 0 | 2 | A link must already be an IRI and reference text must already have a value node. The extra node kinds follow from the parent shape. |
| Statement status | 2 | 0 | One required status with one required primitive value already implies both counts on the two-step path. |
| Messages on other linked values | 0 | 7 | The same code lists now say which values to use. |

`fuzz.mjs` found **zero verdict differences** on 13,991 distinct altered records from 66
fixtures, including 2,678 alterations to handover records. The 272 changes in reported details
were all in the handover. Errors now point to the nearer coding or category, use the new
messages, or reflect the redundant counts and datatype checks above. The identifier pattern
gained parentheses and the decimal lower bound now prints as `0.0`. A separate comparison of
all 2,048 subsets of the six purposes, three cash-out statuses and the fixture's occupancy and
amortization codes also matched on both versions.

Only six `rdf:type` checks and the appraisal evidence query stay in `additions/`. Concord can
require or forbid specific types, but these records restrict the entire set of stated types or
its size. The query compares the endpoints of two different paths through the appraisal. A
linked rule can follow only one link. The [shape guide](../packages/data-model/shapes/README.md)
describes how to change these contracts.

## Consequences

- Changing a record means changing the model in Concord and pulling a release
  (`packages/data-model/shapes/README.md` has the steps), not editing Turtle here.
- The published vocabulary is CC BY 4.0. The licence of the rest of this repository is in the README.
- The vocabulary site serves only the current release. A release names the one before it, whose
  address then answers 404: an exception to the rule that every IRI dereferences, which
  `lint:iris` makes for that one address. 1.0.0 was never on the site.
- The public Concord site is not used yet; all releases were made on a local Concord server. A
  release imports back into Concord without loss, so the files here are enough to continue from.
