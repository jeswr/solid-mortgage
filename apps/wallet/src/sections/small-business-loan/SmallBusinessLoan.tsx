// AUTHORED-BY Claude Opus 5.5
/**
 * Cairn's small business loan screens (flows.md section 6), operated by Jordan Blake for
 * Northwind Logistics LLC: what the loan put in Northwind's pod (`loan`), the requests from Alder
 * Bank and Brackenridge Bank with grants S2 and S3 (`loan/requests`), the grants with the
 * withdrawal on repayment (`loan/sharing`), and the access log with its examiner view
 * (`loan/ledger`). The credentials from the business onboarding demo are reused: nothing is
 * collected again.
 */
import "./small-business-loan.css";
import { ORGS } from "@mortgage/content/orgs";
import { DAY, LOAN, usd } from "@mortgage/content/small-business-loan/facts";
import { LOAN_GRANTS, type LoanGrantCode } from "@mortgage/content/small-business-loan/grants";
import { loanTotals } from "@mortgage/content/small-business-loan/ledger";
import {
  LOAN_COMPLIANCE,
  SMALL_BUSINESS_LOAN_HOLDER,
  smallBusinessLoanLens,
} from "@mortgage/content/small-business-loan/mount";
import { TOUR } from "@mortgage/content/small-business-loan/tour";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { type ComplianceItem, defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import { onEvent, onReset } from "@mortgage/pod-runtime";
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { Screen } from "../../App.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../../components/ui.tsx";
import { usePodData, useWallet, type WalletWorld } from "../../runtime.tsx";

const journey = () => import("@mortgage/content/small-business-loan/journey");

const BACK = { href: "/loan", label: "Northwind's loan" };

/** One write of a kind at a time from this page (a request is sent once). */
const once = new Map<string, Promise<unknown>>();
function single<T>(key: string, run: () => Promise<T>): Promise<T> {
  const running = once.get(key) as Promise<T> | undefined;
  if (running !== undefined) return running;
  const started = run().finally(() => once.delete(key));
  once.set(key, started);
  return started;
}

/** A run of a wallet action with its outcome shown, never swallowed. */
function useRun<T>() {
  const { run } = useWallet();
  const [state, setState] = useState<{ running: boolean; error?: unknown; done?: T }>({
    running: false,
  });
  const go = (action: (world: WalletWorld) => Promise<T>) => {
    setState({ running: true });
    run(action).then(
      (done) => setState({ done, running: false }),
      (error: unknown) => setState({ error, running: false }),
    );
  };
  return { go, state };
}

/** The day the application's access would end: it is approved on the day Northwind applies. */
const endsOn = (days: number) =>
  new Date(`${createDemoCalendar().date(DAY.apply + days)}T00:00:00Z`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

const READ_LABELS: Record<string, string> = {
  "credentials/beneficial-ownership": "Ownership record",
  "credentials/org-identity": "Company identity",
  "credentials/tax-compliance": "Tax clearance",
  "finance/cash-flow": "Cash flow record",
  "loans/brackenridge/decision": "Credit decision",
  "loans/brackenridge/notice-of-action": "Notice of the decision",
  "loans/brackenridge/terms": "Loan terms",
};

const MODE_WORDS: Record<string, string> = { Read: "May read", Write: "May write" };
const PAST_MODE_WORDS: Record<string, string> = { Read: "Could read", Write: "Could write" };

/** What a grant covers, in words: "Reads: …", "Writes: …". */
function Covers({ code, ended = false }: { code: LoanGrantCode; ended?: boolean }) {
  const words = ended ? PAST_MODE_WORDS : MODE_WORDS;
  const rows = new Map<string, string[]>();
  for (const permission of LOAN_GRANTS[code].permissions) {
    for (const mode of permission.modes) {
      const list = rows.get(mode) ?? [];
      // What a lender delivers it can also read back: say it once, under what it may write.
      const delivers = mode === "Read" && permission.modes.includes("Write");
      if (!delivers) for (const path of permission.paths) list.push(READ_LABELS[path] ?? path);
      rows.set(mode, list);
    }
  }
  return (
    <>
      {[...rows]
        .filter(([, list]) => list.length > 0)
        .map(([mode, list]) => (
          <div className="field" key={mode}>
            <dt>{words[mode] ?? mode}</dt>
            <dd>{list.join(", ")}</dd>
          </div>
        ))}
    </>
  );
}

// --- The loan documents in Northwind's pod ------------------------------------------------------

async function loadDocuments(world: WalletWorld) {
  const { holderCashFlow, readDelivered } = await journey();
  const delivered = await readDelivered(world);
  let months: number | undefined;
  try {
    const record = await holderCashFlow(world);
    months = record.months.length;
  } catch {
    months = undefined;
  }
  return { delivered, months };
}

/** Northwind's loan: the documents Brackenridge wrote back, and the cash flow record (`loan`). */
export function LoanHome() {
  const { data, error } = usePodData(loadDocuments);
  const delivered = data?.delivered;
  return (
    <Screen title="Northwind's loan" page="Northwind's equipment loan">
      <p className="muted small">
        Northwind Logistics LLC's data vault, run by Jordan Blake, managing member. Its bank keeps
        the cash flow record here; the lender reads what Northwind allows and writes its decision
        back.
      </p>
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? <Loading what="Northwind's loan" /> : null}
      {data !== undefined ? (
        <section className="card" aria-labelledby="sbl-cash-flow">
          <h2 id="sbl-cash-flow">Cash flow record</h2>
          <p data-testid="wallet-loan-cash-flow">
            {data.months === undefined || data.months === 0
              ? "Empty: Alder Bank has not written it yet."
              : `${data.months} months, written by Alder Bank from its own ledger.`}
          </p>
        </section>
      ) : null}
      {delivered !== undefined && delivered.notice === undefined ? (
        <Empty>No decision yet. Brackenridge Bank writes its decision here.</Empty>
      ) : null}
      {delivered?.notice !== undefined ? (
        <section className="card" aria-labelledby="sbl-notice" data-testid="wallet-loan-notice">
          <h2 id="sbl-notice">{delivered.notice.name}</h2>
          <p>{delivered.notice.description}</p>
          <p className="muted small">Written by Brackenridge Bank into Northwind's vault.</p>
        </section>
      ) : null}
      {delivered?.terms !== undefined ? (
        <section className="card" aria-labelledby="sbl-terms" data-testid="wallet-loan-terms">
          <h2 id="sbl-terms">Loan terms</h2>
          <dl className="fields">
            <div className="field">
              <dt>Principal</dt>
              <dd>{usd(delivered.terms.principalUsd)}</dd>
            </div>
            <div className="field">
              <dt>Rate</dt>
              <dd>{delivered.terms.interestRate}%</dd>
            </div>
            <div className="field">
              <dt>Term</dt>
              <dd>{delivered.terms.termMonths} months</dd>
            </div>
            <div className="field">
              <dt>Payment</dt>
              <dd>{usd(delivered.terms.monthlyPaymentUsd)} a month</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </Screen>
  );
}

// --- Steps 3 and 6: the requests ---------------------------------------------------------------

interface RequestsView {
  pending: { code: LoanGrantCode; url: string }[];
  decided: { code: LoanGrantCode; state: string }[];
}

async function loadRequests(world: WalletWorld): Promise<RequestsView> {
  const steps = await journey();
  // Brackenridge's application request waits in the inbox from the start; its monitoring
  // request arrives with the decision.
  await single("request-s2", () => steps.ensureApplication(world));
  const delivered = await steps.readDelivered(world);
  if (delivered.decision !== undefined) {
    await single("request-s3", () => steps.ensureMonitoringRequest(world));
  }
  const pending: RequestsView["pending"] = [];
  for (const code of ["S2", "S3"] as const) {
    const url = await steps.pendingRequest(world, code);
    if (url !== undefined) pending.push({ code, url });
  }
  const rows = await steps.loanGrantRows(world);
  const decided = rows.flatMap((row) =>
    row.record === undefined ? [] : [{ code: row.code, state: row.record.state }],
  );
  return { decided, pending };
}

function ApproveButton({
  code,
  disabled,
  onClick,
  running,
}: {
  code: "S2" | "S3";
  disabled: boolean;
  onClick: () => void;
  running: boolean;
}) {
  const label = running ? "Approving…" : "Approve";
  return code === "S2" ? (
    <button
      type="button"
      className="button primary wide"
      data-tour="wallet-loan-approve-s2"
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  ) : (
    <button
      type="button"
      className="button primary wide"
      data-tour="wallet-loan-approve-s3"
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

/** Steps 3 and 6: Brackenridge's requests (`loan/requests`). */
export function LoanRequests() {
  const { data, error } = usePodData(loadRequests);
  const { go, state } = useRun<LoanGrantCode>();
  // The one just approved goes at once, not when the pods have been read again.
  const pending = data?.pending.filter(({ code }) => code !== state.done);
  return (
    <Screen title="Requests" page="Requests to use Northwind's data" back={BACK}>
      <p className="muted small">
        A lender asks; you decide for Northwind. Saying yes covers only the records named, for this
        purpose, until the end shown. You send nothing.
      </p>
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? <Loading what="Northwind's inbox" /> : null}
      {pending?.length === 0 ? <Empty>No request is waiting.</Empty> : null}
      <ul className="sbl-list">
        {pending?.map(({ code }) => {
          const spec = LOAN_GRANTS[code];
          if (code === "S1") return null;
          return (
            <li
              key={code}
              className="card"
              data-testid={`wallet-loan-request-${code.toLowerCase()}`}
            >
              <div className="card-head">
                <OrgBadge slug={spec.to} />
                <div>
                  <p>
                    <strong>{ORGS[spec.to].organisation}</strong>
                  </p>
                </div>
              </div>
              <dl className="fields">
                <Covers code={code} />
                <div className="field">
                  <dt>Purpose</dt>
                  <dd>
                    {spec.name}
                    {code === "S2" ? `, ${usd(LOAN.principalUsd)}` : ""}
                  </dd>
                </div>
                <div className="field">
                  <dt>For</dt>
                  <dd className="sbl-until">
                    {spec.untilLabel}
                    {spec.validDays === undefined ? "" : `, to ${endsOn(spec.validDays)}`}
                  </dd>
                </div>
                {spec.interval === undefined ? null : (
                  <div className="field">
                    <dt>How often</dt>
                    <dd>
                      Once a quarter, by agreement. The vault logs every read; it does not count
                      them.
                    </dd>
                  </div>
                )}
              </dl>
              <ApproveButton
                code={code}
                disabled={state.running}
                running={state.running}
                onClick={() =>
                  go(async (world) => {
                    const steps = await journey();
                    if (code === "S2") await steps.approveApplication(world);
                    else await steps.approveMonitoring(world);
                    return code;
                  })
                }
              />
            </li>
          );
        })}
      </ul>
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      {state.done !== undefined ? (
        <div className="notice success" role="status" data-testid="wallet-loan-approved">
          <strong>
            {state.done === "S2"
              ? "Brackenridge Bank can read four records for 30 days"
              : "Brackenridge Bank can read the cash flow record while the loan is open"}
          </strong>
          <p>
            {state.done === "S2"
              ? "Only to decide on this loan. It can also deliver three documents: its decision, the loan terms and the notice."
              : "It has agreed to read it once a quarter, to test the loan's two conditions. The vault logs every read, so an extra one would show. You end the access when the loan is repaid."}{" "}
            Northwind's vault keeps the consent record.
          </p>
        </div>
      ) : null}
      {data !== undefined && data.decided.length > 0 ? (
        <p className="muted small">
          Already decided:{" "}
          {data.decided
            .map(
              (row) =>
                `${ORGS[LOAN_GRANTS[row.code].to].short}, ${LOAN_GRANTS[row.code].purposeText.toLowerCase()} (${row.state === "active" ? "active" : "ended"})`,
            )
            .join("; ")}
          . <Link href="/loan/sharing">See who can read</Link>
        </p>
      ) : null}
    </Screen>
  );
}

// --- Step 8: the grants ------------------------------------------------------------------------

const STATE_WORDS: Record<string, string> = {
  active: "Active",
  expired: "Ended after 30 days",
  revoked: "Withdrawn",
};

/** Step 8: Northwind's loan grants; repaying the loan withdraws S3 (`loan/sharing`). */
export function LoanSharing() {
  const grants = usePodData(async (world) => (await journey()).loanGrantRows(world));
  const { go, state } = useRun<{ status: number }>();
  // What is in force comes before what has ended; the loan's own check stays first once withdrawn.
  const rank = (row: { code: LoanGrantCode; record?: { state: string } | undefined }) =>
    row.code === "S3" ? 0 : row.record?.state === "active" ? 1 : 2;
  const shown = (grants.data?.filter((row) => row.record !== undefined) ?? []).sort(
    (a, b) => rank(a) - rank(b),
  );
  return (
    <Screen title="Who has access" page="Who can use Northwind's records" back={BACK}>
      {grants.error !== undefined ? <Problem error={grants.error} /> : null}
      {grants.data === undefined && grants.error === undefined ? (
        <Loading what="Northwind's sharing" />
      ) : null}
      {grants.data !== undefined && shown.length === 0 ? (
        <Empty>No one can use Northwind's loan records yet.</Empty>
      ) : null}
      <ul className="sbl-list">
        {shown.map(({ code, record, spec }) => (
          <li
            key={code}
            className={`card grant state-${record?.state ?? "none"}`}
            data-testid={`wallet-loan-grant-${code.toLowerCase()}`}
          >
            <div className="card-head">
              <OrgBadge slug={spec.to} />
              <div>
                <p>
                  <strong>{ORGS[spec.to].organisation}</strong>
                </p>
                <p className="muted small">
                  {spec.purposeText} ·{" "}
                  {record?.state === "active"
                    ? spec.untilLabel
                    : (STATE_WORDS[record?.state ?? ""] ?? record?.state)}
                </p>
              </div>
            </div>
            <dl className="fields">
              <Covers code={code} ended={record !== undefined && record.state !== "active"} />
            </dl>
            {code === "S3" && record?.state === "active" ? (
              <button
                type="button"
                className="button revoke"
                data-tour="wallet-loan-withdraw-s3"
                disabled={state.running}
                onClick={() =>
                  go(async (world) => {
                    const { reread } = await (await journey()).repaidStep(world);
                    return { status: reread.status };
                  })
                }
              >
                Loan repaid: withdraw
              </button>
            ) : null}
            {/* Where the button was, so the visitor sees what pressing it did. */}
            {code === "S3" && state.done !== undefined ? (
              <div className="notice success" role="status" data-testid="wallet-loan-withdrawn">
                <strong>Brackenridge Bank can no longer read Northwind's cash flow</strong>
                <p>
                  {state.done.status === 200
                    ? "Its next read was still allowed."
                    : "Its next read, just now, was refused by the vault."}{" "}
                  It keeps its own credit file. Alder Bank still updates the record, and Northwind
                  decides who reads it next.
                </p>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {state.error !== undefined ? <Problem error={state.error} /> : null}
    </Screen>
  );
}

// --- Step 9: the access log and the examiner view ------------------------------------------

/** Every entry of the pods' request log, now and as it grows (a restart empties it). */
function useLog(): LensEntry[] {
  const [entries, setEntries] = useState<LensEntry[]>([]);
  useEffect(() => {
    let buffer: LensEntry[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => setEntries([...buffer]);
    const stop = onEvent(
      (entry) => {
        buffer.push(entry);
        clearTimeout(timer);
        timer = setTimeout(flush, 50);
      },
      { replay: true },
    );
    const stopReset = onReset(() => {
      buffer = [];
      flush();
    });
    return () => {
      clearTimeout(timer);
      stop();
      stopReset();
    };
  }, []);
  return entries;
}

/** Step 9: the access log, opening on the examiner view (`loan/ledger`). */
export function LoanLedger() {
  const entries = useLog();
  const totals = loanTotals(entries);
  const mount = useRef<HTMLDivElement>(null);
  const ledger = useRef<JourneyLedger | null>(null);
  const pushed = useRef(0);
  useEffect(() => {
    defineJourneyLedger();
    const element = document.createElement("journey-ledger") as JourneyLedger;
    const calendar = createDemoCalendar();
    element.configure(
      {
        ...smallBusinessLoanLens(),
        app: "wallet",
        calendar: { dayOf: (d) => calendar.dayOf(d), label: (d) => calendar.label(d) },
        holder: SMALL_BUSINESS_LOAN_HOLDER,
        registry: ORGS,
      },
      {
        compliance: LOAN_COMPLIANCE.map((item) => ({ ...item }) as ComplianceItem),
        headingLevel: 2,
        steps: TOUR.map((step) => ({
          chapter: step.chapter,
          id: step.id,
          title: step.title,
          ...(step.clock ? { day: step.clock.day } : {}),
        })),
        view: "examiner",
      },
    );
    mount.current?.append(element);
    ledger.current = element;
    pushed.current = 0;
    return () => {
      element.remove();
      ledger.current = null;
    };
  }, []);
  useEffect(() => {
    const element = ledger.current;
    if (element === null) return;
    for (const entry of entries.slice(pushed.current)) element.push(entry, { replayed: true });
    pushed.current = entries.length;
  }, [entries]);
  return (
    <Screen title="Access log" page="Access log and examiner view" back={BACK}>
      <p className="muted small">
        Counted from the log this demo keeps of every request to the vaults: who put data in, who
        read it and with what permission. Each lending duty sits beside the entries that show it was
        met.
      </p>
      <dl className="sbl-totals" data-testid="wallet-loan-totals">
        <div>
          <dt>Put data in</dt>
          <dd data-testid="wallet-loan-issuers">{totals.issuers}</dd>
        </div>
        <div>
          <dt>Lenders that read it</dt>
          <dd data-testid="wallet-loan-lenders">{totals.lenders}</dd>
        </div>
        <div>
          <dt>Decisions written back</dt>
          <dd data-testid="wallet-loan-decisions">{totals.decisions}</dd>
        </div>
      </dl>
      <div ref={mount} className="sbl-ledger" />
    </Screen>
  );
}
