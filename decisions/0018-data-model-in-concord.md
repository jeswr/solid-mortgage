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
- What an OWL ontology can't say goes in `packages/data-model/shapes/additions/`: messages, date
  order, SPARQL, constraints that depend on another value, narrower lists. An addition may tighten
  the release, never replace or widen it; the build refuses otherwise.
- The eight FHIR documents stay written by hand. Their rules follow RDF lists, which Concord has
  no way to express.

## Check that nothing changed

The built shapes were compared with the hand-written ones rule by rule (2,984 rules in 130 shapes:
two differences, both a rule stated twice), and by behaviour: 10,283 changed copies of the sample
records got the same verdict from both.

## Consequences

- Changing a record means changing the model in Concord and pulling a release
  (`packages/data-model/shapes/README.md` has the steps), not editing Turtle here.
- The published vocabulary is CC BY 4.0. The rest of this repository grants no licence.
- The public Concord site is not used yet; 1.0.0 was released on a local Concord server. A release
  imports back into Concord without loss, so the files here are enough to continue from.
