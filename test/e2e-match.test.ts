// AUTHORED-BY Claude Opus 5.5
// The acceptance suite's expect matcher (e2e/support/match.ts): a POST to a container.
import { describe, expect, it } from "vitest";
import { isNoteExpectation, matchesExpectation } from "../e2e/support/match.ts";
import type { AppNote, LensEntry } from "../packages/demo-kit/src/contracts/index.ts";

const entry = (path: string, method = "POST"): LensEntry => ({
  actor: {
    org: "payroll",
    viaAgent: false,
    webid: "https://site.test/pods/payroll/profile/card#me",
  },
  at: "2026-08-31T09:00:00.000Z",
  id: 1,
  kind: "write",
  method,
  path,
  pod: "alex",
  source: "pod",
  status: 201,
});
const post = { kind: "write", method: "POST", path: "/inbox/", pod: "alex", status: 201 } as const;

describe("a POST to a container", () => {
  it("matches the resource the runtime logs under the Location it created", () => {
    expect(matchesExpectation(post, entry("/inbox/request-g1-a163"))).toBe(true);
    expect(matchesExpectation(post, entry("/pods/alex/inbox/request-g1-a163"))).toBe(true);
    expect(matchesExpectation(post, entry("/inbox/"))).toBe(true);
  });

  it("does not match a resource elsewhere, deeper, or another method", () => {
    expect(matchesExpectation(post, entry("/credentials/assets"))).toBe(false);
    expect(matchesExpectation(post, entry("/inbox/sub/request"))).toBe(false);
    expect(matchesExpectation(post, entry("/inbox/request-g1", "PUT"))).toBe(false);
    expect(matchesExpectation(post, { ...entry("/inbox/x"), pod: "lender" } as LensEntry)).toBe(
      false,
    );
  });
});

describe("app notes", () => {
  const KINDS: AppNote["kind"][] = [
    "clock",
    "grant-used",
    "no-solid",
    "notified",
    "org-to-org",
    "proof-verified",
    "verified",
  ];
  const noteOf = (kind: AppNote["kind"]): LensEntry => ({
    at: "2026-08-31T09:00:00.000Z",
    id: 2,
    kind,
    org: "bank",
    source: "app",
    text: "The address changed",
  });

  // "notified" and "grant-used" used to be taken for pod events, so they never matched.
  it.each(KINDS)("%s matches the note, its organisation and nothing else", (kind) => {
    expect(isNoteExpectation({ kind })).toBe(true);
    expect(matchesExpectation({ kind }, noteOf(kind))).toBe(true);
    expect(matchesExpectation({ kind, org: "bank" }, noteOf(kind))).toBe(true);
    expect(matchesExpectation({ kind, org: "wallet" }, noteOf(kind))).toBe(false);
    expect(matchesExpectation({ kind }, entry("/inbox/x"))).toBe(false);
    const other = KINDS[(KINDS.indexOf(kind) + 1) % KINDS.length] as AppNote["kind"];
    expect(matchesExpectation({ kind }, noteOf(other))).toBe(false);
  });

  it("a pod event's kind is not a note's", () => {
    expect(isNoteExpectation({ kind: "read" })).toBe(false);
    expect(isNoteExpectation({ kind: "toString" } as never)).toBe(false);
  });
});
