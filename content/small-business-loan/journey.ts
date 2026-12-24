// AUTHORED-BY Claude Opus 5.5
/**
 * What each of the nine steps of flows.md section 6 does to the pods, as plain functions over a
 * `World`. The pages call them: the bank as Alder, the state as the Department of Revenue, the
 * business-lender as Brackenridge, the wallet as Northwind. Where a step has another party's part
 * in line (Northwind's approval of Alder's request, Alder's quarterly update, Brackenridge's read
 * after the withdrawal) the page's world reaches that party with `world.fetchAs(owner)`, which the
 * Lens shows as that party's back office. The headless test runs the same functions in order
 * against the real wasm. Copy lives in `tour.ts`.
 */

import { withGrantLock } from "../mortgage/grant-lock.js";
import { dateOf, type World } from "../mortgage/world.js";
import {
  cashFlowUrl,
  cashFlowVersions,
  monthsUpTo,
  publishCashFlow,
  readCashFlow,
} from "./cash-flow.js";
import { DAY, HOLDER } from "./facts.js";
import {
  approveLoanRequest,
  ensureLoanRequest,
  expireLoanGrants,
  grantRecords,
  LOAN_GRANT_CODES,
  LOAN_GRANTS,
  type LoanGrantCode,
  type LoanGrantRecord,
  loanGrant,
  loanGrantInForce,
  loanPolicyUrl,
  pendingRequest,
  requestLoanAccess,
  withdrawLoanGrant,
} from "./grants.js";
import {
  assess,
  clearAccessEnded,
  decide,
  noteAccessEnded,
  readAgain,
  readDelivered,
  testQuarter,
} from "./lender.js";
import { prepareSmallBusinessLoan } from "./prepare.js";
import { issueTaxCompliance, taxVersions } from "./tax.js";

const on = (world: World, day: number): World => ({ ...world, day });

/**
 * Step 1. Alder Bank asks to keep Northwind's cash flow record up to date (S1); Jordan approves
 * it in Cairn in the same click; Alder signs twelve months into the one resource S1 covers. Once:
 * after that Alder's own monthly updates change the record.
 */
export async function publishCashFlowStep(world: World) {
  const day = on(world, DAY.cashFlow);
  await prepareSmallBusinessLoan(day);
  let approval: Awaited<ReturnType<typeof approveLoanRequest>> | undefined;
  if (!(await loanGrantInForce(day, "S1"))) {
    const request = await ensureLoanRequest(day, "S1", "09:00");
    approval = await approveLoanRequest(day, request, "09:02");
  }
  const months = monthsUpTo(day, DAY.cashFlow, DAY.cashFlow);
  if ((await cashFlowVersions(day)).length === 0) await publishCashFlow(day, months, "09:10");
  return { approval, months: months.length, url: cashFlowUrl(day) };
}

/** Step 2. The Department of Revenue signs Northwind's tax compliance credential, once. */
export async function taxComplianceStep(world: World) {
  const day = on(world, DAY.tax);
  await prepareSmallBusinessLoan(day);
  const latest = (await taxVersions(day)).at(-1);
  if (latest !== undefined) return { version: latest };
  const issue = await issueTaxCompliance(day, "10:15");
  return { issue, version: issue.version };
}

/** Was the quarterly read withdrawn before the loan was repaid? The lender may then ask again. */
export const withdrawnEarly = (world: World, grant: LoanGrantRecord) =>
  grant.state === "revoked" && (grant.since?.getTime() ?? 0) < dateOf(world, DAY.repaid).getTime();

/**
 * The request waiting for an answer, or a new one, unless the grant is on record already. The
 * grant is looked up again once no request is found waiting: the wallet may have approved it in
 * between, and asking again would leave a second request nobody made.
 */
async function askOnce(world: World, code: "S2" | "S3", time: string): Promise<string | undefined> {
  const answered = async () => {
    const grant = await loanGrant(world, code);
    if (grant === undefined || (code === "S3" && withdrawnEarly(world, grant))) return false;
    // On record, but an approval that broke off gave no access: its request is still open.
    return grant.state !== "active" || withGrantLock(world, (held) => loanGrantInForce(held, code));
  };
  if (await answered()) return undefined;
  const waiting = await pendingRequest(world, code);
  if (waiting !== undefined) return waiting;
  if (await answered()) return undefined;
  return requestLoanAccess(world, code, time);
}

/** Step 3, before the click: Brackenridge's application request is waiting in the inbox. */
export async function ensureApplication(world: World): Promise<string | undefined> {
  const day = on(world, DAY.apply);
  await prepareSmallBusinessLoan(day);
  return askOnce(day, "S2", "10:00");
}

/** Step 3. Northwind approves S2: four reads, 30 days, "credit decision". */
export async function approveApplication(world: World) {
  const request = await ensureApplication(world);
  if (request === undefined) throw new Error("S2 is already on record");
  return approveLoanRequest(on(world, DAY.apply), request, "10:20");
}

/** Step 4. Brackenridge reads the four resources at source and assesses. */
export const assessment = (world: World) => assess(on(world, DAY.apply), "11:00");

/** Step 5. Brackenridge approves with covenants and writes three documents back. */
export const decision = (world: World) => decide(on(world, DAY.decision), "15:00");

/** Step 6, before the click: Brackenridge's monitoring request, sent with the decision. */
export async function ensureMonitoringRequest(world: World): Promise<string | undefined> {
  const day = on(world, DAY.decision);
  return askOnce(day, "S3", "15:05");
}

/** Step 6. Northwind approves S3: a quarterly read of the cash flow while the loan is open. */
export async function approveMonitoring(world: World) {
  const request = await ensureMonitoringRequest(world);
  if (request === undefined) throw new Error("S3 is already on record");
  const day = on(world, DAY.decision);
  const approval = await approveLoanRequest(day, request, "15:30");
  await clearAccessEnded(day);
  return approval;
}

/**
 * Brackenridge's requests waiting for an answer, as the wallet's page opens: the application's
 * from the start, the quarterly read's once the decision is in. One in `declined` has just been
 * told no, and Brackenridge does not ask again by itself.
 */
export async function requestsWaiting(world: World, declined: ReadonlySet<LoanGrantCode>) {
  if (!declined.has("S2")) await ensureApplication(world);
  const delivered = await readDelivered(world);
  if (delivered.decision !== undefined && !declined.has("S3")) {
    await ensureMonitoringRequest(world);
  }
  const pending: ("S2" | "S3")[] = [];
  for (const code of ["S2", "S3"] as const) {
    if ((await pendingRequest(world, code)) !== undefined) pending.push(code);
  }
  return { pending, rows: await loanGrantRows(world) };
}

/**
 * Step 7, before the click. One quarter on (the simulated calendar): Northwind's back office ends
 * S2 (its 30 days ran out) and Alder's brings the cash flow record up to date. Doing it again
 * changes nothing.
 */
export async function quarterArrives(world: World) {
  const day = on(world, DAY.quarter);
  const expired = await expireLoanGrants(day, "00:05");
  const months = monthsUpTo(day, DAY.cashFlow, DAY.quarter, DAY.decision);
  const latest = (await cashFlowVersions(day)).at(-1);
  if (latest === undefined || latest.asOf.getTime() < dateOf(day, DAY.quarter).getTime()) {
    await publishCashFlow(day, months, "06:00");
  }
  return { expired, months: months.length };
}

/** Is there a loan whose quarter can come round: S1 and S3 both in force? */
export async function loanIsOpen(world: World): Promise<boolean> {
  const grants = await Promise.all([loanGrant(world, "S1"), loanGrant(world, "S3")]);
  return grants.every((grant) => grant?.state === "active");
}

/** Step 7. Brackenridge reads the record under S3 for the covenant test. */
export async function quarterStep(world: World) {
  const arrived = await quarterArrives(world);
  return { ...arrived, test: await testQuarter(on(world, DAY.quarter), 1, "09:30") };
}

/** Step 8. Two years on the loan is repaid; Northwind withdraws S3, and Brackenridge's next read is refused. */
export async function repaidStep(world: World) {
  const day = on(world, DAY.repaid);
  await expireLoanGrants(day, "00:05");
  const acls = await withdrawLoanGrant(day, "S3", "16:00");
  const reread = await readAgain(day);
  return { acls, reread };
}

/**
 * Northwind withdraws S3 with the loan still open, which it may do at any time. Brackenridge
 * notes the date: under the loan agreement Northwind now sends a signed compliance certificate each
 * quarter. The status is what its next read answers: refused, unless the application's 30 days (S2)
 * still run, which cover the same record.
 */
export async function withdrawMonitoring(world: World) {
  const acls = await withdrawLoanGrant(world, "S3", "16:00");
  const reread = await readAgain(world);
  await noteAccessEnded(world);
  return { acls, reread };
}

/** The loan grants as the wallet's sharing screen lists them. */
export async function loanGrantRows(world: World) {
  const records = await grantRecords(world);
  return LOAN_GRANT_CODES.map((code) => ({
    code,
    record: records.find((record) => record.policy === loanPolicyUrl(world, code)),
    spec: LOAN_GRANTS[code],
  }));
}

/** The cash flow record as Northwind sees it. */
export const holderCashFlow = (world: World) => readCashFlow(world, HOLDER);

export { pendingRequest, readDelivered };
