// AUTHORED-BY Claude Opus 5.6
/**
 * The dispensing check Corner Dispensary runs on Rosa's list before it supplies anything:
 * allergy, interactions, duplicate therapy and dose, which is what a US pharmacist screens a
 * prescription for (42 CFR 456.705(b) lists them). The findings are computed from what was read:
 * Rosa's list and allergy, and the pharmacy's own last supply.
 *
 * The rule tables cover the five fictional items in this demo and nothing else. They are not a
 * clinical decision system and none of this is clinical guidance.
 */

import { dateLabel } from "./clinical.js";
import { isMedicineKey, type MedicineKey } from "./facts.js";
import type { AllergyIntolerance, MedicineCode } from "./fhir.js";
import type { QueueLine } from "./journey.js";

type DrugClass = "penicillin" | "ACE inhibitor" | "NSAID" | "statin" | "biguanide";

/** The class of each ingredient, by RxNorm code. */
const CLASS_OF: Readonly<Record<string, DrugClass>> = {
  "723": "penicillin",
  "5640": "NSAID",
  "6809": "biguanide",
  "29046": "ACE inhibitor",
  "36567": "statin",
  "83367": "statin",
};

/** Pairs of classes that should not be taken together without a decision, and why. */
const INTERACTIONS: readonly { pair: [DrugClass, DrugClass]; risk: string }[] = [
  { pair: ["ACE inhibitor", "NSAID"], risk: "together they can harm the kidneys" },
];

/** The daily doses, in mg, this demo's check accepts without a query. Not clinical guidance. */
const DAILY_RANGE: Readonly<Record<string, [number, number]>> = {
  "29046": [10, 40],
  "83367": [10, 80],
};

const classOf = (medicine: Pick<MedicineCode, "rxcui">) => CLASS_OF[medicine.rxcui];
export const isStatin = (medicine: Pick<MedicineCode, "rxcui">) => classOf(medicine) === "statin";
const nameOf = (medicine: Pick<MedicineCode, "product">) =>
  medicine.product.replace(/ tablet$/, "");
const words = (items: readonly string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

export interface Check {
  readonly id: "allergy" | "interactions" | "duplicates" | "dose";
  readonly title: string;
  readonly result: "clear" | "action";
  readonly finding: string;
  /** What the pharmacist does about it. */
  readonly action?: string;
}

export interface CheckResult {
  readonly checks: readonly Check[];
  /** Refills to hold back: the older of two active medicines of one class. */
  readonly hold: readonly MedicineKey[];
}

export interface CheckInput {
  readonly lines: readonly QueueLine[];
  readonly allergies: readonly Pick<AllergyIntolerance, "substance">[];
  readonly prescriptions: readonly MedicineKey[];
}

/** Classes that appear twice among the active medicines, with the lines in them. */
function duplicates(active: readonly QueueLine[]): Map<DrugClass, QueueLine[]> {
  const byClass = new Map<DrugClass, QueueLine[]>();
  for (const line of active) {
    const drugClass = classOf(line.now);
    if (drugClass === undefined) continue;
    byClass.set(drugClass, [...(byClass.get(drugClass) ?? []), line]);
  }
  return new Map([...byClass].filter(([, lines]) => lines.length > 1));
}

function allergyCheck({ allergies, lines, prescriptions }: CheckInput): Check {
  const toSupply = lines.filter((line) => prescriptions.includes(line.key as MedicineKey));
  const clashes = toSupply.filter((line) =>
    allergies.some(
      (allergy) =>
        allergy.substance.rxcui === line.now.rxcui ||
        (classOf(allergy.substance) !== undefined &&
          classOf(allergy.substance) === classOf(line.now)),
    ),
  );
  const known = words(
    allergies.map((allergy) => {
      const drugClass = classOf(allergy.substance);
      return `${allergy.substance.product}${drugClass === undefined ? "" : ` (a ${drugClass})`}`;
    }),
  );
  if (clashes.length > 0) {
    return {
      action: "Do not supply. Contact the prescriber.",
      finding: `${words(clashes.map((line) => nameOf(line.now)))} clashes with her allergy: ${known}.`,
      id: "allergy",
      result: "action",
      title: "Allergy",
    };
  }
  return {
    finding:
      allergies.length === 0
        ? "No allergy on record."
        : `${known}. ${
            toSupply.length === 0
              ? "Nothing to supply yet."
              : `Not related to ${words(toSupply.map((line) => line.now.ingredient))}.`
          }`,
    id: "allergy",
    result: "clear",
    title: "Allergy",
  };
}

function interactionCheck({ lines }: CheckInput): Check {
  const active = lines.filter((line) => line.status !== "stopped");
  const stopped = lines.filter((line) => line.status === "stopped");
  const inClass = (from: readonly QueueLine[], drugClass: DrugClass) =>
    from.find((line) => classOf(line.now) === drugClass);
  for (const { pair, risk } of INTERACTIONS) {
    const [first, second] = [inClass(active, pair[0]), inClass(active, pair[1])];
    if (first !== undefined && second !== undefined) {
      return {
        action: "Query with the prescriber before supply.",
        finding: `${nameOf(first.now)} with ${nameOf(second.now)}: ${risk}.`,
        id: "interactions",
        result: "action",
        title: "Interactions",
      };
    }
    const ended = inClass(stopped, pair[1]);
    if (first !== undefined && ended?.lastSupplied !== undefined) {
      return {
        action: `Remind her not to buy ${ended.now.ingredient} or naproxen over the counter.`,
        finding: `None now. ${nameOf(ended.now)}, which we last supplied, is stopped: with ${first.now.ingredient}, ${risk}.`,
        id: "interactions",
        result: "clear",
        title: "Interactions",
      };
    }
  }
  return { finding: "None.", id: "interactions", result: "clear", title: "Interactions" };
}

function duplicateCheck(input: CheckInput): { check: Check; hold: MedicineKey[] } {
  const active = input.lines.filter((line) => line.status !== "stopped");
  const [found] = [...duplicates(active)];
  if (found === undefined) {
    return {
      check: {
        finding: "No two active medicines do the same job.",
        id: "duplicates",
        result: "clear",
        title: "Duplicate therapy",
      },
      hold: [],
    };
  }
  const [drugClass, both] = found;
  const older = both.filter((line) => line.lastSupplied !== undefined && line.status !== "new");
  const hold = older.map((line) => line.key).filter(isMedicineKey);
  const due = older[0]?.refillDue;
  return {
    check: {
      action:
        older.length === 0
          ? "Query with the prescriber before supply."
          : `Hold the ${words(older.map((line) => line.now.ingredient))} refill${
              due === undefined ? "" : ` (due ${dateLabel(due)})`
            }. Ask the hospital prescriber today which one she should take, and tell her.`,
      finding: `Two ${drugClass}s are active: ${words(both.map((line) => nameOf(line.now)))}. No reason on the list for both.`,
      id: "duplicates",
      result: "action",
      title: "Duplicate therapy",
    },
    hold,
  };
}

function doseCheck({ lines, prescriptions }: CheckInput): Check {
  const toSupply = lines.filter((line) => prescriptions.includes(line.key as MedicineKey));
  const outside: string[] = [];
  const within: string[] = [];
  for (const line of toSupply) {
    const range = DAILY_RANGE[line.now.rxcui];
    const strength = Number(/([\d.]+) mg/.exec(line.now.product)?.[1]);
    // Both prescriptions are one tablet a day, so the strength is the daily dose.
    const inRange = range !== undefined && strength >= range[0] && strength <= range[1];
    (inRange ? within : outside).push(nameOf(line.now));
  }
  if (outside.length > 0) {
    return {
      action: "Query with the prescriber before supply.",
      finding: `Outside the usual range: ${words(outside)}.`,
      id: "dose",
      result: "action",
      title: "Dose",
    };
  }
  return {
    ...(toSupply.some((line) => line.status === "changed")
      ? { action: "Tell her to set aside any tablets of the old strength." }
      : {}),
    finding: `Within the usual range: ${words(within)}.`,
    id: "dose",
    result: "clear",
    title: "Dose",
  };
}

/** Run the four checks over what the pharmacist's screen read. */
export function dispensingChecks(input: CheckInput): CheckResult {
  const duplicate = duplicateCheck(input);
  return {
    checks: [duplicate.check, interactionCheck(input), allergyCheck(input), doseCheck(input)],
    hold: duplicate.hold,
  };
}
