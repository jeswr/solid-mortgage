// AUTHORED-BY Claude Opus 5.5
/**
 * What each of the twelve steps of flows.md section 3 does to the pods, as plain functions over
 * a `World`. The pages call them: the wallet as Northwind, the registry as Halyard, the bank and
 * the business-lender as themselves. Where a step has another party's part in line (a bank's
 * request arriving, a back office reading on a change), the page's world reaches that party with
 * `world.fetchAs(owner)`, which the Lens shows as that party's agent. The headless test runs the
 * same functions in order against the real wasm. Copy lives in `tour.ts`.
 */

import { locked, withGrantLock } from "../mortgage/grant-lock.js";
import { PodRequestError, statusOf, type World } from "../mortgage/world.js";
import { queuePreparation } from "../steps.js";
import {
  type DealDesk,
  type DueDiligence,
  dealDesk,
  dealIsFiled,
  type KeptDeal,
  keptDeal,
  type Reread,
  readCddRecord,
  readDealFile,
  readDealSheet,
  readEnded,
  recordDealSource,
  rereadOwnership,
  runDueDiligence,
} from "./banks.js";
import { DAY, HOLDER, OWNERS_AFTER, PATHS } from "./facts.js";
import {
  approveKybRequest,
  KYB_GRANTS,
  type KybGrantCode,
  kybGrantRecords,
  pendingRequest,
  requestKybAccess,
  reviewKybGrants,
  withdrawKybGrant,
} from "./grants.js";
import {
  challengeIsLive,
  findChallenge,
  openChallenge,
  proveToLender,
  readPreDecision,
  verifyAtLender,
} from "./proof.js";
import {
  holderUrl,
  type Issued,
  issueBeneficialOwnership,
  issuedVersions,
  issueOfficerAuthorisation,
  issueOrganisationalIdentity,
  prepareBusinessKyb as prepareRegister,
  type RegisterCredential,
  readHeld,
} from "./register.js";

const on = (world: World, day: number): World => ({ ...world, day });
export const prepareBusinessKyb = queuePreparation(prepareRegister);

/** Step 1. Northwind's pod in the wallet: the credentials drawer, empty at the start. */
export async function openVault(world: World) {
  await prepareBusinessKyb(on(world, DAY.register));
  const holder = world.fetchAs(HOLDER);
  const response = await holder(holderUrl(world, PATHS.credentials), {
    headers: { accept: "text/turtle" },
  });
  if (!response.ok) throw new Error(`credentials drawer answered ${response.status}`);
  return readHeld(world);
}

/** What a register step did: the version Northwind now holds, and the issue if it made one. */
export interface RegisterStep<T extends Issued = Issued> {
  readonly version: number;
  /** Absent when the version this step makes was already issued (the page was opened again). */
  readonly issue?: T;
}

/** Issue `name` unless version `version` (or later) is already on record at the register. */
async function once<T extends Issued>(
  world: World,
  name: RegisterCredential,
  version: number,
  run: () => Promise<T>,
): Promise<RegisterStep<T>> {
  await prepareBusinessKyb(world);
  const latest = (await issuedVersions(world, name)).at(-1) ?? 0;
  if (latest >= version) return { version: latest };
  const issue = await run();
  return { issue, version: issue.version };
}

/** Steps 2 to 4. The register signs into Northwind's drawer, once each. */
export const issueIdentity = (world: World) => {
  const day = on(world, DAY.register);
  return once(day, "org-identity", 1, () => issueOrganisationalIdentity(day));
};
export const issueOfficers = (world: World) => {
  const day = on(world, DAY.register);
  return once(day, "officer-authorisation", 1, () => issueOfficerAuthorisation(day));
};
export const issueOwnership = (world: World) => {
  const day = on(world, DAY.register);
  return once(day, "beneficial-ownership", 1, () =>
    issueBeneficialOwnership(day, undefined, "09:30"),
  );
};

/** A bank's request for its grant: the one waiting in the inbox, or a new one it sends now. */
export async function ensureRequest(world: World, code: KybGrantCode): Promise<string> {
  const day = code === "K1" ? DAY.onboarding : DAY.credit;
  await prepareBusinessKyb(on(world, day));
  const waiting = await pendingRequest(world, code);
  if (waiting !== undefined) return waiting;
  // None waits because the wallet has just approved it: that one, not a second.
  const granted = (await kybGrantRecords(world)).find(
    (record) => record.code === code && record.state === "active",
  )?.agreement.sourceIri;
  if (granted !== undefined) return granted;
  return requestKybAccess(on(world, day), code, code === "K1" ? "09:40" : "13:00");
}

/**
 * The banks' requests waiting for an answer, as the wallet's page opens. Alder asks as soon as
 * Northwind applies; Brackenridge asks once it has its answer about the owners, or when the visitor
 * opens its step without having answered (`skippedProof`). A bank in `declined` has just been told
 * no and does not ask again by itself.
 */
export const requestsWaiting = locked(async function requestsWaiting(
  world: World,
  { declined, skippedProof }: { declined: ReadonlySet<KybGrantCode>; skippedProof: boolean },
) {
  const rows = await grantRows(world);
  const answered = (await readPreDecision(world)) !== undefined;
  // Also when an access was withdrawn before the ownership changed: the story still needs it.
  const wanted = (code: KybGrantCode) => {
    const record = rows.find((row) => row.code === code)?.record;
    if (record === undefined) return true;
    return record.state === "revoked" && world.day < DAY.sale;
  };
  if (wanted("K1") && !declined.has("K1")) await ensureRequest(world, "K1");
  if (wanted("K2") && !declined.has("K2") && (answered || skippedProof)) {
    await ensureRequest(world, "K2");
  }
  const pending: KybGrantCode[] = [];
  for (const code of ["K1", "K2"] as const) {
    // A repeat request from before the sale can still be in the inbox.
    if (wanted(code) && (await pendingRequest(world, code)) !== undefined) pending.push(code);
  }
  return { answered, pending, rows };
});

/** Step 5. Northwind approves Alder Bank's request (K1). */
export async function approveOnboarding(world: World, confirm?: () => void) {
  const request = await ensureRequest(world, "K1");
  return approveKybRequest(on(world, DAY.onboarding), request, "09:45", confirm);
}

/** Step 6. Alder Bank checks the company and its owners. */
export const dueDiligence = (world: World): Promise<DueDiligence> =>
  runDueDiligence(on(world, DAY.onboarding), "10:30");

/** Step 7, before the click: Brackenridge's challenge is waiting in the inbox. */
export async function ensureChallenge(world: World) {
  const credit = on(world, DAY.credit);
  await prepareBusinessKyb(credit);
  if ((await findChallenge(credit)) !== undefined && (await challengeIsLive(credit))) {
    return findChallenge(credit);
  }
  return openChallenge(credit);
}

/**
 * Step 7. Northwind proves in the browser; Brackenridge verifies on arrival and, proceeding, asks
 * for the credentials themselves (K2).
 */
export async function proveOwnership(world: World, onProgress?: (stage: string) => void) {
  const credit = on(world, DAY.credit);
  await ensureChallenge(credit);
  const { presentation, url } = await proveToLender(credit, onProgress);
  const decision = await verifyAtLender(credit, url, "13:40");
  // Proceeding: to lend, it needs the signed record itself on file, so Brackenridge asks for K2.
  const request = decision.passed ? await ensureRequest(credit, "K2") : undefined;
  return { decision, presentation, request, url };
}

/** Step 8. Northwind approves Brackenridge's request (K2); its desk builds the deal sheet. */
export async function approveCredit(world: World, confirm?: () => void) {
  const request = await ensureRequest(world, "K2");
  const credit = on(world, DAY.credit);
  const approval = await approveKybRequest(credit, request, "14:00", confirm);
  // Read and filed in one go, so the deal page's own reading (`dealDesk`) comes before or after.
  const sheet = await withGrantLock(credit, async (held) => {
    const read = await readDealSheet(held, "14:10");
    await recordDealSource(held, read.ownershipCheck.check, "14:15");
    return read;
  });
  return { approval, sheet };
}

/** Step 9. Marcus Webb sells his 18% to Dana Reyes; the register re-issues (version 2). */
export const recordSale = (world: World) => {
  const day = on(world, DAY.sale);
  return once(day, "beneficial-ownership", 2, () =>
    issueBeneficialOwnership(day, OWNERS_AFTER, "10:00"),
  );
};

/** Step 10. Brackenridge's deal page: its desk, and Alder's monitoring, read the re-issue. */
export const dealPage = (world: World): Promise<DealDesk> => dealDesk(on(world, DAY.sale), "10:20");

/**
 * Step 11. Northwind no longer wants the credit line and withdraws Brackenridge's access (K2) on
 * the current day. Brackenridge's next read is refused, and it notes the date in its own file.
 * The wallet withdraws Alder's access (K1) the same way. `onFile`: the bank has a record of its own
 * to keep (Alder has none before its due diligence).
 */
export async function endAccess(
  world: World,
  code: KybGrantCode = "K2",
): Promise<{ acls: string[]; kept?: KeptDeal; onFile: boolean; reread: Reread }> {
  const record = (await kybGrantRecords(world)).find((each) => each.code === code);
  // Withdrawn already, by a page that closed before the bank was refused: only that is left.
  const acls = record?.state === "revoked" ? [] : await withdrawKybGrant(world, code, "16:00");
  const reread = await rereadOwnership(world, KYB_GRANTS[code].to, "16:05");
  const kept = code === "K2" && reread.status !== 200 ? await keptDeal(world, "16:05") : undefined;
  const onFile = code === "K2" ? kept !== undefined : (await readCddRecord(world)) !== undefined;
  return { acls, onFile, reread, ...(kept === undefined ? {} : { kept }) };
}

/** The wallet has confirmed K2 is withdrawn. Retry only the bank's read on the next refresh
 * if it is temporarily unavailable. Errors saving the refusal must still reach the caller. */
async function finishCreditWithdrawal(world: World): Promise<void> {
  const url = holderUrl(world, PATHS.ownership);
  const status = await statusOf(world.fetchAs(KYB_GRANTS.K2.to), url).catch(() => undefined);
  if (status === undefined || status === 408 || status === 429 || status >= 500) return;
  if (status === 401 || status === 403) await keptDeal(world, "16:05");
  else if (status !== 200) throw new PodRequestError("GET", url, status);
}

/** The grants as the wallet's sharing screen lists them. */
export const grantRows = locked(async function grantRows(world: World) {
  const records = await reviewKybGrants(world);
  // The credit desk files the ownership record on approval and notes its first refusal
  // on withdrawal. A closed tab can leave either part unfinished after access changed.
  const credit = records.find((record) => record.code === "K2");
  if (credit?.state === "active" && !(await dealIsFiled(world))) {
    await dealDesk(on(world, Math.max(world.day, DAY.credit)), "14:10");
  } else if (
    credit?.state === "revoked" &&
    (await readEnded(world)) === undefined &&
    (await readDealFile(world)).held !== undefined
  ) {
    await finishCreditWithdrawal(world);
  }
  return (Object.keys(KYB_GRANTS) as KybGrantCode[]).map((code) => ({
    code,
    record: records.find((record) => record.code === code),
    spec: KYB_GRANTS[code],
  }));
});

export { readHeld };
