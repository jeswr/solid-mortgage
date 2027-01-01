// AUTHORED-BY Claude Opus 5.5
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { addDays, createDemoCalendar, dayOfWeek } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { describe, expect, test } from "vitest";
import { validateTour } from "../../../packages/tour/src/schema.js";
import { DEMO_APPS } from "../../orgs.js";
import {
  ACCOUNT_SUMMARY,
  ACCOUNT_WEEKS,
  cashFlowScore,
  cashFlowScoreParts,
} from "../../small-dollar-lending/account.js";
import {
  APPLICATION,
  CASH_FLOW,
  CREDIT,
  CREDIT_AFTER,
  DAY,
  LOAN,
  PAYMENT_DAYS,
} from "../../small-dollar-lending/facts.js";
import {
  CREDENTIAL_PATHS,
  LENDING_GRANT_CODES,
  LENDING_GRANTS,
  withdrawnGrant,
} from "../../small-dollar-lending/grants.js";
import { decide } from "../../small-dollar-lending/journey.js";
import { lendingTotals } from "../../small-dollar-lending/ledger.js";
import {
  dayOfStep,
  isSmallDollarPage,
  SMALL_DOLLAR_HOLDER,
  SMALL_DOLLAR_PAGES,
  SMALL_DOLLAR_REVOKE_CAVEAT,
  smallDollarLens,
  smallDollarTour,
} from "../../small-dollar-lending/mount.js";
import { ACTION_TARGETS, CHAPTERS, TOUR } from "../../small-dollar-lending/tour.js";

const here = dirname(fileURLToPath(import.meta.url));
const narration = readFileSync(
  join(here, "../../../video/small-dollar-lending/narration.md"),
  "utf8",
);

describe("the small-dollar lending tour", () => {
  test("the guide distinguishes a quote, a credit decision and the permission that ends", () => {
    const step = (id: string) => TOUR.find((item) => item.id === id);
    expect.soft(step("prove")?.realWorld.rule).toMatch(/depends on how .*responds/i);
    expect.soft(step("cash-flow")?.body).not.toContain("Other lenders could not see it");
    expect.soft(step("credit-summary")?.body).not.toContain("Many lenders would");
    expect.soft(step("identity")?.body).not.toContain("any lender");
    expect.soft(step("revoke")?.realWorld.rule).not.toContain("as the law requires");
    expect.soft(SMALL_DOLLAR_REVOKE_CAVEAT).toMatch(/this permission/);
    expect.soft(LENDING_GRANTS.S2.description).toContain("one signed value");
    expect(LENDING_GRANTS.S3.description).toContain("two signed values");
  });

  test("the notice needs the bank's permission to have ended, even before the next step", () => {
    const tour = smallDollarTour();
    const notice = tour.steps.find((step) => step.id === "decline-notice");
    expect(notice?.done.event?.path).toBe("/consents/a1-expired");
    expect(tour.waitFor).toContain("decline-notice");
  });

  test("gives the notice deadline and the choice of how to explain a refusal with its source", () => {
    const tour = smallDollarTour();
    const law = tour.steps.find((step) => step.id === "decline-notice")?.realWorld;
    expect(law?.rule).toMatch(/30 days.*completed application/);
    expect(law?.rule).toMatch(/reasons.*60 days/);
    expect(tour.sourceLinks[law?.source ?? ""]?.href).toMatch(/ecfr\.gov\/.*section-1002\.9/);
  });

  test("Maya's bank volunteers the record while enforcement of the US rule is barred", () => {
    const rule = TOUR.find((step) => step.id === "cash-flow")?.realWorld?.rule;
    expect(rule).toMatch(/Alder Bank (chooses|agrees|offers)/);
    expect(rule).toMatch(/court.*CFPB.*enforc.*1033/i);
    expect(rule).not.toMatch(/right to .*account data|\b20\d{2}\b/i);
  });

  test("passes the tour engine's own validator (shape, editorial limits)", () => {
    expect(validateTour([...TOUR])).toHaveLength(12);
  });

  test("its step ids are the narration's, in the narration's order", () => {
    const declared = /^steps:\s*(.+)$/m
      .exec(narration)?.[1]
      ?.split(",")
      .map((s) => s.trim());
    expect(TOUR.map((step) => step.id)).toEqual(declared);
    const shown = [...narration.matchAll(/\[(?:do|then): step ([a-z-]+)\]/g)].map((m) => m[1]);
    expect(shown).toEqual(declared);
  });

  test("the narration acts exactly on the steps that have an action", () => {
    const acted: string[] = [];
    let current = "";
    for (const line of narration.split("\n")) {
      const step = /\[(?:do|then): step ([a-z-]+)\]/.exec(line)?.[1];
      if (step) current = step;
      if (/\[(?:do|then): act\]/.test(line)) acted.push(current);
    }
    expect(acted).toEqual(TOUR.filter((s) => s.action).map((s) => s.id));
  });

  test("chapters run in order; ten steps on the application day, two at payoff", () => {
    const order = TOUR.map((step) => CHAPTERS.indexOf(step.chapter as (typeof CHAPTERS)[number]));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(TOUR.map((s) => s.clock?.day)).toEqual([
      ...Array(10).fill(DAY.apply),
      DAY.payoff,
      DAY.payoff,
    ]);
    expect(dayOfStep("revoke")).toBe(DAY.payoff);
    expect(dayOfStep("nope")).toBeUndefined();
  });

  test("action targets are unique and never a POST in a done event", () => {
    expect(new Set(ACTION_TARGETS).size).toBe(ACTION_TARGETS.length);
    for (const step of TOUR) expect(step.done.event?.method).not.toBe("POST");
  });

  test("every step is on an app of this demo, and every app of the demo has a step", () => {
    const apps = new Set(TOUR.map((step) => step.app));
    expect([...apps].sort()).toEqual([...DEMO_APPS["small-dollar-lending"]].sort());
    for (const step of TOUR) {
      expect(isSmallDollarPage(`/${step.app}/${step.path}`, step.app as never), step.id).toBe(true);
    }
  });

  test("the headlines say what the visitor sees, in plain words", () => {
    expect(TOUR.map((s) => s.lens.headline)).toEqual([
      "An empty data vault",
      "Verified once, strongly, and reusable",
      "Payroll signs her income once; she reuses it",
      "Her bank record, signed, and hers to carry",
      "Both views of Maya now sit side by side",
      "Two lenders got a yes, and neither has seen a figure",
      "Consent is on record before Finchly reads anything",
      "Score alone: declined. With cash flow: approved. The loan disclosure is Maya's to keep",
      "The decline arrives with its reasons, in the vault",
      "The payment service saw the instruction and nothing else",
      "On-time payments build her file, and she holds the proof",
      "Paid off, access ended: Finchly is refused",
    ]);
  });

  test("no grant code, status number or server word reaches the visitor", () => {
    const lens = smallDollarLens();
    const copy = [
      ...TOUR.flatMap((step) => [
        step.title,
        step.body,
        step.action?.label ?? "",
        step.lens.headline,
        step.realWorld.rule ?? "",
        ...step.lens.chips.map((chip) => chip.label ?? ""),
      ]),
      ...Object.values(lens.labels),
      ...Object.values(lens.grants).flatMap((g) => [g.label, g.purpose ?? "", g.until ?? ""]),
    ].join("\n");
    expect(copy).not.toMatch(/\b(?:S[1-4]|A1|L[123])\b|\b40[134]\b|\banchors?\b|\bslot\b|FICO/);
    expect(copy).not.toMatch(/\bpod\b|\bdigest\b|at source/i);
  });
});

describe("the grants", () => {
  test("issuer slots write and never read; Finchly's permission to decide ends early; L2 is one read", () => {
    for (const code of ["S1", "S2", "S3", "S4"] as const) {
      const modes = LENDING_GRANTS[code].permissions.flatMap((p) => [...p.modes]);
      expect(modes).not.toContain("Read");
    }
    // What Finchly decides on is open for 30 days, not for the life of the loan.
    expect(LENDING_GRANTS.L1.days).toBe(30);
    expect(LENDING_GRANTS.L1.permissions.flatMap((p) => [...p.modes])).toEqual(["Read", "Read"]);
    // The permission that lasts with the loan opens no record someone else signed about her.
    expect(LENDING_GRANTS.L3.days).toBe(DAY.payoff);
    expect(LENDING_GRANTS.L3.permissions).toEqual([
      { modes: ["Read", "Write"], paths: ["loans/finchly/"] },
      { modes: ["Append"], paths: ["credentials/"] },
      { modes: ["Write"], paths: [CREDENTIAL_PATHS.repayment] },
    ]);
    expect(LENDING_GRANTS.L1.to).toBe("fintech-lender");
    expect(LENDING_GRANTS.L2.oneTime).toBe(true);
    expect(LENDING_GRANTS.L2.permissions).toEqual([
      { modes: ["Read"], paths: ["banking/payout-instruction"] },
    ]);
    expect(withdrawnGrant("/inbox/grant-withdrawn-l1-7")).toBe("L1");
    expect(withdrawnGrant("/inbox/grant-withdrawn-l3")).toBe("L3");
    expect(withdrawnGrant("/inbox/scoredelivery-1")).toBeUndefined();
    // Finchly never reads the credit summary: the score comes from Quillon, org to org.
    const finchlyReads = LENDING_GRANTS.L1.permissions
      .filter((p) => p.to === undefined && p.modes.includes("Read"))
      .flatMap((p) => [...p.paths]);
    expect(finchlyReads).not.toContain("credentials/credit-summary");
  });
});

describe("the two models", () => {
  const maya = {
    cashFlowScore: 720,
    income: 2860,
    monthlyDebt: 140,
    returnedPayments: 0,
    score: 612,
    takeHome: 2430,
  };
  test("the score alone declines Maya; the score with cash flow approves her", () => {
    const outcome = decide(maya);
    expect(outcome.bureauOnly.approved).toBe(false);
    expect(outcome.withCashFlow.approved).toBe(true);
    expect(outcome.affordability.approved).toBe(true);
  });

  test.each([
    ["a returned payment", { returnedPayments: 1 }],
    ["a low cash-flow score", { cashFlowScore: 659 }],
    ["income under $2,200", { income: 2199 }],
    ["a score under the floor", { score: 579 }],
  ])("the cash-flow model declines %s", (_label, patch) => {
    expect(decide({ ...maya, ...patch }).withCashFlow.approved).toBe(false);
  });

  test("a score at the cut-off passes the score-only model", () => {
    expect(decide({ ...maya, score: 640 }).bureauOnly.approved).toBe(true);
  });

  test("affordability: 8.1% of take-home pay and $1,313 left, $133 of it spare; six months would be too much", () => {
    const outcome = decide(maya);
    expect(outcome.affordability.checks.map((check) => check.value)).toEqual([
      "8.1%",
      "$1,313",
      "$133",
    ]);
    expect(outcome.shorterTerm).toEqual({ affordable: false, paymentAmountUsd: 167.82 });
    expect(decide({ ...maya, takeHome: 1900 }).affordability.approved).toBe(false);
  });

  test("the loan figures are consistent, and the APR solves the payment schedule", () => {
    expect(LOAN).toMatchObject({
      financeChargeUsd: 359.5,
      numberOfPayments: 26,
      paymentAmountUsd: 90.75,
      totalOfPaymentsUsd: 2359.5,
    });
    // Regulation Z, appendix J: 26 two-week unit-periods a year; find the rate that repays $2,000.
    const presentValue = (apr: number) =>
      Array.from(
        { length: LOAN.numberOfPayments },
        (_, k) => LOAN.paymentAmountUsd / (1 + apr / 2600) ** (k + 1),
      ).reduce((total, value) => total + value, 0);
    let [low, high] = [0, 100];
    while (high - low > 1e-6) {
      const middle = (low + high) / 2;
      if (presentValue(middle) > LOAN.amountFinancedUsd) low = middle;
      else high = middle;
    }
    expect(low).toBeCloseTo(LOAN.annualPercentageRate, 1);
  });

  test("the payments fall on 26 Mondays, the last on the payoff day", () => {
    const calendar = createDemoCalendar();
    expect(PAYMENT_DAYS).toHaveLength(26);
    expect(PAYMENT_DAYS.at(-1)).toBe(DAY.payoff);
    for (const day of PAYMENT_DAYS) expect(dayOfWeek(calendar.date(day))).toBe(1);
  });
});

describe("what the bank and the bureau say is computed from their own records", () => {
  test("the account adds up week by week and never goes below zero", () => {
    expect(ACCOUNT_WEEKS).toHaveLength(26);
    for (const week of ACCOUNT_WEEKS) {
      expect(week.lowestBalance).toBeGreaterThan(0);
      expect(week.averageBalance).toBeGreaterThanOrEqual(week.lowestBalance);
      expect(week.closingBalance).toBeGreaterThanOrEqual(week.lowestBalance);
    }
    // The last week ends the day before the application.
    const last = ACCOUNT_WEEKS.at(-1)?.start ?? "";
    expect(addDays(last, 7)).toBe(createDemoCalendar().date(DAY.apply));
    expect(CASH_FLOW.balanceUsd).toBe(ACCOUNT_WEEKS.at(-1)?.closingBalance);
  });

  test("the cash-flow score is its parts", () => {
    expect(cashFlowScoreParts().map((part) => part.points)).toEqual([200, 100, 90, 30]);
    expect(cashFlowScore()).toBe(720);
    expect(cashFlowScore(undefined, 1)).toBe(670);
  });

  test("what the bank sees left over and what Maya states she spends agree, to a few dollars", () => {
    const { depositsMonthlyUsd, usuallyLeftMonthlyUsd } = ACCOUNT_SUMMARY;
    const stated =
      APPLICATION.monthlyRentUsd + CREDIT.totalMonthlyDebtUsd + APPLICATION.monthlyOtherSpendingUsd;
    expect(Math.abs(depositsMonthlyUsd - usuallyLeftMonthlyUsd - stated)).toBeLessThan(5);
    expect(usuallyLeftMonthlyUsd - LOAN.monthlyEquivalentUsd).toBeGreaterThan(100);
  });

  test("the credit score: 612 from a short file, 668 after a year of payments", () => {
    expect(CREDIT).toMatchObject({ creditScoreValue: 612, historyMonths: 14, tradeLines: 2 });
    expect(CREDIT.totalMonthlyDebtUsd).toBe(140);
    expect(CREDIT_AFTER).toEqual({ creditScoreValue: 668, historyMonths: 26, tradeLines: 3 });
  });
});

describe("the mountDemo options", () => {
  test("one Lens handle per grant, with its end", () => {
    const lens = smallDollarLens();
    expect(Object.keys(lens.grants)).toEqual(
      LENDING_GRANT_CODES.map((code) => `/policies/${code.toLowerCase()}`),
    );
    expect(lens.grants["/policies/l2"]?.until).toBe("Closes after one use");
    expect(lens.revokeCaveat).toBe(SMALL_DOLLAR_REVOKE_CAVEAT);
    expect(lens.grantsHref).toBe("/wallet/lending/sharing");
    expect(lens.ledgerHref).toBe("/wallet/lending/ledger");
    expect(smallDollarTour()).toMatchObject({ demo: "small-dollar-lending", holder: "maya" });
    expect(SMALL_DOLLAR_HOLDER).toEqual({ id: "maya", name: "Maya" });
  });

  test("tells lending pages from the other demos' pages", () => {
    expect(isSmallDollarPage("/wallet/lending/prove", "wallet")).toBe(true);
    expect(isSmallDollarPage("/wallet/lending", "wallet")).toBe(true);
    expect(isSmallDollarPage("/wallet/lendingly", "wallet")).toBe(false);
    expect(isSmallDollarPage("/wallet/moving", "wallet")).toBe(false);
    expect(isSmallDollarPage("/fintech-lender/", "fintech-lender")).toBe(true);
    expect(isSmallDollarPage("/idv/check", "idv")).toBe(true);
    expect(isSmallDollarPage("/payout/status", "payout")).toBe(true);
    expect(isSmallDollarPage("/bank/", "bank")).toBe(false);
    expect(isSmallDollarPage("/bank/lending/loans", "bank")).toBe(true);
    expect(isSmallDollarPage("/lender/lending", "lender")).toBe(false);
    expect(isSmallDollarPage("/wallet/", "wallet", "?tour=small-dollar-lending")).toBe(true);
    expect(isSmallDollarPage("/wallet/lending", "wallet", "?tour=mortgage")).toBe(false);
    expect(Object.keys(SMALL_DOLLAR_PAGES).sort()).toEqual(
      [...DEMO_APPS["small-dollar-lending"]].sort(),
    );
  });
});

describe("the ledger totals", () => {
  let id = 0;
  const event = (
    org: string,
    pod: string,
    path: string,
    kind = "read",
    method = "GET",
    status = 200,
  ): LensEntry =>
    ({
      actor: { org, viaAgent: false, webid: `https://pods.test/pods/${org}/profile/card#me` },
      at: "2026-07-06T10:00:00.000Z",
      id: ++id,
      kind,
      method,
      path,
      pod,
      source: "pod",
      status,
    }) as LensEntry;

  test("count issuers, lenders and payment services from pod requests only", () => {
    const totals = lendingTotals([
      event("idv", "maya", "/credentials/identity", "write", "PUT", 201),
      event("payroll", "maya", "/credentials/employment-income", "write", "PUT", 201),
      event("payroll", "maya", "/credentials/employment-income-anchor", "write", "PUT", 201),
      event("maya", "maya", "/credentials/identity"),
      event("maya", "fintech-lender", "/inbox/prequalification-1", "write", "POST", 201),
      event("maya", "bank", "/inbox/prequalification-2", "write", "POST", 201),
      event("payout", "maya", "/banking/payout-instruction"),
      event("payout", "maya", "/banking/payout-instruction", "denied", "GET", 403),
      event("fintech-lender", "maya", "/credentials/cash-flow"),
      event("bureau", "alex", "/credentials/credit-summary", "write", "PUT", 201),
    ]);
    expect(totals).toMatchObject({
      credentials: 2,
      denied: 1,
      issuers: 2,
      lenders: 2,
      paymentServices: 1,
      reads: 2,
    });
    expect(totals.readers).toEqual({ "fintech-lender": 1, payout: 1 });
  });

  test("are zero for an empty log", () => {
    expect(lendingTotals([])).toMatchObject({ issuers: 0, lenders: 0, paymentServices: 0 });
  });
});
