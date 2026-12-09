---
title: Verified once, accepted twice
script: Reusable KYC
target: 2:50 · about 370 words
steps: attestation, card-consent, card-verify, not-shared, used-up, reissue, ledger
note: provisional until the apps exist. Check the reliance wording against 31 CFR 1020.220(a)(6) before recording.
---
<!-- AUTHORED-BY Claude Fable 5.2 (words, from docs/rebuild/video-scripts.md); Claude Opus 5.5 (split for the recorder) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

## The same checks, again {#intro}

[do: card title]
When Alex opened a bank account, the bank checked who they were. Now Alex wants a credit card from another company, which must run its own checks.

[do: card twice]
Usually that means the same passport, the same proof of address, and another copy of both. Here, Alex keeps personal data in a data vault: a Solid pod that Alex controls, acting as a vault.

## What the bank can say {#attest}

[do: step attestation]
[do: act]
Alex asks the bank for a statement of what it verified: which checks, by what method, and when. The statement is signed, and holds no images of documents. It goes into Alex's vault.

## One read {#apply}

[do: step card-consent]
The card company offers a choice: fill in the form, or use a verified identity.

[do: act]
Alex grants it one record, to be read once, within the hour. It is the narrowest grant in these demos.

[do: step card-verify]
[do: act]
The card company reads the statement and checks three things: the signature, that the statement has not been withdrawn, and that the bank is on its list of issuers it has an agreement with.

[do: ring-lens last]
That agreement matters. One institution may rely on another's checks only under conditions, and the list stands for those conditions.

[do: step not-shared]
[do: lens not-shared]
The card company did not see the identity document, the bank account, or anything else in the vault.

## Used once {#revoke}

[do: step used-up]
[do: act]
If it asks again, the vault refuses. A one-time grant is used up.

[do: step reissue]
Later, Alex loses the identity document.

[do: act]
The bank withdraws its statement and issues a new one. Anyone checking the old statement will see that it no longer stands.

## Two kinds of withdrawal {#ledger}

[do: step ledger]
[do: lens totals]
One set of checks, two institutions, one read. And two ways to take something back: the owner withdraws access, and the issuer withdraws its word.

[do: card join]
To work on reusable identity with other EDMA members, join the Solid Community of Practice.

[pause: 2.5]
