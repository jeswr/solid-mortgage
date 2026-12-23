# Cotality — the appraisal / valuation seat

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

*Concept demonstration — all data simulated; every organisation in the demo is fictional; no affiliation or endorsement implied; nothing here or in the demo is an offer
or solicitation of credit (decision 0002, R1). Cotality is not an EDMA member — this is an
external approach (org-map).*

## Where you sit in the ecosystem

The largest property data and analytics provider — the CLIP property identifier, AVMs, and
appraisal workflow tools; rebranded from CoreLogic in March 2025 (org-map role 6). The
appraisal itself is mid-transition: the single dynamic URAR under UAD 3.6 entered broad
production 26 Jan 2026 and becomes mandatory for GSE loans on 2 Nov 2026 [14][15], and Reg B
requires the borrower's copy promptly on completion or 3 business days before consummation
[16] — a delivery obligation the pod is built for.

## Your seat in the demo

> **Current demo (static rebuild, decision 0017):** this role is played by Plumbline Valuation (`apps/appraisal`, [`/appraisal/`](https://solid-mortgage.vercel.app/appraisal/)). Every organisation in the demo is fictional and no real name appears in it. Step numbers are those of the 24-step guided path.

Plumbline is ordered by the lender's processor (step 12) and asks the borrower for two records
only, the property and the purchase contract. At step 13 the appraiser reads both in the field
app and signs the report as a credential. It goes to the lender, who gives the borrower a copy,
and Plumbline's access ends with delivery. A read outside its two records is refused on
screen. The report's figures are illustrative; the UAD form itself is not modelled.

![Plumbline Valuation, step 13](img/cotality-appraisal.png)

*Plumbline Valuation, step 13: the appraiser has read the property record and the contract, nothing else, and delivered the signed report.*

## The proposition

Appraisal has no EDMA member — the role is an open seat on the map (org-map, gaps). Two
angles, both yours: issue the valuation as a borrower-held credential — giving the borrower a
durable copy the moment it exists, *supporting* the creditor's Reg B delivery obligation [16]
(delivery timing and evidence of receipt remain the creditor's compliance duty, not the
credential's) — and put CLIP forward as the property
identifier the CoP's bindings resolve to — the role-map's identifier pitch, "make your
identifier the default in every conformant pod" (role-map sheet, R5), applied to property
rather than organisations.

## What building it for real entails

- An appraisal-value credential issuer over UAD 3.6 data — the new dynamic URAR is already
  structured data [14], the natural signing input.
- CLIP proposed into the CoP's FIBO↔MISMO v3.4 binding table as the property-identifier
  column (org-map roles 6/9).
- Freshness/status semantics for valuations (decision 0007) — appraisal validity windows are
  underwriting conditions like any other document age rule [12].
- Scope decision: credential-only issuer first; full appraisal-workflow integration (AMC
  ordering, borrower delivery) as the later phase (SPEC §2, product-phase extensions).

## The CDMC hook

For a data-and-analytics business approaching EDMA from outside, CDMC-anchored conformance is
the introduction: property-data custody and issuance assessed against the framework EDMA's 371
member organisations already use (role-map sheet, read-me) — and a seat at the table where the
sector's property-identifier binding gets decided.

## The ask + next step

Take the open appraisal seat in the partner phase (SPEC §12, external approaches). **Next
step:** a demo walkthrough with the property-data / mortgage-solutions team — steps 12 and 13 — then scope an appraisal-value credential pilot on UAD 3.6
data.

---

*Sources: bracketed numbers = `docs/research/mortgage-process.md` source list; org-map =
`docs/research/org-map.md`; role-map sheet = EDMA member/role directory (internal, 4 Jun 2026).*
