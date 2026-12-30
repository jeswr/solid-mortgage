<!-- AUTHORED-BY Claude Fable 5.2 -->

# Narrated video scripts

One script per demo, in the format the existing recorder already parses
(`/mnt/project-files/suite-video/source`: `narration.md`, `scenes.ts`, `record.ts`, `split.ts`).

## How to use this file

- Split it into `video/<demo>/narration.md`, one per `# ` heading below, each with its `title:` front matter.
- `## Title {#id}` starts a scene and a chapter marker. Each paragraph is one narration clip. `[do: …]` runs as the
  paragraph starts, `[then: …]` after it, `[pause: s]` holds.
- Voice: one narrator for every demo, the one in `video/voice.json`. British English spelling and phrasing; US mortgage
  terms keep their US names (Loan Estimate, Closing Disclosure, escrow).
- Pace: targets for the seven demos after the mortgage assume 158 words a minute including pauses, the pace of the
  published videos. Remeasure once the new voice has recorded one.
- Record against `pnpm preview` of the static site with `?present=1` (no step card, larger Lens type), 1280×720 at
  1.5× scale, fresh demo data per recording.
- Numbers spoken aloud (organisations, grants, reads) must equal the journey ledger's totals. `record.ts --strict`
  reads them from `window.__demo.totals()` and fails on a mismatch.
- Every sentence must be true of the screen it is spoken over. After an app changes, rehearse and look at the frames again.

### One `scenes.ts` for every demo

The tour engine exposes `window.__demo` (`design.md` §d.6), so the recorder needs only these generic actions:

| Action | What the recorder does |
|---|---|
| `card <id>` | Shows a title card from `video/<demo>/stage/cards.html#<id>`, cross-fading from the last frame |
| `step <step-id>` | `__demo.goto(id)`: navigates to that tour step's app and screen and waits until it has drawn |
| `act` | Moves the visible cursor to the current step's `data-tour` target, clicks, and waits for the step's `done` condition |
| `ring <name>` | Rings the element `[data-tour="<name>"]` in the app |
| `lens <view>` | Switches the Solid Lens: `map`, `step`, `grants`, `not-shared`, `raw`, `ledger`, `totals`, `examiner` |
| `ring-lens <part>` | Rings part of the Lens: `headline`, `map`, `last` (newest entry), `edge:<org-slug>`, `drawer:<name>` |
| `chip <text>` | Sets the corner label naming the organisation on screen (set automatically by `step`; use to override) |
| `offstage <step-id> …` | Runs those tour steps for real, without showing them, so a video can skip to the next step worth watching. The page on screen stays; the Lens counts what they did |
| `open <slug> <path>` | Free navigation outside the tour order |

Step ids below are normative: `content/<demo>/tour.ts` must use them.

---

# Mortgage

```
title: A mortgage where nobody asks twice
target: 4:45 · about 690 words
steps: welcome, payroll-share, bank-share, bureau-share, wallet-prove, lender-b-received, apply-consent, apply-submit, desk-credit-aus, aus-source-checks, intent-to-proceed, order-services, appraisal-report, title-commitment, insurance-bind, refresh-clear, cd-received, closing-sign, county-record, deliver-loan, servicer-connect, revoke-juniper, denied-read, ledger
```

## The call before closing {#call}

[do: card title]
It's a week before closing, and someone at the lender is calling the borrower's employer. They checked the job weeks ago. Now they have to check it again.

[do: card copies]
If you work in mortgages, you know that call. And it isn't only jobs. The lender collects the records, the investor checks them again, the servicer asks for some of them once more, and everyone ends up holding copies they have to protect.

Now suppose each record was signed once, by the company that knows it's true, and the borrower kept it.

[pause: 0.6]

## Signed by whoever knows {#signed}

[do: step welcome]
Alex is buying a house, and has a data vault: a private store online that opens only to the companies Alex says yes to. It's built on Solid, an open web standard.

[do: ring-lens map]
The panel on the right shows the vault. When a company reads something, or gets turned away, you'll see it there.

[do: step payroll-share]
Alex asks Ledgerly, the payroll company, to confirm the job and the salary.

[do: act]
Ledgerly signs that record and puts it in the vault. Any lender Alex lets in can check that signature on the spot, like holding a twenty up to the light. No need to call Ledgerly.

[do: step bank-share]
[do: act]
Alex's bank has agreed to sign a summary of two account balances.

[do: step bureau-share]
[do: act]
And the credit bureau signs a summary of Alex's credit.

[pause: 0.5]

## A yes without the number {#shop}

[do: step wallet-prove]
Alex asks two lenders for a quote. Both want to know two things. Does Alex earn at least seven thousand dollars a month? And is the credit score six twenty or better?

Imagine proving you're over twenty-one without showing your birthday. Alex can do that with a salary.

[do: act]
Each lender gets a yes it can rely on, because it rests on what Ledgerly and the credit bureau signed.

[do: step lender-b-received]
Here's what one of those lenders, Copperfield, learns. Two yeses, and who stands behind them. Alex never sends the salary or the score. Copperfield still has the proof and Alex's identifier to protect.

[pause: 0.6]

## Applying {#apply}

[do: step apply-consent]
Alex picks the other lender, Juniper. Now Juniper needs the real figures. In Alex's wallet, it lists which records, what for, until when, and who else can read them.

[do: act]
Alex approves it.

[do: step apply-submit]
[do: act]
Most of the application fills itself in, with income and savings already signed for. Juniper still pulls its own credit report.

[do: offstage desk-credit-aus]
[then: step aus-source-checks]
If you buy loans, watch this part. Castellan is the investor, and it doesn't have to take Juniper's word for Alex's income.

It reads the same signed records itself, and checks the signatures. If anyone had changed a number on the way, the check would fail.

[pause: 0.6]

## The week before closing {#week}

[do: offstage intent-to-proceed]
[then: step order-services]
Then come a few weeks of ordinary work: the appraisal, the title search, the insurance.

[do: act]
[then: offstage appraisal-report title-commitment insurance-bind]
Each company reads the one or two records its job needs. None of the three ever sees what Alex earns.

[do: step refresh-clear]
Now it's a week before closing, and Juniper has to make sure Alex still has the job. This is where that call normally happens.

[do: act]
Instead, Juniper sends one request. Ledgerly signs a new record from today's payroll, and the old one is canceled. No phone call. The underwriter clears the loan.

[pause: 0.6]

## When it's over {#after}

[do: offstage cd-received closing-sign county-record]
[then: step deliver-loan]
Alex signs, and gets the keys.

[do: act]
A week later, Juniper sells the loan to Castellan.

[do: step servicer-connect]
[do: act]
Later, Marigold takes over collecting the payments. Alex shares contact details and proof of insurance. Turning on autopay is a separate choice.

[do: step revoke-juniper]
But what about Juniper? It sold the loan, and it can still open Alex's bank record. Alex can see that, and end it.

[do: act]
One button.

[do: step denied-read]
So what happens if Juniper looks again?

[do: act]
[pause: 1.4]

It's refused.

[pause: 1.6]

Juniper still keeps its loan file, as the law requires. What it loses is the way back into Alex's vault.

[pause: 0.6]

## What changed {#end}

[do: step ledger]
The browser logged the requests to Alex's vault. You can see who read what, and when.

[do: lens totals]
Nine organizations were given access. Alex uploaded no documents.

Remember that call, a week before closing? Here, it was one request. The lender and the investor worked from the same signed facts. And Alex decided who could look, and when to stop.

[do: card join]
The companies here are invented, but the signatures and the refusal are real, and it all runs in your browser. Try it yourself, and come and help shape it at the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Moving house: tell everyone once

```
title: Moving house: tell everyone once
target: 1:50 · about 300 words
steps: address, change, who, driver-services, treasurer, insurer, readers, revoke-bank, correction, ledger
```

## One address {#intro}

[do: card title]
Alex moved house yesterday. Six organizations still have the old address.

[do: card forms]
Each one has its own form to key in, and mail keeps going to the old place.

[do: step address]
Alex keeps the address in a data vault: a private store online that opens only to those Alex says yes to. It's built on Solid, an open web standard. This time, all six will read it from there.

## Change it once {#change}

[do: step change]
So Alex types in the new address, and makes a slip. Apartment three was the old place.

[do: act]
It saves anyway, because the street matches the deed.

[do: step who]
Now Alex picks who should know.

[do: act]
[then: ring-lens map]
Each organization may read that one record until Alex says stop. The bank, payroll and mortgage company do it straight away.

## Everyone reads the same record {#read}

[do: step driver-services]
The state checks the address against the deed, and queries the apartment number.

[do: act]
It still signs a new driver's license, and withdraws the old one.

[do: step treasurer]
The county's records show a single house, so the tax bill leaves the apartment off.

[do: step insurer]
At the car insurer the zip code hasn't changed, so neither has the price.

## Taking one away {#revoke}

[do: step readers]
[do: step revoke-bank]
Alex is closing the old bank account.

[do: act]
So the bank loses its access, and the other five keep theirs.

[do: step correction]
A week later, Alex gets round to that apartment number.

[do: act]
It's fixed once, with nobody to call. Five organizations read the correction and update their files.

The bank asks as well, and the vault turns it down. Its file is still wrong, but at least it's marked out of date.

## One record, six organizations {#ledger}

[do: step ledger]
[do: lens totals]
That's eleven reads of the address and one refusal, all counted from the log.

If you run one of those teams, the change reached you with nothing to key in. And if your access ends, you know not to trust your copy. Alex typed one address and fixed one mistake.

[do: card join]
Come and build the next one with us, in the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Business KYB with LEI

```
title: Know your business, once
target: 2:00 · about 310 words
steps: vault, org-identity, officer, ownership, onboarding-consent, due-diligence, proof, disclosed-grant,
       ownership-change, both-banks, revoke, examiner
```

## Who really owns it {#intro}

[do: card title]
Before you open an account for a company, you need to know who really owns it. So you send a form, and you chase the paperwork.

[do: card pack]
The next bank does it all again. If an owner sells up, you might not hear until the next review.

[do: step vault]
Northwind, a small freight company, keeps its records in a data vault. That's a private store online, built on Solid, an open web standard.

## Signed by the register {#issue}

[do: step org-identity]
[do: act]
[do: step officer]
[do: act]
The business register signs a record of who the company is, and another of who can sign for it.

[do: step ownership]
[do: act]
It signs the ownership too, which registers don't usually do, so that's our assumption. Two of these four people hold more than a quarter.

## Opening the account {#onboard}

[do: step onboarding-consent]
[do: act]
Alder Bank asks to read the records, and Jordan, who runs Northwind, agrees.

[do: step due-diligence]
[do: act]
At the bank, Ruth checks each record with the register. The account opens once she's verified the people too. Nobody at Northwind has uploaded a thing.

## One question from a lender {#prove}

[do: step proof]
Next, Northwind wants a credit line from a second bank, Brackenridge. Its first question is whether there's a big owner nobody's mentioned.

[do: act]
Northwind answers with a mathematical proof. The bank learns that Jordan and Priya each hold at least a quarter, and nobody else does. It isn't told the percentages.

## An owner sells up {#fresh}

[do: step disclosed-grant]
[do: act]
[do: step ownership-change]
[do: act]
Brackenridge gets to read the records as well. Then one of the owners sells his share to Dana, and the register signs a new record.

[do: step both-banks]
Now look at Brackenridge's file. Dana's gone from twelve percent to thirty, so the bank has to identify her. Alder Bank has the change too, and neither bank had to ask Northwind for it.

## Ending the access {#control}

[do: step revoke]
[do: act]
When Northwind drops the credit line, Brackenridge's next read is refused. It keeps the records it relied on, and sees nothing new.

[do: step examiner]
[do: lens examiner]
Northwind looks after one set of records. Your team hears about a change of ownership when it happens, and can show an examiner how it knew.

[do: card join]
If your organization issues this sort of record, or relies on it, come and join the Community of Practice.

[pause: 2.5]

---

# Small-dollar lending

```
title: A small loan, the same afternoon
target: 2:00 · about 300 words
steps: vault, identity, income, cash-flow, credit-summary, prove, apply, decision, decline-notice, payout,
       repayments, revoke
```

## Two thousand dollars, this week {#intro}

[do: card title]
Maya needs two thousand dollars this week to get her car fixed. She's got a steady job and she's never missed a payment, but her credit history is only fourteen months old, and a lender that goes by the score turns her down.

[do: step vault]
This is her data vault. It's built on Solid, an open web standard. It belongs to her, and lenders only see what she lets them.

## Filling it {#fill}

[do: step identity]
[do: act]
[do: step income]
[do: act]
The evidence comes signed, from the people who already hold it. Payroll confirms what she earns.

[do: step cash-flow]
[do: act]
Her bank covers what a score never sees. Every payday arrived, and no payment was returned in ninety days.

## Two lenders ask, nothing handed over {#shop}

[do: step credit-summary]
[do: act]
[do: step prove]
Two lenders ask whether she earns enough to qualify.

[do: act]
Her wallet says yes, with payroll vouching for it, and keeps the figure to itself. Finchly sends back a price.

## One decision, two models {#decide}

[do: step apply]
[do: act]
To lend, Finchly needs the detail. It gets three records for thirty days, and her consent is on file before it opens any.

[do: step decision]
Its credit desk runs the application twice. On the score alone, it's a decline. With her pay and her bank record, it's a yes. Every rule shows where its figure came from, so a compliance team can follow it.

[do: act]
She accepts the offer.

[do: step decline-notice]
Her own bank only looked at the score, and said no. It has to tell her why, and that letter is in her vault.

## Repaying, and leaving {#repay}

[do: step payout]
[do: act]
The money goes to her card that afternoon.

[do: step repayments]
[do: act]
A year later, she's paid it all back on time. Finchly tells the credit bureau, and gives Maya a signed record of her own.

[do: step revoke]
So she ends the last of its access.

[do: act]
Finchly asks again and is refused, though it keeps its own loan file, as it must. On the score alone, it would have turned her away. Now it has a good customer, and Maya can prove how she pays.

[do: card join]
Try the demo yourself, or join us at the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Medication handover

```
title: One medication list, from ward to pharmacy to practice
target: 1:55 · about 300 words
steps: health, discharge, grants, dispense, not-shared, consultation, pharmacy-refresh, carer, revoke, ledger
note: every clinical detail is fictional. Add no statistics without a source.
```

## Going home {#intro}

[do: card title]
Rosa's going home from hospital today. One of her medicines has been stopped, one's gone up, and one is new.

[do: card letters]
Usually that goes out in a letter, and her pharmacy and her doctor each type it in again.

[do: step health]
Here, Rosa keeps the list herself, in a data vault that belongs to her. It's built on Solid, an open web standard, and she decides who gets to use it.

## The ward {#discharge}

[do: step discharge]
Before she leaves, the ward pharmacist signs off the changes.

[do: ring hospital-undecided]
Have a look at the last line, though. Rosa's on a new statin and nobody has stopped the old one.

[do: act]
It gets signed anyway, and the changes go straight into Rosa's vault.

## Who gets the list {#grants}

[do: step grants]
[do: act]
Rosa shares the list with her pharmacy, her doctor's practice and her son, Alex. The hospital's access stops, because her stay is over.

## The pharmacy {#pharmacy}

[do: step dispense]
Grace, the pharmacist, spots the two statins before she hands anything over. So she calls the hospital doctor.

[do: act]
He says the new one replaces the old. She holds the old refill, tells Rosa which one to take, and puts a note with the list.

## The practice {#practice}

[do: step not-shared]
[do: step consultation]
A week later, Rosa's own doctor opens the same list and finds the pharmacist's note.

[do: act]
She takes the old statin off and says why.

[do: step pharmacy-refresh]
[do: act]
Next time Grace looks, it's marked as stopped, with the doctor's name on it. The practice never had to send her anything.

[do: step carer]
Alex can look up what his mother should be taking, too.

## A new pharmacy {#revoke}

[do: step revoke]
[do: act]
When Rosa changes pharmacy, she ends the old one's access. It tries the list again and gets refused, but it keeps its own dispensing records.

## One list {#ledger}

[do: step ledger]
Grace still had to pick up the phone, but she knew exactly what to ask. And Rosa has one list that's right, whoever she sees next.

[do: card join]
If medicines are your job, come and help us work this out, in the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Small business loan

```
title: A business loan from live data
target: 1:55 · about 300 words
steps: publish-cash-flow, tax-compliance, apply, assessment, decision, monitoring, quarter, revoke, ledger
```

## A year of statements {#intro}

[do: card title]
To get a loan, a small business exports a year of bank statements, and somebody at the bank types them into a spreadsheet.

[do: card reuse]
Northwind Logistics wants a hundred and fifty thousand dollars for two trucks. It keeps its records in a data vault built on Solid, an open web standard, and the business register's signed record of who owns it is already there.

## Figures from the bank {#source}

[do: step publish-cash-flow]
[do: act]
Now its bank adds the cash flow, and will keep it up to date every month. The bank can write that one record. When it tries to read it back, the vault says no.

[do: step tax-compliance]
[do: act]
The state adds a tax clearance, with a turnover band you can check the deposits against.

## Asking for access {#apply}

[do: step apply]
[do: act]
Brackenridge Bank asks for four records. Jordan, who runs Northwind, says yes, for this decision and for thirty days.

## The credit decision {#decide}

[do: step assessment]
[do: act]
Tomas, the credit officer, hasn't typed in a single figure. The system has checked the signatures and done the sum. Cash covers the payments about one and three-quarter times, and the loan needs one and a quarter.

[do: step decision]
[do: act]
So he approves it, and the decision goes back into Northwind's vault with the reasons.

## Every quarter after that {#monitor}

[do: step monitoring]
Then there's the bit nobody enjoys. The loan has two conditions, and normally the borrower puts together a certificate every quarter to show it's meeting them.

[do: act]
Instead, Jordan lets the bank read the cash flow for as long as the loan is open.

[do: step quarter]
[do: act]
Three months later, the new figures are already there. The bank runs its test, and both conditions are met.

## Paid off {#revoke}

[do: step revoke]
[do: act]
Two years on, the loan's paid off early and Jordan ends the access. The bank tries once more and it's refused.

[do: step ledger]
[do: lens totals]
You get figures straight from the borrower's bank. Northwind has no certificate to prepare, and it can see the one lender that read its records.

[do: card join]
If you'd like to work on this with us, come and join the Community of Practice.

[pause: 2.5]

---

# Motor claim

```
title: A motor claim where everyone sees only their part
target: 1:50 · about 300 words
steps: new-claim, report, claims-desk, repairer-consent, job-card, not-shared, approve-estimate, complete,
       refused, close
```

## A bump in a parking lot {#intro}

[do: card title]
Somebody's backed into Alex's parked car. It's a small claim, but the photos and the paperwork usually still get emailed around between Alex, the insurer and the body shop.

[do: step new-claim]
[do: act]
This time the claim file stays with Alex, in a personal data vault built on Solid, an open web standard. The photos go in once.

## The insurer {#insurer}

[do: step report]
[do: act]
The insurer asks to see that file, the driver's license and the policy. Alex says yes, and the claim's open.

[do: step claims-desk]
Nadia picks it up the next morning.

[do: act]
She can tell the license is genuine without calling anyone, because the state signed it. The car's covered, so her damage report goes into Alex's file.

## The body shop {#repairer}

[do: step repairer-consent]
[do: act]
She's referred the car to Anvil, a body shop. Alex lets Anvil see the damage report and the photos until the job's done.

[do: step job-card]
[do: act]
That's enough for Sam to price the repair, and the estimate goes into the same file.

[do: step not-shared]
Anvil hasn't seen Alex's license, or the other driver's phone number. It doesn't need them to fix a bumper.

## The estimate {#estimate}

[do: step approve-estimate]
Nadia doesn't have to key the estimate in. It's been read from the file, and the sums and hourly rates are already checked.

[do: act]
It's a bit over seventeen hundred dollars. She approves it, and Anvil's told straight away.

## When the job's done {#revoke}

[do: step complete]
[do: act]
Five days later, the car's ready. Anvil files its invoice, and that's the end of its access.

[do: step refused]
[do: act]
If anyone there goes back for the photos, they're refused.

[do: step close]
[do: act]
Alex ends the insurer's access as well. The insurer still wants its money back from the other driver's insurer, so it carries on with its own copies.

## What changed {#ledger}

Nadia got the repair paid for without chasing anybody for a document. And Alex can look back and see who opened what.

[do: card join]
If you handle claims, tell us what we've missed. You'll find us in the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Reusable KYC

```
title: Verified once, accepted twice
target: 2:00 · about 300 words
steps: attestation, card-consent, card-verify, not-shared, used-up, reissue, ledger
note: the reliance wording follows 31 CFR 1020.220(a)(6), which also asks that the reliance be reasonable and that the other bank certify its program every year.
```

## The same checks, again {#intro}

[do: card title]
Alex wants a new credit card. Alex's bank has already checked the ID, the address and the tax number, but none of that helps the card issuer.

[do: card twice]
So it starts from scratch, and ends up looking after one more copy of somebody's passport.

## What the bank can say {#attest}

[do: step attestation]
[do: act]
Here, the bank puts its checks in writing. It signs a statement of what it looked at and when, and leaves out any picture of the ID. That goes into Alex's data vault, which is built on Solid, an open web standard. Alex controls it, and nobody else can read it yet.

## One read {#apply}

[do: step card-consent]
Alex could still send the card issuer photos. It's quicker to use what the bank already knows.

[do: act]
Alex approves that in a wallet. The issuer may read the one statement, once, within the hour.

[do: step card-verify]
[do: act]
The form fills itself in. Before that, the issuer checked that the bank really signed the statement and hasn't withdrawn it, and that it's about Alex.

[do: step not-shared]
It also checked for a reliance agreement, because US rules expect a contract before one bank leans on another's checks. The issuer still asks for the tax number, screens for sanctions and makes its own credit decision.

## Used once {#revoke}

[do: step used-up]
[do: act]
If it tries to look again, the vault says no. Alex only agreed to one read.

[do: step reissue]
The next day, Alex loses the ID.

[do: act]
The bank checks the replacement, signs a new statement and withdraws the old one.

[do: open card-issuer /apply]
The issuer finds out straight away, and holds the application until it has a valid one.

## Two kinds of withdrawal {#ledger}

[do: step ledger]
So an issuer can identify a customer without asking for a single photo of an ID, and it hears when something changes. For Alex, there's one less copy of that ID out in the world.

[do: card join]
If you'd like to work on this with other EDMA members, come along to the Solid Community of Practice.

[pause: 2.5]
