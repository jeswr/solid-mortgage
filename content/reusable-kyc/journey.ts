// AUTHORED-BY Claude Opus 5.5
// AUTHORED-BY Codex GPT-6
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
import { readDataset, remove, statusOf, type World } from "../mortgage/world.js";
import {
  type AttestationIssue,
  attestationUrl,
  issueAttestation,
  issuedVersions,
  stillStanding,
  withdrawVersions,
} from "./attestation.js";
import {
  hasStatement,
  onDayOfStatement,
  readIdentityFile,
  recheckStatement,
  refreshIdentity,
  type VerifiedIdentity,
  verifyIdentity,
} from "./card.js";
import {
  type Answer,
  acknowledge,
  assertCurrent,
  checkForNewAnswer,
  declinedBefore,
  ifPresent,
  queuedAnswer,
  queuedChoice,
  receipts,
  recordAnswer,
  requestId,
} from "./decisions.js";
import { DAY, GRANT_CODE } from "./facts.js";
import {
  approveVerifiedIdentity,
  consentTime,
  type GrantOneTime,
  type OneTimeState,
  oneTimeAccess,
  oneTimeState,
  openRequest,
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

/** The same evidence for Pennant, the guide and either wallet screen. A second click in
 * another tab may repeat an answer already carried out. One open read satisfies two
 * such yeses. After use, a new explicit yes would be a new grant. */
async function readDecision(world: World, time: string, requestUrl?: string) {
  const { sharing, record } = await oneTimeAccess(world, time);
  const answers = await receipts(world);
  const [latest] = answers;
  const ticket = queuedAnswer();
  const choice = ticket === null ? latest : queuedChoice(ticket);
  const request = requestUrl ?? choice?.request;
  if (request !== undefined) requestId(world, request);
  const question =
    request === undefined ? undefined : await ifPresent(readOneTimeRequest(world, request, time));
  const removed = !question && answers.some((a) => a.request === request && a.answer === "decline");

  let confirmed: Answer | undefined;
  if (latest && latest.request === request) {
    if (latest.answer === "decline") {
      if (removed && sharing !== "open" && sharing !== "unopened") confirmed = "decline";
    } else if (
      question &&
      !question.reason &&
      record?.agreement.sourceIri === request &&
      sharing !== "unopened"
    ) {
      const given = await consentTime(world, "given");
      if (given !== undefined && given > latest.previous) confirmed = "approve";
    }
  }
  const applied = confirmed === "decline" || sharing === "open" ? confirmed : undefined;
  // Another tab can still show Approve after the decline removed this question.
  // Only a confirmed decline of that exact request supersedes the queued answer.
  const resolved = applied === "decline" && choice?.request === request ? latest : choice;
  const settled = resolved && resolved.request === request && resolved.answer === applied;
  if (ticket !== null && settled) acknowledge(ticket);
  const complete = ticket === null ? confirmed !== undefined : settled;
  return { sharing, record, latest, choice: resolved, question, removed, applied, complete };
}

/** The request has its own deadline. A wallet left open cannot extend it on approval. */
export const reviewOneTimeRead = locked(async function reviewOneTimeRead(
  world: World,
  requestUrl: string,
  time: string = "10:21",
) {
  const today = await applicationWorld(world);
  const { sharing, record, latest, question, removed, applied } = await readDecision(
    today,
    time,
    requestUrl,
  );
  if (!question && !removed) throw new Error("That request is no longer in your inbox.");
  const reason = removed ? "already declined" : question?.reason;
  const expired = question?.expired ?? false;
  const source = record?.agreement.sourceIri;
  const replaces = sharing === "open" && source !== undefined && source !== requestUrl;
  const auto = !latest && queuedAnswer() === null && !declinedBefore() && sharing === "none";
  return {
    today,
    time,
    requestUrl,
    sharing,
    reason,
    expired,
    record,
    auto,
    latest,
    removed,
    replaces,
    applied,
  };
});

type Review = Awaited<ReturnType<typeof reviewOneTimeRead>>;

/** The wallet records one answer, whoever opened the request. The ticket is captured at the
 * click, before waiting for the grant lock. An older queued action cannot take its place. */
export const answerOneTimeRead = locked(async function answerOneTimeRead(
  world: World,
  ticket: string,
  grantOneTime: GrantOneTime,
) {
  const { request, answer } = queuedChoice(ticket);
  const review = await reviewOneTimeRead(world, request);
  if (review.applied !== answer) {
    assertCurrent(ticket);
    if (answer === "approve") await approve(review, grantOneTime, ticket);
    else await decline(review, ticket);
  }
  checkForNewAnswer();
});

/** The wallet cursor and "Do them for me" can supply the initial answer only. Catch-up
 * reuses a question left in the inbox. Neither can replace a visitor's decision. */
export const approveForGuide = locked(async function approveForGuide(
  world: World,
  register: GrantOneTime,
  requestUrl?: string,
) {
  const current = whileCurrent(world);
  const [last] = await receipts(current);
  if (last?.answer === "decline") throw new Error("The visitor declined this request.");
  const sharing = await oneTimeState(current, "10:21");
  if (last || sharing === "ended" || (requestUrl && sharing !== "none"))
    throw new Error("Alex needs to approve a new read in the wallet");
  if (requestUrl) return approveOneTimeRead(current, requestUrl, register);
  const request = (await openRequest(current)) ?? (await applyWithVerifiedIdentity(current));
  const { today, reason, expired } = await reviewOneTimeRead(current, request);
  if (reason || expired) throw new Error("This request needs a new approval.");
  // A replay has the agreement and consent as its record, with no new choice by the visitor.
  return approveVerifiedIdentity(today, request, register, "10:21");
});

/** Step 2, the wallet's half: Alex approves Y1. */
export const approveOneTimeRead = locked(async function approveOneTimeRead(
  world: World,
  requestUrl: string,
  grantOneTime: GrantOneTime,
  time: string = "10:21",
) {
  return approve(await reviewOneTimeRead(world, requestUrl, time), grantOneTime, null);
});

async function approve(review: Review, grantOneTime: GrantOneTime, ticket: string | null) {
  const { today, time, requestUrl, reason, expired, record, sharing, latest } = review;
  if (reason || expired)
    throw new Error(`the wallet will not approve this request: ${reason ?? "expired"}`);
  if (sharing === "open" && !review.replaces)
    throw new Error("Pennant already has an unused read.");
  const retry =
    sharing === "unopened" &&
    record?.agreement.sourceIri === requestUrl &&
    latest?.request === requestUrl;
  const previous = retry ? latest.previous : ((await consentTime(today, "given")) ?? 0);
  await recordAnswer(
    today,
    { request: requestUrl, answer: "approve" },
    previous,
    time,
    ticket,
    latest,
  );
  // The later yes replaces the earlier permission. Keep the old request's rule and
  // the new request's rule from ever being in force together, even across a reload.
  const current = whileCurrent(today);
  if (review.replaces) await endGrant(current, GRANT_CODE, DPV.ConsentWithdrawn, "withdrawn", time);
  return approveVerifiedIdentity(current, requestUrl, grantOneTime, time);
}

/** An answer may arrive while a request is being checked. Stop before writing over it. */
function whileCurrent(world: World): World {
  return {
    ...world,
    fetchAs(owner) {
      const fetcher = world.fetchAs(owner);
      return (input, init) => {
        checkForNewAnswer();
        return fetcher(input, init);
      };
    },
  };
}

/** A no also ends an unused read. An expired question may still need removing from the inbox. */
export const declineOneTimeRead = locked(async function declineOneTimeRead(
  world: World,
  requestUrl: string,
  time: string = "10:21",
) {
  return decline(await reviewOneTimeRead(world, requestUrl, time), null);
});

async function decline(review: Review, ticket: string | null) {
  const { today, time, requestUrl, reason, sharing, latest } = review;
  if (reason) throw new Error(reason);
  await recordAnswer(today, { request: requestUrl, answer: "decline" }, 0, time, ticket, latest);
  if (sharing === "open" || sharing === "unopened")
    await endGrant(today, GRANT_CODE, DPV.ConsentWithdrawn, "withdrawn", time);
  await remove(today.fetchAs("alex"), requestUrl);
}

export interface Permission {
  sharing: OneTimeState;
  answer?: Answer;
  /** A request still in the inbox that needs this answer finished. */
  retry?: string;
  expired?: true;
  read: boolean;
}

/** The vault decides access. The receipt identifies the question and the answer, never whether
 * the last write succeeded. A missing reply to PUT or DELETE is resolved by reading the result. */
export const permission = locked(async function permission(
  world: World,
  time: string = "10:22",
): Promise<Permission> {
  return describeAccess(await applicationWorld(world), time);
});

async function describeAccess(world: World, time: string): Promise<Permission> {
  const { sharing, record, question, choice, complete } = await readDecision(world, time);
  const read =
    sharing === "used" ||
    (await consentTime(world, "used")) !== undefined ||
    (await hasStatement(world));
  if (!choice) {
    if (declinedBefore()) {
      // Older wallets kept the refusal without a receipt. Only describe it as
      // complete when the vault confirms there is no live or pending read.
      if (sharing === "none" || sharing === "ended" || sharing === "used")
        return { sharing, read, answer: "decline" };
      throw new Error("The visitor declined. The earlier answer has no request receipt.");
    }
    if (sharing === "unopened" && record?.agreement.sourceIri)
      return { sharing, read, answer: "approve", retry: record.agreement.sourceIri };
    return { sharing, read };
  }
  const { answer, request } = choice;
  if (complete) return { sharing, read, answer };
  if (question?.reason) throw new Error(question.reason);
  if (!question) throw new Error("The request and the wallet's records do not agree.");
  if (answer === "approve" && question.expired) return { sharing, read, answer, expired: true };
  return { sharing, read, answer, retry: request };
}

/** The worker may have received the bank's notice just before its tab closed. When
 * reopening yesterday's application, check Pennant's own copy against the public list.
 * Take the file and permission together so a concurrent check can't mix two answers. */
export const readApplication = locked(async function readApplication(world: World) {
  const today = await applicationWorld(world);
  let file = await readIdentityFile(today);
  if (
    file.claims &&
    file.check &&
    today.calendar.dayOf(file.check.asOf) < today.day &&
    file.recheck?.statusChecked !== false
  ) {
    const result = await recheckStatement(today, "09:35", "resume");
    if (!result?.verified) file = await readIdentityFile(today);
  }
  const permission = await describeAccess(today, "10:22").catch(() => null);
  return { ...file, permission };
});

/** For the guide and the page's buttons. Run under the grant lock and check the synchronous
 * queue after the last await, immediately before dispatching the statement GET. */
async function beforeRead(world: World, time: string) {
  const view = await permission(world, time);
  if (view.answer === "decline") throw new Error("The visitor declined this request.");
  if (view.retry) throw new Error("Finish this request in the wallet first.");
  return view.sharing;
}

/** Step 3. Pennant reads the statement once, checks it and files it; `watch` follows the issuer. */
export const checkVerifiedIdentity = locked(async function checkVerifiedIdentity(
  world: World,
  time: string = "10:22",
  watch?: (topic: string) => Promise<unknown>,
): Promise<VerifiedIdentity> {
  await beforeRead(world, time);
  checkForNewAnswer();
  return verifyIdentity(world, time, watch, onDayOfStatement);
});

/** Step 5. Pennant asks again; the pod's answer (403 once the grant is used). */
export async function askAgain(world: World): Promise<number> {
  await oneTimeState(world, "10:30");
  return refreshIdentity(world);
}

/** A second-read demonstration must never spend a new permission. Keep the check and GET
 * together under the wallet's lock so a replacement approval can't land between them. */
export const demonstrateRefusal = locked(async function demonstrateRefusal(world: World) {
  const sharing = await beforeRead(world, "10:30");
  checkForNewAnswer();
  if (sharing !== "used")
    throw new Error("Only a used permission can show a second read being refused.");
  return refreshIdentity(world);
});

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
