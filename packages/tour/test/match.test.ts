// AUTHORED-BY Claude Opus 5.5
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { describe, expect, it } from "vitest";
import {
  completesByEntry,
  completesStep,
  matchesExpectation,
  matchesPartial,
  namedByStep,
  namesChipKind,
  refusedIn,
} from "../src/match.js";
import { TRAIL_TOUR } from "./fixtures/trail-tour.js";

const write: LensEntry = {
  source: "pod",
  id: 7,
  at: "2026-08-31T09:00:00.000Z",
  actor: {
    org: "payroll",
    webid: "https://t.example/pods/payroll/profile/card#me",
    viaAgent: false,
  },
  pod: "alex",
  path: "/pods/alex/certificates/first-aid",
  method: "PUT",
  status: 201,
  kind: "write",
  acl: {
    granted: [{ agent: "a", modes: ["Read", "Write"], resource: "/x/", inherited: true }],
    revoked: [],
  },
};
const note: LensEntry = {
  source: "app",
  id: 8,
  at: "2026-08-31T09:00:00.000Z",
  kind: "verified",
  org: "county",
  text: "checked",
};

describe("matchesPartial", () => {
  it("matches primitives, nested objects and arrays", () => {
    expect(matchesPartial(write, { kind: "write", actor: { org: "payroll" } })).toBe(true);
    expect(matchesPartial(write, { actor: { org: "bank" } })).toBe(false);
    expect(matchesPartial(write, { acl: { granted: [{ modes: ["Write"] }] } })).toBe(true);
    expect(matchesPartial(write, { acl: { granted: [{ modes: ["Control"] }] } })).toBe(false);
    expect(matchesPartial(write, {})).toBe(true);
  });

  it("does not count a subfolder that is still loading as the root of a fresh pod", () => {
    expect(matchesPartial({ path: "/policies/" }, { path: "/" })).toBe(false);
    expect(matchesPartial({ path: "/pods/alex/consents/" }, { path: "/" })).toBe(false);
    expect(matchesPartial({ path: "/pods/alex/" }, { path: "/" })).toBe(true);
    expect(matchesPartial({ path: "/" }, { path: "/" })).toBe(true);
  });

  it("matches pod-relative paths against full ones", () => {
    expect(matchesPartial(write, { path: "/certificates/first-aid" })).toBe(true);
    expect(matchesPartial(write, { path: "certificates/first-aid" })).toBe(true);
    expect(matchesPartial(write, { path: "/certificates/other" })).toBe(false);
  });
});

describe("step completion", () => {
  const [certify, permit, finish] = TRAIL_TOUR;
  if (!certify || !permit || !finish) throw new Error("fixture");

  it("completes from a matching pod event or app note only", () => {
    expect(completesStep(certify, write)).toBe(true);
    expect(completesStep(certify, note)).toBe(false);
    expect(completesStep(permit, note)).toBe(true);
    expect(completesStep(permit, write)).toBe(false);
    expect(completesStep(certify, { ...write, status: 403, kind: "denied" })).toBe(false);
  });

  it("uses the DOM target only when no entry is named", () => {
    expect(completesByEntry(certify)).toBe(true);
    expect(completesByEntry(finish)).toBe(false);
    expect(completesStep(finish, write)).toBe(false);
  });

  it("checks expect items against the right kind of entry", () => {
    expect(matchesExpectation(note, { kind: "verified", org: "county" })).toBe(true);
    expect(matchesExpectation(write, { kind: "verified" })).toBe(false);
    expect(matchesExpectation(write, { kind: "write", pod: "alex" })).toBe(true);
    expect(matchesExpectation(note, { kind: "write" })).toBe(false);
  });

  // The pod reports a POST under the resource it created; steps used to stay "Finishing" for the
  // whole settle time because `/inbox/` never matched.
  it("matches a post to a container by the resource created directly in it", () => {
    const post = { ...write, method: "POST", path: "/inbox/request-1" } as LensEntry;
    const pattern = { kind: "write", method: "POST", path: "/inbox/", pod: "alex" } as const;
    expect(matchesExpectation(post, pattern)).toBe(true);
    expect(matchesExpectation({ ...post, path: "/inbox/a/b" } as LensEntry, pattern)).toBe(false);
    expect(matchesExpectation({ ...post, method: "PUT" } as LensEntry, pattern)).toBe(false);
  });

  it("waits for the settlement agent's POST and accepts the new inbox resource as completion", () => {
    const event = {
      ...write,
      source: "pod",
      method: "POST",
      path: "/inbox/confirmation-1",
      pod: "lender",
      actor: { ...write.actor, org: "title" },
    } as const;
    const step = {
      ...certify,
      done: {
        event: {
          pod: event.pod,
          actor: event.actor,
          method: event.method,
          path: "/inbox/",
          status: 201,
        },
      },
    };
    expect(completesStep(step, event)).toBe(true);
    expect(completesStep(step, { ...event, path: "/inbox/nested/other" })).toBe(false);
    expect(completesStep(step, { ...event, actor: write.actor })).toBe(false);
    expect(completesStep(step, { ...event, status: 403 })).toBe(false);
  });

  it("treats the runtime's notified and grant-used notes as notes", () => {
    const notice: LensEntry = {
      ...note,
      kind: "notified",
      org: "payroll",
      refs: ["https://t.example/pods/alex/x", "https://t.example/pods/alex/x", "u"],
    };
    expect(matchesExpectation(notice, { kind: "notified", org: "payroll" })).toBe(true);
    expect(matchesExpectation(write, { kind: "notified" })).toBe(false);
    const used: LensEntry = { ...note, kind: "grant-used", org: "wallet" };
    expect(matchesExpectation(used, { kind: "grant-used" })).toBe(true);
  });

  it("says which entries and chips a step is about, and who it expects to be refused", () => {
    expect(namedByStep(certify, write)).toBe(true);
    expect(namedByStep(certify, { ...write, pod: "county" })).toBe(false);
    expect(namesChipKind(certify, "pod write")).toBe(true);
    // A signed record arrives as any write: the entry, not the step, says it is one.
    expect(namesChipKind(certify, "credential")).toBe(false);
    expect(namesChipKind(permit, "pod write")).toBe(false);
    const denied = {
      actor: { org: "county", viaAgent: false, webid: "" },
      kind: "denied",
    } as const;
    expect(refusedIn({ ...finish, expect: [denied] })).toEqual(["county"]);
    expect(refusedIn(certify)).toEqual([]);
  });
});
