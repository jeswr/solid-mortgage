// AUTHORED-BY Claude Opus 5.5
/**
 * The ten tour steps of the moving-house demo (flows.md section 2). Step ids follow the video
 * narration (`video/moving-house/narration.md`). This file holds the copy and what each step must
 * show; `journey.ts` holds what each step does to the pods.
 *
 * `action.target` names are `data-tour` attributes on the wallet's moving-house sections and the
 * state app's Driver Services page. Steps that only show something (1, 5, 6, 7, 10) are summary
 * steps. The first three of these wait for the record the page reads or saves.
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
    body: "Alex moved yesterday, and six organizations still have the old address. Alex keeps one address record in a data vault called a Solid pod. The Solid Lens shows who can read or change it.",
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
      rule: "Today a move means a change-of-address form for each organization, and each keeps its own copy.",
      stage: "After the move",
    },
    title: "One address, kept by Alex",
  },
  {
    action: { label: "Save address", target: "wallet-mh-save-address" },
    app: "wallet",
    body: "Press Save address: Cairn checks the street against Alex's deed receipt. The unit came from the old apartment. Clear it now, or leave it to see how Alex can correct it later.",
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
      rule: "Proof of address is usually a utility bill or a lease, copied again for each organization.",
      stage: "After the move",
    },
    title: "Change it once, with the deed",
  },
  {
    action: { label: "Approve", target: "wallet-mh-approve" },
    app: "wallet",
    body: "Press Approve: Alex chooses who may read the new address. This example uses all six. Each can read until Alex says stop. The state can check the deed and replace the license. Alder Bank, Ledgerly and Marigold read immediately.",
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
        { kind: "grant", label: "The selected organizations may read it" },
        { kind: "pod write", label: "Who your address is for" },
      ],
      headline: "One record, with separate permission for each reader",
    },
    mode: "interactive",
    path: "moving/who",
    realWorld: {
      rule: "Each organization usually needs its own change-of-address form, letter or call.",
      stage: "After the move",
    },
    title: "Choose who should know",
  },
  {
    action: { label: "Update license", target: "state-update-licence" },
    app: "state",
    body: "Press Update license: the state signs a new license and withdraws the old one. If Alex left a unit on the address, the state flags it for review. A deed may not list every unit.",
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
        { kind: "credential", label: "Driver's license" },
      ],
      headline: "The state read the address and the deed receipt, and wrote back a new license",
    },
    mode: "interactive",
    path: "driver-services",
    realWorld: {
      rule: "US states generally require a license holder to report a change of address within a set number of days.",
      stage: "After the move",
    },
    title: "The state updates the driver's license",
  },
  {
    app: "county",
    body: "The county reads the address when this page opens. Its tax bill will go to 14 Larch Lane. The parcel is one house, so the county leaves off any unit number.",
    chapter: "3 Everyone reads it",
    clock: { day: DAY.moved },
    done: { event: write("county", "/treasurer/alex-address") },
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
    done: { event: write("insurer", "/policyholders/alex-address") },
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
    body: "The vault's log shows each organization that has read the one record. You are back in Alex's wallet. Alder Bank, Ledgerly and Marigold read it when Alex approved them; the others when you opened their pages.",
    chapter: "3 Everyone reads it",
    clock: { day: DAY.moved },
    done: {},
    // The reads happened in steps 3 to 6; this page counts them from the log.
    expect: [],
    id: "readers",
    lens: {
      chips: [{ kind: "pod read", label: "Every reader" }],
      headline: "Every organization reads the same record. No forms",
    },
    mode: "summary",
    path: "moving/readers",
    realWorld: {
      stage: "After the move",
    },
    title: "Who has read the one record",
  },
  {
    action: { label: "Withdraw Alder Bank", target: "wallet-mh-revoke-bank" },
    app: "wallet",
    body: "Press Withdraw Alder Bank: Alex is closing the old account, so Alder Bank no longer needs the address. Cairn records it, and the vault stops answering Alder. The bank keeps what it already has on file.",
    chapter: "4 Taking one away",
    clock: { day: DAY.moved },
    // The list on the address card follows the withdrawal. Leaving sooner strands the old list.
    done: { event: write("alex", "/profile/address.dprod", "alex") },
    expect: [
      revoke("/profile/address"),
      write("alex", "/consents/h3-withdrawn"),
      write("alex", "/profile/address.dprod", "alex"),
    ],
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
    body: "Press Save correction: a week later Alex removes the extra unit number. Each organization with access reads the address again and updates its file. Alder Bank asks too, and the vault refuses.",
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
        { kind: "pod read", label: "Everyone with access" },
        { kind: "denied", label: "Alder Bank" },
      ],
      headline:
        "Everyone with access reads the correction. Alder Bank is refused, and marks its copy out of date",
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
    body: "The log counts who read the address and who was refused. Open Alder Bank's record to see the last address it read before Alex withdrew access.",
    chapter: "Summary",
    clock: { day: DAY.correction },
    done: {},
    expect: [],
    id: "ledger",
    lens: {
      chips: [{ kind: "pod read", label: "Every read, counted" }],
      headline: "One record, read by every organization Alex chose. No forms",
    },
    mode: "summary",
    path: "moving/ledger",
    realWorld: {
      stage: "A week after the move",
    },
    title: "One record, six organizations",
  },
]);

/** Every `data-tour` action target, for the apps' tests. */
export const ACTION_TARGETS: readonly string[] = Object.freeze(
  TOUR.flatMap((step) => (step.action === undefined ? [] : [step.action.target])),
);
