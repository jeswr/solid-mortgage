# Truist — the servicer seat

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

*Concept demonstration — all data simulated; every organization in the demo is fictional; no affiliation or endorsement implied; nothing here or in the demo is an offer
or solicitation of credit (decision 0002, R1).*

## Where you sit in the ecosystem

A major bank originator ($4.0B Q1 2025 — org-map role 1 alternates) cast in the demo's
servicer seat, keeping the servicing story inside the EDMA member base (decision 0002). The
servicing file is the worst copy-sprawl artifact in the whole process: "a full copy of most of
the above", passed to **every successive servicer** (mortgage-process §3).
Under the general rule for separate notices, the old servicer gives notice at least 15 days
before the transfer and the new one no later than 15 days after. For 60 days starting on
the transfer date, a payment the old servicer receives on time cannot count as late.
[Regulation X §1024.33(b)–(c)](https://www.ecfr.gov/current/title-12/chapter-X/part-1024/section-1024.33)
also covers combined notices and exceptions to the timing rules.

## Your seat in the demo

> **Current demo (static rebuild, decision 0017):** this role is played by Marigold Loan Servicing (`apps/servicer`, [`/servicer/`](https://solid-mortgage.vercel.app/servicer/)). Every organization in the demo is fictional and no real name appears in it. Step numbers are those of the 24-step guided path.

After the sale, Marigold takes over servicing. In step 21 Alex lets Marigold read contact
details and proof of insurance. Marigold delivers a transfer notice and an escrow statement
to Alex’s vault. **Autopay stays off.** Alex can give a separate payment instruction in the
wallet. The guided path leaves that choice to Alex.

Alex withdraws Juniper’s access in step 22. The vault refuses the next read in step 23.
The ledger in step 24 shows who read what, which permission allowed it and when access ended.

![Marigold Loan Servicing, step 21](img/truist-servicer-connect.png)

*Step 21 shows what Marigold can read. The autopay row covers a future instruction.
There is none until Alex opts in separately.*

![Journey ledger, step 24](img/truist-ledger.png)

*Step 24 shows reads and permissions from the vault’s own log.*

## The proposition

Today a servicing transfer means boarding a copied file; every successive servicer inherits
the copy and the liability that travels with it (mortgage-process §3). In the demo the
transfer is a *grant handoff*: the new servicer gets scoped, receipted access; the old
lender's grant is revoked on screen. The role-map's demand-side pitch (R8/R9 family) applies:
cut data-sharing friction, differentiate on trust (role-map sheet). For the servicing
business specifically: the party that receives loans by transfer benefits most from files
whose provenance and access history arrive machine-readable.

## What building it for real entails

- Establish the authority to service the loan and the notices due for each transfer. In the
  demo the loan has already moved when Alex decides what to share from the vault. Keep that
  decision separate from the transfer and from any authorization to collect payments.
- Honest retention design: regulated servicing records you must keep are still kept — the
  claim is enumerable, revocable *authorizations*, not zero copies (master narrative §6).
- Production notice delivery and tracking under §1024.33 [30], including exceptions and
  confirmation of delivery.
- Optional second seat: a lender variant — you are also a top-five member bank by origination
  volume (org-map role 1 alternates).

## The CDMC hook

Servicing custody is a data-governance problem EDMA's own framework was built for: the partner
phase anchors transfer custody and consent governance to CDMC (master narrative §3) — a
conformance story your data office can assess with tools it already uses.

## The ask + next step

Take the servicer seat in the partner phase. **Next step:** a walkthrough of steps 20 to 24 with your
servicing and digital teams — transfer request, grant, revocation, ledger — then scope a pilot
modeling one servicing transfer as a grant handoff.

---

*Sources: bracketed numbers = `docs/research/mortgage-process.md` source list; org-map =
`docs/research/org-map.md`; role-map sheet = EDMA member/role directory (internal, 4 Jun 2026).*
