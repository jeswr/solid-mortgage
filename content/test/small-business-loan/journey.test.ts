// AUTHORED-BY Claude Opus 5.5
/**
 * The small business loan journey, headless, against the real pod runtime host and wasm (demo
 * 3's harness: `createNodePodHost`, the same host and wasm the service worker runs). Starts cold,
 * as a visitor who pressed "Try it yourself" does: only the mortgage seed. Every grant is a real
 * ACL the pod enforces, every credential is signed and checked at source by vc-kit, the totals
 * are computed from the log. Nothing is mocked.
 */

import { verifyCredential } from "@mortgage/vc-kit";
import { beforeAll, describe, expect, test } from "vitest";
import { type EvidencePattern, matchesEvidence } from "../../../packages/lens/src/examiner.js";
import { completesStep, matchesExpectation } from "../../../packages/tour/src/match.js";
import { podUrl, put, putResource, readText, statusOf } from "../../mortgage/world.js";
import {
  buildRecord,
  cashFlowUrl,
  cashFlowVersions,
  checkCashFlow,
  inBand,
  type Measures,
  measure,
  monthlyHeadroomUsd,
  monthsUpTo,
  testCovenants,
} from "../../small-business-loan/cash-flow.js";
import {
  DAY,
  HOLDER,
  LENDER_PATHS,
  LOAN,
  LOAN_PAYMENT,
  PATHS,
} from "../../small-business-loan/facts.js";
import {
  approveLoanRequest,
  declineLoanRequest,
  grantRecords,
  LOAN_GRANTS,
  loanGrant,
  pendingRequest,
  requestLoanAccess,
  withdrawLoanGrant,
} from "../../small-business-loan/grants.js";
import {
  approveApplication,
  assessment,
  ensureApplication,
  ensureMonitoringRequest,
  holderCashFlow,
  loanGrantRows,
  publishCashFlowStep,
  quarterArrives,
  quarterStep,
  readDelivered,
  requestsWaiting,
  taxComplianceStep,
  withdrawMonitoring,
} from "../../small-business-loan/journey.js";
import { loanTotals } from "../../small-business-loan/ledger.js";
import {
  accessEndedOn,
  readAssessment,
  readCovenantTest,
  readKeptCopies,
} from "../../small-business-loan/lender.js";
import { LOAN_COMPLIANCE } from "../../small-business-loan/mount.js";
import { isPrepared, prepareSmallBusinessLoan } from "../../small-business-loan/prepare.js";
import { STEPS } from "../../small-business-loan/steps.js";
import {
  lastQuarterEnd,
  readTaxCredential,
  taxCredentialUrl,
  taxVersions,
} from "../../small-business-loan/tax.js";
import { TOUR } from "../../small-business-loan/tour.js";
import { playStep } from "../../steps.js";
import { createHarness, type Harness } from "../business-kyb/harness.js";
import { failingAcl } from "../failing-acl.js";
import { beforeInboxRead } from "../race.js";

let h: Harness;
/** Alder's first signed cash flow record, replaced a quarter later. */
let firstSigned = "";
const slices = new Map<string, [number, number]>();
const url = (path: string) => podUrl(h.world(), "northwind", path);

/** App notes reach the host's serial queue; a step's notes belong to that step's slice. */
const pendingNotes: Promise<unknown>[] = [];
const flushNotes = async () => {
  await Promise.all(pendingNotes.splice(0));
};

/** A probe the test makes, kept out of the journey's log. */
async function probe<T>(run: () => Promise<T>): Promise<T> {
  await flushNotes();
  const before = h.log.length;
  const result = await run();
  h.log.splice(before);
  return result;
}

/** A step as the tour does it for a visitor: this test and `runStep` play the same table. */
const play = (id: string, on = h) => playStep(STEPS, id, on.world());

async function step<T>(id: string, day: number, run: () => Promise<T>): Promise<T> {
  h.day = day;
  await flushNotes();
  const start = h.log.length;
  const result = await run();
  await flushNotes();
  slices.set(id, [start, h.log.length]);
  return result;
}

beforeAll(async () => {
  h = await createHarness();
  const world = h.world.bind(h);
  h.world = (day) => ({
    ...world(day),
    note: (note) => {
      pendingNotes.push(h.host.note(note));
    },
  });
}, 180_000);

test("the finance page and catch-up can prepare the same company at once", async () => {
  const cold = await createHarness();
  const started = await Promise.all([
    prepareSmallBusinessLoan(cold.world(DAY.apply)),
    STEPS.prepare(cold.world(DAY.cashFlow)),
  ]);
  expect(started.filter(Boolean)).toHaveLength(1);
  expect(await isPrepared(cold.world())).toBe(true);
}, 60_000);

describe("small business loan, from a cold start", () => {
  test("the pods start without Northwind's credentials; preparing puts demo 3's there once", async () => {
    expect(await probe(() => isPrepared(h.world(DAY.cashFlow)))).toBe(false);
    expect(await prepareSmallBusinessLoan(h.world(DAY.cashFlow))).toBe(true);
    for (const path of [PATHS.identity, PATHS.ownership]) {
      expect(await probe(() => statusOf(h.host.fetchAs("northwind"), url(path)))).toBe(200);
    }
    const writes = h.log.length;
    expect(await prepareSmallBusinessLoan(h.world(DAY.cashFlow))).toBe(false);
    expect(h.log.length - writes).toBeLessThan(6); // only the checks, no writes
    await flushNotes();
    const notes = h.log.flatMap((entry) => (entry.source === "app" ? [entry.text] : []));
    expect(notes.join(" ")).toContain("Northwind");
    expect(notes.join(" ")).not.toContain("December's sale");
    h.log.splice(0); // the preparation is not part of the journey's totals
  }, 180_000);

  test("before S1, Alder can neither write nor create the cash flow record", async () => {
    const status = await probe(async () => {
      const response = await h.host.fetchAs("bank")(cashFlowUrl(h.world()), {
        body: "",
        headers: { "content-type": "text/turtle" },
        method: "PUT",
      });
      return response.status;
    });
    expect([401, 403]).toContain(status);
  });

  test("1. S1 approved; Alder writes twelve months into one resource and cannot read it back", async () => {
    const result = await step("publish-cash-flow", DAY.cashFlow, () =>
      publishCashFlowStep(h.world()),
    );
    expect(result.months).toBe(12);
    expect(result.approval?.reserved).toEqual([cashFlowUrl(h.world())]);
    const record = await probe(() => holderCashFlow(h.world()));
    expect(record.months).toHaveLength(12);
    expect(record.bank).toBe(`${podUrl(h.world(), "bank", "profile/card")}#me`);
    // Write-only: the pod refuses Alder's read of what it wrote, and any other resource.
    expect(await probe(() => statusOf(h.host.fetchAs("bank"), cashFlowUrl(h.world())))).toBe(403);
    const elsewhere = await probe(
      async () =>
        (
          await h.host.fetchAs("bank")(url("finance/other"), {
            body: "",
            headers: { "content-type": "text/turtle" },
            method: "PUT",
          })
        ).status,
    );
    expect(elsewhere).toBe(403);
    // Pressing again updates the record; it does not grant twice.
    await probe(() => publishCashFlowStep(h.world()));
    expect(
      (await probe(() => grantRecords(h.world()))).filter((r) => r.code === "S1"),
    ).toHaveLength(1);
  }, 120_000);

  test("Alder's signature covers every month: a changed figure, or an older version, fails", async () => {
    await probe(async () => {
      const world = h.world();
      const holder = h.host.fetchAs("northwind");
      const target = cashFlowUrl(world);
      const check = () => checkCashFlow(world, "northwind", "12:00");
      const signed = await readText(holder, target);
      expect((await check()).errors).toEqual([]);
      // Northwind controls the vault, so it can write there. The signature is what gives it away.
      const { inflowUsd } = (await check()).record.months[0] ?? { inflowUsd: 0 };
      const forged = signed.replace(String(inflowUsd), String(inflowUsd + 90_000));
      expect(forged).not.toBe(signed);
      await put(holder, target, forged, "text/turtle");
      const changed = await check();
      expect(changed.verified).toBe(false);
      expect(changed.errors.join()).toContain("INVALID_SIGNATURE");
      await put(holder, target, signed, "text/turtle");
      expect((await check()).verified).toBe(true);
      firstSigned = signed;
    });
  }, 60_000);

  test("2. the Department of Revenue signs the tax compliance credential, once", async () => {
    const result = await step("tax-compliance", DAY.tax, () => taxComplianceStep(h.world()));
    expect(result.version).toBe(1);
    expect((await probe(() => taxComplianceStep(h.world()))).version).toBe(1);
    expect(await probe(() => taxVersions(h.world()))).toEqual([1]);
    const credential = await probe(() => readTaxCredential(h.world()));
    expect(credential?.credentialSubject.status).toBe("compliant");
    expect(credential?.credentialSubject.turnoverBand).toBe("500k-1m");
    const body = await probe(() =>
      readText(h.host.fetchAs("northwind"), taxCredentialUrl(h.world())),
    );
    const verified = await verifyCredential(body, {
      expectShape: "tax-compliance-credential",
      now: h.calendar.clock(DAY.tax, "12:00"),
      statusFetch: h.host.fetchAs("lender"),
      trustedIssuers: [`${podUrl(h.world(), "state", "profile/card")}#me`],
      webIdFetch: h.host.fetchAs("lender"),
    });
    expect(verified.errors).toEqual([]);
  }, 120_000);

  test("before S2, Brackenridge cannot read the cash flow or the tax credential", async () => {
    for (const path of [PATHS.cashFlow, PATHS.tax]) {
      expect(await probe(() => statusOf(h.host.fetchAs("business-lender"), url(path)))).toBe(403);
    }
  });

  test("the wallet refuses a request that asks for more than S2 names", async () => {
    await probe(async () => {
      h.day = DAY.apply;
      const forged = await requestLoanAccess(h.world(), "S2", "09:30");
      // Swap in a request for the officer credential (not part of S2) and check it is refused.
      const { buildAccessRequest } = await import("@mortgage/data-model");
      await putResource(
        h.host.fetchAs("northwind"),
        buildAccessRequest({
          assignee: `${podUrl(h.world(), "business-lender", "profile/card")}#me`,
          assigner: `${podUrl(h.world(), "northwind", "profile/card")}#me`,
          description: "x",
          grantCode: "S2",
          iri: forged,
          issued: h.calendar.clock(DAY.apply, "09:30"),
          name: "x",
          permissions: [
            {
              assignee: `${podUrl(h.world(), "business-lender", "profile/card")}#me`,
              modes: ["Read"],
              purpose: LOAN_GRANTS.S2.purpose,
              targets: [url("credentials/officer-authorisation")],
            },
          ],
        }),
      );
      await expect(approveLoanRequest(h.world(), forged)).rejects.toThrow(/never grants/);
      await h.host.fetchAs("northwind")(forged, { method: "DELETE" });
    });
    expect(await probe(() => pendingRequest(h.world(), "S2"))).toBeUndefined();
  }, 60_000);

  test("3. Northwind approves S2: four reads and three deliveries, 30 days, credit decision", async () => {
    h.day = DAY.apply;
    const request = await probe(() => ensureApplication(h.world()));
    expect(request).toBeDefined();
    // The page looks for the request again while the approval is under way: no second request.
    const { approval, again } = await step("apply", DAY.apply, async () => {
      let done: Awaited<ReturnType<typeof approveApplication>> | undefined;
      const racing = beforeInboxRead(h.world(), HOLDER, async () => {
        done = await approveApplication(h.world());
      });
      return { again: await ensureApplication(racing), approval: done };
    });
    expect(again).toBeUndefined();
    expect(await probe(() => pendingRequest(h.world(), "S2"))).toBeUndefined();
    expect(approval?.reserved).toHaveLength(3);
    const record = await probe(() => loanGrant(h.world(), "S2"));
    expect(record?.state).toBe("active");
    const permission = record?.agreement.permissions[0];
    expect(permission?.purposeIri).toBe(LOAN_GRANTS.S2.purpose);
    expect(permission?.end).toEqual({ until: h.calendar.clock(DAY.apply + 30, "00:00") });
    // The officer credential was not shared.
    expect(
      await probe(() =>
        statusOf(h.host.fetchAs("business-lender"), url("credentials/officer-authorisation")),
      ),
    ).toBe(403);
  }, 120_000);

  test("4. Brackenridge reads the four resources at source and assesses", async () => {
    // The pending request is gone once the step was taken in the log of an earlier test.
    const result = await step("assessment", DAY.apply, () => assessment(h.world()));
    expect(result.checks.map((check) => [check.label, check.verified])).toEqual([
      ["Identity", true],
      ["Ownership", true],
      ["Tax compliance", true],
      ["Cash flow", true],
    ]);
    expect(result.beneficialOwners).toEqual(["Jordan Blake", "Dana Reyes", "Priya Nandakumar"]);
    // The ownership record is the one demo 3 ends with, signed on the sale; the first is withdrawn.
    const signed = result.checks.find((check) => check.label === "Ownership")?.check.result
      .credential?.validFrom;
    expect(new Date(signed ?? 0).toISOString().slice(0, 10)).toBe(
      h.calendar.clock(DAY.sale, "12:00").toISOString().slice(0, 10),
    );
    expect(result.cashFlow.months).toBe(12);
    expect(result.cashFlow.dscr).toBe(1.76);
    expect(result.cashFlow.annualisedInflowUsd).toBe(932_100);
    expect(result.covenants.every((c) => c.met)).toBe(true);
    expect(result.bandAgrees).toBe(true);
    expect(result.filingsCurrentThrough).toEqual(lastQuarterEnd(h.world(), DAY.tax));
    expect(result.approve).toBe(true);
    const own = await probe(() => readAssessment(h.world()));
    expect(own?.sources).toHaveLength(4);
    expect(own?.debtServiceCoverageRatio).toBe(1.76);
  }, 120_000);

  test("5. the decision, terms and notice of action are written into Northwind's pod", async () => {
    await step("decision", DAY.decision, () => play("decision"));
    const delivered = await probe(() => readDelivered(h.world()));
    expect(delivered.terms?.principalUsd).toBe(LOAN.principalUsd);
    expect(delivered.terms?.monthlyPaymentUsd).toBe(LOAN_PAYMENT);
    expect(delivered.terms?.covenants.map((c) => c.metric)).toEqual(["dscr", "average-balance"]);
    expect(delivered.decision?.conditions.size).toBe(2);
    expect(delivered.notice?.name).toBe("Notice of action taken: approved");
    // Brackenridge keeps its own copy of all three.
    const kept = await probe(() => readKeptCopies(h.world()));
    expect(kept.notice?.name).toBe(delivered.notice?.name);
    expect(kept.terms?.loanNumber).toBe(LOAN.loanNumber);
    expect(kept.decision?.issued).toEqual(delivered.decision?.issued);
    // S2 lets Brackenridge write only the three reserved documents.
    const other = await probe(
      async () =>
        (
          await h.host.fetchAs("business-lender")(url("loans/brackenridge/extra"), {
            body: "",
            headers: { "content-type": "text/turtle" },
            method: "PUT",
          })
        ).status,
    );
    expect(other).toBe(403);
  }, 120_000);

  test("6. Northwind approves S3: quarterly, until the loan is repaid", async () => {
    h.day = DAY.decision;
    expect(await probe(() => ensureMonitoringRequest(h.world()))).toBeDefined();
    await step("monitoring", DAY.decision, () => play("monitoring"));
    const record = await probe(() => loanGrant(h.world(), "S3"));
    expect(record?.agreement.permissions[0]?.interval).toBe("P3M");
    expect(record?.agreement.permissions[0]?.end).toEqual({ event: LOAN_GRANTS.S3.endEvent });
  }, 60_000);

  test("S3 withdrawn with the loan open: Brackenridge notes it, and may ask again", async () => {
    await probe(async () => {
      const { reread } = await withdrawMonitoring(h.world());
      // The application's own 30 days still run, and cover the same record.
      expect(reread.status).toBe(200);
      expect(await accessEndedOn(h.world())).toEqual(h.calendar.clock(DAY.decision, "16:05"));
      expect((await loanGrant(h.world(), "S3"))?.state).toBe("revoked");
      // Told no: not asked again on the same page. Later, it may ask, and a yes clears the note.
      const declined = await requestsWaiting(h.world(), new Set(["S3"] as const));
      expect(declined.pending).toEqual([]);
      expect((await requestsWaiting(h.world(), new Set())).pending).toEqual(["S3"]);
      await declineLoanRequest(h.world(), "S3");
      expect(await pendingRequest(h.world(), "S3")).toBeUndefined();
      await play("monitoring");
      expect((await loanGrant(h.world(), "S3"))?.state).toBe("active");
      expect(await accessEndedOn(h.world())).toBeUndefined();
      await flushNotes();
    });
  }, 60_000);

  test("7. one quarter on: S2 expires, Alder updates, Brackenridge tests under S3", async () => {
    const { arrived, result } = await step("quarter", DAY.quarter, async () => {
      // As the page opens: the access has ended and the new months are in, before any test.
      const arrived = await quarterArrives(h.world());
      expect(await probe(() => readCovenantTest(h.world()))).toBeUndefined();
      return { arrived, result: await quarterStep(h.world()) };
    });
    expect(arrived.expired).toEqual(["S2"]);
    expect(result.expired).toEqual([]);
    expect(result.months).toBeGreaterThan(12);
    expect(result.test.covenants.every((c) => c.met)).toBe(true);
    expect((await probe(() => loanGrant(h.world(), "S2")))?.state).toBe("expired");
    // S2 has ended: the credentials are closed to Brackenridge, the cash flow open under S3.
    for (const path of [PATHS.identity, PATHS.tax]) {
      expect(await probe(() => statusOf(h.host.fetchAs("business-lender"), url(path)))).toBe(403);
    }
    expect(
      await probe(() => statusOf(h.host.fetchAs("business-lender"), cashFlowUrl(h.world()))),
    ).toBe(200);
    expect((await probe(() => readCovenantTest(h.world())))?.covenantsMet).toBe(true);
    // The last three months carry the loan's payment in their debt service.
    const record = await probe(() => holderCashFlow(h.world()));
    expect(record.months.at(-1)?.debtServiceUsd).toBeCloseTo(4200 + LOAN_PAYMENT, 2);
    // January had no loan payment: the test counts it in all three months, not in two.
    expect(record.months.at(-3)?.debtServiceUsd).toBe(4200);
    expect(result.test.measures.debtServiceUsd).toBeCloseTo(3 * (4200 + LOAN_PAYMENT), 2);
    expect(result.test.measures.dscr).toBe(1.67);
    // This year's months are not last year's again.
    const inflow = (index: number) => record.months.at(index)?.inflowUsd;
    expect([inflow(-3), inflow(-2), inflow(-1)]).not.toEqual([inflow(0), inflow(1), inflow(2)]);
    expect(result.test.months).toHaveLength(3);
    // The update is signed too, and the first version is withdrawn: putting it back does not pass.
    await probe(async () => {
      const versions = await cashFlowVersions(h.world());
      expect(versions.map((v) => v.version)).toEqual([1, 2]);
      const holder = h.host.fetchAs("northwind");
      const now = await readText(holder, cashFlowUrl(h.world()));
      expect((await checkCashFlow(h.world(), "business-lender", "12:00")).errors).toEqual([]);
      await put(holder, cashFlowUrl(h.world()), firstSigned, "text/turtle");
      const old = await checkCashFlow(h.world(), "business-lender", "12:00");
      expect(old.errors.join()).toContain("STATUS_REVOKED");
      await expect(quarterStep(h.world())).rejects.toThrow(/Not tested: Alder Bank's signature/);
      await put(holder, cashFlowUrl(h.world()), now, "text/turtle");
    });
  }, 120_000);

  test("a withdrawal whose ACL write fails leaves S3 active, to be withdrawn again", async () => {
    const failing = failingAcl(h.world(DAY.repaid), HOLDER, "PUT");
    await probe(() =>
      expect(withdrawLoanGrant(failing.world, "S3", "16:00")).rejects.toThrow(/503/),
    );
    expect(failing.failed()).toBe(1);
    expect((await probe(() => loanGrant(h.world(), "S3")))?.state).toBe("active");
  }, 60_000);

  test("8. the loan is repaid; S3 is withdrawn and Brackenridge's next read is refused (403)", async () => {
    await step("revoke", DAY.repaid, () => play("revoke"));
    expect((await probe(() => loanGrant(h.world(), "S3")))?.state).toBe("revoked");
    // Repaid: Brackenridge has no reason to ask again.
    expect(await probe(() => ensureMonitoringRequest(h.world()))).toBeUndefined();
    const denied = h.log.filter((e) => e.source === "pod" && e.kind === "denied");
    expect(denied).toHaveLength(1);
    expect(denied[0]).toMatchObject({
      actor: { org: "business-lender" },
      path: "/finance/cash-flow",
      status: 403,
    });
    // Alder still writes under S1; Northwind still reads its own record and the decision.
    expect((await probe(() => loanGrant(h.world(), "S1")))?.state).toBe("active");
    expect((await probe(() => readDelivered(h.world()))).decision).toBeDefined();
    // Brackenridge keeps its own credit file.
    expect(await probe(() => readAssessment(h.world()))).toBeDefined();
    expect((await probe(() => readKeptCopies(h.world()))).notice).toBeDefined();
  }, 60_000);

  test("9. the ledger's totals, computed from the log: two issuers, one lender, one decision", async () => {
    slices.set("ledger", [h.log.length, h.log.length]);
    const totals = loanTotals(h.log);
    expect(totals.issuers).toBe(2);
    expect(totals.issuerOrgs).toEqual(["bank", "state"]);
    expect(totals.lenders).toBe(1);
    expect(totals.lenderOrgs).toEqual(["business-lender"]);
    expect(totals.decisions).toBe(1);
    expect(totals.denied).toBe(1);
    // Four reads at the assessment, one at the covenant test.
    expect(totals.reads).toBe(5);
    const rows = await probe(() => loanGrantRows(h.world()));
    expect(rows.map((row) => [row.code, row.record?.state])).toEqual([
      ["S1", "active"],
      ["S2", "expired"],
      ["S3", "revoked"],
    ]);
  });

  test("every step again, as the step card would: nothing is written, granted or refused", async () => {
    await probe(async () => {
      const before = h.log.length;
      for (const { id } of TOUR) {
        const own = STEPS.steps[id];
        if (own === undefined) continue;
        h.day = own.day;
        await play(id);
      }
      await flushNotes();
      const added = h.log.slice(before);
      expect(added.filter((e) => e.source === "app" || e.kind !== "read")).toEqual([]);
    });
    h.day = DAY.repaid;
  }, 60_000);

  test("every examiner obligation is evidenced from the log", () => {
    const received = h.log.map((entry) => ({ entry }) as Parameters<typeof matchesEvidence>[0]);
    for (const item of LOAN_COMPLIANCE) {
      for (const pattern of item.evidence) {
        expect(
          received.some((rec) => matchesEvidence(rec, pattern as EvidencePattern)),
          `${item.id} ${JSON.stringify(pattern)}`,
        ).toBe(true);
      }
    }
  });

  test("only the lender's own writes show that it notified the borrower", () => {
    // Approving the application makes Northwind's wallet create the documents empty.
    const [first, end] = slices.get("apply") as [number, number];
    const received = h.log
      .slice(first, end)
      .map((entry) => ({ entry }) as Parameters<typeof matchesEvidence>[0]);
    const notice = LOAN_COMPLIANCE.find((item) => item.id === "notice-of-action");
    for (const pattern of notice?.evidence ?? []) {
      expect(received.some((rec) => matchesEvidence(rec, pattern as EvidencePattern))).toBe(false);
    }
  });

  test("the tour's done and expect patterns match what each step really produced", () => {
    for (const tourStep of TOUR) {
      const slice = slices.get(tourStep.id);
      expect(slice, tourStep.id).toBeDefined();
      const [first, end] = slice as [number, number];
      const own = h.log.slice(first, end);
      const sofar = h.log.slice(0, end);
      if (tourStep.done.event !== undefined) {
        expect(
          own.some((entry) => completesStep(tourStep, entry)),
          `${tourStep.id} completes`,
        ).toBe(true);
      }
      for (const pattern of tourStep.expect) {
        expect(
          sofar.some((entry) => matchesExpectation(entry, pattern)),
          `${tourStep.id} expects ${JSON.stringify(pattern)}`,
        ).toBe(true);
      }
    }
  });
});

describe("the cash flow figures", () => {
  test("twelve months end the month before the step's day; quarter months carry the payment", async () => {
    const world = h.world(DAY.cashFlow);
    const months = monthsUpTo(world, DAY.cashFlow, DAY.cashFlow);
    expect(months).toHaveLength(12);
    const record = buildRecord(world, months, "09:10");
    expect(measure(record, 12, LOAN_PAYMENT).dscr).toBe(1.76);
    // The sum the credit officer sees: 153,100 over 12 x (4,200 + 3,059.44), and the headroom.
    const measures = measure(record, 12, LOAN_PAYMENT);
    expect(measures.netOperatingUsd).toBe(153_100);
    expect(measures.debtServiceUsd).toBeCloseTo(12 * (4200 + LOAN_PAYMENT), 2);
    expect(monthlyHeadroomUsd(measures, 1.25)).toBe(3_684);
    expect(measure(record, 12).averageBalanceUsd).toBeGreaterThan(40_000);
    expect(LENDER_PATHS.covenantTest(2)).toBe("credit/northwind/covenant-test-q2");
  });

  test("filings run to the last quarter whose return is due, a month after the quarter ends", () => {
    const upTo = (date: string) =>
      lastQuarterEnd({ calendar: { ...h.calendar, date: () => date } }, 1)
        .toISOString()
        .slice(0, 10);
    expect(upTo("2027-01-04")).toBe("2026-09-30");
    expect(upTo("2027-02-01")).toBe("2026-12-31");
    expect(upTo("2026-04-30")).toBe("2025-12-31");
    expect(upTo("2026-12-15")).toBe("2026-09-30");
  });

  test("coverage is rounded normally, and tested before rounding", () => {
    const at = (netOperatingUsd: number) =>
      testCovenants({ debtServiceUsd: 1000, dscr: 1.25, netOperatingUsd } as Measures)[0]?.met;
    expect(at(1250)).toBe(true);
    expect(at(1246)).toBe(false);
  });

  test("a year's deposits agree with the state's band only inside it", () => {
    expect(inBand(932_100, "500k-1m")).toBe(true);
    expect(inBand(1_000_000, "500k-1m")).toBe(false);
    expect(inBand(499_999, "500k-1m")).toBe(false);
    expect(inBand(932_100, undefined)).toBe(false);
  });
});

describe("the step card, for a visitor who opens the last page first", () => {
  test("a fresh browser: every step, in order, from the table alone", async () => {
    const fresh = await createHarness();
    fresh.day = DAY.cashFlow;
    await STEPS.prepare(fresh.world());
    for (const { id } of TOUR) {
      const own = STEPS.steps[id];
      if (own === undefined) continue;
      fresh.day = own.day;
      await play(id, fresh);
    }
    expect(loanTotals(fresh.log)).toMatchObject({ decisions: 1, denied: 1, lenders: 1, reads: 5 });
  }, 180_000);
});
