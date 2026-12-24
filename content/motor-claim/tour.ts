// AUTHORED-BY Claude Opus 5.5
/**
 * The ten tour steps of the motor-claim demo (flows.md section 7). Step ids follow the video
 * narration (`video/motor-claim/narration.md`). This file holds the copy and what each step must
 * show; `journey.ts` holds what each step does to the pods.
 *
 * `action.target` names are `data-tour` attributes on the wallet's motor-claim sections, the
 * insurer's claims desk and the repairer's job card. Step 6 is a summary step: the wallet page it
 * opens lists, from the log, what the workshop read and what it never saw.
 */

import type { PodEvent, TourStep } from "@mortgage/demo-kit/contracts";
import { DAY } from "./facts.js";

export { DEMO } from "./facts.js";

type Pod = PodEvent["pod"];
type Org = PodEvent["actor"]["org"];

const actedBy = (org: Org): PodEvent["actor"] => ({ org }) as PodEvent["actor"];

const read = (pod: Pod, path: string, org?: Org): Partial<PodEvent> => ({
  kind: "read",
  method: "GET",
  path,
  pod,
  status: 200,
  ...(org === undefined ? {} : { actor: actedBy(org) }),
});
const write = (pod: Pod, path: string, org?: Org): Partial<PodEvent> => ({
  kind: "write",
  method: "PUT",
  path,
  pod,
  ...(org === undefined ? {} : { actor: actedBy(org) }),
});
const grant = (path: string): Partial<PodEvent> => ({
  kind: "grant",
  method: "PUT",
  path: `${path}.acl`,
  pod: "alex",
});
const revoke = (path: string): Partial<PodEvent> => ({
  kind: "revoke",
  method: "PUT",
  path: `${path}.acl`,
  pod: "alex",
});

/** Any rewrite of a resource's rules, whatever it changes. */
const rulesRewritten = (path: string): Partial<PodEvent> => ({
  method: "PUT",
  path: `${path}.acl`,
  pod: "alex",
});

const CLAIM = "/claims/CLM-1/";
const PHOTO = `${CLAIM}photos/rear-bumper.svg`;

export const CHAPTERS = Object.freeze([
  "1 The claim file",
  "2 The insurer",
  "3 The repairer",
  "4 When the job ends",
] as const);

export const TOUR: readonly TourStep[] = Object.freeze([
  {
    action: { label: "Start claim", target: "wallet-mc-start" },
    app: "wallet",
    body: "As Alex, whose parked car was hit, start a claim file in your own data vault. It is a Solid pod only you control: nobody else can read what happened, the two photos or the other driver's details. Check the draft, then press Start claim.",
    chapter: "1 The claim file",
    clock: { day: DAY.incident },
    done: { event: write("alex", `${CLAIM}incident`, "alex") },
    expect: [
      write("alex", PHOTO, "alex"),
      write("alex", `${CLAIM}other-party`, "alex"),
      write("alex", `${CLAIM}incident`, "alex"),
    ],
    id: "new-claim",
    lens: {
      chips: [
        { kind: "pod write", label: "Incident report" },
        { kind: "pod write", label: "Photos" },
      ],
      headline: "The claim file starts in Alex's data vault",
    },
    mode: "interactive",
    path: "claim",
    realWorld: {
      rule: "Today the first notice of loss is usually a phone call or a web form, and the photos follow by email.",
      stage: "First notice of loss",
    },
    title: "Alex writes down what happened",
  },
  {
    action: { label: "Report claim", target: "insurer-mc-report" },
    app: "insurer",
    body: "Still as Alex, report the claim to your insurer, Wrenfield Mutual. It asks to read three things, your driver's licence, your auto policy and this claim file, until the claim closes. Pressing Report claim agrees to that and opens the claim.",
    chapter: "2 The insurer",
    clock: { day: DAY.incident },
    // The case record is reportClaim's last write: the step is done only once nothing is in flight.
    done: { event: write("insurer", "/claims/CLM-1", "insurer") },
    expect: [
      write("alex", "/policies/c1"),
      write("alex", "/consents/c1-given"),
      grant(CLAIM),
      write("insurer", "/claims/CLM-1", "insurer"),
    ],
    id: "report",
    lens: {
      chips: [{ kind: "grant", label: "Wrenfield, for this claim" }],
      headline: "The insurer reads what it needs for this claim",
    },
    mode: "interactive",
    path: "claims",
    realWorld: {
      rule: "Auto policies generally ask the policyholder to report an accident promptly and to cooperate with the claim.",
      stage: "First notice of loss",
    },
    title: "Alex reports it to the insurer",
  },
  {
    action: { label: "Check and assess", target: "insurer-mc-check" },
    app: "insurer",
    body: "As Nadia Ferris, claims handler at Wrenfield, check the coverage and assess the damage. Press Check and assess: the desk checks the state's signature on the licence, matches the policy to its own record, reads Alex's report and photos, and writes a damage report.",
    chapter: "2 The insurer",
    clock: { day: DAY.desk },
    done: { event: write("insurer", "/claims/CLM-1", "insurer") },
    expect: [
      read("alex", "/identity/driver-licence", "insurer"),
      read("alex", "/insurance/motor-policy", "insurer"),
      read("alex", `${CLAIM}incident`, "insurer"),
      read("alex", `${CLAIM}other-party`, "insurer"),
      read("alex", PHOTO, "insurer"),
      { kind: "verified", org: "insurer" },
      write("alex", `${CLAIM}damage-report`, "insurer"),
      write("insurer", "/claims/CLM-1", "insurer"),
    ],
    id: "claims-desk",
    lens: {
      chips: [
        { kind: "credential", label: "Licence and policy" },
        { kind: "pod write", label: "Damage report" },
      ],
      headline: "Licence and coverage confirmed without a phone call",
    },
    mode: "interactive",
    path: "claims/desk",
    realWorld: {
      rule: "Insurers usually confirm the driver and the coverage before they assess the damage.",
      stage: "Claim assessment",
    },
    title: "The insurer checks coverage and damage",
  },
  {
    action: { label: "Approve", target: "wallet-mc-approve-repairer" },
    app: "wallet",
    body: "As Alex, let the body shop, Anvil Collision Repair, see the damage and nothing else. Wrenfield referred the car there. Anvil asks to read the damage report and photos, and to add its estimate and invoice, until the job is complete. Press Approve.",
    chapter: "3 The repairer",
    clock: { day: DAY.desk },
    // Anvil's job record is the last write the approval leads to (the grant notice opens it).
    done: { event: write("repairer", "/jobs/CLM-1", "repairer") },
    expect: [
      write("alex", "/policies/c2"),
      write("alex", "/consents/c2-given"),
      grant(`${CLAIM}damage-report`),
      grant(`${CLAIM}photos/`),
      write("repairer", "/jobs/CLM-1", "repairer"),
    ],
    id: "repairer-consent",
    lens: {
      chips: [{ kind: "grant", label: "Anvil, for this repair" }],
      headline: "The repairer gets the damage, not the driver",
    },
    mode: "interactive",
    path: "claim/requests",
    realWorld: {
      stage: "Repair",
    },
    title: "Alex lets the repairer see the damage",
  },
  {
    action: { label: "Write estimate", target: "repairer-write-estimate" },
    app: "repairer",
    body: "As Sam Okafor, workshop manager at Anvil, price the repair and send the estimate. Press Write estimate: the job card opens the damage report and photos in Alex's vault, and the estimate goes into the claim file, where Wrenfield will read it.",
    chapter: "3 The repairer",
    clock: { day: DAY.estimate },
    done: { event: write("alex", `${CLAIM}estimate`, "repairer") },
    expect: [
      read("alex", `${CLAIM}damage-report`, "repairer"),
      read("alex", PHOTO, "repairer"),
      write("alex", `${CLAIM}estimate`, "repairer"),
    ],
    id: "job-card",
    lens: {
      chips: [
        { kind: "pod read", label: "Damage report and photos" },
        { kind: "pod write", label: "Estimate" },
      ],
      headline: "The workshop read two things",
    },
    mode: "interactive",
    path: "jobs/CLM-1",
    realWorld: {
      rule: "Shops usually send an estimate for the insurer to approve. Extra damage found later goes in a supplement.",
      stage: "Repair",
    },
    title: "The body shop writes its estimate",
  },
  {
    app: "wallet",
    body: "As Alex, you can see that Anvil opened the damage report and the photos, and nothing else. The access log shows who opened each record. Anvil has no permission to see the licence, the policy or the other driver's details.",
    chapter: "3 The repairer",
    clock: { day: DAY.estimate },
    done: {},
    expect: [],
    id: "not-shared",
    lens: {
      chips: [{ kind: "pod read", label: "Damage report and photos" }],
      headline: "Anvil did not see the licence, the policy or the other driver's details",
    },
    mode: "summary",
    path: "claim/seen",
    realWorld: {
      stage: "Repair",
    },
    title: "What the body shop never saw",
  },
  {
    action: { label: "Approve estimate", target: "insurer-mc-approve-estimate" },
    app: "insurer",
    body: "As Nadia at Wrenfield, approve Anvil's estimate, read straight from Alex's claim file. Nothing is emailed or typed in again. The desk has checked its sums and rates, and split the bill between Wrenfield and Alex's deductible. Press Approve estimate.",
    chapter: "3 The repairer",
    clock: { day: DAY.estimate },
    done: { event: write("insurer", "/claims/CLM-1", "insurer") },
    expect: [
      read("alex", `${CLAIM}estimate`, "insurer"),
      { kind: "org-to-org", org: "insurer" },
      write("insurer", "/claims/CLM-1", "insurer"),
    ],
    id: "approve-estimate",
    lens: {
      chips: [{ kind: "pod read", label: "Estimate" }],
      headline: "The insurer reads the estimate where the repairer wrote it",
    },
    mode: "interactive",
    path: "claims/desk",
    realWorld: {
      rule: "The insurer agrees the price. The car's owner still signs the shop's repair order.",
      stage: "Repair authorisation",
    },
    title: "The insurer approves the estimate",
  },
  {
    action: { label: "Complete job", target: "repairer-complete-job" },
    app: "repairer",
    body: "As Sam, finish the job five days later, which also ends Anvil's access. Press Complete job. Anvil files its invoice, Wrenfield checks it against the estimate and approves payment, and Alex's wallet withdraws what was shared for this job only.",
    chapter: "4 When the job ends",
    clock: { day: DAY.complete },
    // The wallet removes Anvil's rules first and records the expiry once they are gone.
    done: { event: write("alex", "/consents/c2-expired") },
    expect: [
      write("alex", `${CLAIM}invoice`, "repairer"),
      read("alex", `${CLAIM}invoice`, "insurer"),
      write("alex", `${CLAIM}settlement`, "insurer"),
      write("repairer", "/jobs/CLM-1", "repairer"),
      revoke(`${CLAIM}photos/`),
      write("alex", "/consents/c2-expired"),
    ],
    id: "complete",
    lens: {
      chips: [
        { kind: "pod write", label: "Invoice" },
        { kind: "pod write", label: "Settlement letter" },
        { kind: "grant", label: "Anvil, ended with the job" },
      ],
      headline: "The repairer's access ended with the job",
    },
    mode: "interactive",
    path: "jobs/CLM-1",
    realWorld: {
      rule: "Insurers often seek repayment from the at-fault driver's insurer. This is called subrogation, and it can include the customer's deductible.",
      stage: "Repair complete",
    },
    title: "The job ends, and so does access",
  },
  {
    action: { label: "Open photos", target: "repairer-open-photos" },
    app: "repairer",
    body: "Someone at the workshop later tries the photos again, and Alex's vault refuses. Press Open photos to see it. Anvil keeps its own estimate, invoice and job record.",
    chapter: "4 When the job ends",
    clock: { day: DAY.complete },
    done: { event: { actor: actedBy("repairer"), kind: "denied", path: PHOTO, pod: "alex" } },
    expect: [{ actor: actedBy("repairer"), kind: "denied", path: PHOTO, pod: "alex", status: 403 }],
    id: "refused",
    lens: {
      chips: [{ kind: "denied", label: "Anvil, photos" }],
      headline: "The vault refused the repairer",
    },
    mode: "interactive",
    path: "jobs/CLM-1",
    realWorld: {
      stage: "After the repair",
    },
    title: "The shop tries the photos again",
  },
  {
    action: { label: "End Wrenfield's access", target: "wallet-mc-close" },
    app: "wallet",
    body: "As Alex, end Wrenfield's access: it has approved its share of the repair and no longer needs your licence and claim file. Press End Wrenfield's access. Wrenfield keeps its own claim open while it recovers the money from Pellmore, the other driver's insurer.",
    chapter: "4 When the job ends",
    clock: { day: DAY.close },
    // The wallet rewrites the rules first (the claim's revoke, then the policy's, where Wrenfield
    // keeps its read under P1) and records the withdrawal once they are written.
    done: { event: write("alex", "/consents/c1-withdrawn") },
    expect: [
      revoke(CLAIM),
      rulesRewritten("/insurance/motor-policy"),
      write("alex", "/consents/c1-withdrawn"),
    ],
    id: "close",
    lens: {
      chips: [{ kind: "grant", label: "Wrenfield's claim access, ended" }],
      headline: "Wrenfield's claim access ends. Its policy access stays",
    },
    mode: "interactive",
    path: "claim/sharing",
    realWorld: {
      rule: "Insurers must be able to show regulators how they handled a claim, so Wrenfield keeps the documents it relied on.",
      stage: "Payment approved, recovery open",
    },
    title: "Alex ends the insurer's access",
  },
]);

/** Every `data-tour` action target, for the apps' tests. */
export const ACTION_TARGETS: readonly string[] = Object.freeze(
  TOUR.flatMap((step) => (step.action === undefined ? [] : [step.action.target])),
);
