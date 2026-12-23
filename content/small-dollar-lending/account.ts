// AUTHORED-BY Claude Opus 5.6
/**
 * Maya's checking account at Alder Bank, week by week for the six months before she applies (26
 * weeks, Monday to Sunday, ending the day before day 1). Alder's screen charts it, and every
 * figure in the cash-flow summary Alder signs is computed from it here: deposits by source, average
 * and lowest balance, returned payments and the cash-flow score. All simulated.
 */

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
const OPENING_BALANCE_USD = 863.4;
const FIRST_MONDAY = Date.UTC(2026, 2, 16);
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const DELIVERY = [
  89, 80, 111, 79, 145, 83, 105, 78, 142, 101, 125, 126, 116, 83, 99, 106, 101, 129, 133, 114, 84,
  146, 147, 131, 126, 101,
];
/** The last week includes $500 for towing and a rental car. */
const SPENT = [
  491, 278, 1007, 316, 264, 520, 1047, 345, 239, 506, 196, 1020, 325, 495, 266, 1022, 415, 257, 549,
  1006, 405, 216, 502, 260, 1022, 870,
];
const AVERAGE = [
  647.11, 733.69, 505.4, 485.4, 832.4, 829.83, 827.83, 577.69, 882.69, 972.69, 1283.26, 809.4,
  1092.97, 1313.83, 1464.97, 1144.69, 1183.11, 1370.83, 1468.54, 1513.26, 1299.11, 1427.97, 1704.97,
  1886.97, 1603.83, 1228.4,
];
const LOWEST = [
  372.4, 355.4, 156.4, 60.4, 666.4, 463.4, 227.4, 255.4, 726.4, 515.4, 1167.4, 423.4, 973.4, 1015.4,
  1311.4, 536.4, 979.4, 986.4, 1303.4, 1330.4, 1039.4, 1029.4, 1451.4, 1501.4, 1347.4, 761.4,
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
      points: Math.max(0, Math.min(100, summary.leftOverPercent * 10)),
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
