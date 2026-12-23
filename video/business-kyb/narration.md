---
title: Know your business, once
script: Business KYB with LEI
target: 2:40 · about 420 words
steps: vault, org-identity, officer, ownership, onboarding-consent, due-diligence, proof, disclosed-grant, ownership-change, both-banks, revoke, examiner
---
<!-- AUTHORED-BY Claude Fable 5.2 and Claude Opus 5.6 (words, from docs/rebuild/video-scripts.md); Claude Opus 5.5 (split for the recorder) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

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
