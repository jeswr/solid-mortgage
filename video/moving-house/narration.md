---
title: Moving house: tell everyone once
script: Moving house: tell everyone once
target: 3:00 · about 390 words
steps: address, change, who, driver-services, treasurer, insurer, readers, revoke-bank, correction, ledger
---
<!-- AUTHORED-BY Claude Fable 5.2 (words, from docs/rebuild/video-scripts.md); Claude Opus 5.5 (split for the recorder) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

## One address {#intro}

[do: card title]
Alex has just bought a house. Now six organisations need the new address: the state, the county, the bank, the insurer, the employer's payroll, and the mortgage servicer.

[do: card forms]
Usually that is six forms, and six copies of an address that slowly drift apart.

[do: step address]
In Alex's data vault, a Solid pod that Alex controls, acting as a vault, there is one address. It is described the way a data team would describe a data product: one owner, a stated purpose, and a list of consumers.

## Change it once {#change}

[do: step change]
[do: act]
Alex changes it once. The proof of address is already in the vault: the deed recorded at closing.

[do: step who]
Then Alex chooses who should know.

[do: act]
[then: ring-lens map]
Six standing grants, all to the same record, each for one purpose: keeping the address current.

## Everyone reads the same record {#read}

[do: step driver-services]
The state's driver services reads the address and its evidence.

[do: act]
It issues a new licence credential, and withdraws the old one.

[do: step treasurer]
The county treasurer reads it, so tax bills go to the right house.

[do: step insurer]
The insurer reads it, and the car policy follows Alex to the new address.

[do: step readers]
[do: lens map]
The bank, the payroll provider and the servicer read the same record. Six readers, one copy, no forms.

## Taking one away {#revoke}

[do: step revoke-bank]
Alex is closing the old bank account, so the bank no longer needs to know.

[do: act]
Its grant is withdrawn.

[do: step correction]
[do: act]
A week later Alex corrects the unit number. Five organisations pick up the correction. The bank asks, and the vault refuses.

[do: ring-lens last]
The bank's copy is now out of date, and it knows it is. That is the difference between holding a copy and reading the source.

## One record, six organisations {#ledger}

[do: step ledger]
[do: lens totals]
One record. Six organisations. Eleven reads. Every one of them is listed here with the grant that allowed it.

[do: card join]
This is the same data vault that carried Alex's mortgage. To build the next sector with us, join the EDMA Solid Community of Practice.

[pause: 2.5]
