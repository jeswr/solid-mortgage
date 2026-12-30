// AUTHORED-BY Claude Opus 5.5
/**
 * Pennant as the relying party (flows.md section 8, steps 3 and 5). It reads Alex's attestation
 * once under Y1 and checks three things with vc-kit's `verifyWithTrustList`, failing closed on
 * each: the signature (against the key in Alder Bank's own WebID profile), the status (Alder's
 * status list says it has not been withdrawn, and a status entry must be there at all), and that
 * Alder Bank is on Pennant's copy of the scheme's trusted-issuer list for KYC attestations. When
 * they pass, Pennant files the signed statement itself with its record of the check: a bank must
 * keep the identifying information it relied on. The second read is refused by the pod: the
 * runtime closed the one-time grant after the first.
 *
 * Pennant also asks to be told when Alder's status list changes. When it does, Pennant checks the
 * statement on file again (`recheckStatement`), without any new read of Alex's vault, and records
 * the outcome beside the first check.
 */

import { parseRdf } from "@jeswr/fetch-rdf";
import {
  buildCredentialPointer,
  CredentialPointer,
  KycAttestationCredential,
} from "@mortgage/data-model";
import type { TrustListVerificationResult } from "@mortgage/vc-kit";
import { DataFactory } from "n3";
import { digestOf, statusListUrl } from "../mortgage/issuers.js";
import { vcKit } from "../mortgage/vc.js";
import {
  at,
  PodRequestError,
  podUrl,
  put,
  putResource,
  readDataset,
  readText,
  type World,
  webid,
} from "../mortgage/world.js";
import { ORGS } from "../orgs.js";
import { ATTESTATION_CLASS, attestationUrl } from "./attestation.js";
import { ifPresent } from "./decisions.js";
import { DAY } from "./facts.js";
import { readTrustedListText, TRUSTED_LIST_NAME, trustedListUrl } from "./scheme.js";

const CARD = "card-issuer" as const;

/** Pennant's own record of the check (pod-relative). */
export const CHECK_PATH = "applications/alex-identity-check";

export function checkUrl(world: Pick<World, "podOrigin">): string {
  return podUrl(world, CARD, CHECK_PATH);
}

/** The signed statement as Pennant read it, in Pennant's file (pod-relative). */
export const STATEMENT_COPY_PATH = "applications/alex-signed-statement";
/** The outcome of checking the statement on file again after Alder's status list changed. */
export const RECHECK_PATH = "applications/alex-identity-recheck";

export function statementCopyUrl(world: Pick<World, "podOrigin">): string {
  return podUrl(world, CARD, STATEMENT_COPY_PATH);
}
export function recheckUrl(world: Pick<World, "podOrigin">): string {
  return podUrl(world, CARD, RECHECK_PATH);
}

/** What the statement says, as Pennant's form and file show it. */
export interface StatementClaims {
  readonly name: string;
  readonly birthDate: string;
  readonly address: string;
  /** The day the statement stops being usable. */
  readonly validUntil?: string;
  readonly checks: readonly { method: string; date: string; description: string }[];
}

export interface VerifiedIdentity {
  readonly result: TrustListVerificationResult;
  /** The attestation as Pennant read it. */
  readonly body: string;
  /** What the statement says, for the prefilled form (only when verified). */
  readonly claims?: StatementClaims;
}

/** Read the attestation as Pennant. A refused read throws a {@link PodRequestError}. */
async function readAttestation(world: World): Promise<string> {
  const url = attestationUrl(world);
  const response = await world.fetchAs(CARD)(url, { headers: { accept: "text/turtle" } });
  if (!response.ok) throw new PodRequestError("GET", url, response.status);
  return response.text();
}

async function claimsOf(world: World, body: string): Promise<StatementClaims> {
  const url = attestationUrl(world);
  const dataset = await parseRdf(body, "text/turtle", { baseIRI: url });
  const credential = new KycAttestationCredential(url, dataset, DataFactory);
  const subject = credential.credentialSubject;
  const address = subject.address;
  return {
    address: `${address.streetAddress}, ${address.addressLocality}, ${address.addressRegion} ${address.postalCode}`,
    birthDate: subject.birthDate.toISOString().slice(0, 10),
    checks: subject.checks
      .map((check) => ({
        date: check.date.toISOString().slice(0, 10),
        description: check.description,
        method: check.method.slice(check.method.lastIndexOf("-") + 1),
      }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    name: subject.name,
    ...(credential.validUntil === undefined
      ? {}
      : { validUntil: credential.validUntil.toISOString().slice(0, 10) }),
  };
}

/**
 * The story's clock at the check. A visitor may have the statement replaced (the story's next day)
 * and then go back to Pennant's step, whose page sets the clock to the day before. Pennant holds a
 * statement signed on that next day, so that is the day it is. Any other statement dated ahead of
 * the clock is still refused as not valid yet.
 */
export async function onDayOfStatement(world: World, body: string): Promise<World> {
  const url = attestationUrl(world);
  try {
    const dataset = await parseRdf(body, "text/turtle", { baseIRI: url });
    const { validFrom } = new KycAttestationCredential(url, dataset, DataFactory);
    const replaced = world.calendar.dayOf(validFrom) === DAY.lost;
    return replaced && world.day < DAY.lost ? { ...world, day: DAY.lost } : world;
  } catch {
    // Not a statement at all: the checks say so.
    return world;
  }
}

/** The three checks, on a statement Pennant holds, as they stand at `time`. */
async function verifyBody(
  world: World,
  body: string,
  time: string,
): Promise<TrustListVerificationResult> {
  const card = world.fetchAs(CARD);
  const { verifyWithTrustList } = await vcKit();
  return verifyWithTrustList(body, {
    expectShape: "kyc-attestation-credential",
    // The statement must be about Alex, whose pod Pennant read it from (holder binding).
    expectSubject: webid(world, "alex"),
    now: at(world, time),
    statusFetch: card,
    trustList: { document: await readTrustedListText(world), iri: trustedListUrl(world) },
    webIdFetch: card,
  });
}

function outcomeRecord(
  world: World,
  iri: string,
  body: string,
  result: TrustListVerificationResult,
  time: string,
) {
  return buildCredentialPointer({
    asOf: at(world, time),
    checkedAt: at(world, time),
    credentialType: ATTESTATION_CLASS,
    iri,
    issuer: result.credential?.issuer ?? podUrl(world, "bank", "profile/card#me"),
    sha256: digestOf(body),
    signatureVerified: result.gates.signature,
    statusChecked: result.gates.status,
    url: attestationUrl(world),
  });
}

/**
 * Step 3: read once, verify against the trusted-issuer list, file the outcome (and the statement,
 * when it passed) in Pennant's pod, tell the Lens what was checked (an app note: no pod request can
 * show it) and, with `watch`, ask to be told when Alder's status list changes.
 */
export async function verifyIdentity(
  world: World,
  time: string,
  watch?: (topic: string) => Promise<unknown>,
  /** Sets the clock for the statement that was read; the demo's pages pass `onDayOfStatement`. */
  onItsDay: (world: World, body: string) => Promise<World> = async (same) => same,
): Promise<VerifiedIdentity> {
  const body = await readAttestation(world).catch(async (error: unknown) => {
    // The one read may have been made by a page that closed before the check was on file.
    const filed = (await readCheck(world)) === undefined ? await statementOnFile(world) : undefined;
    if (filed === undefined) throw error;
    return filed;
  });
  const card = world.fetchAs(CARD);
  const today = await onItsDay(world, body);
  const result = await verifyBody(today, body, time);
  if (result.verified) await put(card, statementCopyUrl(world), body, "text/turtle");
  await putResource(card, outcomeRecord(today, checkUrl(world), body, result, time));
  if (result.verified) {
    world.note({
      kind: "verified",
      org: CARD,
      refs: [attestationUrl(world), trustedListUrl(world)],
      text: `${ORGS[CARD].short} checked the statement: signed by ${result.entry?.name ?? "the issuer"}, not withdrawn, and the issuer is on ${TRUSTED_LIST_NAME} (agreement ${result.entry?.agreement ?? "unknown"})`,
    });
  }
  if (result.verified) await watch?.(statusListUrl(world, "bank"));
  return {
    body,
    result,
    ...(result.verified ? { claims: await claimsOf(world, body) } : {}),
  };
}

/** Pennant's record of the check, if it has made one. */
export function readCheck(world: World): Promise<CredentialPointer | undefined> {
  return readOutcome(world, checkUrl(world));
}

/** The later check of the statement on file, if Alder's list has changed since. */
export function readRecheck(world: World): Promise<CredentialPointer | undefined> {
  return readOutcome(world, recheckUrl(world));
}

/** The statement Pennant keeps on file, as text; `undefined` before it has one. */
async function statementOnFile(world: World): Promise<string | undefined> {
  const url = statementCopyUrl(world);
  const card = world.fetchAs(CARD);
  return ifPresent(readText(card, url));
}

/** Has Pennant filed a statement, checked or not? */
export const hasStatement = async (world: World): Promise<boolean> =>
  (await statementOnFile(world)) !== undefined;

export interface IdentityFile {
  /** What the signed statement on file says; absent unless the latest check accepted it. */
  readonly claims?: StatementClaims;
  readonly check?: CredentialPointer;
  /** Only when it was made after the check it follows (a new statement starts a new file). */
  readonly recheck?: CredentialPointer;
}

/** Pennant's whole identity file for Alex's application, from its own pod. */
export async function readIdentityFile(world: World): Promise<IdentityFile> {
  const body = await statementOnFile(world);
  const check = await readCheck(world);
  const recheck = await readRecheck(world);
  const later =
    recheck !== undefined &&
    check !== undefined &&
    recheck.asOf.getTime() > check.asOf.getTime() &&
    recheck.sha256 === check.sha256;
  // Only a statement that passed is filed. If the latest check was of another one, it failed, and
  // the application stands on nothing until Pennant has a statement that passes.
  const stands = body !== undefined && check !== undefined && check.sha256 === digestOf(body);
  return {
    ...(stands ? { claims: await claimsOf(world, body) } : {}),
    ...(check === undefined ? {} : { check }),
    ...(later ? { recheck } : {}),
  };
}

/**
 * Alder's status list changed: check the statement on file again and file the outcome. Reads
 * nothing in Alex's vault. Returns `undefined` when Pennant holds no statement.
 */
export async function recheckStatement(
  world: World,
  time: string,
  cause: "notification" | "resume" = "notification",
): Promise<TrustListVerificationResult | undefined> {
  const body = await statementOnFile(world);
  if (body === undefined) return undefined;
  const result = await verifyBody(world, body, time);
  // An unavailable status list is not evidence of withdrawal. When reopening the page,
  // only a confirmed change belongs in the file.
  if (!result.verified && !result.errors.some(({ code }) => code === "STATUS_REVOKED"))
    throw new Error("Pennant could not confirm the status of the statement on file.");
  if (cause === "resume" && result.verified) return result;
  await putResource(
    world.fetchAs(CARD),
    outcomeRecord(world, recheckUrl(world), body, result, time),
  );
  return result;
}

async function readOutcome(world: World, url: string): Promise<CredentialPointer | undefined> {
  const card = world.fetchAs(CARD);
  const data = await ifPresent(readDataset(card, url));
  return data && new CredentialPointer(url, data, DataFactory);
}

/**
 * Step 5: Pennant asks again. Returns the pod's status: 403 once the one-time grant is used.
 * Nothing is read on a refusal.
 */
export async function refreshIdentity(world: World): Promise<number> {
  const response = await world.fetchAs(CARD)(attestationUrl(world), {
    headers: { accept: "text/turtle" },
  });
  if (response.ok) await response.text();
  return response.status;
}
