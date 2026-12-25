// AUTHORED-BY Claude Opus 5.5
/**
 * The twelve tour steps of the business KYB demo (flows.md section 3). Step ids are the
 * normative ids of `docs/rebuild/video-scripts.md` ("Business KYB with LEI"). This file holds the
 * copy and what each step must show; `journey.ts` holds what each step does to the pods.
 *
 * `action.target` names are `data-tour` attributes on the wallet's KYB sections, the registry's
 * record pages and the bank's due diligence and examiner pages. Steps 1, 10 and 12 are summary steps; their
 * pages still read the pods for real (step 10's page runs both banks' back-office reads).
 */

import type { PodEvent, TourStep } from "@mortgage/demo-kit/contracts";
import { DAY } from "./facts.js";

export { DEMO } from "./facts.js";

type Pod = PodEvent["pod"];
type Org = PodEvent["actor"]["org"];

const by = (org: Org): PodEvent["actor"] => ({ org }) as PodEvent["actor"];
const read = (pod: Pod, path: string, org?: Org): Partial<PodEvent> => ({
  kind: "read",
  method: "GET",
  path,
  pod,
  status: 200,
  ...(org === undefined ? {} : { actor: by(org) }),
});
const write = (pod: Pod, path: string, org?: Org): Partial<PodEvent> => ({
  kind: "write",
  pod,
  path,
  ...(org === undefined ? {} : { actor: by(org) }),
});
const grant = (path: string): Partial<PodEvent> => ({
  kind: "grant",
  method: "PUT",
  path: `${path}.acl`,
  pod: "northwind",
});

export const CHAPTERS = Object.freeze([
  "1 The register",
  "2 Opening the account",
  "3 The credit line",
  "4 Ownership changes",
  "Summary",
] as const);

const STAGE = "Business onboarding";

export const TOUR: readonly TourStep[] = Object.freeze([
  {
    app: "wallet",
    body: "You are Jordan Blake, and two banks are about to check your company. One will open Northwind's account, the other may give it a credit line. The answers will sit in the company's own data vault, a Solid pod acting as a vault.",
    chapter: "1 The register",
    clock: { day: DAY.register },
    done: { event: read("northwind", "/credentials/") },
    expect: [read("northwind", "/credentials/", "northwind")],
    id: "vault",
    lens: {
      chips: [{ kind: "pod read", label: "Credentials drawer" }],
      headline: "A data vault the company controls, not a bank",
    },
    mode: "summary",
    path: "kyb",
    realWorld: {
      rule: "For a company like Northwind, each bank checks the people who own at least 25% and one person who controls the company.",
      stage: STAGE,
    },
    title: "A company about to open a bank account",
  },
  {
    action: { label: "Issue identity record", target: "registry-issue-identity" },
    app: "registry",
    body: "As Imani at Halyard, the business register, sign Northwind's details. Press Issue identity record. Halyard signs the company's name, legal form, address and LEI, and the signed record goes into Northwind's vault.",
    chapter: "1 The register",
    clock: { day: DAY.register },
    done: { event: write("northwind", "/credentials/org-identity") },
    expect: [
      write("registry", "/issued/org-identity-v1", "registry"),
      write("northwind", "/credentials/org-identity"),
    ],
    id: "org-identity",
    lens: {
      chips: [{ kind: "credential", label: "Company identity" }],
      headline: "The register signs who the company is",
    },
    mode: "interactive",
    path: "entity",
    realWorld: {
      rule: "A legal entity identifier (LEI) follows ISO 17442. Every LEI here is illustrative: prefix 9999 is not in use.",
      stage: STAGE,
    },
    title: "The register issues Northwind's identity",
  },
  {
    action: { label: "Issue signing authority", target: "registry-issue-officers" },
    app: "registry",
    body: "At the register, confirm who can sign for Northwind. Press Issue signing authority. It lists Jordan Blake as managing member and signatory, and the signed record says who may act for Northwind.",
    chapter: "1 The register",
    clock: { day: DAY.register },
    done: { event: write("northwind", "/credentials/officer-authorisation") },
    expect: [write("northwind", "/credentials/officer-authorisation")],
    id: "officer",
    lens: {
      chips: [{ kind: "credential", label: "Signing authority" }],
      headline: "Who may act for the company, signed by the register",
    },
    mode: "interactive",
    path: "officers",
    realWorld: {
      rule: "Banks must also identify one individual who controls the company (31 CFR 1010.230(d)(2)).",
      stage: STAGE,
    },
    title: "Who may act for Northwind",
  },
  {
    action: { label: "Issue ownership record", target: "registry-issue-ownership" },
    app: "registry",
    body: "Four people own Northwind. Sign the list of owners. Press Issue ownership record. The signed table goes into Northwind's vault. Two of the four hold 25% or more, the line banks must check.",
    chapter: "1 The register",
    clock: { day: DAY.register },
    done: { event: write("northwind", "/credentials/anchors/owner-2") },
    expect: [
      write("northwind", "/credentials/beneficial-ownership"),
      write("northwind", "/credentials/anchors/owner-array"),
      write("northwind", "/credentials/anchors/owner-1"),
      write("northwind", "/credentials/anchors/owner-2"),
    ],
    id: "ownership",
    lens: {
      chips: [
        { kind: "credential", label: "Ownership record" },
        { kind: "credential", label: "Ownership, ready for proofs" },
      ],
      headline: "The ownership table, signed once by the register",
    },
    mode: "interactive",
    path: "ownership",
    realWorld: {
      rule: "At the company's first account with each bank, the person opening it certifies the ownership details. The register's signature is extra evidence in this demo.",
      stage: STAGE,
    },
    title: "The register records who owns Northwind",
  },
  {
    action: { label: "Approve", target: "wallet-kyb-approve-k1" },
    app: "wallet",
    body: "As Jordan, let Alder Bank read the three records. Press Approve. It needs them to open a business account. The access covers nothing else, ends after a year, and Northwind can end it sooner.",
    chapter: "2 Opening the account",
    clock: { day: DAY.onboarding },
    done: { event: grant("/credentials/org-identity") },
    expect: [
      write("northwind", "/policies/k1"),
      write("northwind", "/consents/k1-given"),
      grant("/credentials/beneficial-ownership"),
      grant("/credentials/officer-authorisation"),
      grant("/credentials/org-identity"),
    ],
    id: "onboarding-consent",
    lens: {
      chips: [{ kind: "grant", label: "Alder Bank: due diligence, 1 year" }],
      headline: "Alder Bank may read three records, for due diligence, for a year",
    },
    mode: "interactive",
    path: "kyb/requests",
    realWorld: {
      rule: "Under FinCEN's relief, the same bank can skip repeat checks on a later account unless it has reason to doubt its records or its risk review calls for a check.",
      stage: STAGE,
    },
    title: "Approve Alder Bank's request",
  },
  {
    action: { label: "Run due diligence", target: "bank-kyb-run-cdd" },
    app: "bank",
    body: "As Ruth Adeyemi at Alder Bank, check the company and its owners. Press Run due diligence. The bank checks three records with the register, screens owners at 25% or more and rates risk. Individual identity checks follow before opening.",
    chapter: "2 Opening the account",
    clock: { day: DAY.onboarding },
    done: { event: write("bank", "/kyb/cdd/northwind") },
    expect: [
      read("northwind", "/credentials/org-identity", "bank"),
      read("northwind", "/credentials/officer-authorisation", "bank"),
      read("northwind", "/credentials/beneficial-ownership", "bank"),
      read("registry", "/status/list"),
      write("bank", "/kyb/cdd/northwind", "bank"),
    ],
    id: "due-diligence",
    lens: {
      chips: [
        { kind: "pod read", label: "Three signed records" },
        { kind: "pod write", label: "Due diligence record" },
      ],
      headline: "Read from the company's vault, checked with the register",
    },
    mode: "interactive",
    path: "kyb/due-diligence",
    realWorld: {
      rule: "A bank must identify and verify a company's beneficial owners when it first opens an account (31 CFR 1010.230).",
      stage: STAGE,
    },
    title: "Alder Bank does its due diligence",
  },
  {
    action: { label: "Prove", target: "wallet-kyb-prove" },
    app: "wallet",
    body: "As Jordan, answer Brackenridge Bank's question about unnamed owners. Press Prove. You want a credit line, and it first asks whether anyone you have not named owns 25% or more. This browser answers with a mathematical proof that gives away no percentages.",
    chapter: "3 The credit line",
    clock: { day: DAY.credit },
    done: { event: write("business-lender", "/kyb/pre-decisions/northwind") },
    expect: [
      read("northwind", "/credentials/anchors/owner-array", "northwind"),
      { actor: by("northwind"), kind: "write", method: "POST", pod: "business-lender" },
      { kind: "proof-verified", org: "business-lender" },
      write("business-lender", "/kyb/pre-decisions/northwind"),
    ],
    id: "proof",
    lens: {
      chips: [{ kind: "proof", label: "No undisclosed owner at 25%" }],
      headline: "A yes-or-no answer, with no owner's share disclosed",
      notShared: ["Any owner's share", "Marcus's and Dana's names", "The ownership record itself"],
    },
    mode: "interactive",
    path: "prove/kyb",
    realWorld: {
      rule: "A lender usually asks for the full ownership table before saying whether to proceed.",
      stage: "Credit application",
    },
    title: "Prove no hidden owner holds 25%",
  },
  {
    action: { label: "Approve", target: "wallet-kyb-approve-k2" },
    app: "wallet",
    body: "Brackenridge now asks to see the records behind that answer. Press Approve. An answer was enough to go on. To lend, it needs the signed ownership record itself on its file. It asks for 90 days and reads straight away.",
    chapter: "3 The credit line",
    clock: { day: DAY.credit },
    done: { event: read("northwind", "/credentials/beneficial-ownership", "business-lender") },
    expect: [
      write("northwind", "/policies/k2"),
      grant("/credentials/beneficial-ownership"),
      read("northwind", "/credentials/org-identity", "business-lender"),
      read("northwind", "/credentials/officer-authorisation", "business-lender"),
      read("northwind", "/credentials/beneficial-ownership", "business-lender"),
    ],
    id: "disclosed-grant",
    lens: {
      chips: [
        { kind: "grant", label: "Brackenridge: credit decision, 90 days" },
        { kind: "pod read", label: "Three signed records" },
      ],
      headline: "A second bank reads the same records. Nothing sent twice",
    },
    mode: "interactive",
    path: "kyb/requests",
    realWorld: {
      rule: "Each bank does its own due diligence, so a second bank normally collects the same documents again.",
      stage: "Credit application",
    },
    title: "Share the records with Brackenridge",
  },
  {
    action: { label: "Record the sale", target: "registry-record-sale" },
    app: "registry",
    body: `Marcus Webb sold his 18% share to Dana. Press Record the sale. It is ${DAY.sale - DAY.credit} days later, and you are Imani at the register. Halyard signs a new ownership record into Northwind's vault and withdraws the old one.`,
    chapter: "4 Ownership changes",
    clock: { day: DAY.sale },
    done: { event: write("registry", "/status/list", "registry") },
    expect: [
      write("registry", "/issued/beneficial-ownership-v2", "registry"),
      write("northwind", "/credentials/beneficial-ownership"),
      write("northwind", "/credentials/anchors/owner-array"),
      write("registry", "/status/list", "registry"),
    ],
    id: "ownership-change",
    lens: {
      chips: [
        { kind: "credential", label: "New ownership record" },
        { kind: "pod write", label: "Old record withdrawn" },
      ],
      headline: "One change at the register; the old record no longer checks out",
    },
    mode: "interactive",
    path: "ownership",
    realWorld: {
      rule: "Banks keep ownership information current on a risk basis. A sale like this often surfaces only at the next review.",
      stage: "Ongoing monitoring",
    },
    title: "Ownership changes at the register",
  },
  {
    app: "business-lender",
    body: "You are Tomas Whitfield at Brackenridge. Dana Reyes now owns 30%. Both banks saw the change without waiting for a form. Northwind still needs to certify Dana's details and each bank needs to verify her identity.",
    chapter: "4 Ownership changes",
    clock: { day: DAY.sale },
    done: { event: read("northwind", "/credentials/beneficial-ownership", "business-lender") },
    expect: [
      read("northwind", "/credentials/beneficial-ownership", "bank"),
      read("northwind", "/credentials/beneficial-ownership", "business-lender"),
      write("bank", "/kyb/reviews/northwind-ownership", "bank"),
    ],
    id: "both-banks",
    lens: {
      chips: [{ kind: "pod read", label: "Two banks, one record" }],
      headline: "Two banks, each with a new owner to identify",
    },
    mode: "summary",
    path: "deal",
    realWorld: {
      rule: "A sale changes who qualifies as a beneficial owner here. The company must certify the new owner's details and the bank must verify her identity.",
      stage: "Ongoing monitoring",
    },
    title: "Both banks find a new owner",
  },
  {
    action: { label: "Withdraw Brackenridge", target: "wallet-kyb-close-alder" },
    app: "wallet",
    body: "As Jordan, end the bank's access. Northwind no longer wants the credit line. Press Withdraw Brackenridge. Its access ends, and the vault refuses its next read. It keeps the signed ownership details it relied on but cannot refresh them. Alder Bank's access stays.",
    chapter: "4 Ownership changes",
    clock: { day: DAY.sale },
    done: {
      event: {
        actor: by("business-lender"),
        kind: "denied",
        path: "/credentials/beneficial-ownership",
        pod: "northwind",
      },
    },
    expect: [
      write("northwind", "/consents/k2-withdrawn"),
      {
        kind: "revoke",
        method: "PUT",
        path: "/credentials/beneficial-ownership.acl",
        pod: "northwind",
      },
      {
        actor: by("business-lender"),
        kind: "denied",
        path: "/credentials/beneficial-ownership",
        pod: "northwind",
        status: 403,
      },
    ],
    id: "revoke",
    lens: {
      chips: [
        { kind: "grant", label: "Brackenridge: withdrawn" },
        { kind: "denied", label: "Brackenridge" },
      ],
      headline: "Access ends. The bank keeps what it relied on",
    },
    mode: "interactive",
    path: "kyb/sharing",
    realWorld: {
      rule: "Lenders keep business credit applications for 12 months, and longer in some cases (12 CFR 1002.12(b)).",
      stage: "Application withdrawn",
    },
    title: "Withdraw from the credit line",
  },
  {
    app: "bank",
    body: "You are Ruth at Alder Bank, showing an examiner your records. Each row pairs a duty with evidence. One row stays open because the demo omits Northwind's certification and the bank's identity checks on the people it names.",
    chapter: "Summary",
    clock: { day: DAY.sale },
    done: {},
    expect: [],
    id: "examiner",
    lens: {
      chips: [{ kind: "pod read", label: "Alder Bank's own entries" }],
      headline: "Each duty beside the evidence for it",
    },
    mode: "summary",
    path: "kyb/examiner",
    realWorld: {
      rule: "An examiner normally samples files to see whether each obligation was met.",
      stage: "Examination",
    },
    title: "What an examiner sees",
  },
]);

/** Every `data-tour` action target, for the apps' tests. */
export const ACTION_TARGETS: readonly string[] = Object.freeze(
  TOUR.flatMap((step) => (step.action === undefined ? [] : [step.action.target])),
);
