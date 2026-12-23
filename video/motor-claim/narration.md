---
title: A motor claim where everyone sees only their part
script: Motor claim
target: 1:55 · about 310 words
steps: new-claim, report, claims-desk, repairer-consent, job-card, not-shared, approve-estimate, complete, refused, close
---
<!-- AUTHORED-BY Claude Fable 5.2 and Claude Opus 5.6 (words, from docs/rebuild/video-scripts.md); Claude Opus 5.5 (split for the recorder) -->
<!-- Spoken words must stay equal to docs/rebuild/video-scripts.md: `record.ts --check` compares them. -->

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
