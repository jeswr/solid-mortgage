# Verizon — the pod-host seat ("Data Vault")

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

*Concept demonstration — all data simulated; every organisation in the demo is fictional; no affiliation or endorsement implied; nothing here or in the demo is an offer
or solicitation of credit (decision 0002, R1).*

## Where you sit in the ecosystem

Deliberately *nowhere* in the mortgage value chain — that is the point. The borrower's pod
needs a custodian with no counterparty stake in the loan. Verizon is the only candidate that
passes all four constraints: confirmed EDMA member (Mar 2021, spot-checked — research-gaps
§3), household US consumer brand, zero counterparty role in a mortgage, and existing paid
consumer data/identity products that make managed pod hosting a plausible SKU (decision 0003).
The role-map already maps you to exactly this seat: R3, Managed Pod Hosting / Data-Custody
Operator (role-map sheet).

## Your seat in the demo

> **Current demo (static rebuild, decision 0017):** this role is played by Cairn (`apps/wallet`, [`/wallet/`](https://solid-mortgage.vercel.app/wallet/)), Alex's pod provider and personal data app. Every organisation in the demo is fictional and no real name appears in it. Step numbers are those of the 24-step guided path.

Cairn is the borrower's vault: records, requests, sharing, withdrawal and the activity log. Every
approval happens there, and each request says which records, for what purpose, until when and who
else will see them (step 7). Withdrawal takes effect at once (step 22). The journey ends on a
ledger built from the vault's own request log (step 24). Honesty note the presenter owns: the
ledger is an application feature, not something the Solid protocol provides for free
(decision 0006).

![Cairn, step 1](img/verizon-vault-home.png)

*Cairn, step 1: Alex's data vault, a Solid pod acting as a vault.*

![Cairn, step 22](img/verizon-sharing.png)

*Cairn, step 22: Alex withdraws Juniper's grant; the access rule is removed.*

## The proposition

The role-map sheet's pitch, verbatim: *"Host citizen/consumer Pods at carrier scale and pilot
a consumer data wallet"* — and the R3 generic pitch: *"launch managed Pod hosting as a new
regulated revenue line, using CoP conformance as your trust mark"* (role-map sheet). The demo
names the trust inversion: a carrier once fined over location-data sharing now operates the
custody layer for a pod where the *user* decides which applications and counterparties get
access, every grant receipted (decision 0003). Stated honestly: user-controlled access applies
to third parties — the hosting operator itself remains inside the trust boundary and can read
stored data until host-blind custody (client-side encryption) is built, which is a
partner-phase design requirement, not a property of today's stack. Most adopters will rent
pods, not run them (role-map sheet, R3): the custodian seat is the recurring-revenue seat.

## What building it for real entails

- A managed consumer pod-hosting service: user-held keys, custody SLAs, and audit obligations
  (role-map sheet, R3 commitments) — with host-blind custody (client-side encryption)
  evaluated as a design requirement, since access control alone leaves the host able to read
  stored data.
- The consumer wallet UX productised — grants, receipts, revocation — on top of the hosting
  layer (the demo's wallet is the reference pattern).
- Hosting conformance against the CoP's CDMC-anchored criteria as they are defined (role-map
  sheet, R3).
- Strict neutrality: the custodian holds no mortgage-counterparty role — the property that
  qualified you for the seat (decision 0003).

## The CDMC hook

R3's charter hook *is* CDMC (role-map sheet): hosting conformance is the trust mark that makes
"your data, custodied by your carrier" credible to regulators and consumers alike. First
conformant consumer pod host is a category-defining claim inside EDMA's own framework.

## The ask + next step

Take the pod-host anchor seat in the partner phase (SPEC §12). **Next step:** a Data Vault
walkthrough with your consumer data/identity product team — steps 1 to 7 and 21 to 24 show the
wallet end-to-end — then scope a managed-hosting pilot and co-draft the hosting-conformance
criteria. Re-verify current EDMA engagement before outreach (decision 0003).

---

*Sources: org-map = `docs/research/org-map.md`; role-map sheet = EDMA member/role directory
(internal, 4 Jun 2026); decisions 0003/0006 in `decisions/`.*
