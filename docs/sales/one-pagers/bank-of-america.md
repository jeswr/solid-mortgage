# Bank of America — the originating-lender seat

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

*Concept demonstration — all data simulated; every organization in the demo is fictional; no affiliation or endorsement implied; nothing here or in the demo is an offer
or solicitation of credit; all rates shown in the demo are illustrative figures (decision
0002, R1/R5).*

## Where you sit in the ecosystem

The largest EDMA-member retail mortgage bank — $4.6B Q1 2025 originations (org-map role 1).
Your Digital Mortgage Experience already tells the demo's story from the lender side: 81% of
your mortgage applications are initiated digitally, prefilled from data on file (org-map).
What no lender can do today is prefill from verified data the borrower *brings* — that is the
gap the pod closes.

## Your seat in the demo

> **Current demo (static rebuild, decision 0017):** this role is played by Juniper Home Loans (`apps/lender`, [`/lender/`](https://solid-mortgage.vercel.app/lender/), and its staff desk `apps/lender-desk`, [`/lender-desk/`](https://solid-mortgage.vercel.app/lender-desk/)). Every organization in the demo is fictional and no real name appears in it. Step numbers are those of the 24-step guided path.

Juniper is the originating lender for the whole journey. The borrower proves income of at least
$7,000 a month and a score of at least 620 without showing either (step 5), then approves one
request naming what Juniper may read, why and until when (step 7). The URLA (Form 1003) fills
from the vault with each answer's source shown (step 8), and the Loan Estimate lands in the
vault inside TRID's three-business-day window [4][5] (step 11). On the staff desk, employment is
re-verified before closing by an issuer re-issue, not re-collection [10] (step 16). After the
borrower withdraws access, the next read is refused and Juniper's own loan file is intact
(steps 22 and 23).

![Juniper Home Loans (borrower portal), step 8](img/bank-of-america-application.png)

*Juniper Home Loans (borrower portal), step 8: the application filled from Alex's data vault, each answer showing its source; six items complete the application.*

![Juniper Home Loans, step 11](img/bank-of-america-loan-estimate.png)

*Juniper Home Loans, step 11: the Loan Estimate delivered to the vault inside the three-business-day limit.*

## The proposition

You already sell prefill-from-data-on-file as a differentiator (org-map). The pod makes that
experience deeper and cheaper: verifications arrive as already-issued credentials instead of
ordered-and-awaited vendor reports — the loop that drives the $6,900-vs-$16,500 per-loan cost
spread between top- and bottom-quartile lenders [34] and the 41–44-day close [37]. The
role-map's demand-side pitch (R8/R9 family): cut data-sharing friction and differentiate on
trust with consent-governed customer data (role-map sheet). The showcase gives you that story
on a standards substrate — FIBO + MISMO v3.4 bindings — rather than another vendor lock-in.

## What building it for real entails

- A pod-grant intake path into your loan origination stack: scoped, revocable read access to
  named credential resources, alongside existing vendor-report channels.
- URLA/ULAD field mapping via the CoP's FIBO↔MISMO v3.4 binding table (org-map role 9) — the
  mapping work is a CoP deliverable, not yours alone.
- Retention design: granted access replaces unmanaged copies; you still retain what regulation
  requires — the honest claim is scoped, enumerable, revocable *authorizations* (master
  narrative §6).
- Production use of ZK pre-qualification requires an external audit of the proving stack
  (research-grade today, stated on screen).

## The CDMC hook

"Consumer-permissioned data, held to CDMC-grade governance" (master narrative §3) — the
conformance frame your data office already uses, applied to borrower-permissioned intake. The
partner phase makes that assessable, not aspirational.

## The ask + next step

Take the flagship-lender seat in the partner phase (SPEC §12 sequences you immediately after
the two DEP founders). **Next step:** a demo walkthrough with your digital-mortgage and data
office leads. Show the lender comparison, application, Loan Estimate and employment recheck, or
choose **Take the short version** on the welcome page. Then scope a prefill-portability pilot on
one loan product.

---

*Sources: bracketed numbers = `docs/research/mortgage-process.md` source list; org-map =
`docs/research/org-map.md`; role-map sheet = EDMA member/role directory (internal, 4 Jun 2026).*
