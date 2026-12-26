<!-- AUTHORED-BY Claude Fable 5.2 -->

# The other EDMA flows

Which of the 18 ideas to build, in what order, and how each runs on the engine specified in `design.md` (pod runtime,
tour, Solid Lens). Read `design.md` §b.2 (anti-template rules), §c (Lens) and §d first.

## 1. Recommendation

| Order | Demo | Sector | New apps | Reused apps | Why here |
|---|---|---|---|---|---|
| 1 | Mortgage (includes home insurance) | Finance, insurance | 13 | – | Flagship; builds the engine. "Home insurance from the mortgage pod" is step 15 of the mortgage path, where it really happens, so it needs no separate demo |
| 2 | Moving house: tell everyone once | Government | 1 (`state`) | wallet, county, bank, insurer, payroll, servicer | Cheapest new sector; continues Alex's story the day after closing |
| 3 | Business KYB with LEI | Finance | 2 (`registry`, `business-lender`) | wallet, bank | Already built and tested as a domain; strongest for GLEIF and bank members |
| 4 | Small-dollar lending | Finance | 3 (`idv`, `fintech-lender`, `payout`) | wallet, payroll, bank, bureau | Already built and tested as a domain |
| 5 | Medication handover | Healthcare | 3 (`hospital`, `pharmacy`, `clinic`) | wallet | Completes the four sectors on the microsite |
| 6 | Small business loan | Finance | 0 (new sections) | wallet, bank, state, business-lender | Almost free once 2 and 3 exist |
| 7 | Motor claim | Insurance | 1 (`repairer`) | wallet, state, insurer | Insurance lead; reuses the licence issuer from 2 |
| 8 | Reusable KYC | Finance | 1 (`card-issuer`) | wallet, bank | Shortest script |

Demos 3 and 4 touch path sets disjoint from demo 2 and can be built in parallel with it.

Not now: remortgage and affordability refresh (the mortgage path already shows re-verification and the lender handover;
either is a good later chapter), car finance (same shape as small-dollar lending), quote with verified data, life
underwriting, small business cover, research consent, carer access (partly shown in demo 5), second opinion, housing
assistance, bereavement, diplomas. Each is a content folder plus one or two apps once the engine exists.

### Lending and KYB: port, not link

They cannot be "deployed only". As built, both are Next.js multi-zone sites whose apps call server routes guarded by
`@jeswr/solid-pod-guard`; without a hosted pod and identity provider those routes answer 503, and a hosted pod is what
the no-server rule removes. So:

| Carries over unchanged | Rebuilt |
|---|---|
| `packages/data-model` (shapes, vocab, wrappers), `packages/vc-kit` (issue, verify, status, re-issue, the proof circuits including KYB's completeness scan), personas and seeds, walkthrough copy, the use-case documents, the journey e2e scenarios as headless tests | The apps, as static apps on the engine with fictional organisations; the wallet is the one shared `wallet` app; tours become `content/<demo>/tour.ts` |

Before first public deploy: lending's `urn:example:lend#` terms and KYB's planned `solid-kyb-vocab.vercel.app`
namespace both move to the single vocab project (open question 7). After the port, archive `jeswr/solid-lending` and
`jeswr/solid-kyb` with a pointer.

### What every demo shares

- One site, one Vercel project, one engine. A demo is `content/<demo>/{tour.ts, seed.ts}` plus the apps it needs.
- One wallet. The same Cairn app holds Alex's, Maya's, Rosa's and Northwind's pods. That is the point of Solid, and it
  halves the work.
- An organisation that appears in two demos is the same app with a new section and the same design (Alder Bank is one
  bank). New organisations follow the anti-template rules.
- Every tour ends with a revoke, a refused read, and the journey ledger.
- Every organisation is fictional; the trust banner, `noindex` and the honesty panel are inherited.

New organisations (placeholder names, open question 1):

| Slug | Organisation | Imitates | Design language |
|---|---|---|---|
| `state` | State Online Services (Driver Services; Department of Revenue) | A state government services portal | Wide header band, numbered form steps, plain sans (Public Sans), navy and white, no imagery |
| `registry` | Halyard LEI Services and business register | A registry search and filing site | Search-first, record pages as definition lists, monospace identifiers, teal and grey |
| `business-lender` | Brackenridge Bank, commercial credit desk | A relationship manager's deal sheet | Two-pane deal view, covenant table, serif headings, burgundy and stone |
| `idv` | Trueline Identity | An identity-check funnel on a phone | Camera-frame steps, progress ring, black and electric green |
| `fintech-lender` | Finchly Loans | A mobile-first lending app | Big number sliders, card stack, rounded, violet and mint |
| `payout` | Swiftline Payouts | A payment status page | Single status timeline, receipt, mono numerals, blue-black |
| `hospital` | Riverbend General Hospital, ward system | A clinical record | Patient banner, dense tabs, table of medicines with change markers, clinical blue and white |
| `pharmacy` | Corner Dispensary | A dispensing workstation | Queue on the left, label preview on the right, high contrast, green |
| `clinic` | Larch Lane Family Practice | A consultation screen | Timeline of encounters, problem list, calm grey-violet |
| `repairer` | Anvil Collision Repair | A workshop tablet | Job cards, photo grid, large buttons, yellow and black |
| `card-issuer` | Pennant Card | A card application page | One long form that collapses when prefilled, bold red and white |

`county` is the mortgage path's Marlow County app (Recorder), which gains a Treasurer section in demo 2.

## 2. Moving house: tell everyone once

Sections 2 to 8 describe the demos as built (December 2026). `content/<demo>/tour.ts` is the source; each table keeps its
step ids and Lens headlines.

Alex has closed on 14 Larch Lane. Six organisations need the new address. Title avoids "Tell Us Once", which is the
name of a real UK government service. Setting stays in the US to continue Alex's story (open question 5).

- **Persona and pod:** Alex. `alex:/profile/address` (the one authoritative address), `alex:/profile/address.dprod` (a
  data product description: owner, purpose, consumers), `alex:/identity/driver-licence`.
- **Standards shown:** schema.org `PostalAddress`; W3C Core Location Vocabulary (`locn:Address`, the SEMIC core
  vocabulary); DPROD for the data product description; DPV purposes; ODRL policies; VC 2.0 for the licence.
- **Pattern difference from the mortgage:** standing access and change notification, instead of one-off reads.

| # | Step id | App | What happens | Grant / credential | Lens headline |
|---|---|---|---|---|---|
| 1 | `address` | wallet | Alex opens the record; it still holds the old address | – | One address record, kept by Alex, and nobody can read it yet |
| 2 | `change` | wallet | Alex saves the new address but leaves "Apt 3" from the old flat. The wallet checks the street, not the unit, against the deed receipt | The recorded deed is what the street is checked against | One write. The deed it is checked against was already in the vault |
| 3 | `who` | wallet | One Approve for six organisations. Bank, payroll and servicer read at once | H1–H6: read `profile/address` until withdrawn | Six permissions to read one record |
| 4 | `driver-services` | state | Reads the address and the deed receipt; signs a new licence | Licence re-issued; old one withdrawn | The state read the address and the deed receipt, and wrote back a new licence |
| 5 | `treasurer` | county | Reads on opening. Queries the unit: this parcel is a house | – | Tax bills will go to the right house. No form |
| 6 | `insurer` | insurer | Reads on opening. Premium unchanged, same ZIP code | – | The policy has the new address. Its rating area and premium did not change |
| 7 | `readers` | wallet | The log: six organisations have read the record | – | Six organisations read one record. No forms |
| 8 | `revoke-bank` | wallet | Alex is closing the account and withdraws Alder Bank's access | H3 withdrawn | Alder Bank's permission is removed |
| 9 | `correction` | wallet | A week later Alex removes "Apt 3". Five read again; Alder is refused | – | Five organisations read the correction. Alder Bank is refused, and marks its copy out of date |
| 10 | `ledger` | wallet | Eleven reads, one refusal | – | One record, six organisations, eleven reads, no forms |

- **Revoke moment:** steps 8 and 9. The refused read is triggered by the next change, so the viewer sees that revocation
  has a consequence for the organisation, not only for Alex: Alder still holds "Apt 3" and knows it is out of date.
- **Change notification:** the demo runtime tells subscribed organisation agents that a record changed; in production
  that is the Solid Notifications Protocol.

## 3. Business KYB with LEI

Northwind Logistics LLC (fictional) opens a business account and asks a second bank for a credit line. Jordan Blake is
managing member. Owners: Jordan 42%, Priya 28%, Marcus 18%, Dana 12%. Design of record for the domain:
`docs/research/kyb-demo-design.md`.

- **Pod:** `northwind:` (an organisation's pod, operated by Jordan). `credentials/` holds company identity, signing
  authority and ownership, all signed by Halyard, the business register.
- **Ownership checks.** Halyard signing an ownership record is a demo assumption. For Northwind's first account at
  a bank, the person opening it certifies the beneficial ownership details to the best of their knowledge. The
  bank verifies the identities of each owner at 25% or more and one control person. The demo leaves the certification
  and personal identity checks open. See [31 CFR 1010.230(b), (d)](https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1010/subpart-B/section-1010.230).
- [FinCEN order FIN-2026-R001](https://www.fincen.gov/system/files/2026-02/FinCEN-Order-CCDExceptiveRelief.pdf)
  allows a bank to forgo routine repetition on later accounts. Facts casting reasonable doubt on the information or
  the bank's risk-based procedures can trigger another check. Dana's purchase creates a new beneficial owner whose
  details need certification and verification. See [FinCEN FAQs B.1 and B.19](https://www.fincen.gov/resources/statutes-and-regulations/cdd-rule-faqs).
  The [November 2026 proposal](https://www.fincen.gov/system/files/2026-11/CDD-Fact-Sheet.pdf) is still a proposal.
- **Standards shown:** LEI (ISO 17442) with illustrative, never-issued identifiers; FIBO Business Entities
  (LegalEntities, OwnershipAndControl); the FinCEN customer due diligence rule (31 CFR 1010.230) as the test being
  run; VC 2.0; Bitstring Status List; a zero-knowledge threshold proof.

| # | Step id | App | What happens | Grant / credential | Lens headline |
|---|---|---|---|---|---|
| 1 | `vault` | wallet | Jordan opens Northwind's vault; no records in it yet | – | A data vault the company controls, not a bank |
| 2 | `org-identity` | registry | Signs name, legal form, address and LEI | Company identity | The register signs who the company is |
| 3 | `officer` | registry | Signs that Jordan may act | Signing authority | Who may act for the company, signed by the register |
| 4 | `ownership` | registry | Signs the table of four owners | Ownership record | The ownership table, signed once by the register |
| 5 | `onboarding-consent` | wallet | Jordan approves Alder Bank | K1: read the three records, due diligence, 1 year | Alder Bank may read three records, for due diligence, for a year |
| 6 | `due-diligence` | bank | Reads all three, checks them with the register, finds Jordan and Priya over 25%. The account opens once their own identities are verified | – | Read from the company's vault, checked with the register |
| 7 | `proof` | wallet | Brackenridge asks whether anyone not named holds 25% or more; the wallet proves the answer | Threshold proof; Jordan and Priya named, no percentages | A yes-or-no answer, with no owner's share disclosed |
| 8 | `disclosed-grant` | wallet | To lend, Brackenridge must see the owners; Jordan approves and it reads at once | K2: the same three records, credit decision, 90 days | A second bank reads the same records. Nothing sent twice |
| 9 | `ownership-change` | registry | Three weeks on, Marcus sells his 18% to Dana (12% becomes 30%) | New ownership record; old one withdrawn | One change at the register; the old record no longer checks out |
| 10 | `both-banks` | business-lender | Both banks have read the change under the grants they had, and must now identify Dana | – | Two banks, each with a new owner to identify |
| 11 | `revoke` | wallet | Northwind drops the credit line; Brackenridge's next read is refused. Alder's access stays | K2 withdrawn | Access ends. The bank keeps what it relied on |
| 12 | `examiner` | bank | Alder's own entries, each duty beside those that show it was met | – | Each duty beside the evidence for it |

- **Revoke moment:** step 11.
- **Examiner view:** a tab in the journey ledger, driven by a `compliance` list in the demo's content (obligation, rule,
  the entries that satisfy it). It is available to every demo.
- **Proof:** made in the browser with `vc-kit`, during the step.

## 4. Small-dollar lending

Maya Torres (fictional) needs $2,000 this week for a car repair. Design of record for the domain:
`docs/research/small-dollar-lending-design.md`.

- **Pod:** `maya:`. `credentials/` holds identity, income, cash flow, credit summary, later repayment history.
- **Figures:** income $2,860 a month before tax, from payroll and delivery work; 13 of 13 paydays on time and no returned
  payments; illustrative cash-flow score 720; credit score 612 on a 14-month file. Loan $2,000 over 12 months at 32.9%
  APR: 26 payments of $90.75, $2,359.50 in all, $359.50 of it finance charge.
- **Standards shown:** FIBO loans; VC 2.0; threshold proof; Reg Z closed-end disclosure and Reg B adverse action notice
  as documents delivered to the pod.

| # | Step id | App | What happens | Grant / credential | Lens headline |
|---|---|---|---|---|---|
| 1 | `vault` | wallet | Maya opens her vault | – | An empty data vault |
| 2 | `identity` | idv | Trueline checks her ID and adds the result | Add one record; cannot read. Identity | Verified once, strongly, and reusable |
| 3 | `income` | payroll | Ledgerly adds both sources of pay | Add one record. Income | Payroll signs her income once; she reuses it |
| 4 | `cash-flow` | bank | Alder Bank adds its summary; no transactions | Add one record. Cash flow | The bank's data, in Maya's hands |
| 5 | `credit-summary` | bureau | Quillon adds 612 | Add one record. Credit summary | Both views of Maya now sit side by side |
| 6 | `prove` | wallet | Four yes answers go to Finchly and Alder, without the figures. Finchly quotes; Alder also asks for a credit check | Threshold proofs; A1: Alder's credit check and delivery of its decision | Two quotes, and neither lender has seen a figure |
| 7 | `apply` | fintech-lender | Maya applies to Finchly | L1: read identity, income and cash flow for 30 days, to decide; a credit check by Quillon | Consent is on record before Finchly reads anything |
| 8 | `decision` | fintech-lender | Score alone: declined. With income and cash flow: approved. Maya accepts | L3: keep the loan papers in her vault and add her repayment record, 12 months | Score alone: declined. With cash flow: approved. The loan disclosure is Maya's to keep |
| 9 | `decline-notice` | bank | Alder declines: 612 is under its cut-off of 640 | A1 ends once the notice arrives | The decline arrives with its reasons, in the vault |
| 10 | `payout` | payout | Swiftline sends $2,000 to her debit card | L2: read one record, once | The payment service saw the instruction and nothing else |
| 11 | `repayments` | fintech-lender | A year passes, 26 payments on time; reported to Quillon. L1 ran out on day 31 | Repayment history, signed by Finchly | On-time payments build her file, and she holds the proof |
| 12 | `revoke` | wallet | Maya ends Finchly's other permission; its next request, for the loan papers, is refused. Illustrative score now 668 | L3 withdrawn | Paid off, access ended: Finchly is refused |

- **Revoke moment:** step 12.
- **Do not claim** that a lender learns nothing from the proof: it learns who signed the records and which vault the
  proof came from.

## 5. Medication handover

Rosa Rivera (fictional, Alex's mother) goes home from hospital with a changed medication list. Everything clinical is
fictional and labelled "not clinical guidance". The demo is an idealised future: no single organisation could run it today.

- **Pod:** `rosa:`. `medications/` (the list, with provenance, requests and dispenses), `allergies/`, `discharge/`.
- **Standards shown:** FHIR R5 in RDF (`MedicationStatement`, `MedicationRequest`, `MedicationDispense`,
  `AllergyIntolerance`, `Provenance`); medicine codes as FHIR codings (RxNorm by default; SNOMED CT only with a licence
  and a healthcare member co-owning, open question 6).
- **Pattern difference:** several organisations write to the same record; provenance on every change; delegated access
  for a carer.

| # | Step id | App | What happens | Grant / credential | Lens headline |
|---|---|---|---|---|---|
| 1 | `health` | wallet (Rosa) | The list Rosa keeps: four medicines, one allergy | M1 (seeded): the hospital reads and writes during the stay | Rosa's medication list lives in her data vault |
| 2 | `discharge` | hospital | Imani signs three changes: ibuprofen stops, lisinopril goes up, atorvastatin is new. Missed: the old statin, simvastatin, stays | – | The hospital writes the list once, with reasons, where everyone Rosa chooses will read it |
| 3 | `grants` | wallet (Rosa) | One Approve; the hospital's access ends | M2: pharmacy reads medicines and allergy. M3: practice reads and updates the health record, discharge summary included. M4: Alex reads medicines | Two organisations and Alex may see the list, each with different access |
| 4 | `dispense` | pharmacy | Grace finds two statins and calls the hospital prescriber, who confirms atorvastatin replaces simvastatin: two supplies, simvastatin held, Rosa told to take atorvastatin only | – | The pharmacist sees what changed and why, before she dispenses. No retyping |
| 5 | `not-shared` | pharmacy | What was read, from the log | – | The pharmacy saw medicines and allergies. Not the discharge summary |
| 6 | `consultation` | clinic | A week later Dr Marsh stops simvastatin on the list, with a reason; the practice files its decision and the list in its own chart | – | The practice changes the same list, and files the decision and the list in its own chart |
| 7 | `pharmacy-refresh` | pharmacy | Reads the list again; the held refill can be closed | – | The pharmacy sees the practice's change on its next read |
| 8 | `carer` | wallet (Alex) | Alex reads the list and cannot change it | – | A carer sees the current list, read-only |
| 9 | `revoke` | wallet (Rosa) | Rosa changes pharmacy; the old one is refused | M2 withdrawn | Refused. The pharmacy keeps its own records; it no longer sees the live list |
| 10 | `ledger` | wallet (Rosa) | One list, three writers, four readers, four changes, one refusal | – | One list, three writers, every change attributed |

- **Revoke moment:** step 9.
- **No unverified statistics.** The welcome card for this demo gets a quantified anchor only when one is sourced.

## 6. Small business loan

Northwind Logistics asks Brackenridge Bank for a $150,000 loan for two refrigerated trucks. This demo starts
with fresh records, including the register's signed identity and ownership records after the sale.

- **Pod:** `northwind:`. New: `finance/cash-flow` (twelve months of account activity, kept current by the bank), the tax
  clearance, `loans/brackenridge/`.
- **Its own copy:** each demo starts from its own copy of the records. Here Northwind has banked with Alder since 2016 and
  does not close the account; step 1 and Alder's page say so.
- **Figures:** 60 months at 8.25% fixed, $3,059 a month. Cash covers debt payments 1.76 times (the loan needs 1.25);
  average balance $77,392 (the loan needs $40,000). First quarter's test, January to March 2027 with the new payment
  counted in all three months: 1.67 times and $139,907.
- **Standards shown:** FIBO loans and business entities; LEI; VC 2.0; ODRL for a standing monitoring grant; the notice
  of action taken on a business credit application (Reg B) as a document in the pod.
- **Pattern difference:** live data kept current in the pod by its source, and a standing grant for covenant monitoring.

| # | Step id | App | What happens | Grant / credential | Lens headline |
|---|---|---|---|---|---|
| 1 | `publish-cash-flow` | bank | Alder Bank starts writing the monthly summary | S1: write one record, until withdrawn; cannot read it | The bank gives the company its own figures |
| 2 | `tax-compliance` | state | Signs that returns are filed, with a turnover band | Tax clearance, 180 days | Returns filed, signed by the revenue department |
| 3 | `apply` | wallet | Jordan approves the lender's request | S2: read identity, ownership, tax clearance and cash flow, and write decision, terms and notice; credit decision; 30 days | Four records, one purpose, thirty days |
| 4 | `assessment` | business-lender | Tomas reads the four records; three signatures checked | – | Read from the vault: nothing exported, nothing retyped |
| 5 | `decision` | business-lender | Approves; writes decision, terms and notice | – | The decision and its reasons, written back to the borrower |
| 6 | `monitoring` | wallet | Jordan approves the quarterly check | S3: read cash flow until repaid, by agreement once a quarter | Access for one purpose, while the loan is open |
| 7 | `quarter` | business-lender | Three months on, both conditions are met | S2 ends as the page opens | The lender checks coverage and balance from the bank record |
| 8 | `revoke` | wallet | Two years later, repaid early; the lender's next read is refused | S3 withdrawn | Repaid, withdrawn, refused |
| 9 | `ledger` | wallet | Who put data in, who read it, what came back | – | Two issuers, one lender, one decision written back |

- **Revoke moment:** step 8. The lender keeps its own credit file.
- **Frequency is a term of the agreement, not a lock:** the vault logs every read, so an extra one would show.
- **Two separate documents.** The beneficial ownership certification described in section 3 is outside this
  credit assessment. The quarterly compliance certificate reports how the company meets financial conditions.
  See [a public loan agreement, §5.2.1.5 and Exhibit G](https://www.sec.gov/Archives/edgar/data/889936/000088993605000046/exh10_1.pdf#page=25)
  for one example. Reporting intervals, alternative evidence and consequences of late delivery depend on the
  agreement. Only the fictional loan here offers a choice between a cash flow read and a signed report each
  quarter. Declining or withdrawing the quarterly permission is allowed. Application access can continue until
  the separate 30-day grant expires.

## 7. Motor claim

Someone reverses into Alex's parked car.

- **Pod:** `alex:`. New: the claim folder (incident report, photos, other driver's details, damage report, estimate,
  invoice, settlement letter) and the motor policy.
- **Figures:** repair $1,716.43. Wrenfield pays $1,216.43; Alex pays the $500 deductible, which Wrenfield will try to
  recover from the other driver's insurer.
- **Standards shown:** VC 2.0 for the licence and the policy; schema.org terms plus project terms with a documented
  field mapping to ACORD first-notice-of-loss data. ACORD has no public RDF vocabulary; the mapping is documentation
  until an insurance member co-owns the model (open question 6).
- **Pattern difference:** the claimant holds the claim file; the insurer and the repairer each see a different slice.

| # | Step id | App | What happens | Grant / credential | Lens headline |
|---|---|---|---|---|---|
| 1 | `new-claim` | wallet | Alex records what happened, two photos, the other driver's details | – | The claim file starts in Alex's data vault |
| 2 | `report` | insurer | Alex reports the claim, which agrees to the access | C1: read licence and auto policy, read and write the claim file, until the claim closes | The insurer reads what it needs for this claim |
| 3 | `claims-desk` | insurer | Nadia checks licence and policy; writes the damage report | – | Licence and coverage confirmed without a phone call |
| 4 | `repairer-consent` | wallet | Alex approves Anvil | C2: read damage report and photos, add estimate and invoice, until the job is complete | The repairer gets the damage, not the driver |
| 5 | `job-card` | repairer | Sam reads both and writes the estimate | – | The workshop read two things |
| 6 | `not-shared` | wallet | Who opened what, from the log | – | Anvil did not see the licence, the policy or the other driver's details |
| 7 | `approve-estimate` | insurer | Nadia reads, checks and approves the estimate | – | The insurer reads the estimate where the repairer wrote it |
| 8 | `complete` | repairer | Invoice filed and approved; settlement letter delivered | C2 ends with the job | The repairer's access ended with the job |
| 9 | `refused` | repairer | Someone opens the photos again and is refused | – | The vault refused the repairer |
| 10 | `close` | wallet | Alex ends Wrenfield's access; Wrenfield's own claim stays open while it recovers the money from Pellmore | C1 withdrawn; the policy grant stays | Wrenfield's claim access ends. Its policy access stays |

- **Revoke moment:** steps 8 to 10: an automatic end and a manual one. Both companies keep their own business records.

## 8. Reusable KYC

Alex, a customer of Alder Bank, applies for a card from Pennant.

- **Pod:** `alex:`. New: the signed identity statement.
- **Standards shown:** VC 2.0; Bitstring Status List; FIBO parties; a list of reliance agreements published by a
  fictional scheme. Honest framing: a bank may rely on another institution's identity checks only under conditions,
  including a contract between them (31 CFR 1020.220(a)(6)).

| # | Step id | App | What happens | Grant / credential | Lens headline |
|---|---|---|---|---|---|
| 1 | `attestation` | bank | Alder signs what it checked, how and when; no ID image, no tax number | Identity statement | Alder Bank states what it checked, and signs it |
| 2 | `card-consent` | card-issuer | Alex chooses "Use verified identity" and approves in the wallet | Y1: read one record, once, within 60 minutes | One record, read once, within an hour |
| 3 | `card-verify` | card-issuer | Four checks: signed, not withdrawn, about Alex, covered by an agreement. The form fills itself in | Y1 closed after the read | Identity accepted. No documents uploaded |
| 4 | `not-shared` | card-issuer | Pennant's file: what it relies on, what it still does (tax number, sanctions, credit, monitoring), what it keeps | – | Pennant did not see the ID document, the accounts, or anything else |
| 5 | `used-up` | card-issuer | Asks again; refused | – | Refused. The one read has been used |
| 6 | `reissue` | bank | Next day the ID is lost. Alder signs a new statement; Pennant is told and checks its file again | Old statement withdrawn | The bank withdraws what it said, and Pennant learns of it |
| 7 | `ledger` | wallet | One read, one refusal | – | Two sets of checks, both by Alder. One read, by Pennant |

- **Revoke moment:** step 5 (the grant) and step 6 (the credential). This demo shows both kinds of withdrawal.

## 9. The connected story

The welcome page orders demos 1, 2, 5 and 7 as one year in one family's pods: buy a home, tell everyone once, hand over
a medication list, claim on the car insurance. The journey ledger has an "all demos" view that puts every organisation
that touched Alex's pod on one matrix, which is the picture the ideas document asks for ("the same pod serving a dozen
organisations").
