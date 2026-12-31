// AUTHORED-BY Claude Opus 5.5
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { describe, expect, test } from "vitest";
import { validateTour } from "../../../packages/tour/src/schema.js";
import { DAY } from "../../moving-house/facts.js";
import { ADDRESS_PATH, HOLDER_CODES, HOLDER_GRANTS } from "../../moving-house/grants.js";
import { changeReach, movingHouseTotals } from "../../moving-house/ledger.js";
import {
  isMovingHousePage,
  MOVING_HOUSE_REVOKE_CAVEAT,
  movingHouseLens,
  movingHouseTour,
} from "../../moving-house/mount.js";
import { ACTION_TARGETS, CHAPTERS, TOUR } from "../../moving-house/tour.js";

const here = dirname(fileURLToPath(import.meta.url));
const narration = readFileSync(join(here, "../../../video/moving-house/narration.md"), "utf8");

describe("the moving-house tour", () => {
  test("both pages that update a local copy on arrival wait for the save", () => {
    const tour = movingHouseTour();
    for (const step of tour.steps.filter(
      (s) => s.mode === "summary" && s.expect.some((item) => item.kind === "write"),
    )) {
      expect.soft(tour).toMatchObject({ waitFor: expect.arrayContaining([step.id]) });
      const copy = step.expect.find((item) => item.kind === "write");
      expect.soft(step.done.event).toEqual(copy);
    }
  });

  test("withdrawal waits for the wallet to update the reader list on the address card", () => {
    const revoke = TOUR.find((step) => step.id === "revoke-bank");
    expect(movingHouseTour().waitFor).toContain("revoke-bank");
    expect(revoke?.expect).toContainEqual(
      expect.objectContaining({ kind: "write", path: "/consents/h3-withdrawn" }),
    );
    expect(revoke?.done.event).toMatchObject({ kind: "write", path: "/profile/address.dprod" });
  });

  test("an address that was right from the start needs only a review step", () => {
    const steps = movingHouseTour(undefined, true).steps;
    expect(validateTour(steps)).toHaveLength(10);
    expect(steps[8]).toMatchObject({ id: "correction", mode: "summary", expect: [] });
    expect(steps[8]?.action).toBeUndefined();
    expect(TOUR[8]?.action?.label).toBe("Save correction");
  });

  test("passes the tour engine's own validator (shape, editorial limits)", () => {
    expect(validateTour([...TOUR])).toHaveLength(10);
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

  test("chapters run in order; days are the day after closing, then a week later", () => {
    const order = TOUR.map((step) => CHAPTERS.indexOf(step.chapter as (typeof CHAPTERS)[number]));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(TOUR.map((s) => s.clock?.day)).toEqual([
      ...Array(8).fill(DAY.moved),
      DAY.correction,
      DAY.correction,
    ]);
  });

  // A phone shows the first two lines of a step.
  test("a step with a button opens with the button", () => {
    for (const step of TOUR.filter((s) => s.action))
      expect(step.body).toMatch(new RegExp(`^Press ${step.action?.label}: `));
  });

  test("action targets are unique and never a POST in a done event", () => {
    expect(new Set(ACTION_TARGETS).size).toBe(ACTION_TARGETS.length);
    for (const step of TOUR) expect(step.done.event?.method).not.toBe("POST");
  });
});

describe("words a visitor sees", () => {
  test("distinguishes the illustrated updates from today's reporting and evidence requirements", () => {
    const shown = TOUR.flatMap((step) => [
      step.body,
      step.lens?.headline,
      step.realWorld?.rule,
    ]).join(" ");
    expect
      .soft(shown)
      .not.toMatch(
        /nobody can read it|a form for each|a change-of-address form for each|no forms|copied again for each/i,
      );
    expect
      .soft(TOUR.find((step) => step.id === "driver-services")?.realWorld?.rule)
      .toMatch(/Ohio.*10 days/);
    expect
      .soft(TOUR.find((step) => step.id === "change")?.body)
      .toMatch(/receipt.*(property|residence|lives)/i);
    expect(movingHouseLens().revokeCaveat).not.toMatch(/required to keep/);
  });

  test("no grant codes, status codes or web jargon in the tour or the Lens", () => {
    const lens = movingHouseLens();
    const shown = JSON.stringify([
      TOUR.map((s) => [s.title, s.body, s.lens, s.realWorld, s.action?.label]),
      Object.values(lens.labels),
      Object.values(lens.grants),
      lens.revokeCaveat,
    ]);
    expect(shown).not.toMatch(
      /\bH[1-6]\b|\b40[13]\b|\bresource\b|at source|status list|driving licen[cs]e|driver licen[cs]e/i,
    );
  });
});

describe("what Alex is told when approving", () => {
  test("a permission wider than reading the address says what else it allows, and only then", () => {
    for (const grant of Object.values(HOLDER_GRANTS)) {
      const wider = grant.permissions.some(
        ({ modes, paths }) =>
          modes.some((mode) => mode !== "Read") || paths.some((path) => path !== ADDRESS_PATH),
      );
      expect(grant.also !== undefined, grant.to).toBe(wider);
    }
  });
});

describe("the mountDemo options", () => {
  test("one Lens handle per standing grant, until withdrawn", () => {
    const lens = movingHouseLens();
    expect(Object.keys(lens.grants)).toEqual(
      HOLDER_CODES.map((code) => `/policies/${code.toLowerCase()}`),
    );
    expect(Object.values(lens.grants).every((g) => g.until === "Until withdrawn")).toBe(true);
    expect(lens.grants["/policies/h3"]?.label).toBe("the permission given to Alder");
    expect(lens.labels["/profile/address"]).toBe("Your address");
    expect(lens.revokeCaveat).toBe(MOVING_HOUSE_REVOKE_CAVEAT);
    expect(lens.grantsHref).toBe("/wallet/moving/sharing");
    expect(lens.ledgerHref).toBe("/wallet/moving/ledger");
    expect(movingHouseTour().demo).toBe("moving-house");
  });

  test("tells moving-house pages from mortgage pages", () => {
    expect(isMovingHousePage("/wallet/moving/who", "wallet")).toBe(true);
    expect(isMovingHousePage("/wallet/moving", "wallet")).toBe(true);
    expect(isMovingHousePage("/wallet/sharing", "wallet")).toBe(false);
    expect(isMovingHousePage("/wallet/movingly", "wallet")).toBe(false);
    expect(isMovingHousePage("/state/", "state")).toBe(true);
    expect(isMovingHousePage("/county/moving/treasurer", "county")).toBe(true);
    expect(isMovingHousePage("/county/", "county")).toBe(false);
    expect(isMovingHousePage("/lender/moving", "lender")).toBe(false);
    expect(isMovingHousePage("/wallet/", "wallet", "?tour=moving-house")).toBe(true);
    expect(isMovingHousePage("/wallet/moving", "wallet", "?tour=mortgage")).toBe(false);
  });
});

describe("the ledger totals", () => {
  let id = 0;
  const event = (org: string, path: string, kind = "read", status = 200): LensEntry =>
    ({
      actor: { org, viaAgent: true, webid: `https://pods.test/pods/${org}/profile/card#me` },
      at: "2026-08-13T10:00:00.000Z",
      id: ++id,
      kind,
      method: "GET",
      path,
      pod: "alex",
      source: "pod",
      status,
    }) as LensEntry;

  test("count organisation reads of the address, never Alex's own or other pods'", () => {
    const totals = movingHouseTotals([
      event("alex", "/profile/address"),
      event("bank", "/profile/address"),
      event("state", "/profile/address"),
      event("state", "/mortgage/closing/recording-receipt"),
      event("bank", "/profile/address", "denied", 403),
      event("lender", "/profile/address"),
    ]);
    expect(totals).toMatchObject({
      deedReads: 1,
      denied: 1,
      organisations: 2,
      reads: 2,
      records: 1,
    });
    expect(totals.readers).toEqual({ bank: 1, state: 1 });
  });

  test("are zero for an empty log", () => {
    expect(movingHouseTotals([])).toMatchObject({ organisations: 0, reads: 0, records: 0 });
  });

  test("the state's supporting receipt is separate even if only the state was chosen", () => {
    expect(
      movingHouseTotals([
        event("state", "/profile/address"),
        event("state", "/mortgage/closing/recording-receipt"),
      ]),
    ).toMatchObject({ deedReads: 1, organisations: 1, reads: 1, records: 1 });
  });

  test("other services and refused writes cannot change who read the address", () => {
    const entries: LensEntry[] = [
      event("bank", "/profile/address"),
      event("insurer", "/claims/damage"),
      event("insurer", "/claims/photos", "denied", 403),
      { ...event("bank", "/profile/address", "denied", 403), method: "PUT" } as LensEntry,
    ];
    expect.soft(movingHouseTotals(entries)).toMatchObject({
      denied: 0,
      organisations: 1,
      readers: { bank: 1 },
      reads: 1,
      records: 1,
    });
    expect(changeReach(entries)).toEqual({ bank: "read" });
  });
});
