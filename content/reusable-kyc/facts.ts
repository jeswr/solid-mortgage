// AUTHORED-BY Claude Opus 5.5
/**
 * The reusable-KYC scenario's fixed facts (flows.md section 8). Alex, a customer of Alder Bank
 * since 2019 and now living at 14 Larch Lane, applies for a card from Pennant. Everything here is
 * fictional: the people, the organisations, the scheme and its agreement reference.
 */
import { BORROWER, PROPERTY } from "../mortgage/facts.js";

/** The tour's demo id (`?tour=reusable-kyc`, `PodEvent.tour.demo`). */
export const DEMO = "reusable-kyc";

/**
 * Simulated days on the shared demo calendar, after the mortgage story. Both are the calendar's
 * `OFFICE_DAYS`, so they never fall on a federal holiday: Alex visits a branch the day after.
 */
export const DAY = Object.freeze({
  /** Alex asks Alder Bank for the attestation and applies to Pennant. */
  apply: 71,
  /** Alex reports the identity document lost; the bank withdraws and re-issues. */
  lost: 72,
});

/** Who the attestation is about: the mortgage demo's borrower, at the house Alex bought. */
export const SUBJECT = Object.freeze({
  address: PROPERTY.address,
  birthDate: BORROWER.birthDate,
  name: BORROWER.name,
});

/** The day Alex opened the account at Alder Bank, when the bank inspected a photo ID. */
export const ACCOUNT_OPENED = "2019-03-14";

/** How long an attestation is valid for (a fictional scheme rule). */
export const ATTESTATION_VALID_DAYS = 90;

/** The one-time grant: one read, within an hour of approval. */
export const GRANT_CODE = "Y1";
export const GRANT_WINDOW_MINUTES = 60;
/** What Pennant wants the read for, as the consent screen and the agreement's Lens entry say it. */
export const PURPOSE_TEXT = "Check my identity for a card application";

/**
 * The fictional reliance scheme whose trusted-issuer list stands for the reliance agreement
 * between institutions (31 CFR 1020.220(a)(6) lets a bank rely on another financial
 * institution's identity checks only under conditions, including a contract between them).
 */
export const SCHEME = Object.freeze({
  agreement: "KRS-RA-0042",
  /** The demo day Alder Bank's entry took effect (calendar days, so the dates are always real). */
  bankListedDay: 1,
  /** The demo day this edition of the list was published, and how long it is in force. */
  listPublishedDay: 60,
  listValidDays: 365,
  name: "Keelstone Reliance Scheme",
});

/**
 * Pennant's side of the reliance on Alder Bank. 31 CFR 1020.220(a)(6) lets a bank rely on another
 * financial institution's identity checks when that is reasonable, the other institution is under
 * the anti-money-laundering program rule and a federal functional regulator, and it has contracted
 * to certify every year that it runs its program and will perform the specified checks. The
 * certificate is fictional, dated on the demo calendar.
 */
export const RELIANCE = Object.freeze({
  certifiedDay: 40,
  /** (a)(3)(ii): identifying information, after the account closes or a card goes dormant. */
  keepYears: 5,
  rule: "31 CFR 1020.220(a)(6)",
  ruleUrl:
    "https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1020/subpart-B/section-1020.220",
});

/** Pennant's reviewer, for the internal view of the file (fictional). */
export const REVIEWER = Object.freeze({
  name: "Nadia Osei",
  role: "customer identification, Pennant Card",
});

/** The made-up names Pennant's simulated sanctions screening compares an applicant with. */
export const SCREENING_LIST: readonly string[] = Object.freeze([
  "Viktor Halloran-Dace",
  "Osric Penhallow Trading",
  "Imelda Strand-Kovary",
  "Northmere Shell Holdings",
]);

export interface Screening {
  readonly compared: number;
  readonly matches: readonly string[];
}

/** Compare a name with the simulated list: a match is any entry sharing two of its words. */
export function screenName(name: string, list: readonly string[] = SCREENING_LIST): Screening {
  const words = (text: string) =>
    new Set(
      text
        .toLowerCase()
        .split(/[^a-z]+/)
        .filter(Boolean),
    );
  const own = words(name);
  return {
    compared: list.length,
    matches: list.filter((entry) => [...words(entry)].filter((word) => own.has(word)).length >= 2),
  };
}
