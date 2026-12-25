// AUTHORED-BY Claude Opus 5.6
/**
 * The plain-word names of what is in Rosa's data vault, by pod-relative path (leading slash), and
 * of who may do what with it. The Lens and the ledger use these, so a visitor reads "Reason for
 * the ibuprofen change" and not the last segment of a URL.
 */

import { STORE_LABELS } from "../lens-kit.js";
import { DAY, DISCHARGE_CHANGES, MEDICINE_KEYS, PRACTICE_CHANGE } from "./facts.js";
import type { MedCode } from "./grants.js";

const upper = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** What the Lens calls each grant ("allowed by …"). */
export const GRANT_LABELS: Readonly<Record<MedCode, string>> = Object.freeze({
  M1: "the hospital's access for the stay",
  M2: "Corner Dispensary's access",
  M3: "Larch Lane's access",
  M4: "Alex's access as caregiver",
});

const WHO: Readonly<Record<MedCode, string>> = {
  M1: "Riverbend",
  M2: "Corner Dispensary",
  M3: "Larch Lane",
  M4: "Alex",
};

function build(): Record<string, string> {
  const labels: Record<string, string> = {
    ...STORE_LABELS,
    "*:/inbox/medication-grant-*": "Copy of the sharing agreement",
    "*:/inbox/medication-withdrawn-*": "Notice that access was withdrawn",
    "/consents/": "The Consent records drawer",
    "/inbox/": "The Inbox drawer",
    "/policies/": "The Sharing agreements drawer",
    "clinic:/consultations/rosa-day-*": "Notes of Rosa's consultation",
    "pharmacy:/dispensing/": "Dispensing records",
    "/allergies/": "Allergies",
    "/allergies/amoxicillin": "Amoxicillin allergy",
    "/discharge/": "Discharge summary",
    "/discharge/summary": "Discharge summary",
    "/medications/": "Medicines",
    "/medications/dispenses/": "What the pharmacy supplied",
    "/medications/provenance/": "Reasons for each change",
    "/medications/requests/": "Discharge prescriptions",
  };
  const visit = `clinic:/consultations/rosa-day-${DAY.consultation}`;
  labels[`${visit}-decision`] = "The practice's record of its decision";
  labels[`${visit}-list/*`] = "Rosa's list, kept with the visit";
  for (const key of MEDICINE_KEYS) {
    labels[`/medications/${key}`] = upper(key);
    labels[`pharmacy:/dispensing/rosa-${key}-day-*`] = `Dispensing record: ${key}`;
    labels[`/medications/requests/${key}`] = `Discharge prescription: ${key}`;
    labels[`/medications/dispenses/${key}-day-${DAY.discharge}`] = `Pharmacy record: ${key}`;
  }
  for (const { medicine } of DISCHARGE_CHANGES) {
    labels[`/medications/provenance/${medicine.key}-day-${DAY.discharge}`] =
      `Reason for the ${medicine.key} change`;
  }
  labels[`/medications/provenance/${PRACTICE_CHANGE.medicine.key}-day-${DAY.consultation}`] =
    `Reason for the ${PRACTICE_CHANGE.medicine.key} change`;
  for (const code of Object.keys(WHO) as MedCode[]) {
    const slug = code.toLowerCase();
    labels[`/inbox/medication-request-${slug}-*`] = `Access request: ${WHO[code]}`;
    labels[`/policies/${slug}`] = `Sharing agreement: ${WHO[code]}`;
    labels[`/consents/${slug}-given`] = `Consent record: ${WHO[code]}`;
    labels[`/consents/${slug}-expired`] = `Record that access ended: ${WHO[code]}`;
    labels[`/consents/${slug}-withdrawn`] = `Withdrawal record: ${WHO[code]}`;
  }
  return labels;
}

export const MEDICATION_LABELS: Readonly<Record<string, string>> = Object.freeze(build());

/** What the pharmacy can and cannot see of Rosa's record, in words (grant M2's scope). */
export const PHARMACY_SEES = Object.freeze({
  no: ["The discharge summary", "The hospital's account of the stay"],
  yes: ["Her medicines, and the reason for each change", "Her prescriptions", "Her allergy"],
});
