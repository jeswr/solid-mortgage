---
title: A business loan from live data
script: Small business loan
target: 2:10 · about 340 words
steps: publish-cash-flow, tax-compliance, apply, assessment, decision, monitoring, quarter, revoke, ledger
---
<!-- AUTHORED-BY Claude Fable 5.2 and Claude Opus 5.6 (words, from docs/rebuild/video-scripts.md); Claude Opus 5.5 (split for the recorder) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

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
