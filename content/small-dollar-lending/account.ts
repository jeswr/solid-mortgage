// AUTHORED-BY Claude Opus 5.6
/**
 * Maya's checking account at Alder Bank, week by week for the six months before she applies (26
 * weeks, Monday to Sunday, ending the day before day 1). Alder's screen charts it, and every
 * figure in the cash-flow summary Alder signs is computed from it here: deposits by source, average
 * and lowest balance, returned payments and the cash-flow score. All simulated.
 */

import { createDemoCalendar } from "@mortgage/demo-kit/calendar";

export interface AccountWeek {
  /** The Monday the week starts on. */
  readonly start: string;
  /** Take-home pay from Brightline Staffing: every second Friday. */
  readonly payroll: number;
  /** Payouts from the weekend delivery platform. */
  readonly delivery: number;
  readonly spent: number;
  readonly averageBalance: number;
  readonly lowestBalance: number;
  readonly closingBalance: number;
}

/** Take-home pay per payday, after tax and deductions. */
export const TAKE_HOME_PER_PAYDAY_USD = 900;
const OPENING_BALANCE_USD = 663.4;
/** The weeks end the day before Maya applies, whichever day the demo calendar puts that on. */
const FIRST_MONDAY = createDemoCalendar().clock(1, "00:00").getTime() - 26 * 7 * 86_400_000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const DELIVERY = [
  89, 80, 111, 79, 145, 83, 105, 78, 142, 101, 125, 126, 116, 83, 99, 106, 101, 129, 133, 114, 84,
  146, 147, 131, 126, 101,
];
/** What the breakdown cost her in the last week: towing and a rental car. */
export const TOWING_USD = 500;
/** The last week includes {@link TOWING_USD}. */
const SPENT = [
  424, 211, 941, 316, 264, 520, 1047, 316, 210, 477, 167, 991, 296, 466, 237, 993, 386, 228, 520,
  977, 376, 187, 473, 231, 993, 842,
];
const AVERAGE = [
  480.61, 634.19, 472.4, 485.4, 832.4, 829.83, 827.83, 592.19, 926.19, 1045.19, 1384.76, 939.9,
  1252.47, 1502.33, 1682.47, 1391.19, 1458.61, 1675.33, 1802.04, 1875.76, 1690.61, 1848.47, 2154.47,
  2365.47, 2111.33, 1764.4,
];
const LOWEST = [
  172.4, 222.4, 90.4, 60.4, 666.4, 463.4, 227.4, 255.4, 755.4, 573.4, 1254.4, 539.4, 1118.4, 1189.4,
  1514.4, 768.4, 1240.4, 1276.4, 1622.4, 1678.4, 1416.4, 1435.4, 1886.4, 1965.4, 1840.4, 1283.4,
];

const cents = (value: number) => Math.round(value * 100) / 100;

export const ACCOUNT_WEEKS: readonly AccountWeek[] = Object.freeze(
  DELIVERY.reduce<AccountWeek[]>((weeks, delivery, index) => {
    const payroll = index % 2 === 1 ? TAKE_HOME_PER_PAYDAY_USD : 0;
    const spent = SPENT[index] ?? 0;
    const before = weeks.at(-1)?.closingBalance ?? OPENING_BALANCE_USD;
    weeks.push(
      Object.freeze({
        averageBalance: AVERAGE[index] ?? 0,
        closingBalance: cents(before + payroll + delivery - spent),
        delivery,
        lowestBalance: LOWEST[index] ?? 0,
        payroll,
        spent,
        start: new Date(FIRST_MONDAY + index * WEEK_MS).toISOString().slice(0, 10),
      }),
    );
    return weeks;
  }, []),
);

/** Payments returned unpaid in the last 90 days, from the account's history. */
export const RETURNED_PAYMENTS_90_DAYS = 0;

const sum = (pick: (week: AccountWeek) => number) =>
  ACCOUNT_WEEKS.reduce((total, week) => total + pick(week), 0);

export interface AccountSummary {
  readonly payrollMonthlyUsd: number;
  readonly deliveryMonthlyUsd: number;
  readonly depositsMonthlyUsd: number;
  readonly averageDailyBalanceUsd: number;
  readonly balanceUsd: number;
  /** Paydays that arrived when due, of those expected. */
  readonly paydaysMet: number;
  readonly paydaysDue: number;
  /** Days of usual spending the average balance would cover. */
  readonly daysCovered: number;
  /** Deposits left after all spending, as a whole percentage of deposits. */
  readonly leftOverPercent: number;
  /** What is usually unspent each month, leaving out the one-off {@link TOWING_USD}. */
  readonly usuallyLeftMonthlyUsd: number;
}

const MONTHS = ACCOUNT_WEEKS.length / (52 / 12);

export const ACCOUNT_SUMMARY: AccountSummary = Object.freeze({
  averageDailyBalanceUsd: Math.round(sum((week) => week.averageBalance) / ACCOUNT_WEEKS.length),
  balanceUsd: ACCOUNT_WEEKS.at(-1)?.closingBalance ?? 0,
  daysCovered: Math.floor(
    sum((week) => week.averageBalance) / ACCOUNT_WEEKS.length / (sum((week) => week.spent) / 182),
  ),
  deliveryMonthlyUsd: Math.round(sum((week) => week.delivery) / MONTHS),
  depositsMonthlyUsd: Math.round(sum((week) => week.delivery + week.payroll) / MONTHS),
  leftOverPercent: Math.floor(
    ((sum((week) => week.delivery + week.payroll) - sum((week) => week.spent)) /
      sum((week) => week.delivery + week.payroll)) *
      100,
  ),
  paydaysDue: ACCOUNT_WEEKS.length / 2,
  paydaysMet: ACCOUNT_WEEKS.filter((week) => week.payroll > 0).length,
  payrollMonthlyUsd: Math.round(sum((week) => week.payroll) / MONTHS),
  usuallyLeftMonthlyUsd: Math.round(
    (sum((week) => week.delivery + week.payroll - week.spent) + TOWING_USD) / MONTHS,
  ),
});

export interface ScorePart {
  readonly label: string;
  readonly fact: string;
  readonly points: number;
  readonly most: number;
}

/** Every cash-flow score starts here; the parts add up to 550 more. */
export const CASH_FLOW_SCORE_BASE = 300;

/**
 * What the illustrative cash-flow score is made of: four parts a credit officer can check by hand.
 * It is this demo's own scorecard, not any vendor's, and no loan performance stands behind it.
 */
export function cashFlowScoreParts(
  summary: AccountSummary = ACCOUNT_SUMMARY,
  returnedPayments: number = RETURNED_PAYMENTS_90_DAYS,
): readonly ScorePart[] {
  return [
    {
      fact: `${summary.paydaysMet} of ${summary.paydaysDue} paydays arrived`,
      label: "Regular pay",
      most: 200,
      points: Math.round((summary.paydaysMet / summary.paydaysDue) * 200),
    },
    {
      fact: `${returnedPayments} in 90 days`,
      label: "Returned payments",
      most: 100,
      points: Math.max(0, 100 - returnedPayments * 50),
    },
    {
      fact: `average balance covers ${summary.daysCovered} days of spending`,
      label: "Balance cushion",
      most: 150,
      points: Math.min(150, summary.daysCovered * 5),
    },
    {
      fact: `${summary.leftOverPercent}% of deposits not spent`,
      label: "Money left over",
      most: 100,
      points: Math.max(0, Math.min(100, summary.leftOverPercent * 3)),
    },
  ];
}

export function cashFlowScore(
  summary: AccountSummary = ACCOUNT_SUMMARY,
  returnedPayments: number = RETURNED_PAYMENTS_90_DAYS,
): number {
  return cashFlowScoreParts(summary, returnedPayments).reduce(
    (total, part) => total + part.points,
    CASH_FLOW_SCORE_BASE,
  );
}
