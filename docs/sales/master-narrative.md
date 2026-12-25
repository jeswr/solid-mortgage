# Master pitch narrative — the Solid Mortgage Showcase

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

For EDMA's engagement/sales team. This is the story you tell, the demo you walk through, and
the ask you make. Every number is cited to `docs/research/` (bracketed numbers = the source
list in `mortgage-process.md`); the companion one-page of figures is
[`benefits-one-sheet.md`](benefits-one-sheet.md). Nothing here claims more than the research
supports — the honest-limits appendix at the end is part of the pitch, not a disclaimer to
hide.

**Glossary (the only four technical terms you need):**

- **Pod** — a personal online data store the borrower owns and controls. Think "the
  borrower's own filing cabinet, with a lock they hold".
- **Verifiable credential (VC)** — a digitally signed attestation ("Equifax says this
  person's score is X") that anyone can check without phoning the issuer.
- **Zero-knowledge proof (ZK)** — a way to prove a fact *about* hidden data ("income is at
  least $7,000/month") without revealing the data itself.
- **CDMC** — Cloud Data Management Capabilities, EDMA's own data-management assessment
  framework.

---

## 1. The pitch in one paragraph

A US mortgage today costs about $11,600 to originate and takes 41–44 days to close, largely
because the same facts about the borrower — income, assets, credit — are collected, verified,
copied, and re-verified by over a dozen parties, none of whom the borrower can see or control.
The showcase rebuilds that journey on Solid: the borrower's verified data lives in a pod they
control, verifications arrive once as reusable verifiable credentials, and every party gets
scoped, revocable, receipted access instead of yet another unmanaged copy. Each fictional organisation in the
demo holds a real seat in the value chain — most of them held today by EDMA members — so
every member watching sees their own role, working, on screen.

## 2. Why now — the quantified pain

Four numbers carry the story. All are from `docs/research/mortgage-process.md` §4.

**It costs too much.** Average cost to originate a loan: ~$11,600 (Q3 2023), up ~$3,000 since
Q4 2020; top-quartile lenders spend ~$6,900 while bottom-quartile lenders spend ~$16,500
[34]. That spread is mostly fulfillment and verification labour — exactly the work reusable
verified data removes.

**It takes too long.** 41–44 days from offer to close (ICE, 2024–2025) [37]. The delay is not
underwriting judgement; it is ordering, waiting for, and re-checking verifications.

**The industry already knows data fixes this.** The GSEs' own programmes prove the mechanism:
Fannie Mae's DU validation service cuts up to 12 days off the process [20]; Freddie Mac's LPA
automation saves 2.2–12.36 hours and $165–$388 per loan, and up to 8 days of cycle time [34].
The showcase generalises what the GSEs built for themselves to every party in the chain — and
hands the borrower the keys.

**Copies are a liability.** Every verification today is a vendor-held report about the
borrower, copied into every downstream party's systems (`mortgage-process.md` §3). The result:
the Mr. Cooper breach exposed 14.7 million people (2023) [38]; First American exposed 885
million title documents (2019, $1M NYDFS penalty) [39]. Data that is accessed in place rather
than copied by default means far fewer standing copies to breach — and every authorization
that was ever granted is on the record.

And the borrower — the person all this data is about — holds none of it, cannot see who has
what, and re-supplies the same documents at pre-approval, application, underwriting, and again
before closing [10][22].

## 3. What the Solid CoP brings

The EDMA Solid Community of Practice is not selling a vendor product. It brings three things
only a standards community can:

1. **A working, standards-grounded demonstration.** Thirteen applications for twelve
   fictional organisations cover the whole journey, each in a role real organisations hold
   today — seven of the twelve value-chain roles land on EDMA members (`org-map.md`). The
   issuer apps match the verification roles of real GSE-accepted suppliers (Freddie AIM / Fannie DU validation programmes), so the demo
   is not a hypothetical ecosystem: it is the existing one, re-plumbed.

2. **The bindings deliverable.** Pod data is expressed in FIBO — EDMA/OMG's own finance
   ontology, whose LOAN domain already covers mortgages and mortgage origination — and mapped
   field-by-field to MISMO v3.4, the operative industry data standard behind the URLA/ULAD
   application dataset (`org-map.md` role 9). That **FIBO↔MISMO binding table** is the CoP's
   standards artifact: reusable by every member whether or not they build an app.

3. **A conformance story in EDMA's own language.** The partner phase hooks pod custody and
   data governance into **CDMC** — the assessment framework EDMA's members already use.
   "Consumer-permissioned data, held to CDMC-grade governance" is a sentence every EDMA data
   officer can take to their risk committee.

## 4. The demo — the guided path, 24 steps, presenter script

One borrower, **Alex Rivera** (fictional, like every person and organisation in the demo;
`content/orgs.ts`), buys 14 Larch Lane for $425,000 and goes from gathering documents to a
sold, transferred loan. Every step is a real action in a real app: a press of the step's
button writes to or reads from Alex's pod, and the pod's own access rules decide whether the
request succeeds. Source of the path: `content/mortgage/tour.ts` (the 24 steps, their copy and
the rule each one dramatizes) and `docs/rebuild/design.md` §b.5; the design calls it 24 steps in
7 chapters, about 12 minutes with "Do it for me" (on screen: a Welcome step, chapters 1 to 6,
and a Summary).

> **Before you start.** Open <https://solid-mortgage.vercel.app/?guided=1>: the front door
> with the guided tour's Start button. Everything runs in the visitor's browser; there is no
> server, sign-in is simulated, and access control is real. Before each run, press
> **Restart the demo** on the Lens's step card (every pod back to its seed), or use a fresh
> private window. Every page carries a "concept demonstration" banner; leave it visible, it is
> part of the honesty story (§6). Prefer the recording? The narrated video (about 4 min 25 s,
> with its own chapters) is at <https://solid-mortgage.vercel.app/welcome/watch/mortgage>.
>
> **Words to use.** On screen the pod is called a **data vault**: "a Solid pod acting as a data
> vault" (the wording agreed in the 9 Dec 2026 feedback call, `docs/glossary.md`). Say "pod"
> to engineers, "data vault" to everyone else. Name the organisations by their fictional names
> and their roles; never say an app is "by" or "modelled on" a real organisation (decision
> 0017; one-pagers README). The reader's own seat is the one-pager's job, not the script's.
>
> **The Solid Lens** is the panel on the right: for every step it shows where Solid is
> involved (pod read, pod write, grant, credential, proof, denied, or "no Solid in this
> step"), a map of the pod and the organisations met so far, what was *not* shared, and the
> real-world rule. Point at it on every step; it is the demo's narrator.

The fictional cast (`docs/rebuild/design.md` §b.1): **Cairn** (Alex's data vault provider and
wallet), **Ledgerly Payroll**, **Alder Bank**, **Quillon Credit Bureau**, **Juniper Home Loans**
(borrower portal and Loan Desk), **Copperfield Mortgage** (a competing lender), **Castellan
Housing Finance** (secondary-market investor running automated underwriting), **Plumbline
Valuation**, **Sextant Title & Escrow**, **Wrenfield Mutual** (homeowner's insurer),
**Marlow County** recorder, and **Marigold Loan Servicing**.

### Welcome (step 1, ~30 s)

**What you show.** The front door, then Start: Cairn opens Alex's data vault. Organisations
must ask before they read anything.

**Talking point.** "Today each company in a mortgage keeps its own copy of the borrower's
documents. Watch how many copies this journey makes." (Answer, at step 24: none that Alex
uploaded.)

### Chapter 1 — Get ready (steps 2–4, ~2 min)

**What you show.** Three issuers each ask for one slot in the vault, Alex approves, and each
writes a signed credential there: Ledgerly (employment and income), Alder Bank (an account
summary, last four digits only) and Quillon (a credit summary: one score and total monthly
debt). The Lens shows each grant (G1–G3) and what stayed with the issuer: payslips, bank
transactions, the full credit file.

**Talking points.**
- "These roles aren't inventions. Payroll-sourced employment data, account data and bureau
  data are the verifications the GSEs already accept digitally [8][9]; the largest
  employer-sourced database covers 823M+ records [7]."
- "The difference from today: the signed result lands in Alex's vault, not only in a vendor
  database. Any reader can check the signature later without calling the issuer."
- "Each issuer can write its own credential and read nothing else in the vault."
- Alder Bank volunteers the signed summary. A US pilot needs a willing bank. The
  [Section 1033 injunction](../research/small-dollar-lending-sources.md#data-rails--verification)
  bars the CFPB from enforcing its rule while the agency reconsiders it.
- Honest beat (step 4): Alex's credit summary is for shopping around. A lender still orders
  its own report later; a consumer-held score is not accepted for underwriting.

### Chapter 2 — Shop (steps 5–6, ~1 min)

**What you show.** Two lenders ask the same two questions: is monthly income at least
$7,000, and is the credit score at least 620? The wallet answers each with threshold proofs
made on the visitor's device. Copperfield's "What we received" page shows what it holds: a
yes to each question and the issuers who vouch for it. No grant, no access to the vault, no
figures.

**Talking points.**
- "Pre-qualification today means handing income and asset detail to every lender you shop
  [1]. Here Alex proves just the thresholds; the lenders learn 'yes', nothing else."
- "Income is $8,500 a month and the score is 742. Neither lender knows that, and if Alex walks
  away there is nothing for them to retain."
- Point at the honesty items on Copperfield's page: the proving stack is research-grade and
  not yet externally audited. We say so on screen (§6).

**Watch-outs.** Do not claim ZK for the rest of the journey: once Alex picks a lender, the
application needs real figures, and the demo switches from proofs to granted access. Saying
so builds credibility. Pre-qualification is an estimate, not a commitment to lend.

### Chapter 3 — Apply (steps 7–11, ~3 min)

**What you show.**
- **Step 7.** Alex chooses Juniper. Juniper's request appears in Cairn: which resources
  (identity, income, assets, credit summary, property), why, until when, and who else reads
  them (Castellan's underwriting service). Alex approves and authorises a credit report
  (grant G4).
- **Step 8.** Juniper fills the application from the vault, each field showing its issuer, and
  checks each credential's signature. Alex types the Social Security number (the vault holds
  only the last four digits). With six items in, the application exists and the clock starts.
- **Step 9.** On Juniper's Loan Desk the loan officer orders Juniper's own three-bureau
  report (bureau to lender, not through the vault) and submits the file to Castellan. The
  score notice is written to Alex's vault.
- **Step 10.** Castellan did not take Juniper's word for the figures: it read three
  credentials in the vault, by reference, and checked each signature at source. Its findings
  are a recommendation; a person at Juniper decides.
- **Step 11.** The Loan Estimate is delivered into the vault the day after application. Alex
  presses "I intend to proceed".

**Talking points.**
- "Note what 'granted access' means: named resources, a stated purpose and period,
  revocable, recorded. Juniper files the signed record it relied on, as a lender must; the underwriting service keeps a pointer and a digest.
  Parties with legal retention duties still keep what regulation requires; own that if asked
  (§6)."
- "Prefill from data on file is the experience the industry's digital leaders already sell:
  Bank of America reports 81% of its mortgage applications are initiated digitally
  (`org-map.md`). The vault makes that experience portable to every lender."
- "The regulation here is TRID: the Loan Estimate must be delivered within three business
  days of application [4][5]. Watch it arrive in the vault, inside the window."
- Step 9 is a deliberate "no Solid here" beat: the lender's own credit report goes bureau to
  lender, as the rules require. The demo shows where Solid does not fit, too.

### Chapter 4 — Processing (steps 12–16, ~3 min)

**What you show.**
- **Step 12.** The processor orders an appraisal, title work, a flood determination and tax
  transcripts. Two of the four need borrower data; each asks Alex for only its part.
- **Step 13.** Plumbline's appraiser reads the property record and the purchase contract,
  nothing else, and signs the report; Alex's copy goes to the vault.
- **Step 14.** Sextant reads Alex's name and the contract and issues a title commitment into
  the vault.
- **Step 15.** Wrenfield Mutual binds homeowner's insurance from the property record and the
  appraisal: Alex fills in no form. The evidence of insurance is written once and Juniper
  reads it there.
- **Step 16.** Closing is a week away, so Juniper re-verifies employment. Ledgerly signs a new
  credential from today's payroll record and revokes the old one; the underwriter, a person,
  clears the loan to close.

**Talking points.**
- "Each party reads only what its job needs: the Lens's 'not shared' list says so on every
  step. The appraiser never saw income, assets or credit."
- "The rule behind step 16: employment re-verified no more than 10 business days before the
  note date (Fannie Selling Guide B3-3.1-04) [10]; credit documents no older than 4 months
  [12]. Today that means a phone call and re-collected paperwork. Here, freshness is a
  re-issue through an existing relationship, in seconds."
- "This is the beat the GSE numbers price: up to 12 days saved by DU validation [20],
  $165–$388 per loan by LPA automation [34]. The showcase extends that arithmetic to the
  whole chain."

### Chapter 5 — Closing (steps 17–19, ~2 min)

**What you show.** The Closing Disclosure lands in the vault and Alex confirms receipt; the
three-business-day wait is shown on the simulated date. At Sextant's closing table Alex signs
the note, the mortgage and the deed (the signing is simulated); Alex's copies and the
settlement statement go to the vault. Marlow County records the deed: the land register is
public, so the county reads nothing from the vault, and Sextant files a receipt linking to the
public record.

**Talking points.**
- "TRID again: the borrower must receive the Closing Disclosure at least three business days
  before closing [5][25]. The date it reached the vault is the date that counts."
- "eClosing is real industry plumbing: eNotes were 15% of MERS registrations in January
  2026, and eNote loans fund up to 5 days faster, saving over $200 per loan [31][32]."
- Step 19 is the second "no Solid here" beat: public records stay public.

### Chapter 6 — After closing (steps 20–23, ~2 min)

**What you show.** Juniper sells the loan to Castellan (between organisations; the notice to
Alex lands in the vault). Marigold Loan Servicing takes over servicing and asks for three
things only: contact details, the insurance evidence and a payment instruction. Alex
approves. Then Alex withdraws Juniper's grant in Cairn, and, back at Juniper's desk, the
same read that worked on application day returns **403: the vault refused**.

**Talking points.**
- "RESPA's servicing-transfer notices: 15 days before from the old servicer, 15 days after
  from the new one, and a 60-day grace for payments sent to the old one [30]. Today the
  servicing file, a copy of almost everything, passes to every successive servicer
  (`mortgage-process.md` §3). Here the new servicer asks for three things."
- "That 403 is real: the Solid server checked the request against the access rules and
  refused it. Nothing is mocked."
- "Juniper still holds the loan file it must keep by law. What ended is its access to Alex's
  data at source." Say this before anyone asks.

### Summary (step 24, ~1 min)

**What you show.** The journey ledger: who read what, under which grant, which grants ended,
and what was never shared. Alex uploaded no document at any point.

**Talking points.**
- "This screen is the whole pitch: the borrower can enumerate who was given access to what,
  and when each grant ended, something no participant in today's process can do
  (`mortgage-process.md` §3)."
- The ledger is built from the vault's own request log by the demo, an application feature
  on top of the open standard (decision 0006). Never imply the protocol audits for free. It
  records the requests the vault answered; what a recipient did with data it fetched is
  outside its sight (§6).

## 5. The ask — from demo to partner build

The showcase converts when a member recognises their seat and takes it. The sequence:

1. **Recognise your seat.** Every app maps to a role a real organisation holds today, and 7
   of 12 roles are already covered by EDMA members (`org-map.md`). The per-organisation
   one-pagers (companion documents) name each member's seat, what the demo shows in their
   colours, and what building it for real entails.
2. **Founders first.** Freddie Mac and Fifth Third are both Data Excellence Program founders —
   the deepest EDMA engagement in the map — and both are on screen in the demo (the AUS and
   the second lender). They are the first conversations (`SPEC.md` §12).
3. **The concrete ask per member:** join the partner phase — co-build the production version
   of your role's app, on your sanctioned branding, against the CoP's FIBO↔MISMO bindings,
   with CDMC conformance as the governance frame. A per-role product proposal (scope, effort
   bands, pilot structure) follows for each org that engages.
4. **What EDMA gets regardless:** the binding table and the working reference implementation
   are CoP deliverables — standards value even for members who only watch.

Five roles have no member today — credit bureau, appraisal, title, the regulator lens, and US
mortgage insurance (`org-map.md`). The plan per gap: external approaches for three (Equifax,
Cotality, First American), MISMO engaged through its open workgroups, the regulator lens
convened through member public bodies (FDIC, Federal Reserve banks) rather than the CFPB, and
US mortgage insurance an open recruitment gap. The gaps are themselves a talking point: the
CoP is recruiting the missing seats.

## 6. Appendix — honest limits (say these before you are asked)

This section is presenter ammunition, not small print. Leading with honesty is what
distinguishes a standards community from a vendor pitch.

**What is simulated.**
- All organisations, personas and data are fictional (`content/orgs.ts`).
- The site's own statement, word for word: "Sign-in is simulated; access control is real (the
  Solid server checks each request against the access rules for that organisation);
  everything runs in your browser and nothing is sent to a server." The pods run *in the
  visitor's own browser* (an open-source Solid server compiled to WebAssembly); there is no
  identity provider, so who an app acts as, including the holder when a proof is presented,
  is simulated (decision 0017; the site's `/welcome/honesty` page). The earlier hosted
  multi-actor mode (decisions 0011/0012) was retired by decision 0017.
- No real credit pull, no real GSE underwriting, no real eNote registry: the AUS findings,
  eClose ceremony, and registry beats are simulations of the real artifacts.
- The dates on screen (the step card's "Day 12 · Fri") are a simulated calendar; the
  journey's weeks pass in minutes.
- The journey ledger (step 24) is an application-level feature (decision 0006): the Solid
  protocol provides the access control; the ledger is built by the demo from the vault's own
  request log. It shows what the vault answered (who read what, under which grant), not what
  a recipient did with the data afterwards.
- Receipted access reduces unnecessary durable copies; it cannot technically prevent an
  authorised recipient retaining what it fetched, and regulated parties (lenders, servicers)
  still keep what retention rules require. The honest claim: **authorizations** become
  scoped, enumerable, and revocable. What a recipient retained is outside the ledger's
  sight — copies are fewer, not zero, and revoking a grant does not claw back a retained
  copy.

**ZK honesty items (decision 0005, zkp-fit; shown on Copperfield's "What we received" page, step 6).**
- The proving stack is **research-grade**: internally re-audited, external cryptographer
  sign-off still pending. A passing proof is not a production guarantee.
- The honest claim is "the value is not disclosed and cannot be forged" — **not** "the
  verifier cannot possibly learn it". For low-entropy values (a credit score has 551 possible
  values) a determined verifier could enumerate candidates.
- A live proof only counts alongside its issuer-signed anchor credential; the demo enforces
  that check.

**Branding status.**
- Every app is a **concept demonstration** for a fictional organisation, with its own name,
  palette and font, a trust banner on every page and no search indexing (decision 0017,
  superseding the "modelled on X" framing of decision 0002). No real organisation's name,
  logo or trade dress appears in the apps.
- No real organisation has endorsed the demo. A member that joins the partner phase builds its
  own seat under its own branding; the demo's fictional names stay fictional.

**Claim caveats (research-gaps.md §3 — bake these into your delivery).**
Re-checked against public sources on 16 Dec 2026; none of the three could be resolved, so all
three stand as written.
- **Mastercard's EDMA membership** comes from the internal role-map sheet and could not be
  confirmed from public sources — re-verify before using it in outreach.
- **eOriginal's ~92% share of MERS eRegistry eNotes is dated January 2022**; the share today
  is unknown. Say "historically managed the overwhelming majority" with the date, or omit.
- **Microsoft** is a CDMC *workgroup participant*, not a listed member — never "member".
- The 47M+ mortgage-breach aggregate (Oct 2023–Oct 2025) is from a secondary source [40];
  prefer the two primary-sourced breaches (14.7M people [38], 885M documents [39]) when
  precision matters.

---

*Sources: bracketed numbers refer to the source list in `docs/research/mortgage-process.md`;
named files are in `docs/research/` and `decisions/`. §4 follows the static rebuild's
guided path (decision 0017).*
