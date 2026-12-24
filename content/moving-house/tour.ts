// AUTHORED-BY Claude Opus 5.5
/**
 * The ten tour steps of the moving-house demo (flows.md section 2). Step ids follow the video
 * narration (`video/moving-house/narration.md`). This file holds the copy and what each step must
 * show; `journey.ts` holds what each step does to the pods.
 *
 * `action.target` names are `data-tour` attributes on the wallet's moving-house sections and the
 * state app's Driver Services page. Steps that only show something (1, 5, 6, 7, 10) are summary
 * steps: they complete when reached (step 1 when its page has read the pod); the pages they open
 * still read the pod for real.
 */

import type { PodEvent, TourStep } from "@mortgage/demo-kit/contracts";
import { DAY } from "./facts.js";

export { DEMO } from "./facts.js";

type Pod = PodEvent["pod"];

const actedBy = (org: PodEvent["actor"]["org"]): PodEvent["actor"] =>
  ({ org }) as PodEvent["actor"];

const read = (pod: Pod, path: string, org?: PodEvent["actor"]["org"]): Partial<PodEvent> => ({
  kind: "read",
  method: "GET",
  path,
  pod,
  status: 200,
  ...(org === undefined ? {} : { actor: actedBy(org) }),
});
const write = (pod: Pod, path: string, org?: PodEvent["actor"]["org"]): Partial<PodEvent> => ({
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

export const CHAPTERS = Object.freeze([
  "1 One address",
  "2 Who should know",
  "3 Everyone reads it",
  "4 Taking one away",
  "Summary",
] as const);

export const TOUR: readonly TourStep[] = Object.freeze([
  {
    app: "wallet",
    body: "Alex moved yesterday, and six organisations still have the old address. Alex's data vault, a Solid pod acting as a vault, holds one address record for all of them. The Solid Lens shows every read, write and permission.",
    chapter: "1 One address",
    clock: { day: DAY.moved },
    // Done when the page has read the data product description (a summary step opened by the
    // welcome page's deep link is never "gone to", so it cannot complete on arrival).
    done: { event: read("alex", "/profile/address.dprod") },
    expect: [read("alex", "/profile/address", "alex"), read("alex", "/profile/address.dprod")],
    id: "address",
    lens: {
      chips: [{ kind: "pod read", label: "Your address" }],
      headline: "One address record, kept by Alex, and nobody can read it yet",
    },
    mode: "summary",
    path: "moving",
    realWorld: {
      rule: "Today a move means a change-of-address form for each organisation, and each keeps its own copy.",
      stage: "After the move",
    },
    title: "One address, kept by Alex",
  },
  {
    action: { label: "Save address", target: "wallet-mh-save-address" },
    app: "wallet",
    body: "Press Save address: Alex changes it once, but misses Apt 3, left over from the old flat. Cairn checks the street against the deed receipt from closing, already in the vault.",
    chapter: "1 One address",
    clock: { day: DAY.moved },
    done: { event: write("alex", "/profile/address", "alex") },
    expect: [
      read("alex", "/mortgage/closing/recording-receipt", "alex"),
      write("alex", "/profile/address", "alex"),
    ],
    id: "change",
    lens: {
      chips: [
        { kind: "pod read", label: "Deed recording receipt" },
        { kind: "pod write", label: "Your address" },
      ],
      headline: "One write. The deed it is checked against was already in the vault",
    },
    mode: "interactive",
    path: "moving/address",
    realWorld: {
      rule: "Proof of address is usually a utility bill or a lease, copied again for each organisation.",
      stage: "After the move",
    },
    title: "Change it once, with the deed",
  },
  {
    action: { label: "Approve", target: "wallet-mh-approve" },
    app: "wallet",
    body: "Press Approve: Alex tells six organisations at once. Each may read this one record until Alex says stop; the state may also check the deed and replace the licence. Alder Bank, Ledgerly and Marigold read it as soon as they are told.",
    chapter: "2 Who should know",
    clock: { day: DAY.moved },
    done: { event: write("alex", "/profile/address.dprod", "alex") },
    expect: [
      write("alex", "/policies/h1"),
      write("alex", "/policies/h6"),
      write("alex", "/consents/h1-given"),
      write("alex", "/consents/h6-given"),
      grant("/profile/address"),
      write("alex", "/profile/address.dprod", "alex"),
      // These three back offices read as soon as the permission reaches them.
      read("alex", "/profile/address", "bank"),
      read("alex", "/profile/address", "payroll"),
      read("alex", "/profile/address", "servicer"),
    ],
    id: "who",
    lens: {
      chips: [
        { kind: "grant", label: "Six organisations may read it" },
        { kind: "pod write", label: "Who your address is for" },
      ],
      headline: "Six permissions to read one record",
    },
    mode: "interactive",
    path: "moving/who",
    realWorld: {
      rule: "Each organisation usually needs its own change-of-address form, letter or call.",
      stage: "After the move",
    },
    title: "Choose who should know",
  },
  {
    action: { label: "Update licence", target: "state-update-licence" },
    app: "state",
    body: "Press Update licence: the state signs a new licence and withdraws the old one. You are now on the state's website. It has read Alex's address, matched the street to the deed, and flagged Apt 3, which the deed does not show.",
    chapter: "3 Everyone reads it",
    clock: { day: DAY.moved },
    done: { event: write("alex", "/identity/driver-licence", "state") },
    expect: [
      read("alex", "/profile/address", "state"),
      read("alex", "/mortgage/closing/recording-receipt", "state"),
      write("alex", "/identity/driver-licence", "state"),
      write("state", "/status/list", "state"),
    ],
    id: "driver-services",
    lens: {
      chips: [
        { kind: "pod read", label: "Address and deed receipt" },
        { kind: "credential", label: "Driver's licence" },
      ],
      headline: "The state read the address and the deed receipt, and wrote back a new licence",
    },
    mode: "interactive",
    path: "driver-services",
    realWorld: {
      rule: "US states generally require a licence holder to report a change of address within a set number of days.",
      stage: "After the move",
    },
    title: "The state updates the driver's licence",
  },
  {
    app: "county",
    body: "You are now at the county: its tax bill will go to 14 Larch Lane. Opening this page read the address from Alex's vault. The parcel is one house, so the treasurer's system leaves Apt 3 off the bill and flags it.",
    chapter: "3 Everyone reads it",
    clock: { day: DAY.moved },
    done: {},
    expect: [
      read("alex", "/profile/address", "county"),
      write("county", "/treasurer/alex-address"),
    ],
    id: "treasurer",
    lens: {
      chips: [{ kind: "pod read", label: "Your address" }],
      headline: "Tax bills will go to the right house. No form",
    },
    mode: "summary",
    path: "moving/treasurer",
    realWorld: {
      rule: "County treasurers mail property tax bills to the owner's address on file.",
      stage: "After the move",
    },
    title: "The county treasurer reads it",
  },
  {
    app: "insurer",
    body: "You are now in Alex's car policy: new address, same price, because the ZIP code has not changed. The insurer read the address when you opened this page. The premium is illustrative.",
    chapter: "3 Everyone reads it",
    clock: { day: DAY.moved },
    done: {},
    expect: [
      read("alex", "/profile/address", "insurer"),
      write("insurer", "/policyholders/alex-address"),
    ],
    id: "insurer",
    lens: {
      chips: [{ kind: "pod read", label: "Your address" }],
      headline: "The policy has the new address. Its rating area and premium did not change",
    },
    mode: "summary",
    path: "moving/policies",
    realWorld: {
      rule: "Car insurers rate a policy partly on where the car is kept.",
      stage: "After the move",
    },
    title: "The insurer updates the car policy",
  },
  {
    app: "wallet",
    body: "Six organisations have read the one record, and the vault's log shows each of them. You are back in Alex's wallet. Alder Bank, Ledgerly and Marigold read it when Alex approved them; the others when you opened their pages.",
    chapter: "3 Everyone reads it",
    clock: { day: DAY.moved },
    done: {},
    // The reads happened in steps 3 to 6; this page counts them from the log.
    expect: [],
    id: "readers",
    lens: {
      chips: [{ kind: "pod read", label: "Six readers" }],
      headline: "Six organisations read one record. No forms",
    },
    mode: "summary",
    path: "moving/readers",
    realWorld: {
      stage: "After the move",
    },
    title: "Six readers, one record",
  },
  {
    action: { label: "Withdraw access", target: "wallet-mh-revoke-bank" },
    app: "wallet",
    body: "Press Withdraw access: Alex is closing the old account, so Alder Bank no longer needs the address. Cairn records it, and the vault stops answering Alder. The bank keeps what it already has on file.",
    chapter: "4 Taking one away",
    clock: { day: DAY.moved },
    // The rule goes first; the withdrawal is recorded once it is gone, and that ends the step.
    done: { event: write("alex", "/consents/h3-withdrawn") },
    expect: [revoke("/profile/address"), write("alex", "/consents/h3-withdrawn")],
    id: "revoke-bank",
    lens: {
      chips: [{ kind: "grant", label: "Alder Bank's access withdrawn" }],
      headline: "Alder Bank's permission is removed",
    },
    mode: "interactive",
    path: "moving/sharing",
    realWorld: {
      stage: "After the move",
    },
    title: "Withdraw Alder Bank's access",
  },
  {
    action: { label: "Save correction", target: "wallet-mh-correct-unit" },
    app: "wallet",
    body: "Press Save correction: a week later Alex sees that Apt 3 was flagged, and fixes it once. Five organisations read the address again and update their files. Alder Bank asks too, and the vault refuses.",
    chapter: "4 Taking one away",
    clock: { day: DAY.correction },
    done: {
      event: { actor: actedBy("bank"), kind: "denied", path: "/profile/address", pod: "alex" },
    },
    expect: [
      write("alex", "/profile/address", "alex"),
      { kind: "notified", org: "bank" },
      read("alex", "/profile/address", "payroll"),
      {
        actor: actedBy("bank"),
        kind: "denied",
        path: "/profile/address",
        pod: "alex",
        status: 403,
      },
      write("bank", "/customers/alex-address", "bank"),
    ],
    id: "correction",
    lens: {
      chips: [
        { kind: "pod write", label: "Your address" },
        { kind: "pod read", label: "Five readers" },
        { kind: "denied", label: "Alder Bank" },
      ],
      headline:
        "Five organisations read the correction. Alder Bank is refused, and marks its copy out of date",
    },
    mode: "interactive",
    path: "moving/address",
    realWorld: {
      stage: "A week after the move",
    },
    title: "Correct the address, a week later",
  },
  {
    app: "wallet",
    body: "Eleven reads of the address, one of the deed and one refusal, all counted from the vault's log. Open Alder Bank's record from the list: it still says Apt 3, and the bank knows it is out of date.",
    chapter: "Summary",
    clock: { day: DAY.correction },
    done: {},
    expect: [],
    id: "ledger",
    lens: {
      chips: [{ kind: "pod read", label: "Eleven reads" }],
      headline: "One record, six organisations, eleven reads, no forms",
    },
    mode: "summary",
    path: "moving/ledger",
    realWorld: {
      stage: "A week after the move",
    },
    title: "One record, six organisations",
  },
]);

/** Every `data-tour` action target, for the apps' tests. */
export const ACTION_TARGETS: readonly string[] = Object.freeze(
  TOUR.flatMap((step) => (step.action === undefined ? [] : [step.action.target])),
);
