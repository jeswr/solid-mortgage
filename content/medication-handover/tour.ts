// AUTHORED-BY Claude Opus 5.5
/**
 * The ten tour steps of the medication handover (flows.md section 5). Step ids follow the video
 * narration (`video/medication-handover/narration.md`). This file holds the copy and what each
 * step must show; `journey.ts` holds what each step does to the pods.
 *
 * `action.target` names are `data-tour` attributes on the wallet's health sections and the
 * hospital, pharmacy and practice pages. Steps 1 and 8 are summary steps that complete on the
 * page's last read; steps 5 and 10 complete when reached. Everything clinical is fictional and
 * none of it is clinical guidance.
 */

import type { PodEvent, TourStep } from "@mortgage/demo-kit/contracts";
import { DAY } from "./facts.js";

export { DEMO } from "./facts.js";

type Pod = PodEvent["pod"];
type Actor = PodEvent["actor"]["org"];

const actedBy = (org: Actor): PodEvent["actor"] => ({ org }) as PodEvent["actor"];

const read = (pod: Pod, path: string, org?: Actor): Partial<PodEvent> => ({
  kind: "read",
  method: "GET",
  path,
  pod,
  status: 200,
  ...(org === undefined ? {} : { actor: actedBy(org) }),
});
const write = (pod: Pod, path: string, org?: Actor): Partial<PodEvent> => ({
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
  pod: "rosa",
});
const revoke = (path: string): Partial<PodEvent> => ({
  kind: "revoke",
  method: "PUT",
  path: `${path}.acl`,
  pod: "rosa",
});
const denied = (path: string, org: Actor): Partial<PodEvent> => ({
  actor: actedBy(org),
  kind: "denied",
  path,
  pod: "rosa",
});

export const CHAPTERS = Object.freeze([
  "1 Leaving hospital",
  "2 The pharmacy",
  "3 The practice",
  "4 Changing pharmacy",
  "Summary",
] as const);

const STAGE_DISCHARGE = "Discharge day";
const STAGE_WEEK = "A week later";

export const TOUR: readonly TourStep[] = Object.freeze([
  {
    app: "wallet",
    body: "You are Rosa Rivera, 68, leaving hospital with the medication list you keep yourself. It holds four medicines and one allergy, in your data vault. The Solid Lens, this panel, shows each read and write. An idealized future; every clinical detail is fictional.",
    chapter: "1 Leaving hospital",
    clock: { day: DAY.discharge },
    // Completes when the page has read the allergy, its last read.
    done: { event: read("rosa", "/allergies/amoxicillin", "rosa") },
    expect: [
      read("rosa", "/medications/lisinopril", "rosa"),
      read("rosa", "/allergies/amoxicillin"),
    ],
    id: "health",
    lens: {
      chips: [{ kind: "pod read", label: "Medicines and allergy" }],
      headline: "Rosa's medication list lives in her data vault",
    },
    mode: "summary",
    path: "health",
    realWorld: {
      rule: "A change made in hospital usually travels by letter, then is typed again at the pharmacy and at the practice.",
      stage: STAGE_DISCHARGE,
    },
    title: "The list Rosa keeps herself",
  },
  {
    action: { label: "Sign", target: "hospital-sign-discharge" },
    app: "hospital",
    body: "As Imani Brooks, ward pharmacist, sign the doctor's three changes to Rosa's list. Ibuprofen stops, lisinopril goes up, atorvastatin is new. One thing is missed: atorvastatin was meant to replace simvastatin, but the order did not say so, and both are signed. Press Sign.",
    chapter: "1 Leaving hospital",
    clock: { day: DAY.discharge },
    done: { event: write("rosa", "/discharge/summary", "hospital") },
    expect: [
      read("rosa", "/medications/ibuprofen", "hospital"),
      write("rosa", "/medications/ibuprofen", "hospital"),
      write("rosa", "/medications/provenance/ibuprofen-day-53", "hospital"),
      write("rosa", "/medications/atorvastatin", "hospital"),
      write("rosa", "/medications/requests/atorvastatin", "hospital"),
      write("rosa", "/discharge/summary", "hospital"),
    ],
    id: "discharge",
    lens: {
      chips: [
        { kind: "pod write", label: "Three changes, with reasons" },
        { kind: "pod write", label: "Discharge summary" },
      ],
      headline:
        "The hospital writes the list once, with reasons, where everyone Rosa chooses will read it",
    },
    mode: "interactive",
    path: "discharge",
    realWorld: {
      rule: "When a hospital drug stands in for a home one, both can end up on the discharge list.",
      stage: STAGE_DISCHARGE,
    },
    title: "The ward signs three changes",
  },
  {
    action: { label: "Approve", target: "wallet-med-approve" },
    app: "wallet",
    body: "As Rosa, decide who may see your list. You are asked about the pharmacy, Corner Dispensary, your doctor's practice, Larch Lane, and your son Alex. Each may see or do something different. The hospital's access, for the stay only, ends. Press Approve.",
    chapter: "1 Leaving hospital",
    clock: { day: DAY.discharge },
    done: { event: grant("/medications/dispenses/") },
    expect: [
      write("rosa", "/consents/m1-expired"),
      write("rosa", "/policies/m2"),
      write("rosa", "/policies/m3"),
      write("rosa", "/policies/m4"),
      write("rosa", "/consents/m4-given"),
      grant("/medications/"),
      grant("/medications/dispenses/"),
    ],
    id: "grants",
    lens: {
      chips: [
        { kind: "grant", label: "Pharmacy, practice and Alex" },
        { kind: "grant", label: "The hospital's access ends" },
      ],
      headline: "Two organizations and Alex may see the list, each with different access",
    },
    mode: "interactive",
    path: "health/requests",
    realWorld: {
      rule: "Pharmacies and practices usually hold their own copies of a patient's medicines, each updated separately.",
      stage: STAGE_DISCHARGE,
    },
    title: "Rosa decides who can see it",
  },
  {
    action: { label: "Dispense", target: "pharmacy-dispense" },
    app: "pharmacy",
    body: "As pharmacist Grace Liu, you find two statins on Rosa's list, so you call the hospital doctor. He confirms atorvastatin replaces simvastatin. You hold the old refill and tell Rosa. Press Dispense.",
    chapter: "2 The pharmacy",
    clock: { day: DAY.discharge },
    done: { event: write("pharmacy", "/dispensing/rosa-atorvastatin-day-53", "pharmacy") },
    expect: [
      read("rosa", "/medications/requests/atorvastatin", "pharmacy"),
      read("rosa", "/medications/lisinopril", "pharmacy"),
      read("rosa", "/allergies/amoxicillin", "pharmacy"),
      write("rosa", "/medications/dispenses/simvastatin-day-53", "pharmacy"),
      write("rosa", "/medications/dispenses/atorvastatin-day-53", "pharmacy"),
      write("pharmacy", "/dispensing/rosa-atorvastatin-day-53", "pharmacy"),
    ],
    id: "dispense",
    lens: {
      chips: [
        { kind: "pod read", label: "Medicines, prescriptions, allergy" },
        { kind: "pod write", label: "Two supplies, one hold, what Rosa was told" },
      ],
      headline: "The pharmacist sees what changed and why, before she dispenses. No retyping",
    },
    mode: "interactive",
    path: "queue",
    realWorld: {
      rule: "Before dispensing, US pharmacists screen for duplicate therapy, interactions, wrong doses and allergies.",
      stage: STAGE_DISCHARGE,
    },
    title: "The pharmacy checks, then dispenses",
  },
  {
    app: "pharmacy",
    body: "Rosa's own list already says of simvastatin: “On hold: do not take”. The page links to it. The pharmacy read her medicines, prescriptions and allergy, not the discharge summary: open Not shared in this panel.",
    chapter: "2 The pharmacy",
    clock: { day: DAY.discharge },
    done: {},
    expect: [],
    id: "not-shared",
    lens: {
      chips: [{ kind: "pod read", label: "Medicines, prescriptions, allergy" }],
      headline:
        "The pharmacy saw medicines, prescriptions and allergies. Not the discharge summary",
      notShared: ["The discharge summary", "The hospital's notes on the stay"],
    },
    mode: "summary",
    path: "queue",
    realWorld: {
      stage: STAGE_DISCHARGE,
    },
    title: "What the pharmacy did not see",
  },
  {
    action: { label: "Save", target: "clinic-save-consultation" },
    app: "clinic",
    body: "As Dr Lena Marsh, Rosa's family doctor, take the old statin off her list at the follow-up visit. You see the hospital's reasons and the pharmacy's hold. Press Save to stop simvastatin, and to file the visit in the practice's own chart.",
    chapter: "3 The practice",
    clock: { day: DAY.consultation },
    done: { event: write("clinic", "/consultations/rosa-day-60", "clinic") },
    expect: [
      read("rosa", "/discharge/summary", "clinic"),
      read("rosa", "/medications/dispenses/simvastatin-day-53", "clinic"),
      read("rosa", "/medications/simvastatin", "clinic"),
      write("rosa", "/medications/simvastatin", "clinic"),
      write("rosa", "/medications/provenance/simvastatin-day-60", "clinic"),
      write("clinic", "/consultations/rosa-day-60", "clinic"),
    ],
    id: "consultation",
    lens: {
      chips: [
        { kind: "pod write", label: "One change, with a reason" },
        { kind: "pod write", label: "The practice's own visit record" },
      ],
      headline:
        "The practice changes the same list, and files the decision and the list in its own chart",
    },
    mode: "interactive",
    path: "consultation",
    realWorld: {
      rule: "A practice usually updates its own record, and the pharmacy hears about it separately.",
      stage: STAGE_WEEK,
    },
    title: "The practice stops a duplicate",
  },
  {
    action: { label: "Refresh", target: "pharmacy-refresh" },
    app: "pharmacy",
    body: "As pharmacist Grace Liu, press Refresh to see what the practice changed. Simvastatin now shows as stopped by Dr Marsh, with her reason, so the held refill can be closed. The practice did not have to send the pharmacy a message.",
    chapter: "3 The practice",
    clock: { day: DAY.consultation },
    done: { event: read("rosa", "/medications/simvastatin", "pharmacy") },
    expect: [
      read("rosa", "/medications/provenance/simvastatin-day-60", "pharmacy"),
      read("rosa", "/medications/simvastatin", "pharmacy"),
    ],
    id: "pharmacy-refresh",
    lens: {
      chips: [{ kind: "pod read", label: "The same list" }],
      headline: "The pharmacy sees the practice's change on its next read",
    },
    mode: "interactive",
    path: "queue",
    realWorld: {
      stage: STAGE_WEEK,
    },
    title: "The pharmacy sees the decision",
  },
  {
    app: "wallet",
    body: "As Alex, Rosa's son, you see in your own wallet what she should take now, what has stopped, and her allergy. It is the list the doctor and the pharmacy use, with the reason for each change. You cannot change it.",
    chapter: "3 The practice",
    clock: { day: DAY.consultation },
    done: { event: read("rosa", "/medications/simvastatin", "alex") },
    expect: [
      read("alex", "/inbox/"),
      read("rosa", "/allergies/amoxicillin", "alex"),
      read("rosa", "/medications/provenance/simvastatin-day-60", "alex"),
      read("rosa", "/medications/simvastatin", "alex"),
    ],
    id: "carer",
    lens: {
      chips: [{ kind: "pod read", label: "Medicines and allergy, read-only" }],
      headline: "A caregiver sees the current list, read-only",
    },
    mode: "summary",
    path: "health/shared?holder=alex",
    realWorld: {
      rule: "Caregivers often keep their own handwritten list of a relative's medicines.",
      stage: STAGE_WEEK,
    },
    title: "Alex sees what to take",
  },
  {
    action: { label: "Withdraw", target: "wallet-med-revoke-pharmacy" },
    app: "wallet",
    body: "As Rosa, you change pharmacy, so end Corner Dispensary's access to your list. Press Withdraw. It is told, tries your list once more, and is refused. It keeps its own dispensing records, as the law requires.",
    chapter: "4 Changing pharmacy",
    clock: { day: DAY.changePharmacy },
    done: { event: denied("/medications/", "pharmacy") },
    expect: [
      write("rosa", "/consents/m2-withdrawn"),
      revoke("/medications/"),
      { ...denied("/medications/", "pharmacy"), status: 403 },
    ],
    id: "revoke",
    lens: {
      chips: [
        { kind: "grant", label: "The pharmacy's access ends" },
        { kind: "denied", label: "Corner Dispensary" },
      ],
      headline: "Refused. The pharmacy keeps its own records; it no longer sees the live list",
    },
    mode: "interactive",
    path: "health/sharing",
    realWorld: {
      rule: "Pharmacies must keep their dispensing records for a period set by law.",
      stage: "A week later",
    },
    title: "Rosa changes pharmacy",
  },
  {
    app: "wallet",
    body: "One list, three organizations writing to it, and every change recorded with a name and a reason. The demo's log of every request shows who read the list and the one read the vault refused.",
    chapter: "Summary",
    clock: { day: DAY.changePharmacy },
    done: {},
    expect: [],
    id: "ledger",
    lens: {
      chips: [{ kind: "pod write", label: "Every change attributed" }],
      headline: "One list, three writers, every change attributed",
    },
    mode: "summary",
    path: "health/ledger",
    realWorld: {
      stage: "A week later",
    },
    title: "One list, three writers",
  },
]);

/** Every `data-tour` action target, for the apps' tests. */
export const ACTION_TARGETS: readonly string[] = Object.freeze(
  TOUR.flatMap((step) => (step.action === undefined ? [] : [step.action.target])),
);
