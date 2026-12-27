// AUTHORED-BY Claude Opus 5.6
/** What each demo's Lens says once its tour is over, and the names it gives records and grants. */
import type { TourStep } from "@mortgage/demo-kit/contracts";
import { describe, expect, test } from "vitest";
import { businessKybLens, businessKybTour } from "../business-kyb/mount.js";
import type { GrantName, TourEnd } from "../lens-kit.js";
import { medicationLens, medicationTour } from "../medication-handover/mount.js";
import { mortgageLens, mortgageTour } from "../mortgage/mount.js";
import { motorClaimLens, motorClaimTour } from "../motor-claim/mount.js";
import { movingHouseLens, movingHouseTour } from "../moving-house/mount.js";
import { reusableKycLens, reusableKycTour } from "../reusable-kyc/mount.js";
import { smallBusinessLoanLens, smallBusinessLoanTour } from "../small-business-loan/mount.js";
import { smallDollarLens, smallDollarTour } from "../small-dollar-lending/mount.js";

interface Lens {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
}

/** In the order each suggests the next, except the first two, which lead into the round. */
const DEMOS: [string, { demo: string; end: TourEnd; steps: TourStep[] }, Lens][] = [
  ["motor-claim", motorClaimTour(), motorClaimLens()],
  ["business-kyb", businessKybTour(), businessKybLens()],
  ["moving-house", movingHouseTour(), movingHouseLens()],
  ["reusable-kyc", reusableKycTour(), reusableKycLens()],
  ["medication-handover", medicationTour(), medicationLens()],
  ["small-dollar-lending", smallDollarTour(), smallDollarLens()],
  ["small-business-loan", smallBusinessLoanTour(), smallBusinessLoanLens()],
  ["mortgage", mortgageTour(), mortgageLens()],
];

/** Where a demo outside the round leads. */
const ENTRY: Record<string, string> = {
  "business-kyb": "reusable-kyc",
  "motor-claim": "moving-house",
};

test("does not follow one story about Northwind with the other: their histories differ", () => {
  expect(businessKybTour().end.links[0]?.href).not.toContain("small-business-loan");
  expect(smallBusinessLoanTour().end.links[0]?.href).not.toContain("business-kyb");
});

test("the bank still needs a certification and identity checks before opening the account", () => {
  expect(businessKybTour().steps[0]?.body).not.toMatch(/will open Northwind's account/i);
});

describe.each(DEMOS.filter(([id]) => id !== "mortgage"))("%s introduction", (_, tour) => {
  test("names the data vault without defining a vault as a vault", () => {
    const intro = tour.steps[0]?.body;
    expect(intro).toContain("data vault");
    expect(intro).not.toMatch(/vault\b[^.!?]*\bas a vault\b/i);
  });

  test("the phone's first sentence never embeds a second instruction to press the same button", () => {
    for (const step of tour.steps) {
      if (!step.action) continue;
      const lead = step.body.split(/(?<=[.?!])\s+(?=[A-Z])/)[0] ?? "";
      // The Lens separates "Press <label>: ..." from its explanation in the compact view.
      const prefix = `Press ${step.action.label}: `;
      const story = lead.startsWith(prefix) ? lead.slice(prefix.length) : lead;
      expect(story.toLowerCase(), step.id).not.toContain(
        `press ${step.action.label.toLowerCase()}`,
      );
    }
  });
});

describe.each(DEMOS)("%s", (id, tour, lens) => {
  test("ends with what changed, the next demo, the video, the demos and feedback", () => {
    const next = ENTRY[id] ?? (DEMOS[DEMOS.findIndex(([d]) => d === id) + 1] ?? DEMOS[2])?.[0];
    expect(tour.end.title.length).toBeLessThan(60);
    expect(tour.end.body.split(/\s+/).length).toBeLessThanOrEqual(35);
    if (id === "medication-handover") {
      // Someone who works with medicines is asked to join in or send it on, before a small loan.
      expect(tour.end.links.map((l) => l.href.replace(/&from=[a-z-]+/, ""))).toEqual([
        "/welcome/#join",
        expect.stringMatching(/^mailto:\?.*welcome%2Fwatch%2Fmedication-handover$/),
        `/welcome/watch/${id}`,
        `/feedback/?demo=${id}`,
        "/welcome/",
        `/welcome/watch/${next}`,
      ]);
      return;
    }
    expect(tour.end.links.map((l) => l.href.replace(/&from=[a-z-]+/, ""))).toEqual([
      `/welcome/watch/${next}`,
      `/welcome/watch/${id}`,
      "/welcome/",
      `/feedback/?demo=${id}`,
    ]);
    expect(tour.end.links[0]?.label).toMatch(/^Next: /);
  });

  test("names records and grants in words: no code, path or hash", () => {
    const words = [
      ...lens.drawers.map((d) => d.label),
      ...Object.values(lens.labels),
      ...Object.values(lens.grants).map((g) => g.label),
      tour.end.title,
      tour.end.body,
    ];
    for (const text of words)
      expect(text).not.toMatch(/\/|\b[A-Z]{1,2}\d\b|[0-9a-f]{12}|_|\b403\b/);
    expect(lens.drawers.map((d) => d.label)).not.toContain("Policies");
  });

  test("says whose each grant is and which records it covers, so the Lens can name it", () => {
    for (const [key, grant] of Object.entries(lens.grants)) {
      expect(key).toMatch(/^\/policies\//);
      expect(grant.to).toBeTruthy();
      expect(grant.paths.length).toBeGreaterThan(0);
      for (const path of grant.paths) expect(path).toMatch(/^\//);
    }
  });
});
