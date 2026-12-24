// AUTHORED-BY Claude Opus 5.5
/**
 * What each of the ten steps of flows.md section 7 does to the pods, as plain functions over a
 * `World`. The pages call them (the wallet as Alex, the insurer and the repairer pages as
 * themselves); Anvil's back office reacts through `agents.ts`; the headless test runs them in
 * order against the real wasm. Copy lives in `tour.ts`.
 *
 *  1 wallet    startClaimFile      W claims/CLM-1/ (incident, other party, photos)
 *  2 insurer   reportClaim         C1 requested and approved; R incident; Wrenfield's claim record
 *  3 insurer   checkClaim          licence and policy checked at source; W damage-report; referral
 *  4 wallet    approveRepairer     C2 approved; a copy of the agreement to Anvil; Anvil's job
 *  5 repairer  sendEstimate        R damage-report, photos; W estimate
 *  6 wallet    (the not-shared view: nothing is written)
 *  7 insurer   approveEstimate     R estimate; authorisation to Anvil
 *  8 repairer  completeJob         W invoice; Wrenfield checks it, settles, W settlement; C2 expires
 *  9 repairer  openPhotosAgain     403
 * 10 wallet    closeClaim          C1 withdrawn; P1 stays
 *
 * Alex may also end C1 sooner, which stops the claim, and give it again (`shareAgain`).
 */

import {
  AccessRequest,
  buildMotorIncidentReport,
  type ClaimCase,
  MotorIncidentReport,
  type RepairInvoice,
} from "@mortgage/data-model";
import { DataFactory } from "n3";
import { withGrantLock } from "../mortgage/grant-lock.js";
import { membersOf } from "../mortgage/grants.js";
import { refusalOf } from "../mortgage/reads.js";
import { at, putResource, readDataset, statusOf, type World, webid } from "../mortgage/world.js";
import { alexUrl, type ClaimFileView, readClaimFile } from "./claim.js";
import { minutesAfter, nextMoment, onMoment } from "./clock.js";
import { CAR, CLAIM_FOLDER, DAY, PATHS } from "./facts.js";
import {
  applyMotorClaimExpiries,
  approveClaimGrant,
  CLAIM_CODES,
  findClaimRequest,
  GRANT_NOTICE_PREFIX,
  type GrantRecord,
  isMotorCode,
  type MotorCode,
  motorGrant,
  motorGrants,
  noticeOfGrant,
  withdrawMotorGrant,
} from "./grants.js";
import { logAccess, readInsurerCase, settleClaim } from "./insurer.js";
import { sendAndAnswer } from "./messages.js";
import { prepareMotorClaim } from "./prepare.js";
import { closeJob, fileInvoice, readJob, recordPayment, takeGrantNotice } from "./repairer.js";

export { startClaimFile } from "./claim.js";
export {
  approveEstimate,
  checkClaim,
  lookAtEstimate,
  readInsurerCase,
  reportClaim,
  reportNow,
  settleClaim,
} from "./insurer.js";
export { openJob, openPhotosAgain, readJob, readOwnPapers, sendEstimate } from "./repairer.js";

/** Step 1, on opening "New claim": the story's starting point, then the claim folder as it is. */
export async function openNewClaim(world: World): Promise<ClaimFileView> {
  await prepareMotorClaim(world);
  return readClaimFile(world);
}

/**
 * Alex changes what the incident report says. It is Alex's document, so this needs nobody's leave;
 * an organisation that read the earlier version can tell from the new one's date and digest.
 */
export async function changeReport(world: World, description: string): Promise<string> {
  const alex = world.fetchAs("alex");
  const url = alexUrl(world, PATHS.incident);
  const now = new MotorIncidentReport(url, await readDataset(alex, url), DataFactory);
  const text = description.trim();
  if (text === "" || text === now.description) return url;
  const otherParty = now.otherPartyIri;
  return putResource(
    alex,
    buildMotorIncidentReport({
      claimNumber: CLAIM_FOLDER,
      created: await nextMoment(world),
      creator: webid(world, "alex"),
      description: text,
      iri: url,
      location: now.location,
      name: "Incident report",
      occurredAt: now.occurredAt,
      photos: [...now.photos],
      vehicle: { ...CAR },
      ...(otherParty === undefined ? {} : { otherParty }),
    }),
  );
}

/** An access request for a claim grant in Alex's inbox, and where it stands. */
export interface ClaimRequest {
  readonly url: string;
  readonly code: MotorCode;
  readonly request: AccessRequest;
  /** "pending" until Alex answers; then the grant's own state. */
  readonly state: "pending" | GrantRecord["state"];
}

/** The claim grants' requests in Alex's inbox (the wallet's Requests screen). */
export async function claimRequests(world: World): Promise<ClaimRequest[]> {
  const alex = world.fetchAs("alex");
  const grants = await motorGrants(world);
  const found: ClaimRequest[] = [];
  for (const url of await membersOf(alex, alexUrl(world, "inbox/"))) {
    const request = await readDataset(alex, url)
      .then((dataset) => new AccessRequest(url, dataset, DataFactory))
      .catch(() => undefined);
    const code = request?.grantCode;
    if (request === undefined || code === undefined || !isMotorCode(code)) continue;
    if (!(CLAIM_CODES as readonly string[]).includes(code)) continue;
    const grant = grants.find((record) => record.code === code);
    found.push({ code, request, state: grant?.state ?? "pending", url });
  }
  return found.sort((a, b) => a.code.localeCompare(b.code));
}

/**
 * Step 4. Alex approves Anvil's request: the damage report and the photos, until the job is
 * complete. The wallet sends Anvil a copy of the agreement, and Anvil's back office opens the job.
 */
export async function approveRepairer(world: World): Promise<ClaimCase> {
  // Under the grant lock, so another tab's approval is seen before this one approves again.
  await withGrantLock(world, async (held) => {
    const grant = await motorGrant(held, "C2");
    // On record but without a job, the approval may have broken off before its access rules.
    if (grant !== undefined && (grant.state !== "active" || (await readJob(held)) !== undefined))
      return;
    const request = await findClaimRequest(held, "C2");
    if (request === undefined) throw new Error("Anvil has not asked for access yet");
    await approveClaimGrant(held, request, "11:00");
  });
  const job = await readJob(world);
  if (job !== undefined) return job;
  return sendAndAnswer(world, "repairer", {
    answer: (notice) => takeGrantNotice(world, notice),
    look: () => readJob(world),
    send: () => noticeOfGrant(world, "C2", "11:00"),
    slug: `${GRANT_NOTICE_PREFIX}c2`,
  });
}

/** What step 8 wrote and ended. */
export interface Completion {
  readonly invoice: RepairInvoice;
  readonly job: ClaimCase;
  /** The grants Alex's wallet expired: `["C2"]` the first time. */
  readonly expired: readonly string[];
}

/**
 * Step 8. The repair is finished: Anvil files its invoice in Alex's claim folder and tells
 * Wrenfield, which checks it against the estimate it approved and settles the claim; Anvil closes
 * the job; and Alex's wallet sees the end event's evidence (the invoice) and expires C2, which
 * removes Anvil's rules. That expiry is the step's last write, so leaving the page once the tour
 * marks the step done cuts nothing short. When Alex has ended Wrenfield's access, Wrenfield cannot
 * open the invoice: the job still closes, and the claim stays unpaid until Alex shares again.
 */
export async function completeJob(world: World): Promise<Completion> {
  const invoice = await fileInvoice(world);
  const paid = await settleClaim(world).then(
    () => true,
    (error: unknown) => {
      if (refusalOf(error) === undefined) throw error;
      return false;
    },
  );
  const job = await closeJob(world, invoice, paid);
  const expired = await applyMotorClaimExpiries(world, "16:05");
  return { expired, invoice, job };
}

/**
 * Step 10. Alex ends Wrenfield's access to the claim: the claim grant C1 is withdrawn, so
 * Wrenfield's rules on the licence and the claim folder go. The standing policy grant P1 stays, so
 * Wrenfield still reads and maintains the auto policy. Returns the ACL documents rewritten (none
 * when already ended). Once the claim is settled, Wrenfield carries on with its own copies while it
 * recovers the money; before that, ending the access stops the claim. Wrenfield's log notes it.
 */
export function closeClaim(world: World): Promise<string[]> {
  return withGrantLock(world, async (held) => {
    if ((await motorGrant(held, "C1"))?.state !== "active") return [];
    const moment =
      held.day >= DAY.close && (await isSettled(held)) ? at(held, "10:00") : await nextMoment(held);
    const [then, time] = onMoment(held, moment);
    // Logged first: the withdrawal ends the step, and a page that closes in between leaves the
    // button to press again.
    await logAccess(held, "ended", moment);
    return withdrawMotorGrant(then, "C1", time);
  });
}

/** Has Wrenfield settled the claim? Alex knows from the letter in the claim folder. */
export async function isSettled(world: World): Promise<boolean> {
  return (await statusOf(world.fetchAs("alex"), alexUrl(world, PATHS.settlement))) === 200;
}

/**
 * Alex ended Wrenfield's access before the claim was settled, and gives it again on the same
 * terms: the request Wrenfield made is still in the inbox. An invoice that arrived in between is
 * then checked and paid.
 */
export async function shareAgain(world: World): Promise<void> {
  const shared = await withGrantLock(world, async (held) => {
    if ((await motorGrant(held, "C1"))?.state === "active") return undefined;
    const request = await findClaimRequest(held, "C1");
    if (request === undefined) throw new Error("Wrenfield has not asked for access yet");
    const moment = await nextMoment(held);
    const [then, time] = onMoment(held, moment);
    await approveClaimGrant(then, request, time);
    return moment;
  });
  if (shared !== undefined) await logAccess(world, "restored", shared);
  const invoiced = await statusOf(world.fetchAs("alex"), alexUrl(world, PATHS.invoice));
  if (invoiced === 200 && (await readInsurerCase(world))?.acceptedEstimateIri !== undefined) {
    // After the sharing, not at the hour the invoice would have been paid on the day it came.
    const from = minutesAfter(shared ?? (await nextMoment(world)), 5);
    await settleClaim(world, from);
    await recordPayment(world, minutesAfter(from, 5));
  }
}
