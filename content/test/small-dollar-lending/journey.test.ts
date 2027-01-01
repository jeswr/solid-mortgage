// AUTHORED-BY Claude Opus 5.5
/**
 * The small-dollar lending journey, headless, against the real pod runtime host and wasm: the
 * twelve steps' pod effects in order, real credentials issued and checked at source, real
 * threshold proofs to two lenders, the score inquiry answered under Maya's authorisation, the
 * one-time payout grant closed by the runtime after one read, Finchly's back office woken by the
 * withdrawal and refused, and the totals computed from the log. Nothing is mocked.
 */

import { verifyCredential } from "@mortgage/vc-kit";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { completesStep, matchesExpectation } from "../../../packages/tour/src/match.js";
import { podUrl, readText, statusOf } from "../../mortgage/world.js";
import { DAY, LOAN } from "../../small-dollar-lending/facts.js";
import {
  applyLendingExpiries,
  CREDENTIAL_PATHS,
  DOCUMENT_PATHS,
  lendingGrantRecords,
  mayaUrl,
  withdrawLendingGrant,
} from "../../small-dollar-lending/grants.js";
import {
  acceptLoan,
  alderDecides,
  decisionAccess,
  EXPIRY_DAYS,
  endedBeforePayoff,
  endWhatRanOut,
  finchlyDecides,
  finchlyReadsAgain,
  finchlyTriesBankSummary,
  loanRepaid,
  makePayments,
  openVault,
  proveToTwoLenders,
  readCredentials,
  readDisclosure,
  readGrants,
  readUpdatedFile,
  shareIncome,
  swiftlineReadsAgain,
  withdrawFinchly,
} from "../../small-dollar-lending/journey.js";
import { lendingTotals } from "../../small-dollar-lending/ledger.js";
import { isPrepared, prepareSmallDollarLending } from "../../small-dollar-lending/prepare.js";
import { STEPS } from "../../small-dollar-lending/steps.js";
import { TOUR } from "../../small-dollar-lending/tour.js";
import { playStep } from "../../steps.js";
import { failingAcl } from "../failing-acl.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;
/** The log entries each tour step produced: [first, end). */
const slices = new Map<string, [number, number]>();

const probe = async (owner: Parameters<Harness["host"]["fetchAs"]>[0], path: string) => {
  const before = h.log.length;
  const status = await statusOf(h.host.fetchAs(owner), mayaUrl(h.world(), path));
  // The test's own probes are not the journey's: keep them out of the totals.
  h.log.splice(before);
  return status;
};

const finchlyProbe = async () => {
  const before = h.log.length;
  const status = await finchlyTriesBankSummary(h.world());
  h.log.splice(before);
  return status;
};

const play = (id: string) => playStep(STEPS, id, h.world());

const trust = (issuer: string) => [`${podUrl(h.world(), issuer as never, "profile/card")}#me`];

async function step(ids: string[], run: () => Promise<unknown>): Promise<void> {
  const start = h.log.length;
  await run();
  await h.runner.idle();
  expect(h.errors).toEqual([]);
  for (const id of ids) slices.set(id, [start, h.log.length]);
}

beforeAll(async () => {
  h = await createHarness();
}, 180_000);

afterAll(() => h?.stop());

test("the payout page and catch-up can prepare Maya's records at the same time", async () => {
  const cold = await createHarness();
  try {
    const started = await Promise.all([
      prepareSmallDollarLending(cold.world()),
      STEPS.prepare(cold.world()),
    ]);
    expect(started.filter(Boolean)).toHaveLength(1);
    expect(await isPrepared(cold.world())).toBe(true);
  } finally {
    cold.stop();
  }
}, 60_000);

describe("small-dollar lending, step by step", () => {
  test("1. Maya's pod exists once prepared, and holds no credential", async () => {
    await step(["vault"], async () => {
      const view = await openVault(h.world());
      expect(view.drawers).toEqual(
        expect.arrayContaining(["credentials/", "loans/", "banking/", "inbox/", "policies/"]),
      );
      expect(view.credentials).toEqual([]);
    });
    // Opening again writes nothing.
    const writes = h.log.filter((e) => e.source === "pod" && e.kind === "write").length;
    await openVault(h.world());
    expect(h.log.filter((e) => e.source === "pod" && e.kind === "write").length).toBe(writes);
  }, 60_000);

  test("before any grant, no organisation can read or write Maya's credentials", async () => {
    expect(await probe("idv", "credentials/")).toBe(403);
    expect(await probe("fintech-lender", "credentials/")).toBe(403);
    expect(await probe(null as never, "credentials/")).toBe(401);
  });

  test("2 to 5. four issuers fill the pod through their slots, and each credential verifies", async () => {
    await step(["identity"], () => play("identity"));
    await step(["income"], () => play("income"));
    await step(["cash-flow"], () => play("cash-flow"));
    await step(["credit-summary"], () => play("credit-summary"));
    expect((await readCredentials(h.world())).map((card) => card.issuer)).toEqual([
      "idv",
      "payroll",
      "bank",
      "bureau",
    ]);
    // Running a step again issues nothing new.
    expect(await shareIncome(h.world())).toBe(false);
    const checks = [
      [CREDENTIAL_PATHS.identity, "identity-credential", "idv"],
      [CREDENTIAL_PATHS.income, "employment-income-credential", "payroll"],
      [CREDENTIAL_PATHS.cashFlow, "cash-flow-credential", "bank"],
      [CREDENTIAL_PATHS.creditSummary, "credit-score-credential", "bureau"],
    ] as const;
    for (const [path, kind, issuer] of checks) {
      const body = await readText(h.host.fetchAs("maya"), mayaUrl(h.world(), path));
      const result = await verifyCredential(body, {
        expectShape: kind,
        now: h.calendar.clock(DAY.apply, "12:00"),
        statusFetch: h.host.fetchAs("maya"),
        trustedIssuers: trust(issuer),
        webIdFetch: h.host.fetchAs("maya"),
      });
      expect(result.errors, path).toEqual([]);
    }
    // A slot lets its issuer write and nothing else: Trueline cannot read what it wrote.
    expect(await probe("idv", CREDENTIAL_PATHS.identity)).toBe(403);
    expect(await probe("idv", CREDENTIAL_PATHS.cashFlow)).toBe(403);
  }, 120_000);

  test("6. two answers from proofs alone: neither lender can read anything in the pod", async () => {
    await step(["prove"], async () => {
      const quotes = await proveToTwoLenders(h.world());
      expect(quotes.map((q) => [q.lender, q.qualified])).toEqual([
        ["fintech-lender", true],
        ["bank", true],
      ]);
      expect(quotes[0]?.proved).toHaveLength(3);
      // Alder is not asked to be shown what Alder itself vouches for.
      expect(quotes[1]?.proved.map((p) => p.label)).toEqual(["Monthly income of at least $2,200"]);
    });
    for (const lender of ["fintech-lender", "bank"] as const) {
      expect(await probe(lender, CREDENTIAL_PATHS.income)).toBe(403);
      expect(await probe(lender, CREDENTIAL_PATHS.cashFlow)).toBe(403);
    }
    // What the Lens says each was given.
    expect(
      h.log.flatMap((e) => (e.source === "app" && e.learned ? [[e.org, e.learned]] : [])),
    ).toEqual([
      ["fintech-lender", "3 yes answers, no figures"],
      ["bank", "1 yes answer, no figures"],
    ]);
    // What a lender received holds no value: the presentation carries proofs and anchors only.
    const presented = h.log.filter(
      (e) => e.source === "pod" && e.pod === "fintech-lender" && e.method === "POST",
    );
    expect(presented).toHaveLength(1);
    const records = await lendingGrantRecords(h.world());
    expect(records.map((r) => [r.code, r.state])).toContainEqual(["A1", "active"]);
  }, 240_000);

  test("7. asking where Finchly's access stands, or for the updated file, causes no refusal", async () => {
    const before = h.log.length;
    expect(await decisionAccess(h.world())).toBe("none");
    expect(await readUpdatedFile(h.world())).toBeUndefined();
    expect(h.log.slice(before).filter((e) => e.source === "pod" && e.status === 403)).toEqual([]);
    h.log.splice(before);
  });

  test("7. L1: the consent record is written before Finchly's first read", async () => {
    await step(["apply"], () => play("apply"));
    expect(await decisionAccess(h.world())).toBe("open");
    const consent = h.log.findIndex(
      (e) => e.source === "pod" && e.path === "/consents/l1-given" && e.kind === "write",
    );
    const firstRead = h.log.findIndex(
      (e) =>
        e.source === "pod" &&
        e.pod === "maya" &&
        e.actor.org === "fintech-lender" &&
        e.kind === "read",
    );
    expect(consent).toBeGreaterThan(-1);
    expect(firstRead).toBe(-1);
    expect(await probe("fintech-lender", CREDENTIAL_PATHS.creditSummary)).toBe(403);
    // Applying opens what the decision needs, and not the loan drawer.
    expect(await probe("fintech-lender", "loans/finchly/")).toBe(403);
  });

  test("8. one decision, two models; the disclosure is Maya's to keep", async () => {
    await step(["decision"], async () => {
      const decision = await finchlyDecides(h.world());
      expect(decision.bureauOnly.approved).toBe(false);
      expect(decision.withCashFlow.approved).toBe(true);
      expect(decision.affordability.approved).toBe(true);
      expect(decision.scoreFactors).toHaveLength(2);
      await acceptLoan(h.world());
    });
    const disclosure = await readDisclosure(h.world());
    expect(disclosure?.annualPercentageRate).toBe(LOAN.annualPercentageRate);
    expect(disclosure?.totalOfPaymentsUsd).toBe(LOAN.totalOfPaymentsUsd);
    expect(disclosure?.numberOfPayments).toBe(26);
    expect(await probe("fintech-lender", "loans/finchly/")).toBe(200);
  }, 60_000);

  test("9. Alder's bureau-only model declines, and its notice lands in the pod", async () => {
    await step(["decline-notice"], async () => {
      // The page closed after the decision, before the permissions ended: opening it again ends
      // them. The notice used to say they had ended while they still stood.
      const world = h.world();
      const closing: typeof world = {
        ...world,
        fetchAs: (owner) => (input, init) =>
          owner === "maya" && new Request(input, init).method !== "GET"
            ? Promise.reject(new Error("the page closed"))
            : world.fetchAs(owner)(input, init),
      };
      await expect(alderDecides(closing)).rejects.toThrow("the page closed");
      expect((await lendingGrantRecords(world)).find((r) => r.code === "A1")?.state).toBe("active");
      expect(await alderDecides(h.world())).toBe(mayaUrl(h.world(), DOCUMENT_PATHS.adverseAction));
    });
    expect(await alderDecides(h.world())).toBe(mayaUrl(h.world(), DOCUMENT_PATHS.adverseAction));
    const notice = await readText(
      h.host.fetchAs("maya"),
      mayaUrl(h.world(), DOCUMENT_PATHS.adverseAction),
    );
    for (const words of [
      "public assistance program",
      "within 60 days",
      "toll-free",
      "Alder Square",
    ]) {
      expect(notice).toContain(words);
    }
    // The notice has arrived, so Alder's permission is over: its delivery and Quillon's read too.
    const a1 = (await lendingGrantRecords(h.world())).find((r) => r.code === "A1");
    expect(a1?.state).toBe("expired");
    expect(await probe("bureau", "consents/a1-credit-report-authorisation")).toBe(403);
    // Alder could write its decision, never read Maya's records.
    expect(await probe("bank", DOCUMENT_PATHS.adverseAction)).toBe(403);
  }, 60_000);

  test("10. Swiftline reads one record, once; the runtime closes the grant", async () => {
    await step(["payout"], () => play("payout"));
    const reads = h.log.filter(
      (e) =>
        e.source === "pod" && e.actor.org === "payout" && e.pod === "maya" && e.kind === "read",
    );
    expect(reads.map((e) => (e as { path: string }).path)).toEqual(["/banking/payout-instruction"]);
    expect(h.log.some((e) => e.source === "app" && e.kind === "grant-used")).toBe(true);
    const before = h.log.length;
    expect(await swiftlineReadsAgain(h.world())).toBe(403);
    h.log.splice(before);
    const l2 = (await lendingGrantRecords(h.world())).find((r) => r.code === "L2");
    expect(l2?.state).toBe("expired");
  }, 60_000);

  test("11. on-time payments become a credential, and are furnished to Quillon", async () => {
    const l3 = async () => (await lendingGrantRecords(h.world())).find((r) => r.code === "L3");
    await step(["repayments"], async () => {
      for (const day of EXPIRY_DAYS) {
        h.day = day;
        await endWhatRanOut(h.world());
      }
      // Day 31: the records are closed to Finchly, while it still looks after the loan.
      expect(await probe("fintech-lender", CREDENTIAL_PATHS.identity)).toBe(403);
      expect(await probe("fintech-lender", CREDENTIAL_PATHS.income)).toBe(403);
      expect(await finchlyProbe()).toBe(403);
      expect(await probe("bureau", "consents/l1-credit-report-authorisation")).toBe(403);
      expect((await l3())?.state).toBe("active");
      h.day = DAY.payoff;
      await makePayments(h.world());
    });
    // Repaying ends nothing by itself.
    expect((await l3())?.state).toBe("active");
    const body = await readText(
      h.host.fetchAs("maya"),
      mayaUrl(h.world(), CREDENTIAL_PATHS.repayment),
    );
    const result = await verifyCredential(body, {
      expectShape: "repayment-history-credential",
      now: h.calendar.clock(DAY.payoff, "12:00"),
      statusFetch: h.host.fetchAs("maya"),
      trustedIssuers: trust("fintech-lender"),
      webIdFetch: h.host.fetchAs("maya"),
    });
    expect(result.errors).toEqual([]);
    expect(
      h.log.some(
        (e) => e.source === "app" && e.kind === "org-to-org" && e.org === "fintech-lender",
      ),
    ).toBe(true);
  }, 60_000);

  test("11. the permissions whose last day passed have ended; only the loan papers are open", async () => {
    const states = (await lendingGrantRecords(h.world())).map((g) => [g.code, g.state]);
    expect(states).toEqual([
      ["A1", "expired"],
      ["L1", "expired"],
      ["L2", "expired"],
      ["L3", "active"],
      ["S1", "expired"],
      ["S2", "expired"],
      ["S3", "expired"],
      ["S4", "expired"],
    ]);
    // The ended permission is gone from the access rules, not only from the records.
    const rules = await readText(
      h.host.fetchAs("maya"),
      `${mayaUrl(h.world(), CREDENTIAL_PATHS.identity)}.acl`,
    );
    expect(rules).not.toContain(podUrl(h.world(), "idv", "profile/card"));
    expect(rules).not.toContain(podUrl(h.world(), "fintech-lender", "profile/card"));
    // Each closed on its own day: 7 days after July 6, and 30.
    const since = Object.fromEntries(
      (await readGrants(h.world())).map((g) => [g.code, g.since] as const),
    );
    expect(since).toMatchObject({ L1: "August 5, 2026", S1: "July 13, 2026", S4: "July 13, 2026" });
  });

  test("11. Quillon's updated file is Maya's to read, and no lender's", async () => {
    const before = h.log.length;
    expect(await readUpdatedFile(h.world())).toContain("Illustrative credit score: 668.");
    const url = podUrl(h.world(), "bureau", "reports/maya-after-fl-2048");
    expect(await statusOf(h.host.fetchAs("fintech-lender"), url)).toBe(403);
    expect(await statusOf(h.host.fetchAs("bank"), url)).toBe(403);
    h.log.splice(before);
  });

  test("a withdrawal whose ACL write fails leaves L3 active, to be withdrawn again", async () => {
    const before = h.log.length;
    const failing = failingAcl(h.world(), "maya", "PUT");
    await expect(withdrawLendingGrant(failing.world, "L3", "16:00")).rejects.toThrow(/503/);
    expect(failing.failed()).toBe(1);
    const l3 = (await lendingGrantRecords(h.world())).find((g) => g.code === "L3");
    expect(l3?.state).toBe("active");
    // The test's own attempt is not the journey's.
    h.log.splice(before);
  }, 60_000);

  test("12. withdrawn: Finchly's back office reads again and the pod refuses", async () => {
    await step(["revoke"], () => withdrawFinchly(h.world()));
    const denied = h.log.filter(
      (e) => e.source === "pod" && e.pod === "maya" && e.kind === "denied",
    );
    expect(denied).toHaveLength(1);
    expect(denied[0]).toMatchObject({
      actor: { org: "fintech-lender" },
      path: "/loans/finchly/disclosure",
      pod: "maya",
      status: 403,
    });
    const before = h.log.length;
    expect(await finchlyReadsAgain(h.world())).toBe(403);
    h.log.splice(before);
    const l3 = (await lendingGrantRecords(h.world())).find((r) => r.code === "L3");
    expect(l3?.state).toBe("revoked");
  }, 60_000);

  test("after the whole story, doing its steps for the visitor changes nothing", async () => {
    const before = h.log.length;
    for (const [id, { day }] of Object.entries(STEPS.steps)) {
      h.day = day;
      await play(id);
      await h.runner.idle();
    }
    const changes = h.log
      .slice(before)
      .filter((e) => e.source !== "pod" || !["read", "denied"].includes(e.kind));
    expect(changes).toEqual([]);
    h.log.splice(before);
  }, 60_000);

  test("the totals come from the log: five issuers, two lenders, one payment service", () => {
    const totals = lendingTotals(h.log);
    expect(totals).toMatchObject({
      credentials: 5,
      denied: 1,
      issuers: 5,
      lenders: 2,
      paymentServices: 1,
    });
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

// A visitor who opens a late step first has the earlier ones done from the table alone.
test("a fresh browser: the table alone brings the loan to its last step", async () => {
  const fresh = await createHarness();
  try {
    await STEPS.prepare(fresh.world());
    for (const [id, { day }] of Object.entries(STEPS.steps)) {
      fresh.day = day;
      await playStep(STEPS, id, fresh.world());
      await fresh.runner.idle();
    }
    expect(fresh.errors).toEqual([]);
    const states = (await lendingGrantRecords(fresh.world())).map((g) => [g.code, g.state]);
    expect(states.filter(([, state]) => state === "active")).toEqual([["L3", "active"]]);
    const since = Object.fromEntries(
      (await readGrants(fresh.world())).map((g) => [g.code, g.since]),
    );
    expect(since).toMatchObject({ L1: "August 5, 2026", S1: "July 13, 2026" });
    expect((await readCredentials(fresh.world())).map((card) => card.issuer)).toHaveLength(5);
  } finally {
    fresh.stop();
  }
}, 300_000);

// Finchly's payments used to stop at "Refused by Maya's data vault", with 0 of 26 paid.
test("Maya ends Finchly's access before repaying: the loan is still repaid and reported", async () => {
  const early = await createHarness();
  try {
    const world = () => early.world();
    await STEPS.prepare(world());
    await expect(makePayments(early.world(DAY.payoff))).rejects.toThrow(
      "There is no loan to repay",
    );
    for (const [id, { day }] of Object.entries(STEPS.steps)) {
      early.day = day;
      if (id === "repayments") {
        early.day = DAY.apply;
        await withdrawFinchly(world());
        await early.runner.idle();
        expect(await endedBeforePayoff(world())).toBe(false);
        early.day = day;
      }
      await playStep(STEPS, id, world());
      await early.runner.idle();
    }
    expect(early.errors).toEqual([]);
    expect(await loanRepaid(world())).toBe(true);
    const status = (owner: "bureau" | "maya" | "fintech-lender", path: string) =>
      statusOf(early.host.fetchAs(owner), podUrl(world(), owner, path));
    expect(await status("maya", CREDENTIAL_PATHS.repayment)).toBe(404);
    expect(await status("fintech-lender", "issued/maya-repayment-history")).toBe(404);
    const closed = podUrl(world(), "fintech-lender", "loans/fl-2048-closed");
    expect(await readText(early.host.fetchAs("fintech-lender"), closed)).toContain(
      "Repayment record not added. Finchly no longer had access to the vault.",
    );
    expect(await status("bureau", "reports/maya-after-fl-2048")).toBe(200);
    // The step completes, so the tour goes on.
    const step = TOUR.find(({ id }) => id === "repayments");
    expect(early.log.some((entry) => step !== undefined && completesStep(step, entry))).toBe(true);
    // Nothing is left to withdraw: the wallet lets Finchly try instead, which ends the last step.
    expect(await endedBeforePayoff(world())).toBe(true);
    expect(await finchlyReadsAgain(world())).toBe(403);
    expect(await makePayments(world())).toBe(false);
  } finally {
    early.stop();
  }
}, 300_000);

// A late link opened the wallet first on the last day, which dated every permission's end that day.
test("permissions that ran out unseen are dated the day they ran out", async () => {
  const late = await createHarness();
  try {
    await STEPS.prepare(late.world());
    for (const [id, { day }] of Object.entries(STEPS.steps)) {
      if (id === "repayments") break;
      late.day = day;
      await playStep(STEPS, id, late.world());
    }
    late.day = DAY.payoff;
    await applyLendingExpiries(late.world(), "09:00");
    const since = Object.fromEntries(
      (await readGrants(late.world())).map((g) => [g.code, g.since]),
    );
    expect(since).toMatchObject({ L1: "August 5, 2026", S1: "July 13, 2026", S4: "July 13, 2026" });
  } finally {
    late.stop();
  }
}, 300_000);
