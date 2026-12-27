// AUTHORED-BY Claude Fable 5.2
import {
  addDays,
  businessDaysBetween,
  createDemoCalendar,
  earliestConsummationAfterClosingDisclosure,
  earliestConsummationAfterLoanEstimate,
  loanEstimateDeadline,
  OFFICE_DAYS,
} from "@mortgage/demo-kit/calendar";
import { TOUR_STEP_LIMITS } from "@mortgage/demo-kit/contracts";
import { ORG_SLUGS } from "@mortgage/demo-kit/registry";
import { describe, expect, test } from "vitest";
import { DAY, LOAN, PREQUALIFICATION } from "../../mortgage/facts.js";
import { JOURNEY } from "../../mortgage/journey.js";
import { MORTGAGE_LABELS } from "../../mortgage/labels.js";
import { mortgageTour } from "../../mortgage/mount.js";
import { SOURCE_LINKS } from "../../mortgage/outcomes.js";
import { CHAPTERS, SHORT_TOUR, SOURCE_IDS, TOUR } from "../../mortgage/tour.js";

const words = (text: string) => text.trim().split(/\s+/).length;

describe("tour content", () => {
  test("there are 24 steps with unique ids, in chapter order", () => {
    expect(TOUR).toHaveLength(24);
    expect(new Set(TOUR.map((step) => step.id)).size).toBe(24);
    const order = TOUR.map((step) => CHAPTERS.indexOf(step.chapter as (typeof CHAPTERS)[number]));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  test.each(TOUR.map((step) => [step.id, step] as const))(
    "%s keeps the editorial limits",
    (_, step) => {
      expect(words(step.title)).toBeLessThanOrEqual(TOUR_STEP_LIMITS.titleWords);
      expect(words(step.body)).toBeLessThanOrEqual(TOUR_STEP_LIMITS.bodyWords);
      expect(step.lens.headline.length).toBeGreaterThan(0);
      expect(step.lens.chips.length).toBeGreaterThan(0);
      expect(step.realWorld.stage.length).toBeGreaterThan(0);
      expect(step.expect.length).toBeGreaterThan(0);
      expect(step.clock?.day).toBeGreaterThanOrEqual(1);
      expect(step.app === "welcome" || (ORG_SLUGS as readonly string[]).includes(step.app)).toBe(
        true,
      );
      expect(step.path.startsWith("/")).toBe(true);
      // An interactive step has a button; a summary step finishes when its panel is on screen.
      if (step.mode === "interactive") expect(step.action).toBeDefined();
      else expect(step.done.target).toBeDefined();
      for (const text of [step.title, step.body, step.lens.headline, step.realWorld.rule ?? ""]) {
        expect(text).not.toMatch(/—|\betc\b|\be\.g\.|\bi\.e\./);
      }
    },
  );

  test("every cited source is in the design's list", () => {
    for (const step of TOUR) {
      if (step.realWorld.source !== undefined) expect(SOURCE_IDS).toContain(step.realWorld.source);
    }
  });

  test("data-tour names are unique and well formed", () => {
    const targets = TOUR.flatMap((step) => [step.action?.target, step.done.target]).filter(
      (target): target is string => target !== undefined,
    );
    expect(new Set(targets).size).toBe(targets.length);
    for (const target of targets) expect(target).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  test("the journey has a beat for every step, on the step's day, in tour order", () => {
    const ids = TOUR.map((step) => step.id);
    expect([...new Set(JOURNEY.map((beat) => beat.step))]).toEqual(ids);
    for (const step of TOUR) {
      const first = JOURNEY.find((beat) => beat.step === step.id);
      expect(first?.day).toBe(step.clock?.day);
      const last = JOURNEY.filter((beat) => beat.step === step.id).at(-1);
      expect(last?.day, step.id).toBe(step.clock?.endDay ?? step.clock?.day);
    }
    const days = JOURNEY.map((beat) => beat.day);
    expect(days).toEqual([...days].sort((a, b) => a - b));
  });

  test("only Juniper's refused read completes the denied-read step", () => {
    const denied = TOUR.find((step) => step.id === "denied-read");
    expect(denied?.done.event?.actor).toEqual({ org: "lender" });
  });

  test("the bank headline names what was shared and what remained private", () => {
    const headline = TOUR.find((step) => step.id === "bank-share")?.lens.headline;
    expect(headline).toMatch(/balances/i);
    expect(headline).toMatch(/transactions/i);
  });

  test("the guide leads to the review link before asking Alex to revoke", () => {
    const step = TOUR.find((step) => step.id === "revoke-juniper");
    expect(step?.body).toMatch(/Review Juniper’s access.*Revoke/);
  });

  test("the short version lists completed actions without posing questions", () => {
    const titles = TOUR.filter((step) => !SHORT_TOUR.includes(step.id) && step.action).map(
      (step) => step.title,
    );
    expect(titles.filter((title) => /[?.!]$/.test(title))).toEqual([]);
  });

  test("the guide explains each action in borrower language and finishes in 35 words", () => {
    const end = mortgageTour().end;
    expect(words(end.body)).toBeLessThanOrEqual(35);
    expect(end.body).toContain("data vault");
    for (const step of TOUR) {
      const story = [
        step.title,
        step.body,
        step.lens.headline,
        ...(step.lens.notShared ?? []),
      ].join(" ");
      expect(story, step.id).not.toMatch(
        /(?<!data )\bvault\b|\bstep \d+|different issuer|\b403\b|by reference|re-issue/i,
      );
    }
    expect(TOUR.find((s) => s.id === "welcome")?.body).toContain(
      LOAN.purchasePriceUsd.toLocaleString("en-US"),
    );
    const proof = TOUR.find((s) => s.id === "wallet-prove")?.body;
    expect(proof).toContain(PREQUALIFICATION.minimumMonthlyIncomeUsd.toLocaleString("en-US"));
    expect(proof).toContain(String(PREQUALIFICATION.minimumCreditScore));
    expect(TOUR.find((s) => s.id === "apply-submit")?.body).toContain("prefilled");
  });

  test("the refused read says the lender keeps its file, and what it can no longer do", () => {
    const denied = TOUR.find((step) => step.id === "denied-read");
    expect(denied?.body).toContain("Juniper keeps the loan file");
    expect(denied?.body).toContain("What it can no longer do");
  });

  test("a step with nothing to press is done by the read its own page makes", () => {
    const looks = TOUR.filter((step) => step.mode === "summary");
    expect(looks.length).toBeGreaterThan(0);
    for (const step of looks) expect(step.expect, step.id).toContainEqual(step.done.event);
  });

  test("source checks finish with the findings read after both records are checked", () => {
    const checks = TOUR.find((step) => step.id === "aus-source-checks");
    expect(checks?.done.event).toEqual({
      kind: "read",
      method: "GET",
      path: `/casefiles/${LOAN.loanNumber}/findings`,
      pod: "aus",
      status: 200,
    });
    expect(checks?.done.event).toEqual(checks?.expect.at(-1));
  });
});

test("every day an office works on is one the calendar keeps open", () => {
  // demo-kit cannot import the mortgage's days; this holds its list to them.
  expect([...OFFICE_DAYS].sort((a, b) => a - b)).toEqual(
    [...new Set<number>(Object.values(DAY))].sort((a, b) => a - b),
  );
});

test("every source a step cites has a link, and every resource a step names has a label", () => {
  for (const step of TOUR) {
    const { source } = step.realWorld;
    if (source !== undefined) expect(SOURCE_LINKS[source], `${step.id}: ${source}`).toBeDefined();
    for (const item of step.expect) {
      if (!("path" in item) || item.pod !== "alex" || item.path === undefined) continue;
      const path = item.path.replace(/\.acl$/, "");
      if (path.endsWith("/") || /^\/(consents|policies)\//.test(path)) continue;
      expect(MORTGAGE_LABELS[path], path).toBeDefined();
    }
  }
});

describe("the regulatory clocks hold whichever Monday the demo starts on", () => {
  // Day 1 moves with today's date, so holidays fall differently. Three years of Mondays.
  const mondays = Array.from({ length: 157 }, (_, week) => addDays("2025-01-06", week * 7));

  test.each(mondays)("day 1 = %s", (dayOne) => {
    const calendar = createDemoCalendar(dayOne);
    const application = calendar.date(DAY.application);
    const estimate = calendar.date(DAY.loanEstimate);
    const refreshed = calendar.date(DAY.clearToClose);
    const disclosure = calendar.date(DAY.closingDisclosure);
    const closing = calendar.date(DAY.closing);
    // Loan Estimate: within three business days of the application (12 CFR 1026.19(e)(1)(iii)(A)).
    expect(estimate <= loanEstimateDeadline(application)).toBe(true);
    // ... and at least seven business days before consummation ((e)(1)(iii)(B)).
    expect(closing >= earliestConsummationAfterLoanEstimate(estimate)).toBe(true);
    // Closing Disclosure: received at least three business days before consummation ((f)(1)(ii)(A)).
    expect(closing >= earliestConsummationAfterClosingDisclosure(disclosure)).toBe(true);
    // Employment re-verified within 10 business days before the note date.
    expect(businessDaysBetween(refreshed, closing, "general")).toBeLessThanOrEqual(10);
    // The transferor's servicing notice goes out at least 15 days before the transfer.
    expect(DAY.servicingTransfer - DAY.transferNotice).toBeGreaterThanOrEqual(15);
  });
});
