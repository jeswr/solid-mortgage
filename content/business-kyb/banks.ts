// AUTHORED-BY Claude Opus 5.5
/**
 * What the two banks do with Northwind's credentials (flows.md section 3, steps 6, 8, 10 and
 * 11). Every read goes to Northwind's pod under the bank's grant; every credential is checked at
 * source: the signature against the key in Halyard's own WebID profile, the shape, the validity
 * window on the demo calendar, and Halyard's status list.
 *
 * - Alder Bank's due diligence writes a CDD decision record in Alder's own pod: the credentials
 *   checked, the owners at or above 25 percent, the control person. Passing these checks does not
 *   open the account: the bank must still verify each named person's own identity, which this demo
 *   does not show, so the record says "pending". The bank keeps it (31 CFR 1010.230(i)).
 *   It screens the names and rates the risk itself (`screening.ts`, simulated) and keeps the result.
 * - Brackenridge keeps the signed ownership record its deal sheet was built on, so it can show what
 *   a re-issue changed, and what it relied on after Northwind withdraws K2.
 * - Both banks' back offices re-read the ownership credential when the register re-issues it
 *   (step 10). It names a new 25 percent owner, and each bank notes what it must do about her.
 *   Brackenridge's read after the withdrawal is refused (step 11).
 */

import { parseRdf } from "@jeswr/fetch-rdf";
import {
  BeneficialOwnershipCredential,
  buildCddDecisionRecord,
  buildCredentialPointer,
  buildDeliveredDocument,
  CddDecisionRecord,
  CredentialPointer,
  DeliveredDocument,
  type MortgageResourceKind,
  OfficerAuthorisationCredential,
  OrganisationalIdentityCredential,
  RESOURCE_TARGET_CLASSES,
} from "@mortgage/data-model";
import type { OrgSlug } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { locked } from "../mortgage/grant-lock.js";
import { checkAtSource, digestOf, type SourceCheck } from "../mortgage/issuers.js";
import { refusalOf } from "../mortgage/reads.js";
import {
  at,
  dateOf,
  podUrl,
  put,
  putResource,
  readDataset,
  readText,
  remove,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { CONTROL_PERSON, DAY, ENTITY, HOLDER, percent, THRESHOLD_BPS } from "./facts.js";
import { KYB_GRANTS, type KybBank } from "./grants.js";
import { credentialUrl, type RegisterCredential } from "./register.js";
import {
  type RiskRating,
  rateRisk,
  SCREENING_LIST,
  type Screened,
  screenParties,
} from "./screening.js";

const KIND: Readonly<Record<RegisterCredential, MortgageResourceKind>> = {
  "beneficial-ownership": "beneficial-ownership-credential",
  "officer-authorisation": "officer-authorisation-credential",
  "org-identity": "organisational-identity-credential",
};

export const CDD_PATH = "kyb/cdd/northwind";

/** Alder's screening result and risk rating, and its review of a change of ownership. */
export const RATING_PATH = "kyb/rating/northwind";
export const REVIEW_PATH = "kyb/reviews/northwind-ownership";

/** The day a grant approved on `day` ends. */
const accessEnds = (world: World, bank: KybBank, day: number) =>
  dateOf(world, day + KYB_GRANTS[bank === "bank" ? "K1" : "K2"].validDays);

const longDate = (date: Date) =>
  date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

/** The date the issuer signed a checked credential, if it verified. */
export function signedOn(check: Pick<SourceCheck, "result">): Date | undefined {
  const from = check.result.credential?.validFrom;
  return from === undefined ? undefined : new Date(from);
}

export function cddUrl(world: Pick<World, "podOrigin">): string {
  return podUrl(world, "bank", CDD_PATH);
}

export interface CheckedCredential {
  readonly name: RegisterCredential;
  readonly url: string;
  readonly verified: boolean;
  readonly errors: readonly string[];
  readonly check: SourceCheck;
}

/** Read one credential as `bank` and check it at source. A refused read throws. */
export async function checkCredential(
  world: World,
  bank: KybBank,
  name: RegisterCredential,
  time = "10:00",
): Promise<CheckedCredential> {
  const url = credentialUrl(world, name);
  const check = await checkAtSource(world, bank, url, KIND[name], ["registry"], time);
  return {
    check,
    errors: check.result.errors.map((error) => `${error.code}: ${error.message}`),
    name,
    url,
    verified: check.result.verified,
  };
}

async function parse(check: SourceCheck) {
  return parseRdf(check.body, "text/turtle", { baseIRI: check.url });
}

export interface OwnershipView {
  readonly owners: readonly { name: string; bps: number }[];
  readonly beneficialOwners: readonly string[];
}

export async function ownershipOf(check: SourceCheck): Promise<OwnershipView> {
  const credential = new BeneficialOwnershipCredential(check.url, await parse(check), DataFactory);
  const owners = credential.credentialSubject.ownerships.map((ownership) => ({
    bps: ownership.bps,
    name: ownership.owner.personName,
  }));
  return {
    beneficialOwners: owners.filter((owner) => owner.bps >= THRESHOLD_BPS).map((o) => o.name),
    owners,
  };
}

export interface DueDiligence {
  readonly checks: readonly CheckedCredential[];
  /** "pending-review" both while identities are still to be verified and when a name matched. */
  readonly decision: "declined" | "pending-review";
  /** What the register says, as read from the credentials. */
  readonly legalName: string;
  readonly address: string;
  readonly officers: readonly { name: string; jobTitle: string }[];
  readonly owners: readonly { name: string; bps: number }[];
  /** The bank's own (simulated) screening and rating. */
  readonly screened: readonly Screened[];
  readonly rating: RiskRating;
  readonly beneficialOwners: readonly string[];
  readonly controlPerson: string;
  readonly lei: string;
  /** The bank's own record. */
  readonly record: string;
}

/**
 * Step 6: Alder Bank reads the three credentials under K1, checks each at source, identifies the
 * owners at or above 25 percent and the control person, and records its decision in its own pod.
 */
export async function runDueDiligence(world: World, time = "10:30"): Promise<DueDiligence> {
  const checks: CheckedCredential[] = [];
  for (const name of ["org-identity", "officer-authorisation", "beneficial-ownership"] as const) {
    checks.push(await checkCredential(world, "bank", name, time));
  }
  const byName = (name: RegisterCredential) => {
    const found = checks.find((check) => check.name === name);
    if (found === undefined) throw new Error(`${name} was not checked`);
    return found.check;
  };
  const identity = new OrganisationalIdentityCredential(
    byName("org-identity").url,
    await parse(byName("org-identity")),
    DataFactory,
  ).credentialSubject;
  const officers = new OfficerAuthorisationCredential(
    byName("officer-authorisation").url,
    await parse(byName("officer-authorisation")),
    DataFactory,
  ).credentialSubject.officers.map((officer) => ({
    jobTitle: officer.jobTitle,
    name: officer.personName,
  }));
  const { beneficialOwners, owners } = await ownershipOf(byName("beneficial-ownership"));
  const allVerified = checks.every((check) => check.verified);
  const controlPerson =
    officers.find((officer) => officer.name === CONTROL_PERSON)?.name ?? officers[0]?.name ?? "";
  // The people the bank must identify, and no one else: smaller owners are neither kept nor screened.
  const people = [...new Set([...beneficialOwners, controlPerson])].filter((name) => name !== "");
  const screened = screenParties([
    { kind: "company", lei: identity.lei.text, name: identity.legalName },
    ...people.map((name) => ({ kind: "person", name }) as const),
  ]);
  const address = identity.address;
  const region = `${address.addressLocality}, ${address.addressRegion}, United States`;
  const rating = rateRisk({
    business: ENTITY.business,
    on: dateOf(world, world.day),
    owners,
    region,
    screened,
  });
  const decision =
    !allVerified || !identity.lei.illustrative || controlPerson === ""
      ? "declined"
      : "pending-review";
  const matched = screened.some((party) => party.outcome === "match");
  const record = await putResource(
    world.fetchAs("bank"),
    buildCddDecisionRecord({
      bank: webid(world, "bank"),
      beneficialOwners,
      checkDate: dateOf(world, world.day),
      checkedCredentials: checks.map((check) => check.url),
      controlPerson: controlPerson || "Not identified",
      customer: webid(world, HOLDER),
      decision,
      iri: cddUrl(world),
      name: `Customer due diligence: ${ENTITY.legalName}`,
    }),
  );
  const similar = screened.filter((party) => party.outcome === "cleared").length;
  await putResource(
    world.fetchAs("bank"),
    buildDeliveredDocument({
      about: record,
      creator: webid(world, "bank"),
      description: `${screened.length} names screened against a list of ${SCREENING_LIST.length}: ${matched ? "a match is open" : similar > 0 ? `no match, ${similar} similar name cleared` : "no match"}. Next review ${longDate(rating.nextReview)}, or sooner if the register changes the ownership record. Our access runs to ${longDate(accessEnds(world, "bank", world.day))} unless Northwind ends it sooner, and we ask to renew it each year.`,
      iri: podUrl(world, "bank", RATING_PATH),
      issued: at(world, time),
      name: `${rating.rating[0]?.toUpperCase()}${rating.rating.slice(1)} risk`,
    }),
  );
  world.note({
    kind: "verified",
    org: "bank",
    refs: [record],
    text:
      decision === "declined"
        ? "Due diligence did not pass; the account was not opened."
        : matched
          ? "A name matched the screening list; an analyst must look before the account can open."
          : `Company and ownership checks passed. Owners at 25% or more: ${beneficialOwners.join(" and ")}. Control person: ${controlPerson}. The account opens once their own identities are verified and Northwind certifies the ownership details. Neither step is shown here.`,
  });
  return {
    address: `${address.streetAddress}, ${address.addressLocality}, ${address.addressRegion} ${address.postalCode}`,
    beneficialOwners,
    checks,
    controlPerson,
    decision,
    legalName: identity.legalName,
    lei: identity.lei.text,
    officers,
    owners,
    rating,
    record,
    screened,
  };
}

/** Alder's own record of its decision (it keeps it whatever Northwind later withdraws). */
export async function readCddRecord(world: World): Promise<CddDecisionRecord | undefined> {
  const fetcher = world.fetchAs("bank");
  const url = cddUrl(world);
  if ((await statusOf(fetcher, url)) !== 200) return undefined;
  return new CddDecisionRecord(url, await readDataset(fetcher, url), DataFactory);
}

async function readNote(
  world: World,
  owner: KybBank,
  path: string,
): Promise<{ name: string; description: string; issued: Date } | undefined> {
  const fetcher = world.fetchAs(owner);
  const url = podUrl(world, owner, path);
  if ((await statusOf(fetcher, url)) !== 200) return undefined;
  const document = new DeliveredDocument(url, await readDataset(fetcher, url), DataFactory);
  return { description: document.description, issued: document.issued, name: document.name };
}

/** Alder's kept rating, and its review of the ownership change, if it has made them. */
export const readRating = (world: World) => readNote(world, "bank", RATING_PATH);
export const readReview = (world: World) => readNote(world, "bank", REVIEW_PATH);

export interface Reread {
  readonly bank: KybBank;
  /** 200 with a check, or the status the pod refused with. */
  readonly status: number;
  readonly ownership?: OwnershipView;
  readonly verified?: boolean;
}

/**
 * A bank's back office reads the ownership credential again under its grant and checks it. A
 * refusal (the grant withdrawn) is returned, not thrown: that is the answer.
 */
export async function rereadOwnership(
  world: World,
  bank: KybBank,
  time = "11:00",
): Promise<Reread> {
  try {
    const checked = await checkCredential(world, bank, "beneficial-ownership", time);
    return {
      bank,
      ownership: await ownershipOf(checked.check),
      status: 200,
      verified: checked.verified,
    };
  } catch (error) {
    const refusal = refusalOf(error);
    if (refusal?.method === "GET" && refusal.url === credentialUrl(world, "beneficial-ownership")) {
      return { bank, status: refusal.status };
    }
    throw error;
  }
}

/**
 * Alder's review of a re-issued ownership record: read it under K1, compare who must be identified
 * with Alder's own due diligence record, and note the outcome in Alder's file. A refusal is
 * returned and nothing is noted.
 */
export async function reviewOwnership(world: World, time = "10:20"): Promise<Reread> {
  const reread = await rereadOwnership(world, "bank", time);
  const cdd = await readCddRecord(world);
  if (reread.ownership === undefined || cdd === undefined) return reread;
  const known = new Set(cdd.beneficialOwners);
  const added = reread.ownership.owners.filter(
    (owner) => owner.bps >= THRESHOLD_BPS && !known.has(owner.name),
  );
  const matches = screenParties(
    added.map((owner) => ({ kind: "person", name: owner.name }) as const),
  ).filter((party) => party.outcome === "match");
  const outcome =
    reread.verified !== true
      ? "The new record did not verify: referred to an analyst."
      : added.length === 0
        ? `Owners at 25% or more are still ${reread.ownership.beneficialOwners.join(" and ")}. No one new to identify. Risk rating unchanged.`
        : `New owner at 25% or more: ${added.map((owner) => `${owner.name}, now ${percent(owner.bps)}`).join(" and ")}. Name screened: ${matches.length === 0 ? "no match" : "a match is open"}. Northwind must certify the new details. We must verify ${added.length === 1 ? "this person's" : "each person's"} identity and confirm the risk rating.`;
  await putResource(
    world.fetchAs("bank"),
    buildDeliveredDocument({
      about: cddUrl(world),
      creator: webid(world, "bank"),
      description: outcome,
      iri: podUrl(world, "bank", REVIEW_PATH),
      issued: at(world, time),
      name: "Change of ownership reviewed",
    }),
  );
  return reread;
}

/** Step 8: Brackenridge's deal sheet: the three credentials under K2, checked at source. */
export async function readDealSheet(world: World, time = "14:10") {
  const identity = await checkCredential(world, "business-lender", "org-identity", time);
  const officers = await checkCredential(world, "business-lender", "officer-authorisation", time);
  const ownership = await checkCredential(world, "business-lender", "beneficial-ownership", time);
  const signatories = new OfficerAuthorisationCredential(
    officers.url,
    await parse(officers.check),
    DataFactory,
  ).credentialSubject.officers;
  const subject = new OrganisationalIdentityCredential(
    identity.url,
    await parse(identity.check),
    DataFactory,
  ).credentialSubject;
  return {
    identity,
    legalName: subject.legalName,
    lei: subject.lei.text,
    officers: signatories.map((officer) => ({
      jobTitle: officer.jobTitle,
      name: officer.personName,
    })),
    ownership: await ownershipOf(ownership.check),
    ownershipCheck: ownership,
    signed: signedOn(ownership.check),
    verified: identity.verified && officers.verified && ownership.verified,
  };
}

export type DealSheet = Awaited<ReturnType<typeof readDealSheet>>;

export const DEAL_PATH = "kyb/deals/northwind-ownership";

/** Brackenridge's own review of a change of ownership, and its note that its access ended. */
export const LENDER_REVIEW_PATH = "kyb/reviews/northwind-ownership";
export const ENDED_PATH = "kyb/deals/northwind-access-ended";

type Note = NonNullable<Awaited<ReturnType<typeof readNote>>>;

/** Brackenridge's pointer to the ownership credential its deal sheet was built on. */
export function dealUrl(world: Pick<World, "podOrigin">): string {
  return podUrl(world, "business-lender", DEAL_PATH);
}

/** The signed ownership records Brackenridge keeps: the one it relies on, and the one before. */
const HELD_PATH = "kyb/deals/northwind-ownership-held";
const PREVIOUS_PATH = "kyb/deals/northwind-ownership-previous";

/** A record Brackenridge kept, read back from its own pod. */
async function readKept(world: World, path: string): Promise<KeptOwnership | undefined> {
  const lender = world.fetchAs("business-lender");
  const kept = podUrl(world, "business-lender", path);
  if ((await statusOf(lender, kept)) !== 200) return undefined;
  const url = credentialUrl(world, "beneficial-ownership");
  const credential = new BeneficialOwnershipCredential(
    url,
    await parseRdf(await readText(lender, kept), "text/turtle", { baseIRI: url }),
    DataFactory,
  );
  const owners = credential.credentialSubject.ownerships.map((ownership) => ({
    bps: ownership.bps,
    name: ownership.owner.personName,
  }));
  return { owners, signed: credential.validFrom };
}

export interface KeptOwnership {
  readonly owners: readonly { name: string; bps: number }[];
  readonly signed: Date | undefined;
}

/** Does the deal sheet rest on the signed record on file? A page closed while filing leaves a gap. */
export async function dealIsFiled(world: World): Promise<boolean> {
  const lender = world.fetchAs("business-lender");
  const held = podUrl(world, "business-lender", HELD_PATH);
  const url = dealUrl(world);
  if ((await statusOf(lender, url)) !== 200 || (await statusOf(lender, held)) !== 200) return false;
  const deal = new CredentialPointer(url, await readDataset(lender, url), DataFactory);
  return deal.sha256 === digestOf(await readText(lender, held));
}

/** Brackenridge's note that its access ended, if it was ever refused. */
export const readEnded = (world: World) => readNote(world, "business-lender", ENDED_PATH);

/**
 * Record which ownership credential (by digest) the deal sheet rests on, in Brackenridge's pod,
 * with the signed record itself; the one it replaces is kept beside it.
 */
export async function recordDealSource(
  world: World,
  check: SourceCheck,
  time = "14:15",
): Promise<string> {
  const lender = world.fetchAs("business-lender");
  const held = podUrl(world, "business-lender", HELD_PATH);
  const relied = (await statusOf(lender, held)) === 200 ? await readText(lender, held) : undefined;
  // The same record read again (access given anew) replaces nothing.
  if (relied !== check.body) {
    if (relied !== undefined) {
      const previous = podUrl(world, "business-lender", PREVIOUS_PATH);
      await put(lender, previous, relied, "text/turtle");
    }
    await put(lender, held, check.body, "text/turtle");
  }
  await clearEnded(world);
  return putResource(
    lender,
    buildCredentialPointer({
      asOf: at(world, time),
      credentialType: RESOURCE_TARGET_CLASSES["beneficial-ownership-credential"],
      iri: dealUrl(world),
      issuer: webid(world, "registry"),
      sha256: digestOf(check.body),
      url: check.url,
    }),
  );
}

/**
 * Brackenridge's review of a re-issue: who is new at 25 percent, and what that stops. The line has
 * not opened, so a new owner must be identified first (31 CFR 1010.230(b)).
 */
async function reviewAtLender(world: World, sheet: DealSheet, time: string): Promise<void> {
  // Never the new record against itself: once it is on file, the one it replaced is the one before.
  const lender = world.fetchAs("business-lender");
  const held = podUrl(world, "business-lender", HELD_PATH);
  const filed =
    (await statusOf(lender, held)) === 200 &&
    (await readText(lender, held)) === sheet.ownershipCheck.check.body;
  const before = await readKept(world, filed ? PREVIOUS_PATH : HELD_PATH);
  if (before === undefined) return;
  const known = new Set(
    before.owners.filter((owner) => owner.bps >= THRESHOLD_BPS).map((owner) => owner.name),
  );
  const added = sheet.ownership.owners.filter(
    (owner) => owner.bps >= THRESHOLD_BPS && !known.has(owner.name),
  );
  await putResource(
    world.fetchAs("business-lender"),
    buildDeliveredDocument({
      about: dealUrl(world),
      creator: webid(world, "business-lender"),
      description:
        added.length === 0
          ? "No one new at 25% or more. The offer stands."
          : `${added.map((owner) => `${owner.name} now holds ${percent(owner.bps)}`).join(" and ")}. Northwind must certify the new details. We must identify and verify ${added.length === 1 ? "this new owner" : "these new owners"}. The offer is on hold until then.`,
      iri: podUrl(world, "business-lender", LENDER_REVIEW_PATH),
      issued: at(world, time),
      name: added.length === 0 ? "Change of ownership reviewed" : "New owner to identify",
    }),
  );
}

/** Which ownership records Brackenridge has on file, for a page that only asks what was done. */
export async function readDealFile(
  world: World,
): Promise<{ held?: KeptOwnership; before?: KeptOwnership }> {
  const held = await readKept(world, HELD_PATH);
  const before = await readKept(world, PREVIOUS_PATH);
  return { ...(held === undefined ? {} : { held }), ...(before === undefined ? {} : { before }) };
}

/** What Brackenridge still holds once Northwind's vault refuses it. */
export interface KeptDeal {
  readonly held: KeptOwnership;
  readonly before?: KeptOwnership;
  /** Its note of the first refused read: when the access ended. */
  readonly ended: Note;
  /** The access had simply run out, and was not withdrawn. */
  readonly expired: boolean;
}

/**
 * Brackenridge's deal file after a refused read: the signed ownership record it relied on, and
 * the date its access ended, noted the first time it is refused. `undefined` when it never read
 * anything.
 */
export async function keptDeal(world: World, time = "16:05"): Promise<KeptDeal | undefined> {
  const held = await readKept(world, HELD_PATH);
  if (held === undefined) return undefined;
  const ends = accessEnds(world, "business-lender", DAY.credit);
  const expired = dateOf(world, world.day).getTime() >= ends.getTime();
  let ended = await readEnded(world);
  if (ended === undefined) {
    await putResource(
      world.fetchAs("business-lender"),
      buildDeliveredDocument({
        about: dealUrl(world),
        creator: webid(world, "business-lender"),
        description:
          "Northwind's vault refused our read. We keep the signed ownership details we relied on and can no longer refresh them.",
        iri: podUrl(world, "business-lender", ENDED_PATH),
        issued: expired ? ends : at(world, time),
        name: expired ? "Access ended" : "Access withdrawn",
      }),
    );
    ended = await readEnded(world);
  }
  if (ended === undefined) return undefined;
  const before = await readKept(world, PREVIOUS_PATH);
  return {
    ended,
    expired: ended.name === "Access ended",
    held,
    ...(before === undefined ? {} : { before }),
  };
}

/** Brackenridge has read the records, so a note that its access ended is out of date. */
async function clearEnded(world: World): Promise<void> {
  const lender = world.fetchAs("business-lender");
  const url = podUrl(world, "business-lender", ENDED_PATH);
  if ((await statusOf(lender, url)) === 200) await remove(lender, url);
}

export interface DealDesk {
  readonly sheet: DealSheet;
  /** The register re-issued the ownership credential since the deal sheet was built. */
  readonly changed: boolean;
  /** The signed ownership record the deal sheet was first built on, once it has been replaced. */
  readonly before?: KeptOwnership;
  /** Brackenridge's own review of the change. */
  readonly review?: Note;
  /** Alder Bank's note of its own review of the same change (from Alder's pod). */
  readonly alderReview?: Note;
  /** Alder Bank's monitoring read of the same re-issue, under K1 (only when it changed). */
  readonly alder?: Reread;
}

/**
 * Brackenridge's deal page (step 10). Its desk reads the deal sheet under K2 (a refusal throws:
 * no K2, no deal sheet). When the ownership credential is not the one the deal sheet was built
 * on, the register has re-issued it: Brackenridge records the new one, and Alder Bank's
 * monitoring reads it too under K1 (its back office, shown as such in the Lens).
 *
 * One reading at a time, and not during a grant change: the page reads again whenever Northwind's
 * vault changes, and two readings at once compared the new record with itself.
 */
export const dealDesk = locked(async function dealDesk(
  world: World,
  time: string = "10:20",
): Promise<DealDesk> {
  const sheet = await readDealSheet(world, time);
  const lender = world.fetchAs("business-lender");
  const url = dealUrl(world);
  const seen =
    (await statusOf(lender, url)) === 200
      ? new CredentialPointer(url, await readDataset(lender, url), DataFactory).sha256
      : undefined;
  const digest = digestOf(sheet.ownershipCheck.check.body);
  const history = async (): Promise<Pick<DealDesk, "alderReview" | "before" | "review">> => {
    const before = await readKept(world, PREVIOUS_PATH);
    if (before === undefined) return {};
    const [review, alderReview] = await Promise.all([
      readNote(world, "business-lender", LENDER_REVIEW_PATH),
      readReview(world),
    ]);
    return {
      before,
      ...(review === undefined ? {} : { review }),
      ...(alderReview === undefined ? {} : { alderReview }),
    };
  };
  if (seen === digest) {
    await clearEnded(world);
    const past = await history();
    if (past.before === undefined || past.review !== undefined) {
      return { changed: false, sheet, ...past };
    }
    // Filed when Northwind gave access anew after the sale: the change is still to be reviewed.
    await reviewAtLender(world, sheet, time);
    const alder = await reviewOwnership(world, time);
    return { alder, changed: true, sheet, ...(await history()) };
  }
  if (seen === undefined) {
    await recordDealSource(world, sheet.ownershipCheck.check, time);
    return { changed: false, sheet };
  }
  // The new record is filed last: a page closed half-way through does all of it again.
  await reviewAtLender(world, sheet, time);
  const alder = await reviewOwnership(world, time);
  await recordDealSource(world, sheet.ownershipCheck.check, time);
  return { alder, changed: true, sheet, ...(await history()) };
});

export type { OrgSlug };
export { at };
