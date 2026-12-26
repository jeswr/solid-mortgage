// AUTHORED-BY Claude Opus 5.5

import { TOUR as BUSINESS_KYB_TOUR } from "@mortgage/content/business-kyb/tour";
import { TOUR as MEDICATION_TOUR } from "@mortgage/content/medication-handover/tour";
import { SHORT_TOUR, TOUR } from "@mortgage/content/mortgage/tour";
import { TOUR as MOTOR_CLAIM_TOUR } from "@mortgage/content/motor-claim/tour";
import { TOUR as MOVING_HOUSE_TOUR } from "@mortgage/content/moving-house/tour";
import { ORGS } from "@mortgage/content/orgs";
import { TOUR as REUSABLE_KYC_TOUR } from "@mortgage/content/reusable-kyc/tour";
import { TOUR as SMALL_BUSINESS_LOAN_TOUR } from "@mortgage/content/small-business-loan/tour";
import { TOUR as SMALL_DOLLAR_TOUR } from "@mortgage/content/small-dollar-lending/tour";
import { isAppSlug, ORG_SLUGS } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { describe, expect, it } from "vitest";
import { contrast, textOn } from "../src/colour.ts";
import {
  DEMOS,
  demoById,
  demosOfScale,
  nextDemo,
  shortLength,
  tourLength,
  tourMinutes,
} from "../src/demos.ts";
import { guidedDemo, tourUrl } from "../src/demos-links.ts";
import { formatClock, formatDuration, isoDuration } from "../src/format.ts";
import { BOSS_QUESTIONS, JOB_QUESTIONS } from "../src/questions.ts";
import { demosFor, ROLES, roleFrom, searchFor } from "../src/roles.ts";

describe("the demo list", () => {
  it("starts with the mortgage, then the connected story (flows.md §9)", () => {
    expect(DEMOS.slice(0, 4).map((demo) => demo.id)).toEqual([
      "mortgage",
      "moving-house",
      "medication-handover",
      "motor-claim",
    ]);
  });

  it("has unique ids and media under /video/<id>/", () => {
    const ids = DEMOS.map((demo) => demo.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const demo of DEMOS) {
      expect(demo.id).toMatch(/^[a-z0-9-]+$/);
      for (const path of Object.values(demo.media)) {
        expect(path.startsWith(`/video/${demo.id}/`)).toBe(true);
      }
      expect(demo.durationSeconds).toBeGreaterThan(0);
      expect(demo.sectors.length).toBeGreaterThan(0);
      expect(demo.chapters.length).toBeGreaterThan(0);
      expect(demoById(demo.id)).toBe(demo);
    }
  });

  it("gives every live demo a tour and a full transcript, and no coming demo a tour", () => {
    for (const demo of DEMOS) {
      if (demo.status === "live") {
        expect(demo.tour).toBeDefined();
        expect(isAppSlug(demo.tour?.app ?? "")).toBe(true);
        for (const chapter of demo.chapters) expect(chapter.transcript.length).toBeGreaterThan(0);
      } else {
        expect(demo.tour).toBeUndefined();
      }
    }
  });

  it("says how many steps each tour really has, and a time worked out from them", () => {
    const tours: Record<string, readonly unknown[]> = {
      "business-kyb": BUSINESS_KYB_TOUR,
      "medication-handover": MEDICATION_TOUR,
      mortgage: TOUR,
      "motor-claim": MOTOR_CLAIM_TOUR,
      "moving-house": MOVING_HOUSE_TOUR,
      "reusable-kyc": REUSABLE_KYC_TOUR,
      "small-business-loan": SMALL_BUSINESS_LOAN_TOUR,
      "small-dollar-lending": SMALL_DOLLAR_TOUR,
    };
    for (const demo of DEMOS) expect(demo.steps, demo.id).toBe(tours[demo.id]?.length);
    expect(DEMOS.filter((demo) => demo.id === "mortgage").map(tourLength)).toEqual([
      "24 steps, about 16 min",
    ]);
    expect(demoById("mortgage")?.shortSteps).toBe(SHORT_TOUR.length);
    // The page's own words: "five to sixteen minutes", "five to seven" and "six to eight".
    const minutes = (scale: string) => demosOfScale(scale as "single" | "journey").map(tourMinutes);
    expect([Math.min(...minutes("single")), Math.max(...minutes("single"))]).toEqual([5, 7]);
    expect([Math.min(...minutes("journey")), Math.max(...minutes("journey"))]).toEqual([6, 8]);
    expect(Math.max(...DEMOS.map(tourMinutes))).toBe(16);
    expect(DEMOS.map(shortLength).filter(Boolean)).toEqual(["10 steps, about 7 min"]);
  });

  it("does not repeat claims the tours no longer make", () => {
    const text = DEMOS.map((d) => [d.today, d.here, d.youAre, d.framing?.text].join(" ")).join(" ");
    expect(text).not.toMatch(/collecting its own copies|30-day grant|no copies/i);
  });

  it("uses US spelling in the cards, transcripts, answers and guided steps", () => {
    // Check visitor copy only. A path, step id or published term can legitimately
    // contain the same word in a different spelling.
    const copy = [
      ...DEMOS.flatMap((d) => [
        d.title,
        d.videoTitle,
        d.today,
        d.here,
        d.youAre,
        ...d.parties,
        d.framing?.text,
        ...d.chapters.flatMap((c) => [c.title, ...c.transcript]),
      ]),
      ...[...BOSS_QUESTIONS, ...Object.values(JOB_QUESTIONS).flat()].flatMap((q) => [
        q.question,
        q.answer,
        q.see?.label,
      ]),
      ...BOSS_QUESTIONS.flatMap((q) => q.detail),
      ...[
        ...TOUR,
        ...BUSINESS_KYB_TOUR,
        ...MEDICATION_TOUR,
        ...MOTOR_CLAIM_TOUR,
        ...MOVING_HOUSE_TOUR,
        ...REUSABLE_KYC_TOUR,
        ...SMALL_BUSINESS_LOAN_TOUR,
        ...SMALL_DOLLAR_TOUR,
      ].flatMap((s) => [
        s.title,
        s.body,
        s.action?.label,
        s.lens.headline,
        ...s.lens.chips.map((c) => c.label),
        s.realWorld.rule,
      ]),
    ];
    const british =
      /\b(?:organisations?|licences?|authorisation|authorised|colours?|labour|instalments?|per cent|cancelled|idealised|summarises|old flat)\b/i;
    expect(copy.filter((line) => line && british.test(line))).toEqual([]);
  });

  it("starts the mortgage tour at its first step, on this page", () => {
    const tour = demoById("mortgage")?.tour;
    const first = TOUR[0];
    expect(tour?.app).toBe(first?.app);
    expect(tour?.step).toBe(first?.id);
    expect(tour === undefined ? "" : tourUrl(tour)).toBe(
      `${appUrl(first?.app ?? "welcome", first?.path ?? "")}?tour=mortgage&step=welcome`,
    );
  });

  it("starts the moving-house tour at its first step, in Alex's wallet", () => {
    const tour = demoById("moving-house")?.tour;
    const first = MOVING_HOUSE_TOUR[0];
    expect(demoById("moving-house")?.status).toBe("live");
    expect(tour).toEqual({
      demo: "moving-house",
      app: first?.app,
      path: first?.path,
      step: first?.id,
    });
    expect(tour === undefined ? "" : tourUrl(tour)).toBe(
      "/wallet/moving?tour=moving-house&step=address",
    );
  });

  it("starts the small-dollar lending tour at its first step, in Maya's wallet", () => {
    const tour = demoById("small-dollar-lending")?.tour;
    const first = SMALL_DOLLAR_TOUR[0];
    expect(demoById("small-dollar-lending")?.status).toBe("live");
    expect(tour).toEqual({
      demo: "small-dollar-lending",
      app: first?.app,
      path: first?.path,
      step: first?.id,
    });
    expect(tour === undefined ? "" : tourUrl(tour)).toBe(
      "/wallet/lending?tour=small-dollar-lending&step=vault",
    );
  });

  it("starts the business KYB tour at its first step, in Northwind's wallet", () => {
    const tour = demoById("business-kyb")?.tour;
    const first = BUSINESS_KYB_TOUR[0];
    expect(demoById("business-kyb")?.status).toBe("live");
    expect(tour).toEqual({
      demo: "business-kyb",
      app: first?.app,
      path: first?.path,
      step: first?.id,
    });
    expect(tour === undefined ? "" : tourUrl(tour)).toBe(
      "/wallet/kyb?tour=business-kyb&step=vault",
    );
  });

  it("starts the reusable-KYC tour at its first step, on Alder Bank's identity page", () => {
    const tour = demoById("reusable-kyc")?.tour;
    const first = REUSABLE_KYC_TOUR[0];
    expect(demoById("reusable-kyc")?.status).toBe("live");
    expect(tour).toEqual({
      demo: "reusable-kyc",
      app: first?.app,
      path: first?.path,
      step: first?.id,
    });
    expect(tour === undefined ? "" : tourUrl(tour)).toBe(
      "/bank/kyc?tour=reusable-kyc&step=attestation",
    );
  });

  it("starts the medication-handover tour at its first step, in Rosa's wallet", () => {
    const tour = demoById("medication-handover")?.tour;
    const first = MEDICATION_TOUR[0];
    expect(demoById("medication-handover")?.status).toBe("live");
    expect(tour).toEqual({
      demo: "medication-handover",
      app: first?.app,
      path: first?.path,
      step: first?.id,
    });
    expect(tour === undefined ? "" : tourUrl(tour)).toBe(
      "/wallet/health?tour=medication-handover&step=health",
    );
  });

  it("starts the motor-claim tour at its first step, in Alex's wallet", () => {
    const tour = demoById("motor-claim")?.tour;
    const first = MOTOR_CLAIM_TOUR[0];
    expect(demoById("motor-claim")?.status).toBe("live");
    expect(tour).toEqual({
      demo: "motor-claim",
      app: first?.app,
      path: first?.path,
      step: first?.id,
    });
    expect(tour === undefined ? "" : tourUrl(tour)).toBe(
      "/wallet/claim?tour=motor-claim&step=new-claim",
    );
  });

  it("starts the small business loan tour at its first step, on Alder Bank's business page", () => {
    const tour = demoById("small-business-loan")?.tour;
    const first = SMALL_BUSINESS_LOAN_TOUR[0];
    expect(demoById("small-business-loan")?.status).toBe("live");
    expect(tour).toEqual({
      demo: "small-business-loan",
      app: first?.app,
      path: first?.path,
      step: first?.id,
    });
    expect(tour === undefined ? "" : tourUrl(tour)).toBe(
      "/bank/business?tour=small-business-loan&step=publish-cash-flow",
    );
  });

  it("knows when a page is opened by the tour", () => {
    expect(guidedDemo("?tour=mortgage&step=welcome")).toBe("mortgage");
    // The short link that is shared with people outside the group.
    expect(guidedDemo("?guided=1")).toBe("mortgage");
    expect(guidedDemo("?tour=off&guided=1")).toBeUndefined();
    expect(guidedDemo("?tour=off")).toBeUndefined();
    expect(guidedDemo("?tour=")).toBeUndefined();
    expect(guidedDemo("")).toBeUndefined();
  });

  it("uses the mortgage step ids from video-scripts.md", () => {
    const mortgage = demoById("mortgage");
    expect(mortgage?.tour).toEqual({ demo: "mortgage", app: "welcome", path: "", step: "welcome" });
    expect(mortgage?.chapters.map((c) => c.id)).toEqual([
      "call",
      "signed",
      "shop",
      "apply",
      "week",
      "after",
      "end",
    ]);
  });
});

describe("the demo finder", () => {
  it("keeps the two independent Northwind examples apart in every suggested sequence", () => {
    const lists = [
      demosOfScale("journey").map((demo) => demo.id),
      ...ROLES.map((role) => demosFor(role).map(({ demo }) => demo.id)),
      ...DEMOS.map((demo) => [demo.id, nextDemo(demo)?.id]),
    ];
    for (const list of lists) {
      const kyb = list.indexOf("business-kyb");
      const loan = list.indexOf("small-business-loan");
      if (kyb !== -1 && loan !== -1)
        expect(Math.abs(loan - kyb), list.join(", ")).toBeGreaterThan(1);
    }
  });

  it("covers every demo, and starts each kind of visitor with a short one", () => {
    expect(ROLES.map((role) => role.id)).toEqual(["bank", "insurer", "health", "government"]);
    const listed = new Set(ROLES.flatMap((role) => role.demos.map(({ demo }) => demo)));
    expect([...listed].sort()).toEqual(DEMOS.map((demo) => demo.id).sort());
    for (const role of ROLES) {
      // No typo in an id: every entry finds its demo.
      expect(demosFor(role)).toHaveLength(role.demos.length);
      expect(demosFor(role)[0]?.demo.scale).toBe("single");
    }
  });

  it("reads and writes the role in the address, keeping a tour's own parameters", () => {
    expect(roleFrom("?for=insurer")?.label).toBe("Insurer");
    expect(roleFrom("for=insurer")?.label).toBe("Insurer");
    expect(roleFrom("?for=nobody")).toBeUndefined();
    expect(roleFrom("")).toBeUndefined();
    const bank = ROLES[0];
    expect(searchFor(bank)).toBe("?for=bank");
    expect(searchFor(bank, "?tour=mortgage&step=welcome&for=insurer")).toBe(
      "?tour=mortgage&step=welcome&for=bank",
    );
    expect(searchFor(undefined, "?tour=mortgage&for=bank")).toBe("?tour=mortgage");
    expect(searchFor(undefined, "?for=bank")).toBe("");
  });
});

describe("launcher colours", () => {
  it("chooses text that meets WCAG AA on every registry colour", () => {
    for (const slug of ORG_SLUGS) {
      const background = ORGS[slug].themeColor;
      expect(contrast(background, textOn(background))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("computes known contrast ratios", () => {
    expect(contrast("#FFFFFF", "#000000")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#777777")).toBeCloseTo(1, 5);
    expect(textOn("#0B1F3A")).toBe("#FFFFFF");
    expect(textOn("#E9A100")).toBe("#000000");
  });
});

describe("formatting", () => {
  it("formats durations and clocks", () => {
    expect(formatDuration(290)).toBe("4 min 50 s");
    expect(formatDuration(180)).toBe("3 min");
    expect(isoDuration(290)).toBe("PT4M50S");
    expect(isoDuration(180)).toBe("PT3M");
    expect(formatClock(75.4)).toBe("1:15");
  });
});
