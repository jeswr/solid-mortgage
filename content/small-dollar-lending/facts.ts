// AUTHORED-BY Claude Opus 5.5
/**
 * The small-dollar lending scenario's fixed facts (flows.md section 4). Maya Torres needs $2,000
 * this week for a car repair. Everything here is fictional: the people, the employer, the
 * accounts, the lenders and the payment service. Ported from jeswr/solid-lending's personas and
 * loan terms: a $2,000 instalment loan over twelve months, one payment every second Monday, after
 * payday.
 */

import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { HOLDERS } from "@mortgage/demo-kit/holders";
import { ACCOUNT_SUMMARY, cashFlowScore, RETURNED_PAYMENTS_90_DAYS } from "./account.js";

/** The tour's demo id (`?tour=small-dollar-lending`, `PodEvent.tour.demo`). */
export const DEMO = "small-dollar-lending";

/** The pod at the centre of the story. */
export const MAYA = HOLDERS.maya.id;

const PAYMENT_INTERVAL_DAYS = 14;
const PAYMENTS_PER_YEAR = 26;

/** Simulated days: the application day, the first payment, and the payoff (the last payment). */
export const DAY = Object.freeze({
  apply: 1,
  firstPayment: 1 + PAYMENT_INTERVAL_DAYS,
  payoff: 1 + PAYMENT_INTERVAL_DAYS * PAYMENTS_PER_YEAR,
});

export const PERSON = Object.freeze({
  address: Object.freeze({
    addressLocality: "Marlow",
    addressRegion: "OH",
    postalCode: "43004",
    streetAddress: "61 Quarry Road, Apt 2B",
  }),
  birthDate: "1994-03-17",
  name: HOLDERS.maya.name,
  short: HOLDERS.maya.short,
  taxIdLast4: "2963",
});

/**
 * The two income streams, both paid through Ledgerly, before tax. Their sum is the stated monthly
 * income. (The bank sees take-home pay: `account.ts`.)
 */
export const INCOME_STREAMS: readonly {
  readonly name: string;
  readonly monthlyAmountUsd: number;
}[] = Object.freeze([
  Object.freeze({ monthlyAmountUsd: 2380, name: "Brightline Staffing payroll" }),
  Object.freeze({ monthlyAmountUsd: 480, name: "Weekend delivery platform payouts" }),
]);

export const EMPLOYMENT = Object.freeze({
  employerName: "Brightline Staffing",
  jobTitle: "Warehouse team lead",
  monthlyGrossIncomeUsd: INCOME_STREAMS.reduce((sum, stream) => sum + stream.monthlyAmountUsd, 0),
  startDate: "2023-02-06",
});

/** Alder Bank's summary of Maya's checking account over six months, computed from `account.ts`. */
export const CASH_FLOW = Object.freeze({
  accountLast4: "3318",
  averageDailyBalanceUsd: ACCOUNT_SUMMARY.averageDailyBalanceUsd,
  balanceUsd: ACCOUNT_SUMMARY.balanceUsd,
  bankName: "Alder Bank",
  cashFlowScoreValue: cashFlowScore(),
  /** What reaches the account each month, after tax. */
  depositStreams: Object.freeze([
    Object.freeze({
      monthlyAmountUsd: ACCOUNT_SUMMARY.payrollMonthlyUsd,
      name: "Brightline Staffing pay",
    }),
    Object.freeze({
      monthlyAmountUsd: ACCOUNT_SUMMARY.deliveryMonthlyUsd,
      name: "Weekend delivery payouts",
    }),
  ]),
  nsf90Count: RETURNED_PAYMENTS_90_DAYS,
  observationMonths: 6,
});

/** One account on Quillon's file. */
export interface TradeLine {
  readonly name: string;
  readonly monthsOpen: number;
  readonly balanceUsd: number;
  readonly monthlyPaymentUsd: number;
}

const TRADE_LINES: readonly TradeLine[] = Object.freeze([
  Object.freeze({ balanceUsd: 380, monthlyPaymentUsd: 45, monthsOpen: 14, name: "Credit card" }),
  Object.freeze({
    balanceUsd: 620,
    monthlyPaymentUsd: 95,
    monthsOpen: 9,
    name: "Furniture installment plan",
  }),
]);

/**
 * Quillon's illustrative score: two points for each month of history, up to 48, and 32 for each
 * account paid as agreed, up to five. Not any real model; it shows only why a short file scores
 * low and what a year of payments adds.
 */
export function illustrativeCreditScore(file: { months: number; accounts: number }): number {
  return 520 + Math.min(file.months, 48) * 2 + Math.min(file.accounts, 5) * 32;
}

const HISTORY_MONTHS = Math.max(...TRADE_LINES.map((line) => line.monthsOpen));

/** Quillon's view: a thin file. */
export const CREDIT = Object.freeze({
  creditScoreValue: illustrativeCreditScore({
    accounts: TRADE_LINES.length,
    months: HISTORY_MONTHS,
  }),
  historyMonths: HISTORY_MONTHS,
  keyFactors: Object.freeze([
    "Length of time accounts have been established",
    "Too few accounts currently paid as agreed",
  ]),
  /** The trade lines on file, for the copy. */
  tradeLines: TRADE_LINES.length,
  tradeLineList: TRADE_LINES,
  totalMonthlyDebtUsd: TRADE_LINES.reduce((sum, line) => sum + line.monthlyPaymentUsd, 0),
});

/** Quillon's file a year later, once Finchly has reported the loan. */
export const CREDIT_AFTER = Object.freeze({
  creditScoreValue: illustrativeCreditScore({
    accounts: TRADE_LINES.length + 1,
    months: HISTORY_MONTHS + 12,
  }),
  historyMonths: HISTORY_MONTHS + 12,
  tradeLines: TRADE_LINES.length + 1,
});

/** What Maya states on Finchly's application; no record in her vault says it. */
export const APPLICATION = Object.freeze({
  monthlyRentUsd: 780,
  /** Food, fuel, phone and everything else she usually spends in a month (`account.ts`). */
  monthlyOtherSpendingUsd: 1180,
  purpose: "Car repair (transmission)",
});

/** The pre-qualification thresholds (step 6) and the decision cut-offs (steps 8 and 9). */
export const POLICY = Object.freeze({
  /** Both lenders' bureau-only cut-off. */
  bureauMinimumScore: 640,
  /** Finchly: the most of Maya's take-home pay one loan's payments may use. */
  maximumPaymentShare: 0.1,
  maximumReturnedPayments: 0,
  /** Finchly: the lowest credit score it lends to when cash flow is strong. */
  minimumBureauScoreWithCashFlow: 580,
  /** Finchly's cash-flow model. */
  minimumCashFlowScore: 660,
  /** Finchly: what must be left each month after rent, debts and the new loan. */
  minimumLeftToLiveOnUsd: 1100,
  minimumMonthlyIncomeUsd: 2200,
  /** Finchly: what must still be spare after her other usual spending. */
  minimumSpareUsd: 100,
});

const APR_PERCENT = 32.9;
const cents = (value: number) => Math.round(value * 100) / 100;

export interface LoanTerms {
  readonly numberOfPayments: number;
  readonly paymentAmountUsd: number;
  readonly totalOfPaymentsUsd: number;
  readonly financeChargeUsd: number;
  /** The payments of an average month: 26 a year, over twelve. */
  readonly monthlyEquivalentUsd: number;
}

/**
 * Level payments every two weeks by the actuarial method. A two-week unit-period has 52 / 2 = 26
 * periods a year (Regulation Z, appendix J(b)(5)(iv)), and the loan has no fee, so the periodic
 * rate is the APR over 26.
 */
export function loanTerms(numberOfPayments: number, amountUsd = 2000): LoanTerms {
  const rate = APR_PERCENT / 100 / PAYMENTS_PER_YEAR;
  const paymentAmountUsd = cents((amountUsd * rate) / (1 - (1 + rate) ** -numberOfPayments));
  const totalOfPaymentsUsd = cents(paymentAmountUsd * numberOfPayments);
  return {
    financeChargeUsd: cents(totalOfPaymentsUsd - amountUsd),
    monthlyEquivalentUsd: cents((paymentAmountUsd * PAYMENTS_PER_YEAR) / 12),
    numberOfPayments,
    paymentAmountUsd,
    totalOfPaymentsUsd,
  };
}

/** The loan: $2,000 at 32.9% APR, 26 payments of $90.75, one every two weeks. */
export const LOAN = Object.freeze({
  ...loanTerms(PAYMENTS_PER_YEAR),
  amountFinancedUsd: 2000,
  annualPercentageRate: APR_PERCENT,
  loanNumber: "FL-2048",
  paymentIntervalDays: PAYMENT_INTERVAL_DAYS,
  termMonths: 12,
});

/** The days the payments fall due: every second Monday from day 15. */
export const PAYMENT_DAYS: readonly number[] = Object.freeze(
  Array.from(
    { length: LOAN.numberOfPayments },
    (_, index) => DAY.firstPayment + index * PAYMENT_INTERVAL_DAYS,
  ),
);

/** "26 payments of $90.75, one every two weeks". */
export const scheduleText = () =>
  `${LOAN.numberOfPayments} payments of ${usd(LOAN.paymentAmountUsd, true)}, one every two weeks`;

/** How to reach the lender and the bureau, for the decline notice. Fictional, like both of them. */
export const CONTACTS = Object.freeze({
  alder: "Alder Bank, Consumer Lending, 12 Alder Square, Marlow, OH 43004",
  quillon: "Quillon, Consumer Help Desk, 400 Ledger Way, Marlow, OH 43004",
  quillonPhone: "1-800-555-0199 (toll-free)",
});

/** The payout goes to Maya's Alder Bank debit card, named by its last four digits only. */
export const PAYOUT = Object.freeze({
  accountLast4: CASH_FLOW.accountLast4,
  cardIssuer: CASH_FLOW.bankName,
});

/** Time to add the records, independent of how long the signatures stay valid. */
export const DELIVERY_DAYS = 7;

/** How long the credentials the issuers sign stay valid, in days. */
export const VALID_DAYS = Object.freeze({
  cashFlow: 60,
  credit: 60,
  identity: 365,
  income: 60,
  repayment: 365,
});

/** "$2,000" or, with cents, "$1,018.97". */
export function usd(amount: number, cents = false): string {
  return `$${amount.toLocaleString("en-US", {
    maximumFractionDigits: cents ? 2 : 0,
    minimumFractionDigits: cents ? 2 : 0,
  })}`;
}

const calendar = createDemoCalendar();

/** "September 14, 2026": the date of a simulated day. */
export function longDate(day: number): string {
  return new Date(`${calendar.date(day)}T00:00:00Z`).toLocaleDateString("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
}

/** "Sep 28": a payment's due date in a schedule. */
export function shortDate(day: number): string {
  return new Date(`${calendar.date(day)}T00:00:00Z`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** "Friday, September 11": Brightline's payday before Maya applies. Day 1 is a Monday. */
export function lastPayday(): string {
  return new Date(calendar.clock(1).getTime() - 3 * 86_400_000).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    weekday: "long",
  });
}
