// AUTHORED-BY Claude Opus 5.5
/**
 * What each step of flows.md section 8 does to the pods, as plain functions over a `World`. The
 * bank page calls them as Alder Bank (the statement) and Alex's wallet (storing it), Pennant's
 * page as Pennant, the wallet's pages as Alex; the headless test runs them in order against the
 * real pod runtime host. Copy lives in `tour.ts`.
 */

import { DPV, KycAttestationCredential } from "@mortgage/data-model";
import { DataFactory } from "n3";
import { locked } from "../mortgage/grant-lock.js";
import { endGrant } from "../mortgage/grants.js";
import { at, readDataset, remove, statusOf, type World } from "../mortgage/world.js";
import {
  type AttestationIssue,
  attestationUrl,
  issueAttestation,
  issuedVersions,
  stillStanding,
  withdrawVersions,
} from "./attestation.js";
import {
  onDayOfStatement,
  refreshIdentity,
  type VerifiedIdentity,
  verifyIdentity,
} from "./card.js";
import { DAY, GRANT_CODE } from "./facts.js";
import {
  approveVerifiedIdentity,
  type GrantOneTime,
  oneTimeState,
  readOneTimeRequest,
  recordOneTimeUsed,
  requestVerifiedIdentity,
} from "./grants.js";
import { ensureTrustedList } from "./scheme.js";

/** The story's starting point: Pennant's copy of the scheme's list. Idempotent. */
export async function prepareReusableKyc(world: World): Promise<boolean> {
  return ensureTrustedList(world);
}

export interface AttestationView {
  /** The statement in Alex's pod, read as Alex; `undefined` before step 1. */
  readonly credential?: KycAttestationCredential;
  /** The versions Alder Bank has issued. */
  readonly versions: readonly number[];
}

/** What the bank's "Your identity" page and the wallet show: the statement Alex holds. */
export async function readAttestation(world: World): Promise<AttestationView> {
  const url = attestationUrl(world);
  const alex = world.fetchAs("alex");
  const versions = await issuedVersions(world);
  if ((await statusOf(alex, url)) !== 200) return { versions };
  return {
    credential: new KycAttestationCredential(url, await readDataset(alex, url), DataFactory),
    versions,
  };
}

/**
 * Step 1. Alex asks Alder Bank for the statement: the bank signs version 1 and Alex's wallet
 * stores it. Does nothing (returns `undefined`) when a statement already exists.
 */
export async function getAttestation(
  world: World,
  time = "10:00",
): Promise<AttestationIssue | undefined> {
  await prepareReusableKyc(world);
  if ((await issuedVersions(world)).length > 0) return undefined;
  return issueAttestation(world, time);
}

/** Back, a second tab or an earlier step can have yesterday's clock after a replacement. */
async function applicationWorld(world: World): Promise<World> {
  if (world.day >= DAY.lost) return world;
  const day = (await issuedVersions(world)).length > 1 ? DAY.lost : DAY.apply;
  return { ...world, day };
}

/** Step 2, Pennant's half: "Use verified identity" sends the one-time request. Returns its URL. */
export async function applyWithVerifiedIdentity(world: World, time = "10:20"): Promise<string> {
  await prepareReusableKyc(world);
  const today = await applicationWorld(world);
  await oneTimeState(today, time);
  return requestVerifiedIdentity(today, time);
}

/** The request has its own deadline. A wallet left open cannot extend it on approval. */
export async function reviewOneTimeRead(world: World, requestUrl: string, time = "10:21") {
  const today = await applicationWorld(world);
  const { agreement, reason } = await readOneTimeRequest(today, requestUrl);
  const end = agreement.permissions[0]?.end;
  const expired = end && "until" in end && end.until <= at(today, time);
  const sharing = await oneTimeState(today, time);
  return {
    today,
    sharing,
    reason: reason ?? (expired ? "expired. Ask Pennant to send a new request" : undefined),
  };
}

/** Step 2, the wallet's half: Alex approves Y1. */
export const approveOneTimeRead = locked(async function approveOneTimeRead(
  world: World,
  requestUrl: string,
  grantOneTime: GrantOneTime,
  time: string = "10:21",
) {
  const { today, reason } = await reviewOneTimeRead(world, requestUrl, time);
  if (reason) throw new Error(`the wallet will not approve this request: ${reason}`);
  return approveVerifiedIdentity(today, requestUrl, grantOneTime, time);
});

/** A no to Pennant also ends an unused read from a previous yes. */
export const declineOneTimeRead = locked(async function declineOneTimeRead(
  world: World,
  requestUrl: string,
  time: string = "10:21",
) {
  const { today, reason, sharing } = await reviewOneTimeRead(world, requestUrl, time);
  if (reason) throw new Error(reason);
  if (sharing === "open" || sharing === "unopened")
    await endGrant(today, GRANT_CODE, DPV.ConsentWithdrawn, "withdrawn", time);
  await remove(today.fetchAs("alex"), requestUrl);
});

/** Step 3. Pennant reads the statement once, checks it and files it; `watch` follows the issuer. */
export async function checkVerifiedIdentity(
  world: World,
  time = "10:22",
  watch?: (topic: string) => Promise<unknown>,
): Promise<VerifiedIdentity> {
  await oneTimeState(world, time);
  return verifyIdentity(world, time, watch, onDayOfStatement);
}

/** Step 5. Pennant asks again; the pod's answer (403 once the grant is used). */
export async function askAgain(world: World): Promise<number> {
  await oneTimeState(world, "10:30");
  return refreshIdentity(world);
}

/** The wallet records that the runtime closed Y1 (see `recordOneTimeUsed`). */
export function closeUsedGrant(world: World, time = "10:30") {
  return recordOneTimeUsed(world, time);
}

/**
 * Step 6. Alex reports the identity document lost: Alder Bank checks a replacement, signs version
 * n+1 (Alex's wallet stores it in place of the old one) and revokes version n in its status list.
 * When an earlier press was cut off after the signing, this one only finishes the withdrawal and
 * returns nothing: the statement Alex holds is already the new one.
 */
export async function reportDocumentLost(
  world: World,
  time = "09:30",
): Promise<AttestationIssue | undefined> {
  if ((await issuedVersions(world)).length === 0) {
    throw new Error("Alder Bank has issued no attestation to withdraw");
  }
  // A replacement will occupy the same vault location. Close the old window first.
  await oneTimeState(world, time);
  const standing = await stillStanding(world, time);
  if (standing.length > 0) {
    await withdrawVersions(world, standing, time);
    return undefined;
  }
  return issueAttestation(world, time);
}
