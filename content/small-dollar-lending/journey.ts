// AUTHORED-BY Claude Opus 5.5
/**
 * What each of the twelve steps of flows.md section 4 does to the pods, as plain functions over a
 * `World`. The pages call them (the wallet as Maya; Trueline, Ledgerly, Alder, Quillon, Finchly and
 * Swiftline as themselves); Finchly's back office reacts to the withdrawal through `agents.ts`; the
 * headless test runs them in order against the real wasm. Copy lives in `tour.ts`.
 *
 * Every step that writes is idempotent: run again, it finds its result in the pods and stops.
 */

import {
  buildAdverseActionNotice,
  buildClosedEndCreditDisclosure,
  buildDeliveredDocument,
  buildPayoutInstruction,
  CashFlowCredential,
  ClosedEndCreditDisclosure,
  DeliveredDocument,
  EmploymentIncomeCredential,
  MORT,
  PayoutInstruction,
} from "@mortgage/data-model";
import { checkDecision } from "@mortgage/demo-kit/decision";
import { takeBackDeclined, wasDeclined } from "@mortgage/demo-kit/declined";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { locked, withGrantLock } from "../mortgage/grant-lock.js";
import { membersOf } from "../mortgage/grants.js";
import { checkAtSource } from "../mortgage/issuers.js";
import { shareInOwnPod } from "../mortgage/messages.js";
import { refusalOf } from "../mortgage/reads.js";
import {
  at,
  dateOf,
  PodRequestError,
  podUrl,
  putResource,
  readDataset,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { inquireScore, messageAbout, send } from "./exchange.js";
import {
  APPLICATION,
  CASH_FLOW,
  CONTACTS,
  CREDIT,
  CREDIT_AFTER,
  DAY,
  EMPLOYMENT,
  INCOME_STREAMS,
  LOAN,
  loanTerms,
  MAYA,
  PAYMENT_DAYS,
  PAYOUT,
  PERSON,
  POLICY,
  usd,
  VALID_DAYS,
} from "./facts.js";
import {
  applyLendingExpiries,
  askAndApprove,
  CREDENTIAL_PATHS,
  DOCUMENT_PATHS,
  type FinchlyGrant,
  type GrantState,
  isActive,
  isInForce,
  LENDING_GRANTS,
  type LendingGrantCode,
  lendingGrantRecords,
  mayaUrl,
  oneTimeState,
  recordPayoutUsed,
  reviewLendingGrants,
  wasUsed,
  withdrawLendingGrant,
} from "./grants.js";
import { anchorField, issueToMaya } from "./issuers.js";
import { prepareSmallDollarLending } from "./prepare.js";
import {
  type LendingQuote,
  openChallenge,
  PREQUALIFYING_LENDERS,
  type PrequalifyingLender,
  presentProofs,
  readQuote,
  unreadPresentation,
  verifyQuote,
} from "./prequalification.js";

const maya = (world: World) => world.fetchAs(MAYA);
const has = async (world: World, owner: PodOwner, url: string) =>
  (await statusOf(world.fetchAs(owner), url)) === 200;

// --- Step 1 --------------------------------------------------------------------------------------

export interface VaultView {
  /** The drawers in Maya's pod. */
  readonly drawers: readonly string[];
  /** What `credentials/` holds. */
  readonly credentials: readonly string[];
}

/** Step 1. Maya opens her wallet: the pod and its drawers. Prepares the story the first time. */
export async function openVault(world: World): Promise<VaultView> {
  await prepareSmallDollarLending(world);
  const root = mayaUrl(world);
  const drawers = (await membersOf(maya(world), root)).map((url) => url.slice(root.length));
  const credentials = (await membersOf(maya(world), mayaUrl(world, "credentials/"))).map((url) =>
    url.slice(root.length),
  );
  return { credentials, drawers };
}

// --- Steps 2 to 5: the issuers -------------------------------------------------------------------

/** What each issuer files last about its delivery to Maya: its record of it (`issued/`). */
export const LAST_ISSUED = Object.freeze({
  S1: ["idv", "maya-identity"],
  S2: ["payroll", "maya-employment-income-anchor"],
  S3: ["bank", "maya-returned-payments-anchor"],
  S4: ["bureau", "maya-credit-summary"],
  repayment: ["fintech-lender", "maya-repayment-history"],
} as const satisfies Readonly<Record<string, readonly [PodOwner, string]>>);

/** Has an issuer delivered in full: the record, its anchors and what it keeps of them? */
export function delivered(world: World, delivery: keyof typeof LAST_ISSUED): Promise<boolean> {
  const [issuer, record] = LAST_ISSUED[delivery];
  return has(world, issuer, podUrl(world, issuer, `issued/${record}`));
}

/** One issuer's slot is asked for and approved, then the credential (and its anchors) written. */
async function deliver(
  world: World,
  code: "S1" | "S2" | "S3" | "S4",
  times: readonly [string, string, string],
  issue: () => Promise<void>,
): Promise<boolean> {
  await askAndApprove(world, code, [times[0], times[1]]);
  if (await delivered(world, code)) return false;
  await issue();
  return true;
}

/** Step 2. Trueline Identity checks Maya once and writes an identity credential to her pod. */
export function verifyIdentity(world: World): Promise<boolean> {
  return deliver(world, "S1", ["09:00", "09:02", "09:05"], async () => {
    await issueToMaya(world, {
      claims: {
        address: PERSON.address,
        birthDate: PERSON.birthDate,
        kind: "identity-credential",
        name: PERSON.name,
        taxIdLast4: PERSON.taxIdLast4,
      },
      issuer: "idv",
      kind: "identity-credential",
      path: CREDENTIAL_PATHS.identity,
      record: "maya-identity",
      time: "09:05",
      validDays: VALID_DAYS.identity,
    });
  });
}

/** Step 3. Ledgerly states Maya's income, and signs the anchor of its hidden value. */
export function shareIncome(world: World): Promise<boolean> {
  return deliver(world, "S2", ["09:20", "09:22", "09:25"], async () => {
    const credential = await issueToMaya(world, {
      claims: {
        employer: { name: EMPLOYMENT.employerName },
        jobTitle: EMPLOYMENT.jobTitle,
        kind: "employment-income-credential",
        monthlyGrossIncomeUsd: EMPLOYMENT.monthlyGrossIncomeUsd,
        startDate: EMPLOYMENT.startDate,
      },
      issuer: "payroll",
      kind: "employment-income-credential",
      path: CREDENTIAL_PATHS.income,
      record: "maya-employment-income",
      time: "09:25",
      validDays: VALID_DAYS.income,
    });
    await anchorField(
      world,
      "payroll",
      credential,
      MORT.monthlyGrossIncomeUsd,
      CREDENTIAL_PATHS.incomeAnchor,
      { record: "maya-employment-income-anchor", time: "09:25", validDays: VALID_DAYS.income },
    );
  });
}

/** Step 4. Alder Bank summarises Maya's account, and anchors the score and the returned payments. */
export function shareCashFlow(world: World): Promise<boolean> {
  return deliver(world, "S3", ["09:40", "09:42", "09:45"], async () => {
    const credential = await issueToMaya(world, {
      claims: {
        accountLast4: CASH_FLOW.accountLast4,
        averageDailyBalanceUsd: CASH_FLOW.averageDailyBalanceUsd,
        balanceUsd: CASH_FLOW.balanceUsd,
        bankName: CASH_FLOW.bankName,
        cashFlowScoreValue: CASH_FLOW.cashFlowScoreValue,
        depositStreams: CASH_FLOW.depositStreams.map((stream) => ({ ...stream })),
        kind: "cash-flow-credential",
        nsf90Count: CASH_FLOW.nsf90Count,
        observationMonths: CASH_FLOW.observationMonths,
      },
      issuer: "bank",
      kind: "cash-flow-credential",
      path: CREDENTIAL_PATHS.cashFlow,
      record: "maya-cash-flow",
      time: "09:45",
      validDays: VALID_DAYS.cashFlow,
    });
    const options = { time: "09:45", validDays: VALID_DAYS.cashFlow };
    await anchorField(
      world,
      "bank",
      credential,
      MORT.cashFlowScoreValue,
      CREDENTIAL_PATHS.cashFlowAnchor,
      { ...options, record: "maya-cash-flow-score-anchor" },
    );
    await anchorField(
      world,
      "bank",
      credential,
      MORT.nsf90Count,
      CREDENTIAL_PATHS.returnedPaymentsAnchor,
      { ...options, record: "maya-returned-payments-anchor" },
    );
  });
}

/** Step 5. Quillon adds its view: a score of 612 from a thin file. */
export function shareCreditSummary(world: World): Promise<boolean> {
  return deliver(world, "S4", ["10:00", "10:02", "10:05"], async () => {
    await issueToMaya(world, {
      claims: {
        creditScoreValue: CREDIT.creditScoreValue,
        kind: "credit-score-credential",
        totalMonthlyDebtUsd: CREDIT.totalMonthlyDebtUsd,
      },
      issuer: "bureau",
      kind: "credit-score-credential",
      path: CREDENTIAL_PATHS.creditSummary,
      record: "maya-credit-summary",
      time: "10:05",
      validDays: VALID_DAYS.credit,
    });
  });
}

// --- Step 6 --------------------------------------------------------------------------------------

/**
 * Step 6. Both lenders open a challenge; Maya's wallet proves each lender's thresholds; each lender
 * checks the proofs and keeps its answer in its own pod. Alder decides on the credit score, so Maya
 * also gives grant A1 (Quillon may read Maya's authorisation for Alder; Alder
 * may deliver its decision into `loans/alder/`). Returns the two answers.
 */
export async function proveToTwoLenders(world: World): Promise<LendingQuote[]> {
  const quotes = await prequalifyWithBoth(world);
  await authoriseAlderCheck(world);
  return quotes;
}

/** Step 6 after a page closed in the middle of it: only what is still missing is done. */
export async function finishProving(world: World): Promise<void> {
  for (const lender of PREQUALIFYING_LENDERS)
    if ((await readQuote(world, lender)) === undefined) await prequalify(world, lender);
  await authoriseAlderCheck(world);
}

/** Step 6's proofs and quotes. Grants nothing, so the wallet may run it outside its grant queue. */
export async function prequalifyWithBoth(world: World): Promise<LendingQuote[]> {
  const quotes: LendingQuote[] = [];
  for (const lender of PREQUALIFYING_LENDERS) quotes.push(await prequalify(world, lender));
  return quotes;
}

async function prequalify(world: World, lender: PrequalifyingLender): Promise<LendingQuote> {
  // An answer the lender has not looked at yet, left by a page that closed, still counts.
  const answer = await unreadPresentation(world, lender);
  if (answer === undefined) await openChallenge(world, lender);
  const presentation = answer ?? (await presentProofs(world, lender));
  const time = lender === PREQUALIFYING_LENDERS[0] ? "10:20" : "10:22";
  const quote = await verifyQuote(world, lender, presentation, time);
  if (!quote.qualified) throw new Error(`${lender}: ${quote.errors.join("; ")}`);
  return quote;
}

/** An interrupted approval still needs finishing. A completed check stays ended. */
export const alderCheckState = locked(async function alderCheckState(world: World) {
  const record = (await lendingGrantRecords(world)).find(({ code }) => code === "A1");
  if (record?.state === "active" && !(await isInForce(world, "A1"))) return undefined;
  return record?.state;
});

/** Step 6's grant: A1, so Quillon may answer Alder's credit check and Alder may deliver into `loans/alder/`. */
export const authoriseAlderCheck = locked(async function authoriseAlderCheck(world: World) {
  if ((await alderCheckState(world)) === undefined) {
    await askAndApprove(world, "A1", ["10:23", "10:24"]);
  }
});

// --- Step 7 --------------------------------------------------------------------------------------

/**
 * Step 7. Maya applies to Finchly: Finchly asks for grant L1, Maya approves it in her wallet. The
 * agreement, the consent record and the credit-check authorisation are written before the ACL
 * change that lets Finchly read anything.
 */
export async function applyToFinchly(
  world: World,
  confirm = checkDecision(["L1"]),
): Promise<boolean> {
  return withGrantLock(world, async (held) => {
    confirm();
    try {
      const approval = await askAndApprove(held, "L1", ["10:40", "10:42"], confirm);
      confirm();
      takeBackDeclined(["L1"]);
      return approval !== undefined;
    } finally {
      // A no can arrive while even the last write is on its way.
      if (wasDeclined("L1")) await reviewLendingGrants(held);
    }
  });
}

export type DecisionAccess = "none" | "open" | "stopped" | "ended";

/** A permission closed before a decision needs Maya's answer again. */
export async function decisionAccess(world: World): Promise<DecisionAccess> {
  const application = (await reviewLendingGrants(world)).find(({ code }) => code === "L1");
  if (!application) return "none";
  if (application.state === "active") return "open";
  if (application.state === "revoked" && !(await has(world, "fintech-lender", decisionUrl(world))))
    return "stopped";
  return "ended";
}

// --- Step 8 --------------------------------------------------------------------------------------

/** One rule of a model: what Finchly read, what it asks for, and whether the value passes. */
export interface ModelCheck {
  readonly label: string;
  readonly value: string;
  readonly needs: string;
  readonly passed: boolean;
  /** Who vouches for the value. */
  readonly source: string;
}

export interface ModelOutcome {
  readonly approved: boolean;
  readonly checks: readonly ModelCheck[];
}

export interface DecisionInput {
  readonly score: number;
  /** Before tax, from the payroll record. */
  readonly income: number;
  readonly cashFlowScore: number;
  readonly returnedPayments: number;
  /** After tax, as it reaches the account each month. */
  readonly takeHome: number;
  /** Monthly payments on the accounts the credit file shows. */
  readonly monthlyDebt: number;
}

export interface FinchlyDecision {
  /** The credit score alone, against the 640 cut-off. */
  readonly bureauOnly: ModelOutcome;
  /** The score with income and cash flow. */
  readonly withCashFlow: ModelOutcome;
  /** Can she repay it: the payment against take-home pay, and what is left to live on. */
  readonly affordability: ModelOutcome;
  /** The same loan over six months, and why Finchly does not offer it. */
  readonly shorterTerm: { readonly paymentAmountUsd: number; readonly affordable: boolean };
  /** Why the score is low, as Quillon's report gives it. */
  readonly scoreFactors: readonly string[];
  /** The bank's figures Finchly read, for the credit desk. */
  readonly read: DecisionInput & { readonly averageBalance: number };
  /** Finchly's own record of the decision. */
  readonly record: string;
}

const decisionUrl = (world: Pick<World, "podOrigin">) =>
  podUrl(world, "fintech-lender", "loans/fl-2048-decision");

const percent = (share: number) => `${Math.round(share * 1000) / 10}%`;
const outcomeOf = (checks: readonly ModelCheck[]): ModelOutcome => ({
  approved: checks.every((check) => check.passed),
  checks,
});

/** Can the applicant afford a loan with this payment each month? */
export function affordable(
  input: Pick<DecisionInput, "takeHome" | "monthlyDebt">,
  monthlyPayment: number,
): ModelOutcome {
  const share = monthlyPayment / input.takeHome;
  const left = input.takeHome - APPLICATION.monthlyRentUsd - input.monthlyDebt - monthlyPayment;
  const spare = Math.round(left) - APPLICATION.monthlyOtherSpendingUsd;
  return outcomeOf([
    {
      label: "Payment as a share of take-home pay",
      needs: `${percent(POLICY.maximumPaymentShare)} or less`,
      passed: share <= POLICY.maximumPaymentShare,
      source: "Alder Bank",
      value: percent(share),
    },
    {
      label: "Left each month after rent, debts and this loan",
      needs: `${usd(POLICY.minimumLeftToLiveOnUsd)} or more`,
      passed: left >= POLICY.minimumLeftToLiveOnUsd,
      source: "Alder Bank, Quillon; rent as Maya states it",
      value: usd(Math.round(left)),
    },
    {
      label: "Still spare after her other usual spending",
      needs: `${usd(POLICY.minimumSpareUsd)} or more`,
      passed: spare >= POLICY.minimumSpareUsd,
      source: `${usd(APPLICATION.monthlyOtherSpendingUsd)} a month, as Maya states it`,
      value: usd(spare),
    },
  ]);
}

/** The two models and the affordability check, as plain rules over the values Finchly read. */
export function decide(
  input: DecisionInput,
): Pick<FinchlyDecision, "bureauOnly" | "withCashFlow" | "affordability" | "shorterTerm"> {
  const shorter = loanTerms(LOAN.numberOfPayments / 2);
  return {
    affordability: affordable(input, LOAN.monthlyEquivalentUsd),
    bureauOnly: outcomeOf([
      {
        label: "Credit score",
        needs: `${POLICY.bureauMinimumScore} or more`,
        passed: input.score >= POLICY.bureauMinimumScore,
        source: "Quillon",
        value: String(input.score),
      },
    ]),
    shorterTerm: {
      affordable: affordable(input, shorter.monthlyEquivalentUsd).approved,
      paymentAmountUsd: shorter.paymentAmountUsd,
    },
    withCashFlow: outcomeOf([
      {
        label: "Credit score",
        needs: `${POLICY.minimumBureauScoreWithCashFlow} or more`,
        passed: input.score >= POLICY.minimumBureauScoreWithCashFlow,
        source: "Quillon",
        value: String(input.score),
      },
      {
        label: "Income a month, before tax",
        needs: `${usd(POLICY.minimumMonthlyIncomeUsd)} or more`,
        passed: input.income >= POLICY.minimumMonthlyIncomeUsd,
        source: "Ledgerly",
        value: usd(input.income),
      },
      {
        label: "Cash-flow score",
        needs: `${POLICY.minimumCashFlowScore} or more`,
        passed: input.cashFlowScore >= POLICY.minimumCashFlowScore,
        source: "Alder Bank",
        value: String(input.cashFlowScore),
      },
      {
        label: "Returned payments, 90 days",
        needs: "None",
        passed: input.returnedPayments <= POLICY.maximumReturnedPayments,
        source: "Alder Bank",
        value: input.returnedPayments === 0 ? "None" : String(input.returnedPayments),
      },
    ]),
  };
}

/**
 * Step 8, when Finchly's decision screen opens: Finchly checks the three credentials at source
 * (it reads them under L1), asks Quillon for the score, and runs both models and the affordability
 * check. Finchly keeps the
 * outcome in its own pod. Without L1 the pod refuses the first read, and the refusal is thrown.
 */
export async function finchlyDecides(world: World): Promise<FinchlyDecision> {
  const fetcher = world.fetchAs("fintech-lender");
  const checks = [
    { issuer: "idv", kind: "identity-credential", path: CREDENTIAL_PATHS.identity },
    { issuer: "payroll", kind: "employment-income-credential", path: CREDENTIAL_PATHS.income },
    { issuer: "bank", kind: "cash-flow-credential", path: CREDENTIAL_PATHS.cashFlow },
  ] as const;
  for (const check of checks) {
    const outcome = await checkAtSource(
      world,
      "fintech-lender",
      mayaUrl(world, check.path),
      check.kind,
      [check.issuer],
      "11:00",
    );
    if (!outcome.result.verified) {
      throw new Error(
        `${check.path} failed its check at source: ${outcome.result.errors.map((e) => e.code).join(", ")}`,
      );
    }
  }
  const income = new EmploymentIncomeCredential(
    mayaUrl(world, CREDENTIAL_PATHS.income),
    await readDataset(fetcher, mayaUrl(world, CREDENTIAL_PATHS.income)),
    DataFactory,
  ).credentialSubject.monthlyGrossIncomeUsd;
  const cashFlow = new CashFlowCredential(
    mayaUrl(world, CREDENTIAL_PATHS.cashFlow),
    await readDataset(fetcher, mayaUrl(world, CREDENTIAL_PATHS.cashFlow)),
    DataFactory,
  ).credentialSubject;
  const report = await inquireScore(world, "fintech-lender", ["11:02", "11:03"]);
  const scored = report.scores[0];
  if (scored === undefined) throw new Error("Quillon's report holds no score");
  if (report.totalMonthlyDebtUsd === undefined) {
    throw new Error("Quillon's report gives no monthly debt payments");
  }
  const score = scored.score;
  const input: DecisionInput = {
    cashFlowScore: cashFlow.cashFlowScoreValue,
    income,
    monthlyDebt: report.totalMonthlyDebtUsd,
    returnedPayments: cashFlow.nsf90Count,
    score,
    takeHome: cashFlow.depositStreams.reduce((sum, stream) => sum + stream.monthlyAmountUsd, 0),
  };
  const models = decide(input);
  const say = (outcome: ModelOutcome, yes: string, no: string) => (outcome.approved ? yes : no);
  const record = await putResource(
    fetcher,
    buildDeliveredDocument({
      creator: webid(world, "fintech-lender"),
      description: `Score alone: ${say(models.bureauOnly, "approved", "declined")} (score ${score}, cut-off ${POLICY.bureauMinimumScore}). Score and cash flow: ${say(models.withCashFlow, "approved", "declined")} (income ${usd(income)}, cash-flow score ${input.cashFlowScore}, returned payments in 90 days: ${input.returnedPayments}). Affordability: ${say(models.affordability, "passed", "failed")} (${models.affordability.checks.map((check) => `${check.label.toLowerCase()} ${check.value}`).join("; ")}; stated rent ${usd(APPLICATION.monthlyRentUsd)}, stated other spending ${usd(APPLICATION.monthlyOtherSpendingUsd)}).`,
      identifier: LOAN.loanNumber,
      iri: decisionUrl(world),
      issued: at(world, "11:04"),
      loanNumber: LOAN.loanNumber,
      name: "Credit decision",
    }),
  );
  return {
    ...models,
    read: { ...input, averageBalance: cashFlow.averageDailyBalanceUsd },
    record,
    scoreFactors: [...scored.keyFactors],
  };
}

/**
 * Step 8, "Accept": Maya gives Finchly its second permission, to look after the loan (L3), and
 * Finchly writes the closed-end credit disclosure into her pod under it (Reg Z).
 */
export async function acceptLoan(world: World): Promise<string> {
  const url = mayaUrl(world, DOCUMENT_PATHS.disclosure);
  const fetcher = world.fetchAs("fintech-lender");
  if (await has(world, MAYA, url)) return url;
  if (!(await has(world, "fintech-lender", decisionUrl(world)))) {
    throw new Error("Finchly has not decided yet");
  }
  await askAndApprove(world, "L3", ["11:08", "11:09"]);
  return putResource(
    fetcher,
    buildClosedEndCreditDisclosure({
      amountFinancedUsd: LOAN.amountFinancedUsd,
      annualPercentageRate: LOAN.annualPercentageRate,
      borrower: webid(world, MAYA),
      creator: webid(world, "fintech-lender"),
      description:
        "Truth in Lending disclosure. You are not required to complete this agreement merely because you have received these disclosures. You may pay early without a penalty. Late charge: none. Security: none; this loan is unsecured.",
      financeChargeUsd: LOAN.financeChargeUsd,
      iri: url,
      issued: at(world, "11:10"),
      loanNumber: LOAN.loanNumber,
      name: "Closed-end credit disclosure",
      numberOfPayments: LOAN.numberOfPayments,
      paymentAmountUsd: LOAN.paymentAmountUsd,
      paymentIntervalDays: LOAN.paymentIntervalDays,
      totalOfPaymentsUsd: LOAN.totalOfPaymentsUsd,
    }),
  );
}

/** Maya reads the disclosure in her own pod. */
export async function readDisclosure(world: World): Promise<ClosedEndCreditDisclosure | undefined> {
  const url = mayaUrl(world, DOCUMENT_PATHS.disclosure);
  if (!(await has(world, MAYA, url))) return undefined;
  return new ClosedEndCreditDisclosure(url, await readDataset(maya(world), url), DataFactory);
}

// --- Step 9 --------------------------------------------------------------------------------------

/** The Equal Credit Opportunity Act notice (Regulation B, 12 CFR 1002.9(b)(1)), agency last. */
export const ECOA_NOTICE = Object.freeze([
  "The federal Equal Credit Opportunity Act prohibits creditors from discriminating against credit applicants on the basis of race, color, religion, national origin, sex, marital status, age (provided the applicant has the capacity to enter into a binding contract); because all or part of the applicant's income derives from any public assistance program; or because the applicant has in good faith exercised any right under the Consumer Credit Protection Act.",
  "A real notice then names the federal agency that administers compliance with this law concerning the creditor, with its address. Alder Bank is fictional, so none is named.",
] as const);

/** What the applicant may ask of the bureau whose score was used (FCRA, section 615(a)). */
export const REPORT_RIGHTS = `Quillon supplied the report and the score. It did not make this decision and cannot say why it was made. You have the right to a free copy of your credit report from Quillon if you ask within 60 days, and to dispute with Quillon anything in it that is inaccurate or incomplete. ${CONTACTS.quillon}. ${CONTACTS.quillonPhone}.`;

export const ADVERSE_ACTION_REASONS = Object.freeze([
  `Length of credit history. Your oldest account is only ${CREDIT.historyMonths} months old.`,
  `Limited number of credit accounts. Your file shows ${CREDIT.tradeLines} accounts paid as agreed.`,
]);

const alderDecisionUrl = (world: Pick<World, "podOrigin">) =>
  podUrl(world, "bank", "decisions/maya");

/**
 * Step 9, when Alder's Personal loans page opens: Alder's model checks the credit file only. It
 * asks Quillon for the score under Maya's authorisation, declines below 640, and delivers a notice
 * of adverse action with its reasons and the score it used into `loans/alder/` (grant A1). Maya's
 * wallet then ends A1: the notice has arrived, and nothing else is to come. Returns the notice's
 * URL, or `undefined` when the model approves.
 */
export async function alderDecides(world: World): Promise<string | undefined> {
  const notice = mayaUrl(world, DOCUMENT_PATHS.adverseAction);
  // On a return visit the notice may already be there. Confirm the wallet finished closing
  // both permissions before the bank or the guide can say the decision is complete.
  const delivered = async () => {
    if (!(await has(world, MAYA, notice)))
      throw new Error("The notice has not reached Maya's vault.");
    await applyLendingExpiries(world, "11:23");
    if (!(await has(world, MAYA, mayaUrl(world, "consents/a1-expired"))))
      throw new Error("The wallet has not recorded the end of Alder's access.");
    return notice;
  };
  const fetcher = world.fetchAs("bank");
  if (await has(world, "bank", alderDecisionUrl(world))) {
    const record = new DeliveredDocument(
      alderDecisionUrl(world),
      await readDataset(fetcher, alderDecisionUrl(world)),
      DataFactory,
    );
    if (!record.description.startsWith("Declined")) return undefined;
    // Decided, but the page may have closed before the permissions ended with the notice.
    return delivered();
  }
  const report = await inquireScore(world, "bank", ["11:20", "11:21"]);
  const score = report.scores[0];
  if (score === undefined) throw new Error("Quillon's report holds no score");
  const approved = score.score >= POLICY.bureauMinimumScore;
  if (!approved && !(await has(world, MAYA, notice))) {
    await putResource(
      fetcher,
      buildAdverseActionNotice({
        borrower: webid(world, MAYA),
        creator: webid(world, "bank"),
        description: `${CONTACTS.alder}. ${ECOA_NOTICE.join(" ")} ${REPORT_RIGHTS}`,
        iri: notice,
        issued: at(world, "11:22"),
        name: "Notice of action taken: personal loan",
        reasons: [...ADVERSE_ACTION_REASONS],
        score: {
          created: score.created,
          keyFactors: [...score.keyFactors],
          score: score.score,
          scoreModel: MORT.ScoreModel_FICO8,
          source: "Quillon",
        },
      }),
    );
  }
  await putResource(
    fetcher,
    buildDeliveredDocument({
      creator: webid(world, "bank"),
      description: `${approved ? "Approved" : "Declined"}: bureau score ${score.score}, cut-off ${POLICY.bureauMinimumScore}. Alder's loan policy does not use cash flow.`,
      iri: alderDecisionUrl(world),
      issued: at(world, "11:22"),
      loanNumber: LOAN.loanNumber,
      name: "Personal loan decision",
    }),
  );
  if (approved) return undefined;
  return delivered();
}

// --- Step 10 -------------------------------------------------------------------------------------

const receiptUrl = (world: Pick<World, "podOrigin">) => podUrl(world, "payout", "payouts/fl-2048");

export interface PayoutOutcome {
  readonly instruction: string;
  readonly receipt: string;
  readonly confirmation?: string;
}

/**
 * Step 10, "Authorise the payout": Maya's wallet writes the payout instruction and gives Swiftline
 * the one-time grant L2; Swiftline reads the instruction once (the runtime closes the grant after
 * that read), pays the card, keeps its receipt and confirms to Finchly. Maya's wallet then records
 * the grant as used.
 */
export const authorisePayout = locked(async function authorisePayout(
  world: World,
): Promise<PayoutOutcome> {
  const instruction = mayaUrl(world, DOCUMENT_PATHS.payoutInstruction);
  if (await has(world, "payout", receiptUrl(world))) {
    // Paid, but the page may have closed before Finchly was told, or the wallet recorded the end.
    const confirmation = await finishPayout(world);
    return { confirmation, instruction, receipt: receiptUrl(world) };
  }
  // Swiftline opened the instruction and the page closed before it paid: it has to ask again.
  if ((await oneTimeState(world, "L2")) === "used") await recordPayoutUsed(world);
  if (!(await has(world, MAYA, instruction))) {
    await putResource(
      maya(world),
      buildPayoutInstruction({
        accountLast4: PAYOUT.accountLast4,
        amountUsd: LOAN.amountFinancedUsd,
        cardIssuer: PAYOUT.cardIssuer,
        creator: webid(world, MAYA),
        iri: instruction,
        issued: at(world, "14:40"),
        loanNumber: LOAN.loanNumber,
        name: "Pay my loan to my debit card",
      }),
    );
  }
  await askAndApprove(world, "L2", ["14:41", "14:42"]);
  return swiftlinePays(world);
});

/** Swiftline's half: one read of the instruction, the payment, the receipt and the confirmation. */
export async function swiftlinePays(world: World): Promise<PayoutOutcome> {
  const fetcher = world.fetchAs("payout");
  const instruction = mayaUrl(world, DOCUMENT_PATHS.payoutInstruction);
  const read = new PayoutInstruction(
    instruction,
    await readDataset(fetcher, instruction),
    DataFactory,
  );
  const receipt = await putResource(
    fetcher,
    buildDeliveredDocument({
      about: instruction,
      creator: webid(world, "payout"),
      description: `Paid ${usd(read.amountUsd)} by push to card to the ${read.cardIssuer} card ending ${read.accountLast4}. Swiftline opened one record, once: the payout instruction.`,
      identifier: read.loanNumber,
      iri: receiptUrl(world),
      issued: at(world, "14:45"),
      loanNumber: read.loanNumber,
      name: "Payout receipt",
    }),
  );
  const confirmation = await finishPayout(world);
  return { confirmation, instruction, receipt };
}

async function finishPayout(world: World): Promise<string> {
  const confirmation = await confirmPayout(world);
  await recordPayoutUsed(world);
  return confirmation;
}

/** Swiftline lets Finchly read the receipt and tells it so, once. Returns the message. */
async function confirmPayout(world: World): Promise<string> {
  const receipt = receiptUrl(world);
  const kind = MORT.MessageKind_PayoutConfirmation;
  const told = await messageAbout(world, "fintech-lender", kind, receipt);
  if (told !== undefined) return told;
  await shareInOwnPod(world, "payout", "payouts/fl-2048", ["fintech-lender"]);
  return send(world, {
    from: "payout",
    kind,
    objects: [receipt],
    summary: `Loan ${LOAN.loanNumber}: ${usd(LOAN.amountFinancedUsd)} paid out to the card ending ${PAYOUT.accountLast4}`,
    time: "14:46",
    to: "fintech-lender",
  });
}

/** Swiftline tries the instruction again: the one-time grant is closed, so the pod refuses. */
export function swiftlineReadsAgain(world: World): Promise<number> {
  return statusOf(world.fetchAs("payout"), mayaUrl(world, DOCUMENT_PATHS.payoutInstruction));
}

/** Swiftline's receipt, as it keeps it (undefined before step 10). */
export async function readPayoutReceipt(world: World): Promise<DeliveredDocument | undefined> {
  if (!(await has(world, "payout", receiptUrl(world)))) return undefined;
  return new DeliveredDocument(
    receiptUrl(world),
    await readDataset(world.fetchAs("payout"), receiptUrl(world)),
    DataFactory,
  );
}

/** A saved receipt can finish its delivery without asking for another read or paying again. */
export const payoutStatus = locked(async function payoutStatus(world: World) {
  const receipt = await readPayoutReceipt(world);
  if (receipt) await finishPayout(world);
  const grant = (await readGrants(world)).find(({ code }) => code === "L2");
  return { grant, receipt };
});

// --- Step 11 -------------------------------------------------------------------------------------

const furnishingUrl = (world: Pick<World, "podOrigin">) =>
  podUrl(world, "fintech-lender", "loans/fl-2048-furnishing");

const updatedFileUrl = (world: Pick<World, "podOrigin">) =>
  podUrl(world, "bureau", "reports/maya-after-fl-2048");

/** Finchly's own record that the loan is repaid: the last thing the year of payments writes. */
const closedUrl = (world: Pick<World, "podOrigin">) =>
  podUrl(world, "fintech-lender", "loans/fl-2048-closed");

/** Has Maya repaid the loan, and has Finchly told Quillon? */
export const loanRepaid = (world: World): Promise<boolean> =>
  has(world, "fintech-lender", closedUrl(world));

/** The scheduled payments, on the days they were made. */
export const PAYMENTS = Object.freeze(
  PAYMENT_DAYS.map((day) => Object.freeze({ amountUsd: LOAN.paymentAmountUsd, day })),
);

/**
 * Quillon opens the history Finchly reported, adds the loan to Maya's file and lets Maya, and
 * nobody else, read the updated summary in Quillon's own store.
 */
async function quillonFiles(world: World, furnishing: string): Promise<void> {
  const fetcher = world.fetchAs("bureau");
  const reported = new DeliveredDocument(
    furnishing,
    await readDataset(fetcher, furnishing),
    DataFactory,
  );
  await putResource(
    fetcher,
    buildDeliveredDocument({
      about: furnishing,
      creator: webid(world, "bureau"),
      description: `Credit file updated. ${reported.description} Accounts on file: ${CREDIT_AFTER.tradeLines}. Length of history: ${CREDIT_AFTER.historyMonths} months. Illustrative credit score: ${CREDIT_AFTER.creditScoreValue}.`,
      iri: updatedFileUrl(world),
      issued: at(world, "09:08"),
      loanNumber: reported.loanNumber,
      name: "Credit file summary",
    }),
  );
  await shareInOwnPod(world, "bureau", "reports/maya-after-fl-2048", [MAYA]);
}

/**
 * Quillon's updated summary, as Maya reads it from Quillon (undefined before step 11). Her own
 * repayment record says whether there is anything to ask for; asking sooner is refused.
 */
export async function readUpdatedFile(world: World): Promise<string | undefined> {
  if (!(await has(world, MAYA, mayaUrl(world, CREDENTIAL_PATHS.repayment)))) return undefined;
  const url = updatedFileUrl(world);
  if ((await statusOf(maya(world), url)) !== 200) return undefined;
  return new DeliveredDocument(url, await readDataset(maya(world), url), DataFactory).description;
}

/**
 * The days in the year of payments on which a permission runs out: the four to add a record, then
 * Finchly's to decide. A page that jumps the year stops at each, so each ends on its own day.
 */
export const EXPIRY_DAYS: readonly number[] = Object.freeze([
  DAY.apply + LENDING_GRANTS.S1.days,
  DAY.apply + LENDING_GRANTS.L1.days,
]);

/** What Maya's wallet does on such a day: it ends whatever has run out. */
export function endWhatRanOut(world: World): Promise<LendingGrantCode[]> {
  return applyLendingExpiries(world, "09:00");
}

/**
 * Step 11, "Make the payments": a year of payments, every one on time. The permissions whose last
 * day passed in that year end first (Maya's wallet ends them). Finchly opens the loan papers for
 * the schedule, then furnishes the history
 * to Quillon, which updates her file, writes a repayment history credential into Maya's pod (under
 * L3) and keeps its pointer. Maya may have ended Finchly's access before. She still owes the
 * payments and Finchly still reports them, from its own loan record; only the repayment record
 * cannot be added to her vault. Finchly's record of the closed loan is written last.
 */
export async function makePayments(world: World): Promise<boolean> {
  if (await loanRepaid(world)) return false;
  await applyLendingExpiries(world, "09:00");
  const start = dateOf(world, DAY.apply);
  const end = dateOf(world, DAY.payoff);
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  const lender = world.fetchAs("fintech-lender");
  // Finchly collects by the schedule in the loan papers Maya holds, while it may open them.
  const papers = mayaUrl(world, DOCUMENT_PATHS.disclosure);
  if (!(await has(world, MAYA, papers))) throw new Error(NO_LOAN);
  const scheduled =
    (await whileAllowed(
      world,
      async () =>
        new ClosedEndCreditDisclosure(papers, await readDataset(lender, papers), DataFactory)
          .numberOfPayments,
    )) ?? LOAN.numberOfPayments;
  const furnishing = await putResource(
    lender,
    buildDeliveredDocument({
      creator: webid(world, "fintech-lender"),
      description: `Repayment history for loan ${LOAN.loanNumber}: ${PAYMENTS.length} of ${scheduled} scheduled payments made on time, none late. Paid in full on ${world.calendar.date(DAY.payoff)}.`,
      identifier: LOAN.loanNumber,
      iri: furnishingUrl(world),
      issued: at(world, "09:06"),
      loanNumber: LOAN.loanNumber,
      name: "Repayment furnishing",
    }),
  );
  await shareInOwnPod(world, "fintech-lender", "loans/fl-2048-furnishing", ["bureau"]);
  const kind = MORT.MessageKind_RepaymentFurnishing;
  if ((await messageAbout(world, "bureau", kind, furnishing)) === undefined)
    await send(world, {
      from: "fintech-lender",
      kind,
      objects: [furnishing],
      summary: `Loan ${LOAN.loanNumber} paid in full, every payment on time: reported to Quillon`,
      time: "09:07",
      to: "bureau",
    });
  await quillonFiles(world, furnishing);
  if (!(await delivered(world, "repayment")))
    await whileAllowed(world, () =>
      issueToMaya(world, {
        claims: {
          end: iso(end),
          kind: "repayment-history-credential",
          late: 0,
          loanNumber: LOAN.loanNumber,
          onTime: PAYMENTS.length,
          scheduled,
          servicedLoan: papers,
          start: iso(start),
        },
        issuer: "fintech-lender",
        kind: "repayment-history-credential",
        path: CREDENTIAL_PATHS.repayment,
        record: "maya-repayment-history",
        time: "09:10",
        validDays: VALID_DAYS.repayment,
      }),
    );
  const added = await delivered(world, "repayment");
  await putResource(
    lender,
    buildDeliveredDocument({
      creator: webid(world, "fintech-lender"),
      description: `Loan ${LOAN.loanNumber} paid in full and closed. ${added ? "Repayment record added to Maya's vault." : "Repayment record not added. Finchly no longer had access to the vault."}`,
      identifier: LOAN.loanNumber,
      iri: closedUrl(world),
      issued: at(world, "09:11"),
      loanNumber: LOAN.loanNumber,
      name: "Loan closed",
    }),
  );
  return true;
}

/** What paying answers before there is a loan. */
export const NO_LOAN = "There is no loan to repay yet. Accept Finchly's offer first.";

/**
 * Something Finchly does in Maya's vault to look after the loan; `undefined` once she has ended
 * that access. Finchly does not ask again when its own note says so (`finchlyReadsAgain`).
 */
async function whileAllowed<T>(world: World, action: () => Promise<T>): Promise<T | undefined> {
  if (await has(world, "fintech-lender", podUrl(world, "fintech-lender", FINCHLY_AGAIN.L3.note)))
    return undefined;
  try {
    return await action();
  } catch (error) {
    if (refusalOf(error) === undefined) throw error;
    return undefined;
  }
}

// --- Step 12 -------------------------------------------------------------------------------------

/**
 * Step 12. Maya withdraws one of Finchly's grants: the one to look after the loan, or (sooner) the
 * one to decide. Finchly's inbox gets the withdrawal.
 */
export async function withdrawFinchly(world: World, code: FinchlyGrant = "L3"): Promise<string[]> {
  if (!(await isActive(world, code))) return [];
  return (await withdrawLendingGrant(world, code, "16:00")).acls;
}

/** What Finchly asks for again once a grant is withdrawn, and the note it keeps of the refusal. */
const FINCHLY_AGAIN: Readonly<
  Record<FinchlyGrant, { asks: string; words: string; note: string; keeps: string }>
> = Object.freeze({
  L1: {
    asks: CREDENTIAL_PATHS.cashFlow,
    keeps: "We keep our own records of any decision we made.",
    note: "loans/fl-2048-decision-access-ended",
    words: "her bank summary",
  },
  L3: {
    asks: DOCUMENT_PATHS.disclosure,
    keeps:
      "We keep our own loan records. We can no longer open or add anything in her vault under this permission.",
    note: "loans/fl-2048-access-ended",
    words: "the loan papers",
  },
});

/**
 * After a withdrawal, Finchly's system asks once more for what that grant covered. Returns the
 * status. The pod refuses (403), and Finchly notes that its access ended; its own records stay.
 */
export async function finchlyReadsAgain(
  world: World,
  code: FinchlyGrant = "L3",
  time = "16:05",
): Promise<number> {
  const again = FINCHLY_AGAIN[code];
  const note = podUrl(world, "fintech-lender", again.note);
  const status = await statusOf(world.fetchAs("fintech-lender"), mayaUrl(world, again.asks));
  if (status === 403 && !(await has(world, "fintech-lender", note))) {
    await putResource(
      world.fetchAs("fintech-lender"),
      buildDeliveredDocument({
        creator: webid(world, "fintech-lender"),
        description: `Maya withdrew Finchly's access. Her vault refused our request for ${again.words}. ${again.keeps}`,
        identifier: LOAN.loanNumber,
        iri: note,
        issued: at(world, time),
        loanNumber: LOAN.loanNumber,
        name: "Access ended",
      }),
    );
  }
  return status;
}

/**
 * Did Maya end Finchly's access before the last payment, which has since been due? Then nothing is
 * left to withdraw, and her wallet lets Finchly try the loan papers instead.
 */
export async function endedBeforePayoff(world: World): Promise<boolean> {
  if (world.day < DAY.payoff) return false;
  const servicing = (await lendingGrantRecords(world)).find((record) => record.code === "L3");
  return (
    servicing?.state === "revoked" &&
    servicing.since.getTime() < dateOf(world, DAY.payoff).getTime()
  );
}

/** Finchly tries the bank summary it decided on (the servicing page's button). */
export function finchlyTriesBankSummary(world: World): Promise<number> {
  return statusOf(world.fetchAs("fintech-lender"), mayaUrl(world, CREDENTIAL_PATHS.cashFlow));
}

// --- Reads for the pages ---------------------------------------------------------------------------

/** What Maya's wallet shows of one credential: its issuer and what it says, read from her pod. */
export interface CredentialCard {
  readonly path: string;
  readonly issuer: string;
  readonly lines: readonly string[];
}

/** The credentials in Maya's pod, read by Maya (anchors left out: they say nothing readable). */
export async function readCredentials(world: World): Promise<CredentialCard[]> {
  const fetcher = maya(world);
  const cards: CredentialCard[] = [];
  const read = async (path: string) => readDataset(fetcher, mayaUrl(world, path));
  if (await has(world, MAYA, mayaUrl(world, CREDENTIAL_PATHS.identity))) {
    await read(CREDENTIAL_PATHS.identity);
    cards.push({
      issuer: "idv",
      lines: [PERSON.name, `Born ${PERSON.birthDate}`, `Tax ID ending ${PERSON.taxIdLast4}`],
      path: CREDENTIAL_PATHS.identity,
    });
  }
  if (await has(world, MAYA, mayaUrl(world, CREDENTIAL_PATHS.income))) {
    const income = new EmploymentIncomeCredential(
      mayaUrl(world, CREDENTIAL_PATHS.income),
      await read(CREDENTIAL_PATHS.income),
      DataFactory,
    ).credentialSubject;
    cards.push({
      issuer: "payroll",
      lines: [
        `${usd(income.monthlyGrossIncomeUsd)} a month before tax`,
        ...INCOME_STREAMS.map((stream) => `${stream.name}: ${usd(stream.monthlyAmountUsd)}`),
      ],
      path: CREDENTIAL_PATHS.income,
    });
  }
  if (await has(world, MAYA, mayaUrl(world, CREDENTIAL_PATHS.cashFlow))) {
    const subject = new CashFlowCredential(
      mayaUrl(world, CREDENTIAL_PATHS.cashFlow),
      await read(CREDENTIAL_PATHS.cashFlow),
      DataFactory,
    ).credentialSubject;
    cards.push({
      issuer: "bank",
      lines: [
        `Cash-flow score ${subject.cashFlowScoreValue} (illustrative)`,
        subject.nsf90Count === 0
          ? "No returned payments in 90 days"
          : `${subject.nsf90Count} returned payments in 90 days`,
        `Average balance ${usd(subject.averageDailyBalanceUsd)} over ${subject.observationMonths} months`,
      ],
      path: CREDENTIAL_PATHS.cashFlow,
    });
  }
  if (await has(world, MAYA, mayaUrl(world, CREDENTIAL_PATHS.creditSummary))) {
    await read(CREDENTIAL_PATHS.creditSummary);
    cards.push({
      issuer: "bureau",
      lines: [
        `Credit score ${CREDIT.creditScoreValue}`,
        `Short history: ${CREDIT.tradeLines} accounts, the older ${CREDIT.historyMonths} months old`,
      ],
      path: CREDENTIAL_PATHS.creditSummary,
    });
  }
  if (await has(world, MAYA, mayaUrl(world, CREDENTIAL_PATHS.repayment))) {
    await read(CREDENTIAL_PATHS.repayment);
    cards.push({
      issuer: "fintech-lender",
      lines: [
        `Loan ${LOAN.loanNumber}: ${PAYMENTS.length} of ${LOAN.numberOfPayments} payments on time`,
        "Paid in full",
      ],
      path: CREDENTIAL_PATHS.repayment,
    });
  }
  return cards;
}

/** One permission on Maya's record, as her wallet shows it. */
export interface GrantView {
  readonly code: string;
  readonly state: GrantState | "unopened";
  readonly to: string;
  /** Does it let the organisation it was given to open anything? */
  readonly reads: boolean;
  /** A one-time permission that its one read closed. */
  readonly used: boolean;
  /** The day of its latest consent record: given, or ended. */
  readonly since: string;
}

/** The grants on Maya's record, with their states, for the sharing screen and the ledger. */
export const readGrants = locked(async function readGrants(world: World): Promise<GrantView[]> {
  const records = await reviewLendingGrants(world);
  return Promise.all(
    records.map(async (record): Promise<GrantView> => {
      // Consent can precede the one read, and the runtime closes the rule before
      // the wallet gets to record that read. Both gaps can outlive the page.
      const access =
        record.code === "L2" && record.state === "active"
          ? await oneTimeState(world, "L2")
          : undefined;
      const used = access === "used" || (record.code === "L2" && (await wasUsed(world, record)));
      return {
        code: record.code,
        reads: [...record.agreement.permissions].some(
          (permission) =>
            permission.assigneeIri === record.agreement.assigneeIri &&
            permission.modes.includes("Read"),
        ),
        since: record.since.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" }),
        state: used ? "expired" : access === "unopened" ? "unopened" : record.state,
        to: record.agreement.assigneeIri,
        used,
      };
    }),
  );
});

export { PodRequestError };
