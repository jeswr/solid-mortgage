// AUTHORED-BY Claude Opus 5.6
/** The figures a lender will add up: each breakdown has to come to the total shown beside it. */
import { describe, expect, test } from "vitest";
import {
  APPRAISAL,
  CLOSING_COSTS,
  COMPARABLES,
  COPPERFIELD_QUOTE,
  CREDIT,
  closingCostsOn,
  ESCROW,
  ESCROW_OPENING_DEPOSIT_USD,
  LOAN,
  LOAN_ESTIMATE,
  SETTLEMENT_LEDGER,
} from "../../mortgage/facts.js";

const total = (lines: readonly { readonly amountUsd: number }[]) =>
  lines.reduce((sum, line) => sum + line.amountUsd, 0);

const payment = (principal: number, ratePercent: number, months: number) => {
  const rate = ratePercent / 100 / 12;
  return (principal * rate) / (1 - (1 + rate) ** -months);
};

describe("the mortgage's figures", () => {
  test("the appraiser’s three comparable sales bracket the appraised value", () => {
    expect(COMPARABLES).toHaveLength(3);
    const prices = COMPARABLES.map((sale) => sale.priceUsd);
    expect(Math.min(...prices)).toBeLessThan(APPRAISAL.appraisedValueUsd);
    expect(Math.max(...prices)).toBeGreaterThan(APPRAISAL.appraisedValueUsd);
  });

  test.each([
    ["2026-11-25", 6, 363.29],
    ["2027-01-31", 1, 60.55],
    ["2028-02-28", 2, 121.1],
    ["2027-03-01", 31, 1876.99],
  ] as const)("prepaid interest from %s through month end on actual/365", (date, days, amount) => {
    const costs = closingCostsOn(date);
    const interest = costs.find((cost) => cost.name.startsWith("Prepaid interest"));
    expect(interest?.name).toContain(`${days} day`);
    expect(interest?.amountUsd).toBe(amount);
    expect(Math.round(total(costs) * 100)).toBe(100 * LOAN.closingCostsUsd);
    expect(closingCostsOn(new Date(`${date}T00:00:00Z`))).toEqual(costs);
  });

  test("closing costs and cash to close add up", () => {
    expect(total(CLOSING_COSTS)).toBe(LOAN.closingCostsUsd);
    expect(LOAN.downPaymentUsd + LOAN.closingCostsUsd - LOAN.earnestMoneyDepositUsd).toBe(
      LOAN.cashToCloseUsd,
    );
  });

  test("the settlement agent pays out exactly what it took in", () => {
    expect(total(SETTLEMENT_LEDGER.receipts)).toBe(total(SETTLEMENT_LEDGER.disbursements));
    // The seller's side of the ledger is the contract price.
    expect(total(SETTLEMENT_LEDGER.disbursements) - LOAN.closingCostsUsd).toBe(
      LOAN.purchasePriceUsd,
    );
  });

  test("the final costs moved from the estimate by less than the 10% tolerance", () => {
    const moved = LOAN.closingCostsUsd - LOAN_ESTIMATE.closingCostsUsd;
    expect(LOAN.cashToCloseUsd - LOAN_ESTIMATE.cashToCloseUsd).toBe(moved);
    // The tolerance is on the group: title services and recording fees, as estimated.
    const group = CLOSING_COSTS.filter((cost) => /^(Title insurance|Recording)/.test(cost.name));
    expect(group).toHaveLength(2);
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan((total(group) - moved) * 0.1);
  });

  test("both quotes are the payment their rate gives", () => {
    expect(payment(LOAN.principalUsd, LOAN.interestRatePercent, LOAN.loanTermMonths)).toBeCloseTo(
      LOAN.monthlyPrincipalAndInterestUsd,
      1,
    );
    expect(
      payment(LOAN.principalUsd, COPPERFIELD_QUOTE.ratePercent, COPPERFIELD_QUOTE.months),
    ).toBeCloseTo(COPPERFIELD_QUOTE.monthlyPrincipalAndInterestUsd, 1);
  });

  test("escrow: the monthly payment covers the bills, and the deposit is two of them", () => {
    expect((ESCROW.annualInsuranceUsd + ESCROW.annualPropertyTaxUsd) / 12).toBe(
      LOAN.monthlyEscrowPaymentUsd,
    );
    expect(ESCROW_OPENING_DEPOSIT_USD).toBe(2 * LOAN.monthlyEscrowPaymentUsd);
  });

  test("Quillon's score is the same on the consumer summary and the lender's report", () => {
    const quillon = CREDIT.triMerge.find((entry) => entry.source.startsWith("Quillon"));
    expect(quillon?.score).toBe(CREDIT.consumerSummaryScore);
    expect([...CREDIT.triMerge].map((entry) => entry.score).sort()[1]).toBe(742);
  });
});
