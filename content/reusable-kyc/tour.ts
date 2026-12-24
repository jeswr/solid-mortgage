// AUTHORED-BY Claude Opus 5.5
/**
 * The seven tour steps of the reusable-KYC demo (flows.md section 8). Step ids follow the video
 * narration (`video/reusable-kyc/narration.md`). This file holds the copy and what each step must
 * show; `journey.ts` holds what each step does to the pods.
 *
 * `action.target` names are `data-tour` attributes on Alder Bank's "Your identity" section and
 * Pennant's application page. Step 4 and step 7 are summary steps: they complete when reached;
 * the pages they open still read the pod for real.
 */

import type { AppNote, PodEvent, TourStep } from "@mortgage/demo-kit/contracts";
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
const acl = (kind: "grant" | "revoke", path: string): Partial<PodEvent> => ({
  kind,
  method: "PUT",
  path: `${path}.acl`,
  pod: "alex",
});
const note = (kind: AppNote["kind"], org: AppNote["org"]): Partial<AppNote> => ({ kind, org });

const STATEMENT = "/credentials/kyc-attestation";

const refused: Partial<PodEvent> = {
  actor: actedBy("card-issuer"),
  kind: "denied",
  path: STATEMENT,
  pod: "alex",
};

export const CHAPTERS = Object.freeze([
  "1 What the bank says",
  "2 One read",
  "3 Taking it back",
  "Summary",
] as const);

export const TOUR: readonly TourStep[] = Object.freeze([
  {
    action: { label: "Get signed statement", target: "bank-kyc-get-attestation" },
    app: "bank",
    body: "Press Get signed statement: Alder Bank signs what it checked about Alex, who wants another bank's card. It goes into Alex's data vault, a Solid pod. The Solid Lens shows who uses it. Each demo starts afresh: here Alex still banks with Alder.",
    chapter: "1 What the bank says",
    clock: { day: DAY.apply },
    done: { event: write("alex", STATEMENT, "alex") },
    expect: [write("alex", STATEMENT, "alex"), write("bank", "/issued/kyc-attestation-v1", "bank")],
    id: "attestation",
    lens: {
      chips: [
        { kind: "credential", label: "Identity statement" },
        { kind: "pod write", label: "Stored in Alex's vault" },
      ],
      headline: "Alder Bank states what it checked, and signs it",
    },
    mode: "interactive",
    path: "kyc",
    realWorld: {
      rule: "A US bank must verify a customer's identity when an account is opened, under a written Customer Identification Program.",
      stage: "Before applying",
    },
    title: "The bank signs what it checked",
  },
  {
    action: { label: "Use verified identity", target: "card-use-verified-identity" },
    app: "card-issuer",
    body: "Press Use verified identity: Alex lets Pennant read one statement, once. There are no photos of an ID to send. You are now on Pennant's site, as Alex. The approval happens in Alex's wallet, Cairn, which then brings you back.",
    chapter: "2 One read",
    clock: { day: DAY.apply },
    done: { event: acl("grant", STATEMENT) },
    expect: [
      write("alex", "/policies/y1", "alex"),
      write("alex", "/consents/y1-given", "alex"),
      acl("grant", STATEMENT),
    ],
    id: "card-consent",
    lens: {
      chips: [
        { kind: "grant", label: "One read for Pennant" },
        { kind: "pod write", label: "Agreement and consent record" },
      ],
      headline: "One record, read once, within an hour",
    },
    mode: "interactive",
    path: "apply",
    realWorld: {
      rule: "A card issuer usually runs its own identity checks, asking again for documents another institution has already seen.",
      stage: "Card application",
    },
    title: "Alex allows Pennant one read",
  },
  {
    action: { label: "Check identity", target: "card-check-identity" },
    app: "card-issuer",
    body: "Press Check identity: Pennant reads the statement, checks it and fills in the form from it. It must be signed by Alder Bank, not withdrawn, about Alex, and covered by a reliance agreement. The application then moves on to the credit decision.",
    chapter: "2 One read",
    clock: { day: DAY.apply },
    done: { note: note("verified", "card-issuer") },
    expect: [
      read("alex", STATEMENT, "card-issuer"),
      note("grant-used", "wallet"),
      acl("revoke", STATEMENT),
      read("bank", "/status/list", "card-issuer"),
      write("card-issuer", "/applications/alex-signed-statement", "card-issuer"),
      write("card-issuer", "/applications/alex-identity-check", "card-issuer"),
      note("verified", "card-issuer"),
    ],
    id: "card-verify",
    lens: {
      chips: [
        { kind: "pod read", label: "Identity statement" },
        { kind: "credential", label: "Signed, not withdrawn, covered" },
      ],
      headline: "Identity accepted. No documents uploaded",
    },
    mode: "interactive",
    path: "apply",
    realWorld: {
      rule: "US rules let a bank rely on another regulated institution's identity checks if that is reasonable and a contract requires a yearly certification (31 CFR 1020.220(a)(6)). The scheme's list stands for that contract.",
      stage: "Card application",
    },
    title: "Pennant checks it and moves on",
  },
  {
    app: "card-issuer",
    body: "Pennant relied on one signed statement, and never saw the ID. This is its own identity file: what it relies on Alder Bank for, what it still does itself, and what it must keep. Alex's accounts and the rest of the vault stayed closed.",
    chapter: "2 One read",
    clock: { day: DAY.apply },
    done: {},
    expect: [],
    id: "not-shared",
    lens: {
      chips: [{ kind: "pod read", label: "One record" }],
      headline: "Pennant did not see the ID document, the accounts, or anything else",
      notShared: [
        "The identity document, or any image of it",
        "Alex's accounts at Alder Bank",
        "Anything else in Alex's vault",
      ],
    },
    mode: "summary",
    path: "apply",
    realWorld: {
      rule: "A copied identity document can be reused by anyone who holds the copy.",
      stage: "Card application",
    },
    title: "What Pennant files, and never saw",
  },
  {
    action: { label: "Ask again", target: "card-refresh-identity" },
    app: "card-issuer",
    body: "Press Ask again: the vault refuses, because Alex allowed one read and it has been used. Pennant keeps the statement it checked, and gets nothing new.",
    chapter: "3 Taking it back",
    clock: { day: DAY.apply },
    done: { event: refused },
    expect: [{ ...refused, status: 403 }],
    id: "used-up",
    lens: {
      chips: [{ kind: "denied", label: "Pennant" }],
      headline: "Refused. The one read has been used",
    },
    mode: "interactive",
    path: "apply",
    realWorld: {
      stage: "Card application",
    },
    title: "Asking again is refused",
  },
  {
    action: { label: "Report ID lost", target: "bank-kyc-report-lost" },
    app: "bank",
    body: "Press Report ID lost: Alder Bank withdraws its statement, and Pennant finds out. It is the next day, and Alex has lost the ID. Alder checks a replacement and signs a new statement. Pennant is told, and checks its file again.",
    chapter: "3 Taking it back",
    clock: { day: DAY.lost },
    done: { event: write("bank", "/status/list", "bank") },
    expect: [
      write("alex", STATEMENT, "alex"),
      write("bank", "/issued/kyc-attestation-v2", "bank"),
      write("bank", "/status/list", "bank"),
      note("notified", "card-issuer"),
      write("card-issuer", "/applications/alex-identity-recheck", "card-issuer"),
    ],
    id: "reissue",
    lens: {
      chips: [
        { kind: "credential", label: "New identity statement" },
        { kind: "pod write", label: "Old statement withdrawn" },
      ],
      headline: "The bank withdraws what it said, and Pennant learns of it",
    },
    mode: "interactive",
    path: "kyc",
    realWorld: {
      rule: "A lost identity document is usually reported to its issuer and to each institution that kept a copy.",
      stage: "After the application",
    },
    title: "The bank withdraws its statement",
  },
  {
    app: "wallet",
    body: "One read, one refusal, and two kinds of withdrawal: Alex's wallet closed access, and Alder withdrew its word. Open Pennant's file from here to see what the card issuer learned, and what it does next.",
    chapter: "Summary",
    clock: { day: DAY.lost },
    done: {},
    expect: [],
    id: "ledger",
    lens: {
      chips: [{ kind: "pod read", label: "One read" }],
      headline: "Two sets of checks, both by Alder. One read, by Pennant",
    },
    mode: "summary",
    path: "kyc/ledger",
    realWorld: {
      stage: "After the application",
    },
    title: "Alder checks, Pennant relies on it",
  },
]);

/** Every `data-tour` action target, for the apps' tests. */
export const ACTION_TARGETS: readonly string[] = Object.freeze(
  TOUR.flatMap((step) => (step.action === undefined ? [] : [step.action.target])),
);
