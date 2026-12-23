# USAA — the homeowners-insurance seat

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

*Concept demonstration — all data simulated; every organisation in the demo is fictional; no affiliation or endorsement implied; nothing here or in the demo is an offer
or solicitation of credit (decision 0002, R1).*

## Where you sit in the ecosystem

Both sides of the closing table. You are the #3 US homeowners insurer (6.9% share, $11.9B
direct premiums written 2024) *and* a top-20 bank mortgage originator ($875M Q1 2025) — the
one EDMA member that lives the lender's checklist and the carrier's binder request at once
(org-map role 12). Proof of homeowners insurance is commonly required about 3 business days
before closing [23][24] — one more document chased by phone and PDF today.

## Your seat in the demo

> **Current demo (static rebuild, decision 0017):** this role is played by Wrenfield Mutual (`apps/insurer`, [`/insurer/`](https://solid-mortgage.vercel.app/insurer/)): homeowner's insurance is now an interactive step before closing. Every organisation in the demo is fictional and no real name appears in it. Step numbers are those of the 24-step guided path.

Wrenfield quotes from the property record and the appraisal in the vault, with no form to fill,
and signs the **evidence of insurance** once into the vault (step 15). The lender reads it there
before closing, which is the binder-before-closing requirement [23][24]. After the sale Wrenfield
re-issues it naming the new owner in care of the new servicer, and the servicer reads the same
record (steps 20 and 21).

![Wrenfield Mutual, step 15](img/usaa-insurance-bind.png)

*Wrenfield Mutual, step 15: homeowner's insurance bound from the property record and the appraisal; the evidence of insurance is written to the vault once.*

## The proposition

The role-map's demand-side pitch (R8/R9 family): cut data-sharing friction and differentiate
on trust with consent-governed customer data (role-map sheet). Sharpened: no other member sees
the duplicated-document problem from both directions — as the lender chasing the binder and
the carrier issuing it. An insurance-binder credential issued once into the member's pod
serves the lender, the servicer's escrow, and every refinance without another round of
paperwork (mortgage-process §3: binder copies today sit with carrier, lender, and servicer
escrow).

## What building it for real entails

- An insurance-binder credential issuer: binder/declaration data signed into the
  policyholder's pod, replacing the emailed PDF.
- Freshness and renewal semantics — annual renewal maps naturally onto credential re-issue;
  status lists cover mid-term cancellation (decision 0007).
- Optional second seat: a member-lender variant reusing the origination-portal pattern
  the Juniper app demonstrates.
- Field mapping into the CoP's FIBO↔MISMO v3.4 binding table so the binder credential is
  readable by any conformant lender or servicer (org-map role 9).

## The CDMC hook

One organisation, two regulated data estates (insurance + banking). CDMC-anchored pod
governance (master narrative §3) gives both sides a single conformance story for
consumer-permissioned data — assessed once, used by both business lines.

## The ask + next step

Join the partner phase to add the insurance seat — the first-listed product-phase extension
(SPEC §2), now a step in the demo. **Next step:** a demo walkthrough focused on steps 15, 20 and 21, then scope the
insurance-binder credential pilot with your insurance product and data teams.

---

*Sources: bracketed numbers = `docs/research/mortgage-process.md` source list; org-map =
`docs/research/org-map.md`; role-map sheet = EDMA member/role directory (internal, 4 Jun 2026).*
