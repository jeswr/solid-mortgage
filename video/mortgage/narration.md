---
title: A mortgage where nobody asks twice
script: Mortgage
target: 4:45 · about 690 words
steps: welcome, payroll-share, bank-share, bureau-share, wallet-prove, lender-b-received, apply-consent, apply-submit, desk-credit-aus, aus-source-checks, intent-to-proceed, order-services, appraisal-report, title-commitment, insurance-bind, refresh-clear, cd-received, closing-sign, county-record, deliver-loan, servicer-connect, revoke-juniper, denied-read, ledger
---
<!-- AUTHORED-BY Claude Opus 5.6 (words, from docs/rebuild/video-scripts.md) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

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
[then: offstage desk-credit-aus]
Most of the application fills itself in, with income and savings already signed for. Juniper still pulls its own credit report.

[do: step aus-source-checks]
If you buy loans, watch this part. Castellan is the investor, and it doesn't have to take Juniper's word for Alex's income.

[do: press aus-try-altered]
[then: offstage intent-to-proceed]
It reads the same signed records itself, and checks the signatures. If anyone had changed a number on the way, the check would fail.

[pause: 0.6]

## The week before closing {#week}

[do: step order-services]
Then come a few weeks of ordinary work: the appraisal, the title search, the insurance.

[do: act]
[then: offstage appraisal-report title-commitment insurance-bind]
Each company reads the one or two records its job needs. None of the three ever sees what Alex earns.

[do: step refresh-clear]
Now it's a week before closing, and Juniper has to make sure Alex still has the job. This is where that call normally happens.

[do: act]
[then: offstage cd-received]
Instead, Juniper sends one request. Ledgerly signs a new record from today's payroll, and the old one is canceled. No phone call. The underwriter clears the loan.

[pause: 0.6]

## When it's over {#after}

[do: step closing-sign]
[do: act]
[then: step county-record]
[then: act]
Alex signs, and gets the keys.

[pause: 0.5]

[do: step deliver-loan]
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
