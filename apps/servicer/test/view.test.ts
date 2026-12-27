// AUTHORED-BY Claude Opus 5.5
import { AUTOPAY, DAY, LOAN } from "@mortgage/content/mortgage/facts";
import { addDays, createDemoCalendar, isoDate } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { describe, expect, it } from "vitest";
import { EMPTY_LOG, foldEntry, type PodLog } from "../src/log.ts";
import {
  canRead,
  connection,
  handoffUrl,
  nextDebit,
  pendingRequestPath,
  requestedItems,
  TABS,
  usd,
} from "../src/view.ts";

const calendar = createDemoCalendar();
let id = 0;
const write = (pod: string, path: string, status = 201): LensEntry =>
  ({
    actor: { org: "alex", viaAgent: false, webid: "https://x/pods/alex/profile/card#me" },
    at: calendar.time(DAY.servicingTransfer, "10:00"),
    id: ++id,
    kind: "write",
    method: "PUT",
    path,
    pod,
    source: "pod",
    status,
  }) as LensEntry;

const logOf = (...paths: string[]): PodLog =>
  paths.map((path) => write("alex", path)).reduce(foldEntry, EMPTY_LOG);

describe("the connection, from what the pods answered", () => {
  it("walks from Juniper's notice to connected", () => {
    expect(connection(EMPTY_LOG)).toBe("awaiting-notice");
    const steps = [
      "/mortgage/juniper/servicing-transfer-notice",
      "/inbox/request-g8-4f2a",
      "/consents/g8-given",
      "/mortgage/servicing/transfer-notice",
      "/mortgage/servicing/escrow-statement",
    ];
    const states = steps.map((_, index) => connection(logOf(...steps.slice(0, index + 1))));
    expect(states).toEqual(["ready", "requested", "approved", "approved", "connected"]);
  });

  it("ends when G8 is withdrawn or expires", () => {
    expect(connection(logOf("/mortgage/servicing/transfer-notice", "/consents/g8-withdrawn"))).toBe(
      "ended",
    );
    expect(connection(logOf("/consents/g8-given", "/consents/g8-expired"))).toBe("ended");
  });

  it("honors the latest answer after a withdrawal and a fresh yes", () => {
    const given = "/consents/g8-given";
    const stop = "/consents/g8-withdrawn";
    const notices = ["/mortgage/servicing/transfer-notice", "/mortgage/servicing/escrow-statement"];
    const writes = [given, ...notices, stop, given];
    expect(connection(logOf(...writes))).toBe("connected");
    expect(connection(logOf(...writes, stop))).toBe("ended");
    const restored = [given, ...notices, stop, "/consents/g8-given-2"];
    expect(connection(logOf(...restored))).toBe("connected");
    expect(connection(logOf(...restored, "/consents/g8-withdrawn-2"))).toBe("ended");
  });

  it("keeps setup open when either notice is missing", () => {
    for (const path of ["transfer-notice", "escrow-statement"]) {
      expect(connection(logOf("/consents/g8-given", `/mortgage/servicing/${path}`))).toBe(
        "approved",
      );
    }
  });

  it("reads only while G8 is active", () => {
    expect(["approved", "connected"].every((state) => canRead(state as never))).toBe(true);
    expect(["ready", "requested", "ended"].some((state) => canRead(state as never))).toBe(false);
  });

  it("finds the pending request's path", () => {
    expect(pendingRequestPath(logOf("/inbox/request-g8-4f2a"))).toBe("/inbox/request-g8-4f2a");
    expect(pendingRequestPath(logOf("/inbox/request-g7-1"))).toBeUndefined();
  });

  it("ignores a request in another pod", () => {
    const log = foldEntry(EMPTY_LOG, write("servicer", "/inbox/request-g8-x"));
    expect(connection(log)).toBe("awaiting-notice");
  });
});

describe("the hand-off and the page copy", () => {
  it("sends only the request and the return address to the wallet", () => {
    const url = new URL(handoffUrl("http://h/pods/alex/inbox/request-g8-1"), "http://h");
    expect(url.pathname).toBe("/wallet/requests");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      request: "http://h/pods/alex/inbox/request-g8-1",
      return: "/servicer/connect?from=wallet",
    });
  });

  it("lists G8's three reads and its drawer from the grant", () => {
    expect(requestedItems().map((item) => [item.path, item.access])).toEqual([
      ["profile/contact", "Read"],
      ["insurance/", "Read"],
      ["banking/payment-mandate", "Read"],
      ["mortgage/servicing/", "Read and Write"],
    ]);
  });

  it("finds the next debit on the due date and between payments, including across New Year", () => {
    const day = AUTOPAY.debitDayOfMonth;
    const due = calendar.clock(DAY.servicingTransfer, "00:00");
    due.setUTCDate(day);
    for (let month = 0; month < 12; month++) {
      const start = isoDate(due);
      expect(nextDebit(start, day)).toEqual(due);
      due.setUTCMonth(due.getUTCMonth() + 1);
      for (const offset of [1, 11, 19]) {
        expect(nextDebit(addDays(start, offset), day)).toEqual(due);
      }
    }
  });

  it("has five tabs and formats money with cents", () => {
    expect(TABS.map((tab) => tab.label)).toEqual([
      "Welcome",
      "Connect",
      "Account",
      "Escrow",
      "Insurance",
    ]);
    const amount = LOAN.estimatedTotalMonthlyPaymentUsd;
    const [whole, cents] = amount.toFixed(2).split(".");
    expect(usd(amount)).toBe(`$${Number(whole).toLocaleString("en-US")}.${cents}`);
  });
});
