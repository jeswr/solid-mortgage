// AUTHORED-BY Claude Opus 5.5
/**
 * What each step of the medication handover does to the pods (flows.md section 5). Every function
 * is a plain function over a `World`, acting as the organisation or person named, so the apps and
 * the headless test run the same code against the same pod server. Copy and step order live in
 * `tour.ts`; the start state in `prepare.ts`.
 *
 * Read order matters to the tour: a step completes on one exact request, so each action ends with
 * the request its tour step names.
 */

import type { OrgSlug, PodOwner } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { membersOf } from "../mortgage/grants.js";
import {
  at,
  PodRequestError,
  podUrl,
  putResource,
  readDataset,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { ORGS } from "../orgs.js";
import {
  ALLERGY,
  CARER,
  CLINICIANS,
  DAY,
  DISCHARGE_CHANGES,
  HOLD_INSTRUCTION,
  HOLDER,
  isMedicineKey,
  type Medicine,
  type MedicineChange,
  type MedicineKey,
  medicineOf,
  NOT_CLINICAL,
  PRACTICE_CHANGE,
  SUPPLY,
} from "./facts.js";
import {
  AllergyIntolerance,
  buildDischargeSummary,
  buildEncounterRecord,
  buildMedicationDispense,
  buildMedicationRequest,
  buildMedicationStatement,
  buildProvenanceRecord,
  DischargeSummary,
  EncounterRecord,
  MedicationDispense,
  MedicationRequest,
  MedicationStatement,
  type MedicineCode,
  ProvenanceRecord,
  type ReferenceValue,
} from "./fhir.js";
import {
  approveMedGrants,
  isGrantNotice,
  type MedApproval,
  PATHS,
  readGrantNotice,
  rosaUrl,
  withdrawMedGrant,
} from "./grants.js";

// --- Where things live ---------------------------------------------------------------------------

export const statementUrl = (world: Pick<World, "podOrigin">, key: MedicineKey) =>
  rosaUrl(world, `${PATHS.medications}${key}`);
export const requestUrl = (world: Pick<World, "podOrigin">, key: MedicineKey) =>
  rosaUrl(world, `${PATHS.requests}${key}`);
export const provenanceUrl = (world: Pick<World, "podOrigin">, key: MedicineKey, day: number) =>
  rosaUrl(world, `${PATHS.provenance}${key}-day-${day}`);
export const dispenseUrl = (world: Pick<World, "podOrigin">, key: MedicineKey, day: number) =>
  rosaUrl(world, `${PATHS.dispenses}${key}-day-${day}`);
export const allergyUrl = (world: Pick<World, "podOrigin">) =>
  rosaUrl(world, `${PATHS.allergies}${ALLERGY.key}`);
export const summaryUrl = (world: Pick<World, "podOrigin">) => rosaUrl(world, PATHS.summary);

/** The pharmacy's own dispensing records, in its own pod. */
export const PHARMACY_RECORDS = "dispensing/";
export const pharmacyRecordUrl = (world: Pick<World, "podOrigin">, key: MedicineKey, day: number) =>
  podUrl(world, "pharmacy", `${PHARMACY_RECORDS}rosa-${key}-day-${day}`);

/** The practice's own record of the consultation, in its own pod. */
export const CONSULTATIONS = "consultations/";
export const encounterUrl = (world: Pick<World, "podOrigin">) =>
  podUrl(world, "clinic", `${CONSULTATIONS}rosa-day-${DAY.consultation}`);

/** The practice's own copy of its decision, and of Rosa's list as it stood after the visit. */
export const visitDecisionUrl = (world: Pick<World, "podOrigin">) =>
  `${encounterUrl(world)}-decision`;
export const visitListUrl = (world: Pick<World, "podOrigin">) => `${encounterUrl(world)}-list/`;

export function rosaRef(world: Pick<World, "podOrigin">): ReferenceValue {
  return { display: "Rosa Rivera", iri: webid(world, HOLDER) };
}

export function orgRef(world: Pick<World, "podOrigin">, slug: OrgSlug): ReferenceValue {
  return { display: ORGS[slug].organisation, iri: webid(world, ORGS[slug].actsAs) };
}

// --- Reading Rosa's record -----------------------------------------------------------------------

const isDocument = (url: string) => !url.endsWith("/");

/** The statements on Rosa's list, read as `reader`, in name order. Throws on a refusal. */
export async function readMedicationList(
  world: World,
  reader: PodOwner,
): Promise<MedicationStatement[]> {
  const fetcher = world.fetchAs(reader);
  const statements: MedicationStatement[] = [];
  for (const url of (await membersOf(fetcher, rosaUrl(world, PATHS.medications))).filter(
    isDocument,
  )) {
    statements.push(new MedicationStatement(url, await readDataset(fetcher, url), DataFactory));
  }
  return statements;
}

/** Every provenance record on the list, oldest first. */
export async function readProvenance(world: World, reader: PodOwner): Promise<ProvenanceRecord[]> {
  const fetcher = world.fetchAs(reader);
  const container = rosaUrl(world, PATHS.provenance);
  if ((await statusOf(fetcher, container)) === 404) return [];
  const records: ProvenanceRecord[] = [];
  for (const url of (await membersOf(fetcher, container)).filter(isDocument)) {
    records.push(new ProvenanceRecord(url, await readDataset(fetcher, url), DataFactory));
  }
  return records.sort((a, b) => a.recorded.getTime() - b.recorded.getTime());
}

export async function readAllergies(world: World, reader: PodOwner): Promise<AllergyIntolerance[]> {
  const fetcher = world.fetchAs(reader);
  const allergies: AllergyIntolerance[] = [];
  for (const url of (await membersOf(fetcher, rosaUrl(world, PATHS.allergies))).filter(
    isDocument,
  )) {
    allergies.push(new AllergyIntolerance(url, await readDataset(fetcher, url), DataFactory));
  }
  return allergies;
}

export async function readSummary(world: World, reader: PodOwner): Promise<DischargeSummary> {
  const url = summaryUrl(world);
  return new DischargeSummary(url, await readDataset(world.fetchAs(reader), url), DataFactory);
}

/**
 * What the pharmacy recorded in Rosa's pod: each supply, and each refill it held back, oldest
 * first. Throws on a refusal.
 */
export async function readDispenses(world: World, reader: PodOwner): Promise<MedicationDispense[]> {
  const fetcher = world.fetchAs(reader);
  const container = rosaUrl(world, PATHS.dispenses);
  const records: MedicationDispense[] = [];
  for (const url of (await membersOf(fetcher, container)).filter(isDocument)) {
    records.push(new MedicationDispense(url, await readDataset(fetcher, url), DataFactory));
  }
  return records.sort((a, b) => a.whenHandedOver.getTime() - b.whenHandedOver.getTime());
}

/** The provenance records about one statement, oldest first. */
export function historyOf(
  statement: { value: string },
  records: readonly ProvenanceRecord[],
): ProvenanceRecord[] {
  return records.filter((record) =>
    record.targets.some((target) => target.iri === statement.value),
  );
}

export interface HealthView {
  readonly statements: MedicationStatement[];
  readonly allergies: AllergyIntolerance[];
}

/**
 * Step 1: Rosa opens Health in her wallet. Her list, then her allergies: the step completes on
 * the allergy read.
 */
export async function openHealth(world: World): Promise<HealthView> {
  const statements = await readMedicationList(world, HOLDER);
  const allergies = await readAllergies(world, HOLDER);
  return { allergies, statements };
}

// --- Writing a change with its provenance --------------------------------------------------------

interface ChangeContext {
  readonly writer: OrgSlug;
  /** The prescriber who decided. */
  readonly author: string;
  /** Who enters it for them, when that is someone else. */
  readonly recordedBy?: string;
  readonly time: string;
}

/** Write one change to a statement and the provenance record that says who, when and why. */
async function writeChange(
  world: World,
  change: MedicineChange,
  context: ChangeContext,
): Promise<{ statement: string; provenance: string }> {
  const fetcher = world.fetchAs(ORGS[context.writer].actsAs);
  const when = at(world, context.time);
  const medicine = change.medicine;
  const statement = await putResource(
    fetcher,
    buildMedicationStatement({
      adherence: change.kind === "stopped" ? "stopped-as-directed" : "taking-as-directed",
      dateAsserted: when,
      iri: statementUrl(world, medicine.key),
      medicine,
      subject: rosaRef(world),
      ...(change.kind === "stopped" ? { stopReason: change.why } : {}),
    }),
  );
  const provenance = await putResource(
    fetcher,
    buildProvenanceRecord({
      activity: change.kind === "new" ? "CREATE" : "UPDATE",
      author: context.author,
      ...(context.recordedBy === undefined ? {} : { recordedBy: context.recordedBy }),
      iri: provenanceUrl(world, medicine.key, world.day),
      onBehalfOf: orgRef(world, context.writer),
      patient: rosaRef(world),
      recorded: when,
      target: { display: medicine.product, iri: statement },
      why: change.why,
    }),
  );
  return { provenance, statement };
}

// --- Step 2: the ward reconciles and signs -------------------------------------------------------

export interface DischargeView {
  readonly signed: boolean;
  readonly statements: MedicationStatement[];
  readonly allergies: AllergyIntolerance[];
  readonly changes: readonly MedicineChange[];
}

/** The ward writes the summary last. A change to one prescription can precede a reload. */
export const dischargeSigned = async (world: World, reader: PodOwner) =>
  (await statusOf(world.fetchAs(reader), summaryUrl(world))) === 200;

/** The ward pharmacist opens Rosa's list under M1 (the grant for the stay). */
export async function openDischarge(world: World): Promise<DischargeView> {
  return {
    allergies: await readAllergies(world, "hospital"),
    changes: DISCHARGE_CHANGES,
    signed: await dischargeSigned(world, "hospital"),
    statements: await readMedicationList(world, "hospital"),
  };
}

/** What the hospital asks the practice to do, as the summary's follow-up sections. */
export const FOLLOW_UP: readonly string[] = Object.freeze([
  "See her within a week",
  "Blood test for creatinine and potassium 1 to 2 weeks after the lisinopril increase",
  "Cholesterol test 4 to 12 weeks after the new statin",
]);

/** The keys the discharge prescribes (the dose change and the new medicine). */
export const PRESCRIBED: readonly MedicineKey[] = Object.freeze(
  DISCHARGE_CHANGES.filter((change) => change.kind !== "stopped").map(
    (change) => change.medicine.key,
  ),
);

export function prescribedMedicine(key: MedicineKey): Medicine {
  const change = DISCHARGE_CHANGES.find((candidate) => candidate.medicine.key === key);
  if (change === undefined) throw new Error(`${key} was not prescribed at discharge`);
  return change.medicine;
}

/**
 * Sign: three changes with their provenance, the two discharge prescriptions, then the discharge
 * summary (the step's last write).
 */
export async function signDischarge(world: World, time = "11:00"): Promise<string[]> {
  const hospital = world.fetchAs("hospital");
  const written: string[] = [];
  for (const change of DISCHARGE_CHANGES) {
    const { statement, provenance } = await writeChange(world, change, {
      author: CLINICIANS.hospitalPrescriber,
      recordedBy: CLINICIANS.hospital,
      time,
      writer: "hospital",
    });
    written.push(statement, provenance);
  }
  for (const key of PRESCRIBED) {
    written.push(
      await putResource(
        hospital,
        buildMedicationRequest({
          authoredOn: at(world, time),
          iri: requestUrl(world, key),
          medicine: prescribedMedicine(key),
          requester: { ...orgRef(world, "hospital"), display: CLINICIANS.hospitalPrescriber },
          subject: rosaRef(world),
        }),
      ),
    );
  }
  written.push(
    await putResource(
      hospital,
      buildDischargeSummary({
        author: CLINICIANS.hospitalPrescriber,
        date: at(world, time),
        iri: summaryUrl(world),
        notes: [
          "Admitted with chest pain. Heart attack ruled out; stress echocardiogram normal. Kidney function fell on day 2 and was back to usual at discharge. Blood pressure high throughout.",
          NOT_CLINICAL,
        ],
        sections: [
          {
            entries: DISCHARGE_CHANGES.map((change) => ({
              display: `${change.medicine.product}: ${change.kind.replace("-", " ")}`,
              iri: statementUrl(world, change.medicine.key),
            })),
            title: "Medicine changes",
          },
          {
            entries: PRESCRIBED.map((key) => ({
              display: prescribedMedicine(key).product,
              iri: requestUrl(world, key),
            })),
            title: "Discharge prescriptions",
          },
          ...FOLLOW_UP.map((title) => ({ entries: [], title })),
        ],
        subject: rosaRef(world),
        title: "Discharge summary",
      }),
    ),
  );
  return written;
}

// --- Step 3: Rosa decides who can see it ---------------------------------------------------------

/** Approve the pharmacy and the practice, and add Alex as carer: M2, M3 and M4. */
export function approveSharing(world: World, time = "14:30"): Promise<MedApproval> {
  return approveMedGrants(world, ["M2", "M3", "M4"], time);
}

// --- Steps 4 and 7: the pharmacy ------------------------------------------------------------------

/** The pharmacy's own records of what it supplied to Rosa, newest first. */
export async function readPharmacyRecords(world: World): Promise<MedicationDispense[]> {
  const pharmacy = world.fetchAs("pharmacy");
  const container = podUrl(world, "pharmacy", PHARMACY_RECORDS);
  if ((await statusOf(pharmacy, container)) === 404) return [];
  const records: MedicationDispense[] = [];
  for (const url of (await membersOf(pharmacy, container)).filter(isDocument)) {
    if (!url.slice(container.length).startsWith("rosa-")) continue;
    records.push(new MedicationDispense(url, await readDataset(pharmacy, url), DataFactory));
  }
  return records.sort((a, b) => b.whenHandedOver.getTime() - a.whenHandedOver.getTime());
}

export type LineStatus = "unchanged" | "changed" | "stopped" | "new";

/** One line of the pharmacist's view: the list now, against the last supply. */
export interface QueueLine {
  readonly key: string;
  readonly status: LineStatus;
  readonly now: MedicineCode;
  readonly dosage: string;
  /** What was last supplied, when it was. */
  readonly lastSupplied?: { product: string; day: Date };
  /** When that supply runs out. */
  readonly refillDue?: Date;
  /** When the pharmacy held a refill back, if it did. */
  readonly heldOn?: Date;
  /** The latest reason on record, who gave it and when. */
  readonly why?: { text: string; author: string; organisation: string; recorded: Date };
}

const DAY_MS = 86_400_000;

const keyOf = (url: string) => url.slice(url.lastIndexOf("/") + 1);

/** Compare the list with the last supply of each medicine (by RxNorm code). */
export function compareWithLastSupply(
  statements: readonly MedicationStatement[],
  supplies: readonly MedicationDispense[],
  provenance: readonly ProvenanceRecord[],
): QueueLine[] {
  return statements.map((statement) => {
    const medicine = statement.medicine;
    const same = supplies.filter((supply) => supply.medicine.rxcui === medicine.rxcui);
    const supplied = same.find((supply) => !supply.isHeld);
    const held = same.find((supply) => supply.isHeld);
    const key = keyOf(statement.value);
    const latest = historyOf(statement, provenance).at(-1);
    const status: LineStatus = !statement.isActive
      ? "stopped"
      : supplied === undefined
        ? "new"
        : supplied.medicine.product !== medicine.product
          ? "changed"
          : "unchanged";
    return {
      dosage: statement.dosage,
      key,
      now: medicine,
      status,
      ...(supplied === undefined
        ? {}
        : {
            lastSupplied: { day: supplied.whenHandedOver, product: supplied.medicine.product },
            ...(isMedicineKey(key)
              ? {
                  refillDue: new Date(
                    supplied.whenHandedOver.getTime() + SUPPLY[key].days * DAY_MS,
                  ),
                }
              : {}),
          }),
      ...(held === undefined ? {} : { heldOn: held.whenHandedOver }),
      ...(latest === undefined
        ? {}
        : {
            why: {
              author: latest.author,
              organisation: latest.onBehalfOf.display,
              recorded: latest.recorded,
              text: latest.why,
            },
          }),
    };
  });
}

export interface QueueView {
  readonly lines: QueueLine[];
  readonly allergies: AllergyIntolerance[];
  /** What the prescriptions it read are for. None when the ward has not signed. */
  readonly prescriptions: readonly MedicineKey[];
}

/** The discharge prescriptions in Rosa's vault, read as `reader`. */
export async function readPrescriptions(
  world: World,
  reader: PodOwner,
): Promise<MedicationRequest[]> {
  const fetcher = world.fetchAs(reader);
  const container = rosaUrl(world, PATHS.requests);
  if ((await statusOf(fetcher, container)) === 404) return [];
  const requests: MedicationRequest[] = [];
  for (const url of (await membersOf(fetcher, container)).filter(isDocument)) {
    requests.push(new MedicationRequest(url, await readDataset(fetcher, url), DataFactory));
  }
  return requests;
}

/**
 * Step 4: the pharmacist opens Rosa. Under M2 it reads the prescriptions, the reasons, the
 * list and the allergies from Rosa's pod, and its own supply records from its own pod.
 */
export async function openQueue(world: World): Promise<QueueView> {
  const requests = await readPrescriptions(world, "pharmacy");
  const provenance = await readProvenance(world, "pharmacy");
  const statements = await readMedicationList(world, "pharmacy");
  const allergies = await readAllergies(world, "pharmacy");
  const supplies = await readPharmacyRecords(world);
  return {
    allergies,
    lines: compareWithLastSupply(statements, supplies, provenance),
    prescriptions: requests.map((request) => keyOf(request.value)).filter(isMedicineKey),
  };
}

/** The refills the check holds back at discharge (step 4): the old statin. */
export const HELD: readonly MedicineKey[] = Object.freeze(["simvastatin"] as const);

/**
 * Dispense the discharge prescriptions, and hold back `held` (the duplicate the pharmacist's check
 * found; `checks.ts`) with what Rosa was told about it. A hold is recorded in both places too, first: a record of each supply in Rosa's pod (where her other
 * clinicians will see it), then the pharmacy's own record of each (which it must keep). The
 * step's last write is the pharmacy's own record of the last item.
 */
export async function dispense(
  world: World,
  held: readonly MedicineKey[] = HELD,
  time = "16:00",
): Promise<string[]> {
  const pharmacy = world.fetchAs("pharmacy");
  const when = at(world, time);
  const written: string[] = [];
  for (const key of held) {
    for (const iri of [
      dispenseUrl(world, key, world.day),
      pharmacyRecordUrl(world, key, world.day),
    ]) {
      written.push(
        await putResource(
          pharmacy,
          buildMedicationDispense({
            iri,
            medicine: { ...medicineOf(key), dosage: HOLD_INSTRUCTION },
            performer: orgRef(world, "pharmacy"),
            subject: rosaRef(world),
            whenHandedOver: when,
          }),
        ),
      );
    }
  }
  const build = (key: MedicineKey, iri: string) =>
    buildMedicationDispense({
      iri,
      medicine: prescribedMedicine(key),
      performer: orgRef(world, "pharmacy"),
      prescriptions: [{ display: "Discharge prescription", iri: requestUrl(world, key) }],
      quantity: SUPPLY[key].quantity,
      subject: rosaRef(world),
      whenHandedOver: when,
    });
  for (const key of PRESCRIBED) {
    written.push(await putResource(pharmacy, build(key, dispenseUrl(world, key, world.day))));
  }
  for (const key of PRESCRIBED) {
    written.push(await putResource(pharmacy, build(key, pharmacyRecordUrl(world, key, world.day))));
  }
  return written;
}

/**
 * Step 7: the pharmacy reads again. Its own records and the reasons first, then the list, so the
 * step completes on the statement the practice changed (the last in name order).
 */
export async function refreshQueue(world: World): Promise<QueueLine[]> {
  const supplies = await readPharmacyRecords(world);
  const provenance = await readProvenance(world, "pharmacy");
  const statements = await readMedicationList(world, "pharmacy");
  return compareWithLastSupply(statements, supplies, provenance);
}

// --- Step 6: the practice -----------------------------------------------------------------------

export interface ConsultationView {
  readonly filed: boolean;
  readonly statements: MedicationStatement[];
  readonly provenance: ProvenanceRecord[];
  readonly allergies: AllergyIntolerance[];
  readonly summary: DischargeSummary;
  /** What the pharmacy supplied, and what it held back. */
  readonly dispenses: MedicationDispense[];
}

/** The encounter closes the visit, after both the decision and the list have been filed. */
export const visitFiled = async (world: World) =>
  (await statusOf(world.fetchAs("clinic"), encounterUrl(world))) === 200;

/**
 * Dr Marsh opens Rosa's record under M3: the summary, the reasons, what the pharmacy supplied and
 * held, the list, the allergies.
 */
export async function openConsultation(world: World): Promise<ConsultationView> {
  const summary = await readSummary(world, "clinic");
  const provenance = await readProvenance(world, "clinic");
  const dispenses = await readDispenses(world, "clinic");
  const statements = await readMedicationList(world, "clinic");
  const allergies = await readAllergies(world, "clinic");
  return { allergies, dispenses, filed: await visitFiled(world), provenance, statements, summary };
}

/**
 * Save: stop the duplicate statin in Rosa's record, with its provenance, then file the visit in
 * the practice's own records: its decision, her list as read back after the change, and the
 * encounter (the last write). The practice keeps these whatever Rosa shares later.
 */
export async function stopDuplicate(world: World, time = "09:40"): Promise<string[]> {
  const clinic = world.fetchAs("clinic");
  const { statement, provenance } = await writeChange(world, PRACTICE_CHANGE, {
    author: CLINICIANS.clinic,
    time,
    writer: "clinic",
  });
  const list = await readMedicationList(world, "clinic");
  const filed = [
    await putResource(
      clinic,
      buildProvenanceRecord({
        activity: "UPDATE",
        author: CLINICIANS.clinic,
        iri: visitDecisionUrl(world),
        onBehalfOf: orgRef(world, "clinic"),
        patient: rosaRef(world),
        recorded: at(world, time),
        target: { display: PRACTICE_CHANGE.medicine.product, iri: statement },
        why: PRACTICE_CHANGE.why,
      }),
    ),
  ];
  for (const item of list) {
    const key = keyOf(item.value);
    if (!isMedicineKey(key)) continue;
    filed.push(
      await putResource(
        clinic,
        buildMedicationStatement({
          adherence: item.adherence,
          dateAsserted: item.dateAsserted,
          iri: `${visitListUrl(world)}${key}`,
          medicine: { ...item.medicine, dosage: item.dosage, key },
          subject: rosaRef(world),
          ...(item.stopReason === undefined ? {} : { stopReason: item.stopReason }),
        }),
      ),
    );
  }
  const encounter = await putResource(
    clinic,
    buildEncounterRecord({
      iri: encounterUrl(world),
      serviceProvider: orgRef(world, "clinic"),
      start: at(world, "09:30"),
      subject: rosaRef(world),
    }),
  );
  return [statement, provenance, ...filed, encounter];
}

/** The visit as the practice filed it, read from its own pod. */
export interface VisitRecord {
  readonly start: Date;
  readonly decision: ProvenanceRecord;
  readonly list: MedicationStatement[];
}

export async function readVisitRecord(world: World): Promise<VisitRecord> {
  const clinic = world.fetchAs("clinic");
  const url = encounterUrl(world);
  const encounter = new EncounterRecord(url, await readDataset(clinic, url), DataFactory);
  const decisionUrl = visitDecisionUrl(world);
  const decision = new ProvenanceRecord(
    decisionUrl,
    await readDataset(clinic, decisionUrl),
    DataFactory,
  );
  const list: MedicationStatement[] = [];
  for (const item of (await membersOf(clinic, visitListUrl(world))).filter(isDocument)) {
    list.push(new MedicationStatement(item, await readDataset(clinic, item), DataFactory));
  }
  return { decision, list, start: encounter.start };
}

// --- Step 8: the carer --------------------------------------------------------------------------

export interface CarerView {
  /** Whose records are shared with Alex, from the notices in his inbox. */
  readonly sharedBy: string[];
  readonly statements: MedicationStatement[];
  readonly allergies: AllergyIntolerance[];
  /** Who changed what, and why. */
  readonly provenance: ProvenanceRecord[];
  readonly dispenses: MedicationDispense[];
}

/**
 * Alex's "Shared with me": the grant notices in his own inbox, then Rosa's allergy, the
 * reasons, what the pharmacy supplied and her list under M4. The step completes on the last statement read.
 */
export async function openSharedWithMe(world: World): Promise<CarerView> {
  const alex = world.fetchAs(CARER);
  const sharedBy: string[] = [];
  for (const url of await membersOf(alex, podUrl(world, CARER, PATHS.inbox))) {
    if (!isGrantNotice(url)) continue;
    const notice = await readGrantNotice(world, CARER, url);
    sharedBy.push(notice.assignerIri);
  }
  if (sharedBy.length === 0)
    return { allergies: [], dispenses: [], provenance: [], sharedBy, statements: [] };
  const allergies = await readAllergies(world, CARER);
  const provenance = await readProvenance(world, CARER);
  const dispenses = await readDispenses(world, CARER);
  return {
    allergies,
    dispenses,
    provenance,
    sharedBy: [...new Set(sharedBy)],
    statements: await readMedicationList(world, CARER),
  };
}

// --- Step 9: changing pharmacy ------------------------------------------------------------------

/**
 * Rosa withdraws Corner Dispensary's access (M2). Its back office learns from the notice in its
 * inbox and reads again; the pod refuses that read (see `agents.ts`).
 */
export function changePharmacy(
  world: World,
  time = "10:15",
): Promise<{ acls: string[]; notice: string }> {
  return withdrawMedGrant(world, "M2", time);
}

/**
 * What the pharmacy's next read of the live list gets: the pod's status for Rosa's medicines.
 * After the withdrawal it is 403; the pharmacy's own records in its own pod still read.
 */
export async function pharmacyReadsList(world: World): Promise<number> {
  return statusOf(world.fetchAs("pharmacy"), rosaUrl(world, PATHS.medications));
}

export { PodRequestError };
