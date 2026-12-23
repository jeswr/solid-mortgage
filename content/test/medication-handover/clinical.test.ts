// AUTHORED-BY Claude Opus 5.6
import { describe, expect, test } from "vitest";
import { type CheckInput, dispensingChecks } from "../../medication-handover/checks.js";
import {
  ageOn,
  byTimeOfDay,
  dateLabel,
  purposeOf,
  RESULT_DAYS,
  timeLabel,
  timesOf,
  WARD_RESULTS,
} from "../../medication-handover/clinical.js";
import {
  ADMISSION_LIST,
  ALLERGY,
  MEDICINE_KEYS,
  type MedicineKey,
  medicineOf,
} from "../../medication-handover/facts.js";
import type { LineStatus, QueueLine } from "../../medication-handover/journey.js";

const SUPPLIED = new Date("2026-10-05T11:30:00Z");

function line(key: MedicineKey, status: LineStatus, product?: string): QueueLine {
  const medicine = medicineOf(key);
  const now = { ...medicine, product: product ?? medicine.product };
  return {
    dosage: medicine.dosage,
    key,
    now,
    status,
    ...(status === "new"
      ? {}
      : {
          lastSupplied: { day: SUPPLIED, product: medicine.product },
          refillDue: new Date("2026-11-04T11:30:00Z"),
        }),
  };
}

const allergy = { substance: ALLERGY };
const discharge: CheckInput = {
  allergies: [allergy],
  lines: [
    line("atorvastatin", "new"),
    line("ibuprofen", "stopped"),
    line("lisinopril", "changed", "Lisinopril 20 mg tablet"),
    line("metformin", "unchanged"),
    line("simvastatin", "unchanged"),
  ],
  prescriptions: ["lisinopril", "atorvastatin"],
};
const checkOf = (input: CheckInput, id: string) =>
  dispensingChecks(input).checks.find((check) => check.id === id);

describe("the dispensing check", () => {
  test("at discharge: two statins, so the older one's refill is held; the rest is clear", () => {
    const { checks, hold } = dispensingChecks(discharge);
    expect(checks.map((c) => [c.id, c.result])).toEqual([
      ["duplicates", "action"],
      ["interactions", "clear"],
      ["allergy", "clear"],
      ["dose", "clear"],
    ]);
    expect(hold).toEqual(["simvastatin"]);
    expect(checks[0]?.action).toContain("due Nov 4");
    expect(checks[0]?.action).toContain("Ask the hospital prescriber today");
    expect(checks[1]?.finding).toContain("Ibuprofen 400 mg, which we last supplied, is stopped");
  });

  test("once a prescriber stops the old statin, nothing is held", () => {
    const lines = discharge.lines.map((l) =>
      l.key === "simvastatin" ? line("simvastatin", "stopped") : l,
    );
    expect(dispensingChecks({ ...discharge, lines }).hold).toEqual([]);
    expect(checkOf({ ...discharge, lines }, "duplicates")?.result).toBe("clear");
  });

  test("an ACE inhibitor with an NSAID, both active, needs a query", () => {
    const lines = [line("lisinopril", "unchanged"), line("ibuprofen", "unchanged")];
    expect(checkOf({ ...discharge, lines }, "interactions")?.result).toBe("action");
  });

  test("a prescription in the class of her allergy is not supplied", () => {
    const penicillin = { ...ALLERGY, ingredient: "atorvastatin", rxcui: "83367" };
    const clash = { ...discharge, allergies: [{ substance: penicillin }] };
    expect(checkOf(clash, "allergy")).toMatchObject({
      action: "Do not supply. Contact the prescriber.",
      result: "action",
    });
  });

  test("the allergy finding names what is to be supplied, however many items there are", () => {
    expect(checkOf(discharge, "allergy")?.finding).toMatch(
      /Not related to (lisinopril and atorvastatin|atorvastatin and lisinopril)\./,
    );
    expect(checkOf({ ...discharge, prescriptions: ["lisinopril"] }, "allergy")?.finding).toMatch(
      /Not related to lisinopril\.$/,
    );
    expect(checkOf({ ...discharge, prescriptions: [] }, "allergy")?.finding).toMatch(
      /Nothing to supply yet\.$/,
    );
  });

  test("a dose above the usual range needs a query", () => {
    const lines = [line("lisinopril", "changed", "Lisinopril 100 mg tablet")];
    expect(checkOf({ ...discharge, lines }, "dose")?.result).toBe("action");
  });
});

describe("the clinical background", () => {
  test("each eGFR is the CKD-EPI 2021 value for its creatinine, age and sex", () => {
    const valuesOf = (name: string) => WARD_RESULTS.find((r) => r.name === name)?.values ?? [];
    const age = 68;
    const egfr = (creatinine: number) =>
      142 *
      Math.min(creatinine / 0.7, 1) ** -0.241 *
      Math.max(creatinine / 0.7, 1) ** -1.2 *
      0.9938 ** age *
      1.012;
    expect(valuesOf("eGFR")).toEqual(
      valuesOf("Creatinine").map((value) => String(Math.round(egfr(Number(value))))),
    );
    for (const result of WARD_RESULTS) expect(result.values).toHaveLength(RESULT_DAYS.length);
  });

  test("her age turns over on her birthday", () => {
    expect(ageOn(new Date("2026-03-13T12:00:00Z"))).toBe(67);
    expect(ageOn(new Date("2026-03-14T12:00:00Z"))).toBe(68);
  });

  test("every medicine has a purpose and a time of day, and the list runs through the day", () => {
    for (const key of MEDICINE_KEYS) {
      expect(purposeOf(medicineOf(key)), key).toBeTruthy();
      expect(timesOf(medicineOf(key).dosage), key).not.toHaveLength(0);
    }
    const order = ADMISSION_LIST.map((m) => ({ dosage: m.dosage, medicine: m }))
      .sort(byTimeOfDay)
      .map((item) => item.medicine.key);
    expect(order).toEqual(["lisinopril", "metformin", "simvastatin", "ibuprofen"]);
  });

  test("dates and times read as US dates and times", () => {
    const when = new Date("2026-11-05T16:00:00Z");
    expect(dateLabel(when)).toBe("Nov 5");
    expect(dateLabel(when, true)).toBe("Nov 5, 2026");
    expect(timeLabel(when)).toBe("4:00 PM");
  });
});
