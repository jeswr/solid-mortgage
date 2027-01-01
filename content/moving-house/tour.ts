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
    body: "Alex has six organizations to tell about a move. One address record lives in Alex's data vault, a Solid pod. The Solid Lens shows who can read or change it.",
    chapter: "1 One address",
    clock: { day: DAY.moved },
    // Done when the page has read the data product description (a summary step opened by the
    // welcome page's deep link is never "gone to", so it cannot complete on arrival).
    done: { event: read("alex", "/profile/address.dprod") },
    expect: [read("alex", "/profile/address", "alex"), read("alex", "/profile/address.dprod")],
    id: "address",
    lens: {
      chips: [{ kind: "pod read", label: "Your address" }],
      headline: "Alex controls who can read the address",
    },
    mode: "summary",
    path: "moving",
    realWorld: {
      rule: "Moving can mean notifying several organizations separately.",
      stage: "After the move",
    },
    title: "One address, kept by Alex",
  },
  {
    action: { label: "Save address", target: "wallet-mh-save-address" },
    app: "wallet",
    body: "Press Save address: clear the old unit now or leave it to fix later. The deed recording receipt identifies the property. It cannot confirm who lives there.",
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
      headline: "Cairn checks the street against the recording receipt in the vault",
    },
    mode: "interactive",
    path: "moving/address",
    realWorld: {
      rule: "An organization may ask for proof of residence, such as a lease or utility bill.",
      stage: "After the move",
    },
    title: "Check the address against the recording receipt",
  },
  {
    action: { label: "Approve", target: "wallet-mh-approve" },
    app: "wallet",
    body: "Press Approve: choose who may read until Alex withdraws access. The full example uses all six. The state can check the deed receipt and replace the license. Alder Bank, Ledgerly and Marigold read on approval.",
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
      rule: "Each organization sets its own process for updating a mailing address.",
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
      rule: "In Ohio, licensed drivers have 10 days to report an address change to the state. This demo does not file that notice.",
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
      headline: "The county checks the mailing address against its parcel record",
    },
    mode: "summary",
    path: "moving/treasurer",
    realWorld: {
      rule: "Check where the county sends the tax bill, even when a mortgage servicer pays it.",
      stage: "After the move",
    },
    title: "The county treasurer reads it",
  },
  {
    app: "insurer",
    body: "In this example Alex keeps the car at home. The new home is in the same ZIP code, so Wrenfield's example rate stays the same.",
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
    body: "Back in Alex's wallet, the log counts actual reads. Alder Bank, Ledgerly and Marigold read on approval. The other three normally read when you visit their pages.",
    chapter: "3 Everyone reads it",
    clock: { day: DAY.moved },
    done: {},
    // The reads happened in steps 3 to 6; this page counts them from the log.
    expect: [],
    id: "readers",
    lens: {
      chips: [{ kind: "pod read", label: "Every reader" }],
      headline: "The log separates permission to read from actual reads",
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
    body: "Press Withdraw Alder Bank: Alex is closing the old account. The vault stops sharing this address with Alder. The bank keeps what it already has on file.",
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
    body: "Press Save correction: a week later Alex removes the extra unit. The vault checks each new read. If Alder Bank's access is still off, it cannot get the correction.",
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
      headline: "A refused read tells the organization to treat its earlier address as out of date",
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
    body: "The log counts who read the address and who was refused. Compare it with the addresses the organizations have on file.",
    chapter: "Summary",
    clock: { day: DAY.correction },
    done: {},
    expect: [],
    id: "ledger",
    lens: {
      chips: [{ kind: "pod read", label: "Every read, counted" }],
      headline: "One shared address record and a log of requests",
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
