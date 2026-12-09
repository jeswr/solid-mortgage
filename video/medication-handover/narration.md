---
title: One medication list, from ward to pharmacy to practice
script: Medication handover
target: 3:10 · about 410 words
steps: health, discharge, grants, dispense, not-shared, consultation, pharmacy-refresh, carer, revoke, ledger
note: provisional until the apps exist. Every clinical detail is fictional. Add no statistics without a source.
---
<!-- AUTHORED-BY Claude Fable 5.2 (words, from docs/rebuild/video-scripts.md); Claude Opus 5.5 (split for the recorder) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

## Leaving hospital {#intro}

[do: card title]
This is an idealised future. No single organisation could run it today.

Rosa is going home from hospital. Her medicines have changed: one stopped, one dose raised, one new.

[do: card letters]
Usually that news travels by letter, and is typed again at the pharmacy and at her doctor's practice. Mistakes happen at each retyping.

[do: step health]
Rosa's medication list is in her data vault: a Solid pod she controls, acting as a vault.

## Written once {#discharge}

[do: step discharge]
[do: act]
On the ward, the pharmacist records the three changes, with a reason for each. The list is written once, in a standard health format, where everyone else will read it.

## Three grants, three scopes {#grants}

[do: step grants]
Rosa decides who can see it.

[do: act]
Rosa lets her pharmacy read her medicines and allergies. She lets her doctor's practice read and update her health record. And she lets her son, Alex, read the list, because he helps with her care.

## The pharmacy {#pharmacy}

[do: step dispense]
The pharmacist opens the list and sees what changed since the last supply.

[do: act]
They dispense, and record it in the vault.

[do: step not-shared]
[do: lens not-shared]
The pharmacy saw medicines and allergies. It did not see the discharge summary.

## The practice {#practice}

[do: step consultation]
A week later, Rosa's doctor opens the same list.

[do: act]
They stop a duplicate. That change is written to the same record, with the doctor's name against it.

[do: step pharmacy-refresh]
[do: act]
The pharmacy sees it on its next read. The practice and the pharmacy never exchanged a message.

[do: step carer]
And Alex sees the current list in his own wallet, read-only.

## Changing pharmacy {#revoke}

[do: step revoke]
Rosa moves to a pharmacy nearer home, and withdraws the old one's access.

[do: act]
Its next read is refused. It keeps its own dispensing records, as it must. It no longer sees the live list.

## One list {#ledger}

[do: step ledger]
[do: lens totals]
One list, three organisations writing to it, every change signed with a name and a reason.

[do: card join]
If your organisation works with health data, help us shape this one. Join the EDMA Solid Community of Practice.

[pause: 2.5]
