// AUTHORED-BY Claude Opus 5.5
/**
 * The motor claim's fixed facts (flows.md section 7). Alex's car is backed into in a parking lot
 * some weeks after the move. Every person, organisation, vehicle and number here is fictional:
 * the vehicle identification number contains the letter O, which no real one uses, and the
 * telephone number is in the 555-0100 to 555-0199 range kept for fiction.
 */
import { DAY as MORTGAGE_DAY } from "../mortgage/facts.js";

/** The tour's demo id (`?tour=motor-claim`, `PodEvent.tour.demo`). */
export const DEMO = "motor-claim";

/** Simulated days on the shared calendar: six weeks after closing, then the repair week. */
export const DAY = Object.freeze({
  /** The bump, the claim file and the report to the insurer. */
  incident: MORTGAGE_DAY.closing + 42,
  /** The claims desk and the repairer's grant. */
  desk: MORTGAGE_DAY.closing + 43,
  /** The job card, the estimate and its approval. */
  estimate: MORTGAGE_DAY.closing + 44,
  /** The repair is finished; the repairer's grant ends; its next read is refused. */
  complete: MORTGAGE_DAY.closing + 49,
  /** Alex ends Wrenfield's access to the claim. Its recovery from the other insurer is still open. */
  close: MORTGAGE_DAY.closing + 50,
});

/** The name of the claim's folder and records (paths only; nobody says it aloud). */
export const CLAIM_FOLDER = "CLM-1";
/** Wrenfield's number for the claim, given when it is reported. */
export const CLAIM_NUMBER = "WM-C-204417";
/** Anvil's number for the job. */
export const REPAIR_ORDER = "RO-5127";

/** Who works the claim at Wrenfield. The trust banner names this person on the claims desk. */
export const HANDLER = Object.freeze({ name: "Nadia Ferris", role: "claims handler" });

/** Paths in Alex's pod. A trailing slash is a container. */
export const PATHS = Object.freeze({
  claim: `claims/${CLAIM_FOLDER}/`,
  incident: `claims/${CLAIM_FOLDER}/incident`,
  otherParty: `claims/${CLAIM_FOLDER}/other-party`,
  photos: `claims/${CLAIM_FOLDER}/photos/`,
  damageReport: `claims/${CLAIM_FOLDER}/damage-report`,
  estimate: `claims/${CLAIM_FOLDER}/estimate`,
  invoice: `claims/${CLAIM_FOLDER}/invoice`,
  /** Wrenfield's settlement letter to Alex. */
  settlement: `claims/${CLAIM_FOLDER}/settlement`,
  licence: "identity/driver-licence",
  policy: "insurance/motor-policy",
});

/** The photos Alex took, as drawings (`photos.ts`), and what each shows. */
export const PHOTOS = Object.freeze([
  {
    caption: "Rear of the car: bumper split and pushed in at the left corner",
    file: "rear-bumper.svg",
    taken: "8:46 AM",
  },
  {
    caption: "Close-up: left tail light broken, dent beside it",
    file: "tail-light.svg",
    taken: "8:47 AM",
  },
] as const);

/** Paths in the organisations' own pods. */
export const ORG_PATHS = Object.freeze({
  /** Wrenfield's claim record. */
  insurerCase: `claims/${CLAIM_FOLDER}`,
  /** Wrenfield's records of the two credentials it checked at source. */
  insurerLicenceCheck: `claims/${CLAIM_FOLDER}-checks/driver-licence`,
  insurerPolicyCheck: `claims/${CLAIM_FOLDER}-checks/motor-policy`,
  /** Wrenfield's own claim file: the documents it must keep to show how it handled the claim. */
  insurerFile: `claims/${CLAIM_FOLDER}-file/`,
  /** Wrenfield's record that it issued the auto policy credential. */
  policyIssuance: "issued/motor-policy",
  /** Anvil's job record. */
  repairerJob: `jobs/${CLAIM_FOLDER}`,
  /** Anvil's own copies of the estimate and the invoice it wrote. */
  repairerFile: `jobs/${CLAIM_FOLDER}-file/`,
});

/** Alex's car. */
export const CAR = Object.freeze({
  color: "Blue",
  name: "Larkspur Tern",
  vin: "DEMOVIN0000000001",
});

/** The auto policy Wrenfield Mutual insures the car under. */
export const MOTOR_POLICY = Object.freeze({
  coverages: ["Collision", "Comprehensive", "Liability"],
  deductibleUsd: 500,
  policyNumber: "WM-AU-771204",
  /** Days of the shared calendar the policy year runs over. */
  startDay: 1,
  termDays: 365,
});

/** What happened, in Alex's words. */
export const INCIDENT = Object.freeze({
  description:
    "Parked and empty. Another car backed out of the space opposite into the rear left corner. The other driver stopped and we exchanged details.",
  location: "Grafton Street parking lot, Marlow",
  /** When it happened, on {@link DAY.incident}. */
  time: "08:40",
});

/** The other driver, as Alex took the details down. */
export const OTHER_PARTY = Object.freeze({
  insurerName: "Pellmore Insurance",
  name: "Lee Navarro",
  policyNumber: "PM-AU-30117",
  telephone: "(614) 555-0187",
  vehicle: Object.freeze({ name: "Calder Vane", plate: "DEMO 417" }),
});

/** The damage Wrenfield's handler records from the photos. */
export const DAMAGE = Object.freeze([
  "Left rear quarter panel: small dent beside the light, repair",
  "Left tail light: lens and housing broken, replace",
  "Rear bumper cover: split at the left corner, replace",
]);

/** What Wrenfield sets aside when it opens the damage claim, before it has an estimate. */
export const FIRST_RESERVE_USD = 2000;

/**
 * Anvil's work sheet. The estimate's lines are worked out from it (`estimate.ts`), so the hours,
 * the rates and the totals cannot disagree. Every figure is illustrative.
 */
export const ESTIMATE = Object.freeze({
  estimateNumber: "ANV-2041",
  invoiceNumber: "ANV-INV-2041",
  operations: Object.freeze([
    {
      bodyHours: 1.8,
      item: "Rear bumper cover",
      op: "Replace",
      partUsd: 486,
      refinishHours: 2.6,
      short: "bumper",
    },
    {
      bodyHours: 0.4,
      item: "Left tail light assembly",
      op: "Replace",
      partUsd: 214.5,
      short: "tail light",
    },
    {
      bodyHours: 3,
      item: "Left rear quarter panel, dent",
      op: "Repair",
      refinishHours: 2.3,
      short: "quarter panel",
    },
    {
      bodyHours: 0.4,
      item: "Parking sensors and rear trim",
      op: "Remove and reinstall",
      partUsd: 18.4,
      short: "reinstall sensors",
    },
    { item: "Diagnostic scan, before and after", mechanicalHours: 0.5, op: "Scan", short: "scan" },
  ] as const satisfies readonly Operation[]),
  rates: Object.freeze({ body: 64, materials: 42, mechanical: 110, refinish: 64 }),
  /** What kind of parts the estimate prices, which an estimate should say. */
  partsNote: "Parts are new originals from the car's maker (OEM). No aftermarket or used parts.",
  /** Sales tax on parts and paint materials. */
  taxRate: 0.07,
});

export interface Operation {
  readonly op: string;
  readonly item: string;
  /** The item's name in the breakdown of a labour line. */
  readonly short: string;
  readonly partUsd?: number;
  readonly bodyHours?: number;
  readonly refinishHours?: number;
  readonly mechanicalHours?: number;
}

/** The hourly rates Wrenfield and Anvil agreed for network repairs: an estimate may not exceed them. */
export const AGREED_RATES: Readonly<Record<string, number>> = Object.freeze({
  Body: 64,
  Mechanical: 110,
  "Paint materials": 42,
  Refinish: 64,
});

/**
 * What the workshop logs between the approval and the invoice: [day after the approval, time,
 * code, text]. The approval is on a Friday, so the car comes in on the Monday.
 */
export const WORKSHOP_LOG = Object.freeze([
  [3, "08:30", "car-in", "Car dropped off. Alex signed the repair order."],
  [3, "10:15", "stripped", "Bumper off. No further damage behind it, so no supplement."],
  [3, "15:20", "body", "Quarter panel dent repaired, new light fitted."],
  [4, "16:40", "paint", "Bumper and quarter panel painted, colour matched."],
  [5, "14:10", "checked", "Sensors reinstalled, second scan clear, final check passed."],
] as const);
