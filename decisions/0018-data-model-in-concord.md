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
- What Concord can't say goes in `packages/data-model/shapes/additions/`: date order, SPARQL,
  constraints that depend on another value, codes that are also properties. Each is written as a
  property shape beside the release's own, so it can refuse more and never less.
- The eight FHIR documents stay written by hand. Their rules follow RDF lists, which Concord has
  no way to express.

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
Still in `additions/`: order between two dates (24), the application's loan facets, rules about
`rdf:type`, two lists of properties, `^https?://` on the status list address, a value that must be
`true`, and one SPARQL rule.

## Consequences

- Changing a record means changing the model in Concord and pulling a release
  (`packages/data-model/shapes/README.md` has the steps), not editing Turtle here.
- The published vocabulary is CC BY 4.0. The rest of this repository grants no licence.
- The vocabulary site serves only the current release. A release names the one before it, whose
  address then answers 404: an exception to the rule that every IRI dereferences, which
  `lint:iris` makes for that one address. 1.0.0 was never on the site.
- The public Concord site is not used yet; both releases were made on a local Concord server. A
  release imports back into Concord without loss, so the files here are enough to continue from.
