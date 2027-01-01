// AUTHORED-BY Claude Opus 5.5
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { validateTour } from "../../../packages/tour/src/schema.js";
import { DAY, OWNERS_AFTER, OWNERS_BEFORE, THRESHOLD_BPS } from "../../business-kyb/facts.js";
import { KYB_GRANT_CODES } from "../../business-kyb/grants.js";
import {
  BUSINESS_KYB_HOLDER,
  BUSINESS_KYB_REVOKE_CAVEAT,
  businessKybLens,
  businessKybTour,
  dayOfStep,
  isBusinessKybPage,
  KYB_COMPLIANCE,
} from "../../business-kyb/mount.js";
import { ACTION_TARGETS, CHAPTERS, TOUR } from "../../business-kyb/tour.js";

const here = dirname(fileURLToPath(import.meta.url));
const narration = readFileSync(join(here, "../../../video/business-kyb/narration.md"), "utf8");

/** Internal grant codes and protocol words that a visitor should never meet. */
const CODES = /\b(K1|K2|S1|S2|S3|403)\b|at source|basis points|anchor\b|digest|status list/;

describe("the business KYB tour", () => {
  test("states what the proof and an LEI can each establish", () => {
    const proof = TOUR.find((step) => step.id === "proof");
    expect.soft(proof?.body).toMatch(/signed (table|record|list)/i);
    expect.soft(proof?.title).not.toMatch(/hidden owner/i);
    const identity = TOUR.find((step) => step.id === "org-identity");
    expect.soft(identity?.realWorld.rule).not.toMatch(/prefix .*not in use/i);
    expect.soft(identity?.realWorld.rule).toMatch(/tax (ID|number)|taxpayer/i);
  });

  test("distinguishes evidence in these files from a compliance or retention guarantee", () => {
    const byId = (id: string) => KYB_COMPLIANCE.find((item) => item.id === id)?.obligation;
    expect.soft(byId("identify-customer")).not.toMatch(/verify the legal entity customer/i);
    expect.soft(byId("retention")).not.toMatch(/after the account closes/i);
    const rule = TOUR.find((step) => step.id === "revoke")?.realWorld.rule;
    expect.soft(rule).not.toMatch(/^Lenders keep .* for 12 months/);
    expect.soft(rule).toMatch(/var(y|ies)|depends|except/i);
  });

  test("separates the register's record from certification at the first account and after a sale", () => {
    const rule = (id: string) => TOUR.find((step) => step.id === id)?.realWorld.rule;
    expect(rule("vault")).not.toMatch(/IDs for every owner/i);
    expect(rule("ownership")).toMatch(/first account.*certif/i);
    expect(rule("both-banks")).toMatch(/certif.*verif/i);
    expect(rule("both-banks")).not.toMatch(/\b20\d{2}\b/);
    expect(TOUR.find((step) => step.id === "examiner")?.body).toMatch(/certif.*identit/i);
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

  test("chapters run in order; days are register, onboarding, credit, then the sale", () => {
    const order = TOUR.map((step) => CHAPTERS.indexOf(step.chapter as (typeof CHAPTERS)[number]));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(TOUR.map((s) => s.clock?.day)).toEqual([
      ...Array(4).fill(DAY.register),
      ...Array(2).fill(DAY.onboarding),
      ...Array(2).fill(DAY.credit),
      ...Array(4).fill(DAY.sale),
    ]);
    expect(dayOfStep("proof")).toBe(DAY.credit);
    expect(dayOfStep("nope")).toBeUndefined();
  });

  // It said "three weeks later", which was 17 days. A date would go wrong as the calendar moves on.
  test("the sale comes as many days after the credit line as its step says", () => {
    const body = TOUR.find((step) => step.id === "ownership-change")?.body;
    expect(body).toContain("It is 17 days later");
    expect(DAY.sale - DAY.credit).toBe(17);
  });

  test("each step opens with what to press, in plain words, for the phone's two-line card", () => {
    for (const step of TOUR) {
      const first = step.body.split(/(?<=[.?]) /)[0] ?? "";
      expect(first.length, step.id).toBeLessThanOrEqual(90);
      if (step.action?.label !== undefined) expect(step.body, step.id).toContain(step.action.label);
      const copy = JSON.stringify([step.title, step.body, step.lens, step.realWorld, step.action]);
      expect(copy, step.id).not.toMatch(CODES);
    }
  });

  test("action targets are unique and never a POST in a done event", () => {
    expect(new Set(ACTION_TARGETS).size).toBe(ACTION_TARGETS.length);
    for (const step of TOUR) expect(step.done.event?.method).not.toBe("POST");
  });

  test("the proof step names what was not shared", () => {
    const proof = TOUR.find((step) => step.id === "proof");
    expect(proof?.lens.notShared?.length).toBeGreaterThan(0);
    expect(proof?.path).toBe("prove/kyb");
  });
});

describe("the story's facts", () => {
  test("two owners at 25% or more before the sale, three after; shares add up", () => {
    const total = (owners: typeof OWNERS_BEFORE) => owners.reduce((sum, o) => sum + o.bps, 0);
    expect(total(OWNERS_BEFORE)).toBe(10000);
    expect(total(OWNERS_AFTER)).toBe(10000);
    expect(OWNERS_BEFORE.filter((o) => o.bps >= THRESHOLD_BPS)).toHaveLength(2);
    expect(OWNERS_AFTER.filter((o) => o.bps >= THRESHOLD_BPS)).toHaveLength(3);
  });
});

describe("the mountDemo options", () => {
  test("one Lens handle per grant, the holder is Northwind", () => {
    const lens = businessKybLens();
    expect(Object.keys(lens.grants)).toEqual(
      KYB_GRANT_CODES.map((code) => `/policies/${code.toLowerCase()}`),
    );
    expect(lens.grants["/policies/k1"]?.label).toBe("the grant to Alder");
    expect(lens.grants["/policies/k1"]?.until).toBe("1 year");
    expect(lens.grants["/policies/k2"]?.until).toBe("90 days");
    expect(lens.revokeCaveat).toBe(BUSINESS_KYB_REVOKE_CAVEAT);
    expect(lens.grantsHref).toBe("/wallet/kyb/sharing");
    expect(lens.ledgerHref).toBe("/wallet/kyb/ledger");
    expect(businessKybTour()).toMatchObject({ demo: "business-kyb", holder: "northwind" });
    expect(BUSINESS_KYB_HOLDER).toEqual({ id: "northwind", name: "Northwind" });
  });

  test("every obligation cites a rule and has evidence", () => {
    for (const item of KYB_COMPLIANCE) {
      expect(item.rule).toMatch(/^31 CFR 10[12]0\./);
      expect(item.evidence.length).toBeGreaterThan(0);
    }
    // Who the company is comes under the identification programme rule, not the owners' rule.
    const rules = new Map(KYB_COMPLIANCE.map((item) => [item.id, item]));
    expect(rules.get("identify-customer")?.rule).toMatch(/^31 CFR 1020\.220/);
    for (const item of KYB_COMPLIANCE) {
      expect(item.source).toContain(/CFR (\d+\.\d+)/.exec(item.rule)?.[1]);
    }
  });

  test("tells business KYB pages from other demos' pages", () => {
    expect(isBusinessKybPage("/wallet/kyb", "wallet")).toBe(true);
    expect(isBusinessKybPage("/wallet/kyb/requests", "wallet")).toBe(true);
    expect(isBusinessKybPage("/wallet/prove/kyb", "wallet")).toBe(true);
    expect(isBusinessKybPage("/wallet/prove", "wallet")).toBe(false);
    expect(isBusinessKybPage("/wallet/kybx", "wallet")).toBe(false);
    expect(isBusinessKybPage("/wallet/moving", "wallet")).toBe(false);
    expect(isBusinessKybPage("/registry/", "registry")).toBe(true);
    expect(isBusinessKybPage("/business-lender/deal", "business-lender")).toBe(true);
    expect(isBusinessKybPage("/bank/kyb/due-diligence", "bank")).toBe(true);
    expect(isBusinessKybPage("/bank/", "bank")).toBe(false);
    expect(isBusinessKybPage("/lender/kyb", "lender")).toBe(false);
    expect(isBusinessKybPage("/wallet/", "wallet", "?tour=business-kyb")).toBe(true);
    expect(isBusinessKybPage("/wallet/kyb", "wallet", "?tour=mortgage")).toBe(false);
  });
});
