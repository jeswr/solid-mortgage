# Mastercard (Open Banking / Finicity) — the asset-verification seat

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

> **Verify before use.** Mastercard's EDMA membership comes from the internal role-map sheet
> (4 Jun 2026); a public edmcouncil.org search could not independently confirm it
> (research-gaps C4). Re-verify with EDMA before this page goes out or any member-based claim
> is made in conversation.

*Concept demonstration — all data simulated; every organization in the demo is fictional; no affiliation or endorsement implied; nothing here or in the demo is an offer
or solicitation of credit (decision 0002, R1).*

## Where you sit in the ecosystem

With a participating bank and borrower authorization, a verification provider can obtain
account data. Eligible reports can support the GSEs’ validation programs [8][9][11].
The demo assumes a voluntary arrangement. See [US rule status](../../glossary.md#22-parties-and-roles). Your open-banking arm (Finicity) was the first service provider for Freddie Mac's
borrower-capacity assessment programs and is also a report supplier in Fannie Mae's
validation program — the only open-banking player with both (sheet-listed) member status and
dual-GSE acceptance (org-map role 5).

A pilot needs agreement from the bank. A [federal court in Kentucky](https://storage.courtlistener.com/recap/gov.uscourts.kyed.106299/gov.uscourts.kyed.106299.90.0.pdf#page=18)
barred the CFPB from enforcing its [Section 1033 rule](https://www.consumerfinance.gov/compliance/compliance-resources/other-applicable-requirements/personal-financial-data-rights/)
pending reconsideration.

## Your seat in the demo

> **Current demo (static rebuild, decision 0017):** this role is played by Alder Bank (`apps/bank`, [`/bank/`](https://solid-mortgage.vercel.app/bank/)), Alex's bank, which supplies the account and asset data; the demo has no separate aggregator. Every organization in the demo is fictional and no real name appears in it. Step numbers are those of the 24-step guided path.

Alder Bank signs the **asset credential**: balances and the last four digits of each account, not
transactions (step 3). It asks for one place to write and can read nothing back. The lender and
its underwriting service later check that signature at source instead of collecting statements
(steps 8 and 10). In this build the bank signs directly; an open-banking provider would hold
the same seat for banks that do not issue themselves.

![Alder Bank, step 3](img/mastercard-bank-share.png)

*Alder Bank, step 3: a signed account summary (last four digits only) written to Alex's data vault; transactions stay with the bank.*

## The proposition

The role-map sheet's pitch for you: *"Build consent-first payment and identity experiences on
Solid"* (role-map sheet, R9 — consent-driven payments/identity aligns with pods). Sharpened
for this showcase: your consumer-permissioning rails are the closest thing in production to
pod grants — issuing the verification's result as a borrower-held, reusable credential is a
product extension of what Finicity already does for the GSE programs, not a pivot. Whoever
issues the asset credential sits in every mortgage the borrower shops.

## What building it for real entails

- A credential-issuance endpoint on top of existing open-banking aggregation: the same
  verification, delivered additionally as a signed credential into the borrower's pod.
- Freshness and revocation infrastructure: short-validity re-issue for recency, status lists
  for revocation (decision 0007) — asset statements must be ≤ 4 months old on the note date
  [12].
- Presentation-protocol alignment: the demo's verifier rail is shaped for OID4VP-style
  migration (decision 0012), matching where open-banking identity work is heading.
- A GSE-acceptance path for pod-mediated reports, building on your existing dual-GSE supplier
  positions (org-map role 5).

## The CDMC hook

Conformance is the trust mark: the CoP anchors pod custody and consent governance to CDMC
(role-map sheet, read-me). For a network whose product *is* trusted permissioning, a
CDMC-anchored conformance badge on consent rails is a marketable asset across EDMA's
member base.

## The ask + next step

**Step zero: confirm the membership status with EDMA (research-gaps C4).** Then: a demo
walkthrough with the open-banking product team — step 3 (issuance) plus step 16 (re-issue
freshness) — and scope an asset-credential issuance pilot beside the existing GSE report
rails.

---

*Sources: bracketed numbers = `docs/research/mortgage-process.md` source list; org-map =
`docs/research/org-map.md`; role-map sheet = EDMA member/role directory (internal, 4 Jun 2026).*
