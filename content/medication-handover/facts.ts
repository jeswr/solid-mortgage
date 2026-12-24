// AUTHORED-BY Claude Opus 5.5
/**
 * The medication handover's fixed facts (flows.md section 5). Rosa Rivera (Alex's mother) is
 * discharged from Riverbend General Hospital with a changed medication list. Everything here is
 * fictional, every clinical detail included, and none of it is clinical guidance.
 *
 * Medicines are coded at RxNorm ingredient level (term type IN; open question 6: RxNorm by
 * default, SNOMED CT only with a licence). The strength and the instruction are in the text, as a
 * FHIR CodeableConcept's `text` and a Dosage's `text` carry them.
 */

/** The tour's demo id (`?tour=medication-handover`, `PodEvent.tour.demo`). */
export const DEMO = "medication-handover";

/** Whose pod the demo centres on: Rosa (registered in `@mortgage/demo-kit/holders`). */
export const HOLDER = "rosa" as const;
/** Rosa's carer, who reads her medicines from his own wallet. */
export const CARER = "alex" as const;

/** Shown on every clinical screen. */
export const NOT_CLINICAL = "Fictional record. Not clinical guidance.";

/**
 * Simulated days on the demo calendar (day 1 is a Monday): the pharmacy's last supply before the
 * admission, the admission, the discharge, the practice's consultation a week later, and the day
 * Rosa changes pharmacy. All are weekdays.
 */
export const DAY = Object.freeze({
  lastSupply: 22,
  admission: 50,
  discharge: 53,
  consultation: 60,
  changePharmacy: 61,
});

/** The FHIR code system URI of RxNorm. */
export const RXNORM = "http://www.nlm.nih.gov/research/umls/rxnorm";

/** A medicine as Rosa's list names it. */
export interface Medicine {
  /** The resource name in `medications/` (and in the pharmacy's records). */
  readonly key: MedicineKey;
  /** RxNorm concept unique identifier (ingredient level). */
  readonly rxcui: string;
  /** The RxNorm ingredient name (the coding's display). */
  readonly ingredient: string;
  /** Product and strength, as the list shows it ("Lisinopril 10 mg tablet"). */
  readonly product: string;
  /** The instruction ("One tablet each morning"). */
  readonly dosage: string;
}

export const MEDICINE_KEYS = [
  "lisinopril",
  "ibuprofen",
  "metformin",
  "simvastatin",
  "atorvastatin",
] as const;
export type MedicineKey = (typeof MEDICINE_KEYS)[number];

/** Rosa's medicines as she listed them at admission (her own record in Cairn). */
export const ADMISSION_LIST: readonly Medicine[] = Object.freeze([
  {
    dosage: "One tablet each morning",
    ingredient: "lisinopril",
    key: "lisinopril",
    product: "Lisinopril 10 mg tablet",
    rxcui: "29046",
  },
  {
    dosage: "One tablet up to three times a day when needed for knee pain",
    ingredient: "ibuprofen",
    key: "ibuprofen",
    product: "Ibuprofen 400 mg tablet",
    rxcui: "5640",
  },
  {
    dosage: "One tablet twice a day with meals",
    ingredient: "metformin",
    key: "metformin",
    product: "Metformin 500 mg tablet",
    rxcui: "6809",
  },
  {
    dosage: "One tablet at night",
    ingredient: "simvastatin",
    key: "simvastatin",
    product: "Simvastatin 20 mg tablet",
    rxcui: "36567",
  },
]);

export type ChangeKind = "stopped" | "dose-changed" | "new";

/** One change to the list, with the reason the clinician records for it. */
export interface MedicineChange {
  readonly kind: ChangeKind;
  /** The medicine after the change (for a stop, the medicine as it was). */
  readonly medicine: Medicine;
  readonly why: string;
}

/**
 * What the ward pharmacist reconciles at discharge (step 2) against the doctor's orders: one
 * stopped, one raised, one new. The reasons are written so that Rosa and Alex can read them too.
 *
 * The ward misses one thing: atorvastatin was meant to replace Rosa's old statin, but the order did
 * not say so. Simvastatin has no order against it, so it is signed as continued and both stay on the
 * list. Duplications of this kind at
 * discharge are documented where a ward drug stands in for a home one (Maxwell et al. 2021,
 * doi:10.1093/ajhp/zxab219). The pharmacist holds the refill, settles it with the hospital
 * prescriber the same day and tells Rosa which one to take; the practice stops the old one.
 */
export const DISCHARGE_CHANGES: readonly MedicineChange[] = Object.freeze([
  {
    kind: "stopped",
    medicine: ADMISSION_LIST[1] as Medicine,
    why: "Kidney function fell during the stay and recovered once ibuprofen was held. Taken with lisinopril it can harm the kidneys. For pain, use acetaminophen instead.",
  },
  {
    kind: "dose-changed",
    medicine: { ...(ADMISSION_LIST[0] as Medicine), product: "Lisinopril 20 mg tablet" },
    why: "Blood pressure stayed too high on 10 mg. Blood test for kidneys and potassium in 1 to 2 weeks.",
  },
  {
    kind: "new",
    medicine: {
      dosage: "One tablet at night",
      ingredient: "atorvastatin",
      key: "atorvastatin",
      product: "Atorvastatin 40 mg tablet",
      rxcui: "83367",
    },
    why: "LDL cholesterol was still too high (118), so the doctor ordered a strong statin.",
  },
]);

/**
 * The pharmacist's call to the hospital prescriber on the discharge day, before she supplies
 * anything (step 4). What she then tells Rosa goes with the hold, into Rosa's vault, so nobody
 * takes both statins in the week before the practice takes the old one off the list.
 */
export const PRESCRIBER_CALL = Object.freeze({
  answer: "No. Atorvastatin was meant to replace simvastatin. My order should have said so.",
  question: "Two statins are on Rosa's list. Should she take both?",
  time: "3:40 PM",
  with: "Dr Paul Adeyemi, hospital physician",
});

/** The decision the ward signs for each home medicine that no order touches (step 2). */
export const CONTINUED = Object.freeze({
  metformin: "Kidney function back to usual (eGFR 70). No change needed.",
  simvastatin: "Home medicine, no change ordered.",
});

/** What Rosa is told, in the pharmacist's words. */
export const TOLD_ROSA = "Take atorvastatin only. Do not take simvastatin.";

/** The instruction recorded with a held refill: what to take, and who confirmed it. */
export const HOLD_INSTRUCTION = `${TOLD_ROSA} Confirmed by phone with ${PRESCRIBER_CALL.with}.`;

/** What the practice changes a week later (step 6): the duplicate statin. */
export const PRACTICE_CHANGE: MedicineChange = Object.freeze({
  kind: "stopped",
  medicine: ADMISSION_LIST[3] as Medicine,
  why: "Duplicate statin: atorvastatin, started in hospital, was meant to replace simvastatin.",
});

/** The allergy on record, as Rosa describes it: the reaction, then how severe it was. */
export const ALLERGY = Object.freeze({
  ingredient: "amoxicillin",
  key: "amoxicillin",
  notes: Object.freeze([
    "Itchy rash five days into a course, 2019.",
    "Mild: no swelling, no trouble breathing.",
  ]),
  product: "Amoxicillin",
  rxcui: "723",
});

/**
 * The clinicians behind each change (all fictional). In a US hospital a prescriber orders a
 * change; the ward pharmacist reconciles the list against those orders and records it. In this
 * demo the community pharmacist may hold a refill, but only a prescriber takes a medicine off
 * the list.
 */
export const CLINICIANS = Object.freeze({
  hospitalPrescriber: "Dr Paul Adeyemi, hospital physician",
  hospital: "Imani Brooks, ward pharmacist",
  pharmacy: "Grace Liu, pharmacist",
  clinic: "Dr Lena Marsh, family physician",
});

/** What the pharmacy supplies per item: tablets, and how many days they last. */
export const SUPPLY: Readonly<Record<MedicineKey, { quantity: number; days: number }>> =
  Object.freeze({
    atorvastatin: { days: 30, quantity: 30 },
    ibuprofen: { days: 30, quantity: 30 },
    lisinopril: { days: 30, quantity: 30 },
    metformin: { days: 90, quantity: 180 },
    simvastatin: { days: 30, quantity: 30 },
  });

export function medicineOf(key: MedicineKey): Medicine {
  const listed = ADMISSION_LIST.find((medicine) => medicine.key === key);
  if (listed !== undefined) return listed;
  const added = DISCHARGE_CHANGES.find((change) => change.medicine.key === key);
  if (added !== undefined) return added.medicine;
  throw new Error(`no medicine ${key}`);
}

export function isMedicineKey(value: string): value is MedicineKey {
  return (MEDICINE_KEYS as readonly string[]).includes(value);
}
