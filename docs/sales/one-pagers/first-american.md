# First American — the title + settlement seat

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

*Concept demonstration — all data simulated; every app is framed role-first ("modelled on X",
never "by X"); no affiliation or endorsement implied; nothing here or in the demo is an offer
or solicitation of credit (decision 0002, R1). First American is not an EDMA member — this is
an external approach (org-map).*

## Where you sit in the ecosystem

The largest single title underwriter — 23.1% of 2025 title premiums (vs 14.5% Fidelity
National Title, 14.0% Old Republic, 10.9% Stewart; the FNF *family* is the largest group) —
with the strongest data/tech posture in the segment: First American Data & Analytics and the
Endpoint digital-closing business (org-map role 7). Title work produces the ALTA commitment
(Schedule A facts, B-I requirements, B-II exceptions) and the policies behind every closing
[17][18].

## Your seat in the demo

> **Current demo (static rebuild, decision 0017):** this role is played by Sextant Title & Escrow (`apps/title`, [`/title/`](https://solid-mortgage.vercel.app/title/)). Every organisation in the demo is fictional and no real name appears in it. The description below was written for the earlier five-scene build and is due a refresh against `docs/rebuild/design.md` §a before use.

The First American-modelled flow issues the **title-clear credential** into
the loan file (decision 0002). Honestly scoped: ALTA commitment internals are a product-phase
extension, not one of the five scripted scenes — in the 10-minute cut the title-clear
credential is a checklist beat in the journey rather than a played scene (SPEC §2). Your
Endpoint adjacency also touches the closing app's territory (org-map role 7).

![Sextant Title & Escrow, step 14](img/first-american-commitment.png)

*Sextant Title & Escrow, step 14: the title commitment issued into the vault after reading only Alex's name and the purchase contract.*

## The proposition

Title has no EDMA member — an open seat (org-map, gaps). The industry's standing-copy risk is
one you know at first hand: the 2019 exposure of 885 million title documents (and the $1M
NYDFS penalty) [39] is precisely the class of risk that shrinks when parties hold scoped,
receipted access instead of durable copies (mortgage-process §4). A title-clear credential
issued once into the loan file gives lender, settlement agent, and investor the same
attestation without another copy of the underlying search — and puts the segment's
data-and-technology leader in the standards conversation early.

## What building it for real entails

- A title-clear credential issuer summarising commitment status — the full ALTA commitment
  (A/B-I/B-II schedules) as structured credential data is the product-phase step [17][18].
- Settlement integration: the closing app consumes the title credential as a pre-close
  condition (SPEC §2), with Endpoint the natural pilot surface (org-map role 7).
- Freshness/status semantics — commitments carry effective dates and requirements that clear
  over time (decision 0007).
- Honest retention design: title plants and policy records you must keep are kept; the claim
  is fewer *unmanaged* copies downstream, with authorizations receipted (master narrative §6).

## The CDMC hook

For the segment's data leader, CDMC-anchored conformance converts "we take data security
seriously" into an assessment the lender's data office recognises — the same framework EDMA's
371 member organisations already use (role-map sheet, read-me) — and it is the governance
frame the partner phase applies to every issuer seat.

## The ask + next step

Take the open title seat in the partner phase (SPEC §12, external approaches). **Next step:**
a demo walkthrough with the Data & Analytics and Endpoint teams — the property flow plus scene
5's closing choreography — then scope a title-clear credential pilot on one settlement
workflow.

---

*Sources: bracketed numbers = `docs/research/mortgage-process.md` source list; org-map =
`docs/research/org-map.md`; role-map sheet = EDMA member/role directory (internal, 4 Jun 2026).*
