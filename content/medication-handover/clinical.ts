// AUTHORED-BY Claude Opus 5.6
/**
 * The clinical background the organisations' own screens show around Rosa's list: who she is, the
 * ward's results, what each medicine is for, and the times of day an instruction means. None of
 * this is in Rosa's pod: a hospital, a pharmacy and a practice each know it from their own
 * system. Everything is fictional and none of it is clinical guidance.
 */

import type { MedicineCode, ProvenanceRecord } from "./fhir.js";

/** Rosa, as a patient banner identifies her. The identifiers are visibly made up. */
export const PATIENT = Object.freeze({
  born: "1958-03-14",
  /** The hospital's own record number for her. */
  hospitalNumber: "DEMO-004417",
  name: "Rosa Rivera",
  /** The practice's own chart number for her. */
  practiceNumber: "DEMO-LL-0382",
  sex: "Female",
  weight: "71 kg (157 lb)",
});

/** Rosa's age on a date. */
export function ageOn(date: Date): number {
  const born = new Date(`${PATIENT.born}T00:00:00Z`);
  const years = date.getUTCFullYear() - born.getUTCFullYear();
  const month = date.getUTCMonth() - born.getUTCMonth();
  const before = month < 0 || (month === 0 && date.getUTCDate() < born.getUTCDate());
  return before ? years - 1 : years;
}

/** "Nov 5", or with `year` "Nov 5, 2026". Demo times are UTC. */
export function dateLabel(date: Date, year = false): string {
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    ...(year ? { year: "numeric" } : {}),
  });
}

/** "4:00 PM". */
export function timeLabel(date: Date): string {
  return date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" })
    .replace(/\s/g, " ");
}

/** One result the ward followed, by day of the stay (`null`: not measured that day). */
export interface WardResult {
  readonly name: string;
  readonly unit: string;
  readonly values: readonly (string | null)[];
}

/** The stay's days the results are given for (demo days). */
export const RESULT_DAYS = Object.freeze([50, 51, 53] as const);

/**
 * The results behind the discharge decisions. eGFR is the CKD-EPI 2021 value for the creatinine
 * beside it at her age and sex (a test recomputes it).
 */
export const WARD_RESULTS: readonly WardResult[] = Object.freeze([
  { name: "Creatinine", unit: "mg/dL", values: ["0.9", "1.1", "0.9"] },
  { name: "eGFR", unit: "mL/min/1.73 m²", values: ["70", "55", "70"] },
  { name: "Potassium", unit: "mmol/L", values: ["4.3", "4.6", "4.4"] },
  { name: "Blood pressure", unit: "mmHg", values: ["162/90", "158/88", "156/88"] },
  { name: "LDL cholesterol", unit: "mg/dL", values: [null, "118", null] },
  { name: "HbA1c", unit: "%", values: ["7.1", null, null] },
]);

/** The practice's problem list. */
export const PROBLEMS: readonly string[] = Object.freeze([
  "High blood pressure",
  "Type 2 diabetes (HbA1c 7.1%)",
  "High cholesterol",
  "Osteoarthritis, both knees",
]);

/** What a medicine is for, in words a patient or carer uses, by RxNorm ingredient name. */
const USES: Readonly<Record<string, string>> = {
  atorvastatin: "Cholesterol",
  ibuprofen: "Knee pain",
  lisinopril: "Blood pressure",
  metformin: "Diabetes",
  simvastatin: "Cholesterol",
};

export function purposeOf(medicine: Pick<MedicineCode, "ingredient">): string | undefined {
  return USES[medicine.ingredient];
}

export const TIMES = ["Morning", "Evening", "Bedtime", "When needed"] as const;
export type TimeOfDay = (typeof TIMES)[number];

/** The times of day an instruction means, for a list a patient reads down through the day. */
export function timesOf(dosage: string): TimeOfDay[] {
  const text = dosage.toLowerCase();
  if (text.includes("when needed")) return ["When needed"];
  if (text.includes("twice a day")) return ["Morning", "Evening"];
  if (text.includes("morning")) return ["Morning"];
  if (text.includes("night")) return ["Bedtime"];
  return [];
}

/** Order for a list read through the day: by the first time of day, then by name. */
export function byTimeOfDay<T extends { dosage: string; medicine: MedicineCode }>(
  a: T,
  b: T,
): number {
  const rank = (item: T) => {
    const first = timesOf(item.dosage)[0];
    return first === undefined ? TIMES.length : TIMES.indexOf(first);
  };
  return rank(a) - rank(b) || a.medicine.product.localeCompare(b.medicine.product);
}

/** "Dr Paul Adeyemi, hospital physician" → "Dr Paul Adeyemi". */
export const nameOnly = (person: string): string => person.split(",")[0] ?? person;

/** "Ordered by Dr Paul Adeyemi, recorded by Imani Brooks", or just the one name. */
export function signedBy(record: Pick<ProvenanceRecord, "author" | "recordedBy">): string {
  const { recordedBy } = record;
  return recordedBy === undefined
    ? nameOnly(record.author)
    : `${nameOnly(record.author)}, recorded by ${nameOnly(recordedBy)}`;
}
