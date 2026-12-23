<!-- AUTHORED-BY Claude Fable 5.2 -->

# Narrated video scripts

One script per demo, in the format the existing recorder already parses
(`/mnt/project-files/suite-video/source`: `narration.md`, `scenes.ts`, `record.ts`, `split.ts`).

## How to use this file

- Split it into `video/<demo>/narration.md`, one per `# ` heading below, each with its `title:` front matter.
- `## Title {#id}` starts a scene and a chapter marker. Each paragraph is one narration clip. `[do: …]` runs as the
  paragraph starts, `[then: …]` after it, `[pause: s]` holds.
- Voice: one narrator for every demo, the project owner's own (ElevenLabs voice). British English spelling and phrasing;
  US mortgage terms keep their US names (Loan Estimate, Closing Disclosure, escrow).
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
| `open <slug> <path>` | Free navigation outside the tour order |

Step ids below are normative: `content/<demo>/tour.ts` must use them.

---

# Mortgage

```
title: A mortgage on Solid: thirteen applications, one data vault
target: 5:25 · about 700 words
steps: welcome, payroll-share, bank-share, bureau-share, prove, lender-b-received, apply-consent, apply-submit,
       credit-aus, aus-sources, loan-estimate, order-services, appraisal, title-commitment, insurance, conditions,
       closing-disclosure, signing, recording, sale, servicer, revoke, refused, ledger
```

## Thirteen applications, one data vault {#intro}

[do: card title]
This is a mortgage, from the first enquiry to the first payment, rebuilt on Solid. Twelve organisations take part. All of them are fictional, and each has its own application.

[do: card copies]
Today, each of those organisations collects its own copy of the borrower's documents.

Here the borrower, Alex, keeps the data in a data vault: a Solid pod that Alex controls, acting as a vault. Each organisation asks for the part it needs.

[pause: 0.5]

[do: step welcome]
Before we start, look at the panel on the right. This is the Solid Lens. It shows every read, every write and every permission on Alex's vault, as it happens.

[do: ring-lens map]
In the middle is Alex's vault, drawn as a cabinet with a drawer for each kind of record. Organisations appear around it as they take part, and each line to the vault is a grant.

[pause: 1]

## Getting ready {#ready}

[do: step payroll-share]
Alex starts with the payroll provider their employer uses.

[do: act]
It signs a statement of employment and income, and writes it to the vault as a verifiable credential.

[do: step bank-share]
[do: act]
The bank does the same for savings.

[do: step bureau-share]
[do: act]
And the credit bureau, for a credit summary.

Three issuers, one place. Each record can be checked later without calling the issuer.

[pause: 0.5]

## Shopping without handing over data {#shop}

[do: step prove]
Now Alex shops around.

Two lenders ask the same thing: is income at least seven thousand dollars a month, and is the credit score at least six hundred and twenty?

[do: act]
The wallet answers with a proof. Each lender learns yes or no, and nothing else.

[do: step lender-b-received]
This is everything the second lender holds: an answer, and who vouches for it.

[pause: 0.5]

## Applying {#apply}

[do: step apply-consent]
Alex's offer on a house is accepted, so it is time to apply.

The lender asks for access, and the wallet shows what is being asked: which records, for what purpose, until when, and who else will see them.

[do: act]
[then: ring-lens edge:lender]
Approving creates a grant. You can see it appear in the Lens.

[do: step apply-submit]
The application fills itself in from the vault. Every field shows where it came from.

[do: act]
Once the lender has six key items, US rules give it three business days to send a Loan Estimate.

[pause: 0.5]

[do: step credit-aus]
[do: act]
On the lender's side, the loan officer pulls a credit report and runs automated underwriting.

The lender's own credit report does not come from the vault, and the Lens says so.

[do: step aus-sources]
The underwriting service reads three credentials at source, and checks each signature.

[do: step loan-estimate]
[do: act]
The Loan Estimate arrives in the vault the next day, and Alex confirms they want to go ahead.

[pause: 0.5]

## Processing {#processing}

[do: step order-services]
[do: act]
The processor orders an appraisal, a title search, a flood check and tax transcripts.

[do: step appraisal]
[do: act]
The appraiser is assigned independently of the lender's sales staff. They read the property record and the purchase contract.

[do: lens not-shared]
They never see Alex's income, savings or credit.

[do: step title-commitment]
[do: act]
The title company reads a name and a contract, and writes its commitment to the vault.

[do: step insurance]
[do: act]
The insurer quotes from property facts already in the vault. It writes evidence of insurance once, for the lender to read.

[do: step conditions]
A month on, the lender must check employment again, within ten business days of closing.

[do: act]
That is a fresh credential from the payroll provider, not a phone call.

The loan is clear to close.

[pause: 0.5]

## Closing {#closing}

[do: step closing-disclosure]
[do: act]
The Closing Disclosure lands in the vault. Three business days must pass before signing.

[do: step signing]
[do: act]
At the title company, Alex signs. Signed copies go to the vault.

[do: step recording]
[do: act]
The deed is recorded with the county. Solid plays no part here, because land records are public. The Lens says that too.

[pause: 0.5]

## After closing {#after}

[do: step sale]
[do: act]
The lender sells the loan. That is between organisations, but the notice to Alex arrives in the vault.

[do: step servicer]
[do: act]
A new company will collect the payments. It asks for three things: contact details, the insurance policy, and a payment account.

[do: step revoke]
The original lender no longer needs Alex's live data.

[do: act]
So Alex withdraws its access.

[do: step refused]
[do: act]
When the lender tries to read the bank data again, the vault refuses.

The lender keeps the loan file the law requires it to keep. What has ended is its access to Alex's data at source.

[pause: 0.5]

## The whole journey {#ledger}

[do: step ledger]
This is the whole journey on one page: every organisation, every record, every grant, and what each one never saw.

[do: lens totals]
Thirteen applications. Nine grants. No documents uploaded.

[pause: 0.5]

[do: card join]
Everything you saw ran in a browser, on open standards. Try it yourself from the welcome page, or join the EDMA Solid Community of Practice. We meet every week.

[pause: 2.5]

---

# Moving house: tell everyone once

```
title: Moving house: tell everyone once
target: 2:05 · about 340 words
steps: address, change, who, driver-services, treasurer, insurer, readers, revoke-bank, correction, ledger
```

## One address {#intro}

[do: card title]
Alex moved house yesterday. Six organisations still have the old address: the state, the county, the bank, the car insurer, the employer's payroll, and the company that collects the mortgage.

[do: card forms]
Usually that is six forms, and six copies of an address that slowly drift apart.

[do: step address]
Alex keeps one address, in a data vault: a Solid pod, acting as a vault, that Alex controls. For now it holds the old address, and nobody else can read it.

## Change it once {#change}

[do: step change]
Alex types in the new address, and misses something. Look at the unit. Apartment three was the old flat.

[do: act]
It saves. The street is checked against the deed from the purchase, already in the vault.

[do: step who]
Then Alex chooses who should know.

[do: act]
[then: ring-lens map]
Six organisations may each read this one record, for one purpose, until Alex says stop. The bank, payroll and the mortgage company read it straight away.

## Everyone reads the same record {#read}

[do: step driver-services]
The state has read the address too, and checked it against the deed.

[do: act]
It signs a new driver's licence, and withdraws the old one.

[do: step treasurer]
The county's tax bill now goes to the right street. Its system has also noticed the mistake: this is a house, with no units.

[do: step insurer]
The car policy has the new address too. The price stays the same, because the zip code has not changed.

[do: step readers]
Six organisations have read one record. Alex has not filled in one of their forms.

## Taking one away {#revoke}

[do: step revoke-bank]
[do: act]
Alex is closing the old bank account, so the bank no longer needs to know. Its access is withdrawn.

[do: step correction]
A week later, Alex spots the wrong unit, and corrects it once.

[do: act]
Five organisations read the correction and update their files. The bank asks too, and the vault refuses.

So the bank still has the wrong address, marked out of date. The others are right, because they could ask again.

## One record, six organisations {#ledger}

[do: step ledger]
[do: lens totals]
One record. Six organisations. Eleven reads, and one refusal, all counted from the vault's own log.

[do: card join]
This is the same data vault that carried Alex's mortgage. To build the next sector with us, join the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Business KYB with LEI

```
title: Know your business, once
target: 2:40 · about 420 words
steps: vault, org-identity, officer, ownership, onboarding-consent, due-diligence, proof, disclosed-grant,
       ownership-change, both-banks, revoke, examiner
```

## A business has a data vault too {#intro}

[do: card title]
Northwind Logistics is a small freight company. It wants a bank account, and a credit line from a second bank. Each bank must find out who the company is, who can sign for it, and who owns it.

[do: card pack]
Today that means sending each bank the same pack of documents, and sending it again when anything changes.

[do: step vault]
Here, Northwind has a data vault: a Solid pod, acting as a vault, that the company controls. It holds no answers yet.

## Issued once {#issue}

[do: step org-identity]
[do: act]
The business register signs a record of who the company is, and puts it in Northwind's vault. The identifier on this page is made up for the demo.

[do: step officer]
[do: act]
It signs a second: Jordan Blake may act for the company.

[do: step ownership]
Four people own Northwind. Two of them, Jordan and Priya, hold more than a quarter.

[do: act]
The register signs that table too. So far, no bank has seen any of it.

## Onboarding from the vault {#onboard}

[do: step onboarding-consent]
[do: act]
Alder Bank asks to read the three records. Jordan says yes, for one year.

[do: step due-diligence]
[do: act]
At the bank, Ruth runs the check. Nothing was uploaded. The bank reads the records from the vault, asks the register whether they still stand, finds the two owners it must identify, and opens the account.

## Proving without disclosing {#prove}

[do: step proof]
The second bank, Brackenridge, starts with one question. Apart from the owners you have named, does anyone hold a quarter or more?

[do: act]
Northwind answers with a mathematical proof, worked out live on this page. The bank learns that Jordan and Priya each hold at least a quarter, and that nobody else does. It does not see a single percentage.

[do: step disclosed-grant]
[do: act]
To lend, the bank must see who the owners are. So Jordan lets it read the same three records, for ninety days.

## Nothing goes stale {#fresh}

[do: step ownership-change]
[do: act]
Three weeks later, one owner sells his share to Jordan, who goes from forty-two per cent to sixty. The register signs a new ownership record, and withdraws the old one.

[do: step both-banks]
Here at Brackenridge, the new record has already replaced the old one in the file. Alder Bank has read it too. Each used the permission it already had. Nobody sent a form.

## Control and audit {#control}

[do: step revoke]
[do: act]
Northwind closes its account at Alder Bank, and withdraws its access. The bank tries to read again, and the vault refuses. It keeps the record the law says it must keep, and sees nothing new.

[do: step examiner]
[do: lens examiner]
For a bank's supervisor, the log puts each duty beside the reads that show it was met.

[do: card join]
One set of signed records, two banks, and no document packs. If your organisation issues or relies on business identity, we would like you in the Community of Practice.

[pause: 2.5]

---

# Small-dollar lending

```
title: A small loan, the same afternoon
target: 2:30 · about 390 words
steps: vault, identity, income, cash-flow, credit-summary, prove, apply, decision, decline-notice, payout,
       repayments, revoke
```

## Two thousand dollars, this week {#intro}

[do: card title]
Maya's car has broken down, and she needs two thousand dollars to fix it. Her credit history is short, so her score is low. Her pay and her bank account tell a better story.

[do: step vault]
This is Maya's data vault: a Solid pod, acting as a vault, that only she controls. It has no records in it yet.

## Filling it {#fill}

[do: step identity]
[do: act]
An identity service checks who she is, once, and adds a signed record. It can add to her vault, and cannot look inside.

[do: step income]
[do: act]
Her payroll provider adds her income, from a warehouse job and weekend deliveries.

[do: step cash-flow]
[do: act]
Her bank adds what a credit score misses. Every payday arrived, no payment was returned, and there was a little left over.

[do: step credit-summary]
And the credit bureau adds its view: a score of six hundred and twelve.

[do: act]
Nothing on the file is bad. It is only fourteen months long.

## Two quotes, nothing handed over {#shop}

[do: step prove]
Two lenders ask yes-or-no questions. Does she earn enough? Is her account free of returned payments?

[do: act]
Maya's wallet answers yes, with a proof. The answers do not contain her income, her score or her transactions. They do say who vouches for them, and which vault they came from.

## One decision, two models {#decide}

[do: step apply]
[do: act]
She picks Finchly: two thousand dollars over a year, at thirty-two point nine per cent. It may read three records, for thirty days, to decide.

[do: step decision]
Here is one application, decided twice. On the credit score alone, Maya is declined. With her income and her bank record as well, she is approved.

[do: act]
She accepts. The full cost is set out in her vault, and that is hers to keep.

[do: step decline-notice]
Her own bank said no. Its final decision looks only at the score. The reasons are in her vault too.

## Paid out {#payout}

[do: step payout]
[do: act]
The money goes to her debit card. The payment service may open one record, once: how much, and which card.

## Repaying, and leaving {#repay}

[do: step repayments]
[do: act]
A year goes by. She makes twenty-six payments of ninety dollars seventy-five, every one on time. The lender tells the credit bureau, and gives Maya a signed repayment record of her own.

[do: step revoke]
The lender's permission to read her records ran out after thirty days. The loan is paid off, so Maya ends the rest.

[do: act]
It asks for the loan papers again, and the vault refuses.

In this example, her score has risen to six hundred and sixty-eight.

[do: lens totals]
Five organisations signed records for Maya. Next time she borrows, she can prove every payment herself.

[do: card join]
Try it from the welcome page, or join us at the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Medication handover

```
title: One medication list, from ward to pharmacy to practice
target: 2:20 · about 360 words
steps: health, discharge, grants, dispense, not-shared, consultation, pharmacy-refresh, carer, revoke, ledger
note: every clinical detail is fictional. Add no statistics without a source.
```

## Leaving hospital {#intro}

[do: card title]
This is an idealised future. No single organisation could run it today, and every clinical detail is made up.

Rosa is going home from hospital. Her medicines have changed: one stopped, one dose raised, one new.

[do: card letters]
Usually that news travels by letter, and is typed again at the pharmacy and at her doctor's practice. Every retyping is a chance for a mistake.

[do: step health]
Here, Rosa keeps the list herself: four medicines and one allergy, in a data vault. That is a Solid pod, acting as a vault, that she controls.

## Written once {#discharge}

[do: step discharge]
On the ward, Imani checks Rosa's list against the doctor's orders.

[do: ring hospital-sign-discharge]
Look at the last line. Rosa has a new statin, so her old one should have stopped. The ward has missed it.

[do: act]
Imani signs. The three changes go into Rosa's vault, each with a name and a reason.

## Who may see it {#grants}

[do: step grants]
Now Rosa decides who can see the list.

[do: act]
Her pharmacy may read her medicines and her allergy. Her doctor's practice may also make changes. Her son, Alex, may read the medicines. The hospital's access ends.

## The pharmacy {#pharmacy}

[do: step dispense]
Grace, the pharmacist, sees what has changed, and why. She also sees two statins that do the same job.

[do: act]
So she calls the hospital doctor, who confirms that the new one replaces the old. She supplies the two prescriptions, holds the old refill, and tells Rosa to take only the new statin.

[do: step not-shared]
[do: lens not-shared]
The pharmacy saw medicines and an allergy. It did not see the discharge summary, because Rosa did not share it.

## The practice {#practice}

[do: step consultation]
A week later, Rosa's doctor opens the same list. She sees both statins, and the pharmacy's hold.

[do: act]
She stops the old one, and gives her reason.

[do: step pharmacy-refresh]
[do: act]
The pharmacy reads the list again, and the old statin is stopped. The practice and the pharmacy never exchanged a message.

[do: step carer]
And Alex can see what his mother should take, and what has stopped. He cannot change it.

## Changing pharmacy {#revoke}

[do: step revoke]
Rosa is moving to a pharmacy nearer home, so she withdraws the old one's access.

[do: act]
It tries the list once more, and the vault refuses. It keeps its own dispensing records, as the law requires.

## One list {#ledger}

[do: step ledger]
[do: lens totals]
One list, three organisations writing to it, and every change with a name and a reason.

[do: card join]
If your organisation works with health data, help us shape this one. Join the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Small business loan

```
title: A business loan from live data
target: 2:10 · about 340 words
steps: publish-cash-flow, tax-compliance, apply, assessment, decision, monitoring, quarter, revoke, ledger
```

## Borrowing to grow {#intro}

[do: card title]
Northwind Logistics moves refrigerated freight. It wants to borrow a hundred and fifty thousand dollars for two trucks. A lender will ask for a year of bank statements, tax records, and proof of who owns the company.

[do: card reuse]
Northwind keeps its records in a data vault: a Solid pod, acting as a vault, that the company controls. The business register has already signed who it is, and who owns it. That work does not need doing twice.

## Data from the source {#source}

[do: step publish-cash-flow]
[do: act]
Jordan, who runs the company, starts at its own bank. The bank writes a monthly summary of the account into Northwind's vault, and will keep it up to date. It cannot read it back.

[do: step tax-compliance]
[do: act]
The state confirms that Northwind's tax returns are filed. It gives a band for turnover, and not the figure.

## The application {#apply}

[do: step apply]
[do: act]
The lender, Brackenridge Bank, asks for four things: identity, ownership, tax and cash flow. Jordan says yes, for thirty days, and for this one decision.

[do: step assessment]
[do: act]
Tomas, the credit officer, reads all four straight from the vault. Nothing is exported, and nothing is retyped. The company's cash would cover its debt payments one and three-quarter times. The loan needs one and a quarter.

[do: step decision]
[do: act]
He approves it. The decision, the terms and the reasons go back into Northwind's vault.

## A check every quarter {#monitor}

[do: step monitoring]
The loan has two conditions: enough cash coming in, and enough in the bank. Usually the borrower certifies that every three months.

[do: act]
Instead, Jordan lets the lender read one record, the cash flow, each quarter until the loan is repaid.

[do: step quarter]
[do: act]
Three months on, the bank has added the new figures, and the lender runs its test. Both conditions are met. Nobody at Northwind prepared anything.

## Repaid {#revoke}

[do: step revoke]
[do: act]
Two years on, the loan is repaid early. Jordan ends the lender's access, and its next read is refused. The lender keeps its own credit file.

[do: step ledger]
[do: lens totals]
Two organisations put data in, one lender read it, and one decision came back. The borrower could see all of it, and end it.

[do: card join]
If you lend to small businesses, or supply data to those who do, join the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Motor claim

```
title: A motor claim where everyone sees only their part
target: 1:55 · about 310 words
steps: new-claim, report, claims-desk, repairer-consent, job-card, not-shared, approve-estimate, complete,
       refused, close
```

## A bump in a parking lot {#intro}

[do: card title]
Someone has reversed into Alex's parked car. A claim like this involves a driver, an insurer and a body shop, and usually a lot of forwarded email.

[do: step new-claim]
[do: act]
Alex saves what happened, two photos and the other driver's details in a data vault: a Solid pod, acting as a vault, that Alex controls. Nobody else can open them yet.

## The insurer {#insurer}

[do: step report]
[do: act]
Alex reports the claim. The insurer may now read three things, until the claim closes: the driver's licence, the car policy, and this claim file.

[do: step claims-desk]
[do: act]
Nadia, the claims handler, checks the licence and the policy. Both are signed, so there is nobody to ring. The car is covered, and her damage report goes into Alex's claim file.

## The repairer {#repairer}

[do: step repairer-consent]
[do: act]
The insurer suggests a body shop. Alex lets it see the damage report and the photos, and nothing more, until the job is done.

[do: step job-card]
[do: act]
Sam, at the workshop, opens both, prices the work, and puts the estimate in the claim file.

[do: step not-shared]
This is the vault's own log of who saw what. The body shop has not seen the licence, the policy, or the other driver's details.

[do: step approve-estimate]
[do: act]
The insurer reads the estimate where the body shop wrote it. The repair costs just over seventeen hundred dollars. Alex pays the first five hundred, and the insurer pays the rest.

## When the job ends, so does the access {#revoke}

[do: step complete]
[do: act]
Five days later the car is ready. The body shop files its invoice, for the same amount, and its access ends with the job.

[do: step refused]
[do: act]
If someone there opens the photos again, the vault refuses.

[do: step close]
[do: act]
The repair is paid for, so Alex ends the insurer's access. It can no longer open the claim file. Its own claim stays open while it asks the other driver's insurer for the money, including Alex's five hundred dollars.

[do: lens totals]
Three parties, and two permissions, each for one job.

[do: card join]
We are looking for insurers to help shape this. Join the EDMA Solid Community of Practice.

[pause: 2.5]

---

# Reusable KYC

```
title: Verified once, accepted twice
target: 1:55 · about 310 words
steps: attestation, card-consent, card-verify, not-shared, used-up, reissue, ledger
note: the reliance wording follows 31 CFR 1020.220(a)(6), which also asks that the reliance be reasonable and that the other bank certify its programme every year.
```

## The same checks, again {#intro}

[do: card title]
When Alex opened a bank account, the bank checked who Alex was. Now Alex wants a credit card from another company, and it has to be sure too.

[do: card twice]
Usually that means the same passport, the same proof of address, and another copy of both. Here, Alex has a data vault: a Solid pod, acting as a vault, that Alex controls.

## What the bank can say {#attest}

[do: step attestation]
[do: act]
Alex asks the bank for a signed statement of what it checked, how, and when. There is no picture of the ID in it, and no tax number. It goes into Alex's vault, and nobody else can read it yet.

## One read {#apply}

[do: step card-consent]
At the card company, Alex could fill in the form and send photos of an ID. Or there is this: your bank already knows you.

[do: act]
Alex lets the card company read that one statement, once, within the hour.

[do: step card-verify]
[do: act]
It checks four things. The bank signed the statement. The bank has not withdrawn it. It is about Alex. And an agreement covers this bank. The form fills itself in.

[do: ring-lens last]
That agreement matters. One bank may rely on another's checks only under conditions, and a contract between them is one.

[do: step not-shared]
The card company still asks for the tax number, and makes its own credit decision. It never saw the ID, the bank account, or anything else in the vault.

## Used once {#revoke}

[do: step used-up]
[do: act]
Can it come back for another look? No. Alex let it look once, and it has.

[do: step reissue]
The next day, Alex loses the ID and tells the bank.

[do: act]
The bank checks the replacement, signs a new statement, and withdraws the old one. The card company is told, and checks its file again.

## Two kinds of withdrawal {#ledger}

[do: step ledger]
[do: lens totals]
One set of checks, two institutions, one read. And two ways to take something back: Alex's wallet closes the access, and the bank withdraws its word.

[do: card join]
To work on reusable identity with other EDMA members, join the Solid Community of Practice.

[pause: 2.5]
