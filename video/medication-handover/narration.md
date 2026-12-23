---
title: One medication list, from ward to pharmacy to practice
script: Medication handover
target: 2:20 · about 360 words
steps: health, discharge, grants, dispense, not-shared, consultation, pharmacy-refresh, carer, revoke, ledger
---
<!-- AUTHORED-BY Claude Fable 5.2 and Claude Opus 5.6 (words, from docs/rebuild/video-scripts.md); Claude Opus 5.5 (split for the recorder) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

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
