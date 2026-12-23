---
title: Verified once, accepted twice
script: Reusable KYC
target: 2:00 · about 300 words
steps: attestation, card-consent, card-verify, not-shared, used-up, reissue, ledger
---
<!-- AUTHORED-BY Claude Opus 5.6 (words, from docs/rebuild/video-scripts.md); Claude Opus 5.5 (split for the recorder) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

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
The issuer finds out straight away, and holds the application until there's a statement that stands.

## Two kinds of withdrawal {#ledger}

[do: step ledger]
So an issuer can identify a customer without asking for a single photo of an ID, and it hears when something changes. For Alex, there's one less copy of that ID out in the world.

[do: card join]
If you'd like to work on this with other EDMA members, come along to the Solid Community of Practice.

[pause: 2.5]
