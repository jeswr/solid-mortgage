// AUTHORED-BY Claude Fable 5.2
/**
 * What every credential issuer in the demo does the same way: publish its key in its WebID
 * profile, host one Bitstring Status List, sign with the demo calendar as the clock, keep a
 * record of what it issued, and let any reader check a credential at source.
 */

import {
  buildAgentProfile,
  buildCredentialPointer,
  type MortgageResourceKind,
  RESOURCE_TARGET_CLASSES,
} from "@mortgage/data-model";
import { HOLDERS, type HolderId, isHolderId, type PodOwner } from "@mortgage/demo-kit/registry";
import type {
  CredentialClaims,
  CredentialKind,
  IssuedCredential,
  StatusListClient,
  VerifyCredentialResult,
} from "@mortgage/vc-kit";
import { sha256 } from "@mortgage/vc-kit/sha256";
import type { Quad } from "@rdfjs/types";
import { ORGS } from "../orgs.js";
import { EMPLOYMENT, STATUS_LIST_LIFETIME_DAYS } from "./facts.js";
import { vcKit } from "./vc.js";
import { at, podUrl, put, putResource, readText, type World, webid } from "./world.js";

/** The organisations that sign credentials. Each has a key and a status list. */
export const ISSUERS = ["payroll", "bank", "bureau", "appraisal", "title", "insurer"] as const;
export type Issuer = (typeof ISSUERS)[number];

const DAY_MS = 24 * 60 * 60 * 1000;

/** The verification method IRI of an organisation's signing key, inside its WebID profile. */
export function keyId(world: Pick<World, "podOrigin">, owner: PodOwner): string {
  return `${podUrl(world, owner, "profile/card")}#key-1`;
}

export function statusListUrl(world: Pick<World, "podOrigin">, issuer: PodOwner): string {
  return podUrl(world, issuer, "status/list");
}

/** The issuer's own client for its hosted status list. */
export async function statusListOf(world: World, issuer: Issuer): Promise<StatusListClient> {
  const { StatusListClient } = await vcKit();
  return new StatusListClient({
    fetch: world.fetchAs(issuer),
    issuer: webid(world, issuer),
    key: await world.keyFor(issuer),
    listLifetimeMs: STATUS_LIST_LIFETIME_DAYS * DAY_MS,
    url: statusListUrl(world, issuer),
  });
}

function organisationName(owner: PodOwner): string {
  if (isHolderId(owner)) return HOLDERS[owner].name;
  return ORGS[owner].organisation;
}

/**
 * First run, per issuer: publish the public key in the WebID profile (so a verifier can resolve
 * it from the issuer, not from the holder) and host an all-clear status list.
 */
export async function publishIssuer(world: World, issuer: Issuer, time = "08:00"): Promise<void> {
  const key = await world.keyFor(issuer);
  const profile = buildAgentProfile({
    inbox: podUrl(world, issuer, "inbox/"),
    iri: podUrl(world, issuer, "profile/card"),
    kind: "organisation",
    name: organisationName(issuer),
    storage: podUrl(world, issuer),
    webId: webid(world, issuer),
  });
  const { publishVerificationMethod } = await vcKit();
  const published = await publishVerificationMethod({ controller: webid(world, issuer), key });
  for (const quad of published.quads as readonly Quad[]) profile.dataset.add(quad);
  await putResource(world.fetchAs(issuer), profile);
  await (await statusListOf(world, issuer)).create({ now: at(world, time) });
}

export interface IssueToPodOptions {
  readonly issuer: Issuer;
  readonly kind: CredentialKind;
  /** The URL the credential will live at, which is also its IRI. */
  readonly credentialId: string;
  readonly subject: string;
  readonly claims: CredentialClaims;
  readonly validDays: number;
  readonly time: string;
  /** The status list index. Default: derived from the credential's IRI. */
  readonly statusIndex?: number;
}

/** Sign a credential on the current demo day. Nothing is written. */
export async function sign(world: World, options: IssueToPodOptions): Promise<IssuedCredential> {
  const { deriveStatusIndex, issueCredential, validityOn } = await vcKit();
  const list = await statusListOf(world, options.issuer);
  return issueCredential({
    claims: options.claims,
    credentialId: options.credentialId,
    issuer: webid(world, options.issuer),
    key: await world.keyFor(options.issuer),
    kind: options.kind,
    status: list.entry(options.statusIndex ?? deriveStatusIndex(options.credentialId)),
    subject: options.subject,
    validity: validityOn(world.calendar, world.day, {
      time: options.time,
      validDays: options.validDays,
    }),
  });
}

const hex = (bytes: Uint8Array) =>
  [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");

/** The SHA-256 of a credential document as stored, for a pointer record. */
export function digestOf(body: string): string {
  return hex(sha256(body));
}

/**
 * The issuer's own record of an issuance, in its `issued/` drawer: where the credential went,
 * its type, its digest and its date. Not a copy of the credential.
 */
export async function recordIssuance(
  world: World,
  issuer: Issuer,
  name: string,
  credential: IssuedCredential,
  time: string,
): Promise<string> {
  return putResource(
    world.fetchAs(issuer),
    buildCredentialPointer({
      asOf: at(world, time),
      credentialType: RESOURCE_TARGET_CLASSES[credential.kind],
      iri: podUrl(world, issuer, `issued/${name}`),
      issuer: webid(world, issuer),
      sha256: digestOf(credential.body),
      url: credential.credentialId,
    }),
  );
}

/** Sign a credential, PUT it at its own URL as `writer`, and record the issuance. */
export async function issueToPod(
  world: World,
  options: IssueToPodOptions & { readonly writer?: PodOwner; readonly record: string },
): Promise<IssuedCredential> {
  const credential = await sign(world, options);
  await put(
    world.fetchAs(options.writer ?? options.issuer),
    credential.credentialId,
    credential.body,
    credential.contentType,
  );
  await recordIssuance(world, options.issuer, options.record, credential, options.time);
  return credential;
}

export interface SourceCheck {
  readonly url: string;
  readonly body: string;
  readonly kind: MortgageResourceKind;
  readonly result: VerifyCredentialResult;
}

/**
 * The holder whose pod `url` is in. Throws for a URL in an organisation's pod or outside the
 * demo's pods: a reader checking such a credential must name the holder it expects.
 */
export function holderOfPod(world: Pick<World, "podOrigin">, url: string): HolderId {
  const pods = `${world.podOrigin}/pods/`;
  const owner = url.startsWith(pods) ? url.slice(pods.length).split("/")[0] : undefined;
  if (!isHolderId(owner) || !url.startsWith(podUrl(world, owner))) {
    throw new Error(
      `${url} is not in a holder's pod: name the holder the credential must be about`,
    );
  }
  return owner;
}

/**
 * Read a credential from where it lives, as `reader`, and check it at source: the signature
 * against the key in the issuer's own WebID profile, the shape, the validity window on the demo
 * calendar, the issuer's status list, and that the credential is about `holder`. The holder
 * defaults to the one whose pod the reader went to (`holderOfPod`); a credential read from
 * anywhere else needs it named. A validly signed credential about someone else placed in the
 * holder's pod fails with `SUBJECT_MISMATCH`. A refused read throws; a failed check is returned.
 */
export async function checkAtSource(
  world: World,
  reader: PodOwner,
  url: string,
  kind: MortgageResourceKind,
  trustedIssuers: readonly PodOwner[],
  time = "12:00",
  holder: PodOwner = holderOfPod(world, url),
): Promise<SourceCheck> {
  const body = await readText(world.fetchAs(reader), url);
  const result = await verifyCopy(world, reader, body, kind, trustedIssuers, time, holder);
  return { body, kind, result, url };
}

/** The check itself, on a record already in hand: signature, issuer, status, dates and shape. */
async function verifyCopy(
  world: World,
  reader: PodOwner,
  body: string,
  kind: MortgageResourceKind,
  trustedIssuers: readonly PodOwner[],
  time: string,
  holder: PodOwner,
): Promise<VerifyCredentialResult> {
  const fetcher = world.fetchAs(reader);
  const { verifyCredential } = await vcKit();
  return verifyCredential(body, {
    expectShape: kind,
    expectSubject: webid(world, holder),
    now: at(world, time),
    statusFetch: fetcher,
    trustedIssuers: trustedIssuers.map((issuer) => webid(world, issuer)),
    webIdFetch: fetcher,
  });
}

export interface AlteredCheck {
  /** Monthly income as the issuer signed it, and as the altered copy says. */
  readonly signedUsd: number;
  readonly alteredUsd: number;
  readonly result: VerifyCredentialResult;
}

/**
 * "What if someone changed the number?" Takes an income record as it was read, changes the figure
 * in that copy, and puts the copy through the same check. Nothing is written to any vault. The
 * new figure is one the record's shape allows, so what fails is the signature and nothing else.
 */
export async function checkAlteredIncome(
  world: World,
  reader: PodOwner,
  original: Pick<SourceCheck, "body" | "url">,
  alteredUsd = 9800,
  time = "12:00",
): Promise<AlteredCheck> {
  const signedUsd = EMPLOYMENT.monthlyGrossIncomeUsd;
  const body = original.body.replace(new RegExp(`\\b${signedUsd}\\b`, "g"), String(alteredUsd));
  if (body === original.body) throw new Error("the income figure was not found in the record");
  const holder = holderOfPod(world, original.url);
  const result = await verifyCopy(
    world,
    reader,
    body,
    "employment-income-credential",
    ["payroll"],
    time,
    holder,
  );
  return { alteredUsd, result, signedUsd };
}
