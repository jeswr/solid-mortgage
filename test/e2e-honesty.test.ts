// AUTHORED-BY Claude Opus 5.6
// The acceptance suite's Lens-honesty check (e2e/support/honesty.ts): what may stand for an entry.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { checkHonesty } from "../e2e/support/honesty.ts";
import type { ObservedRequest } from "../e2e/support/network.ts";
import type { PodEvent } from "../packages/demo-kit/src/contracts/index.ts";

// site.ts builds WebIDs on the origin the suite serves from.
beforeAll(() => void vi.stubEnv("SITE_E2E_PORT", "4999"));
afterAll(() => void vi.unstubAllEnvs());
const ORIGIN = "http://127.0.0.1:4999";

const read = (id: number, path: string): PodEvent => ({
  actor: { org: "payroll", viaAgent: false, webid: `${ORIGIN}/pods/payroll/profile/card#me` },
  at: "2026-08-31T09:00:00.000Z",
  id,
  kind: "read",
  method: "GET",
  path,
  pod: "alex",
  source: "pod",
  status: 200,
});

const observed = (seq: number, path: string, status?: number): ObservedRequest => ({
  agent: "payroll",
  byServiceWorker: false,
  fromServiceWorker: true,
  method: "GET",
  resourceType: "fetch",
  seq,
  url: `${ORIGIN}/pods/alex${path}`,
  viaAgent: false,
  ...(status === undefined ? { failure: "net::ERR_ABORTED" } : { status }),
});

const log = [read(1, "/profile/card"), read(2, "/profile/card")];
const seen = observed(1, "/profile/card", 200);
const cutOff = observed(2, "/profile/card");

describe("checkHonesty", () => {
  it("pairs each entry with its own answered request", () => {
    const report = checkHonesty(log, [seen, { ...seen, seq: 2 }]);
    expect(report).toMatchObject({ checked: 2, cutOff: [], unmatched: [] });
  });

  it("counts a read whose answer a navigation cut off apart, one request to one entry", () => {
    expect(checkHonesty(log, [cutOff, seen])).toMatchObject({ unmatched: [] });
    expect(checkHonesty(log, [cutOff, seen]).cutOff).toHaveLength(1);
    expect(checkHonesty(log, [seen]).unmatched).toHaveLength(1);
  });

  it("never takes an unanswered request for a refusal or a write", () => {
    const refused = { ...read(1, "/profile/card"), kind: "denied", status: 403 } as const;
    const written = { ...read(1, "/profile/card"), kind: "write", method: "PUT" } as const;
    const put: ObservedRequest = { ...cutOff, method: "PUT" };
    expect(checkHonesty([refused], [cutOff]).unmatched).toHaveLength(1);
    expect(checkHonesty([written], [put]).unmatched).toHaveLength(1);
  });

  it("does not take a request for another path or by someone else", () => {
    const other = { ...cutOff, url: `${ORIGIN}/pods/alex/credentials/assets` };
    expect(checkHonesty(log.slice(0, 1), [other]).unmatched).toHaveLength(1);
    expect(checkHonesty(log.slice(0, 1), [{ ...cutOff, agent: "bank" }]).unmatched).toHaveLength(1);
  });
});
