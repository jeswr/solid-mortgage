// AUTHORED-BY Claude Opus 5.5
/**
 * Brackenridge Bank's equipment term loan for Northwind (small business loan demo, flows.md
 * section 6, steps 4, 5 and 7).
 *
 * - `loan`: the application. Under grant S2 the desk reads four resources in Northwind's pod,
 *   checks each one's signature at source and measures twelve months of cash flow (the deal
 *   sheet). Before S2 the pod refuses the read.
 * - `loan/decision`: approve with two covenants and write the decision, the loan terms and the
 *   Regulation B notice of action taken into Northwind's pod.
 * - `loan/covenants`: one quarter on, the covenant test reads the cash flow under grant S3.
 */
import "./loan.css";
import { loanWorld } from "@mortgage/content/small-business-loan/browser";
import {
  EXISTING_DEBT_SERVICE,
  monthlyHeadroomUsd,
} from "@mortgage/content/small-business-loan/cash-flow";
import {
  COLLATERAL,
  COVENANTS,
  DAY,
  LOAN,
  LOAN_PAYMENT,
  usd,
} from "@mortgage/content/small-business-loan/facts";
import type {
  Assessment,
  CovenantTest,
  Delivered,
} from "@mortgage/content/small-business-loan/lender";
import type { CashFlowAssessment, MonthlyCashFlowInit } from "@mortgage/data-model";
import type { ActionOutcome } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { note, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { type ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { org } from "../../org.ts";
import { type Outcome, startDemo, useAction, usePodState } from "../../runtime.ts";

const LENDER = "business-lender" as const;
const runtime = { note, podFetch, ready, setDay };
const journey = () => import("@mortgage/content/small-business-loan/journey");
const lender = () => import("@mortgage/content/small-business-loan/lender");

async function world(day?: number) {
  await startDemo();
  return loanWorld(runtime, LENDER, day);
}

const dateOnly = (date: Date | undefined) =>
  date === undefined
    ? "–"
    : date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
      });

const month = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC", year: "numeric" });

const MIN_COVERAGE = COVENANTS.find((c) => c.metric === "dscr")?.threshold ?? 0;
const MIN_BALANCE = COVENANTS.find((c) => c.metric === "average-balance")?.threshold ?? 0;

const TABS = [
  { href: "/loan", label: "Application" },
  { href: "/loan/decision", label: "Decision" },
  { href: "/loan/covenants", label: "Quarterly conditions" },
] as const;

function LoanPage({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  const [location] = useLocation();
  return (
    <main>
      <p className="muted small">Northwind Logistics LLC</p>
      <h1>{title}</h1>
      <p className="lede">
        {LOAN.name} · {usd(LOAN.principalUsd)} · {LOAN.termMonths} months at {LOAN.interestRate}% ·{" "}
        {LOAN.purpose.toLowerCase()} ·{" "}
        <span className="loan-ref">
          loan <span className="mono">{LOAN.loanNumber}</span>
        </span>
      </p>
      <nav aria-label="This loan">
        <ul className="loan-tabs">
          {TABS.map((tab) => (
            <li key={tab.href}>
              <Link href={tab.href} aria-current={location === tab.href ? "page" : undefined}>
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </main>
  );
}

function ActionResult({
  outcome,
  ok,
  refused,
}: {
  outcome: ActionOutcome;
  ok: string;
  refused: string;
}) {
  if (outcome.state === "ok") {
    return (
      <p role="status" className="loan-ok">
        {ok}
      </p>
    );
  }
  if (outcome.state === "refused") {
    return (
      <p role="alert" className="alert" data-testid="lender-refused">
        <strong>Refused by the vault.</strong> {refused}
      </p>
    );
  }
  if (outcome.state === "error") {
    return (
      <p role="alert" className="alert">
        {outcome.message}
      </p>
    );
  }
  return null;
}

function Loading({ outcome }: { outcome: Outcome<unknown> }) {
  if (outcome.state === "loading") return <p role="status">Connecting to the data vaults…</p>;
  if (outcome.state === "error") {
    return (
      <p role="alert" className="alert">
        {outcome.message}
      </p>
    );
  }
  return null;
}

/** A finished step's button says what happened and when; it no longer invites a press. */
function StepButton({
  target,
  label,
  running,
  done,
  disabled,
  onClick,
}: {
  target: string;
  label: string;
  running: string | false;
  done?: string | undefined;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={done === undefined || running !== false ? "loan-button" : "loan-button done"}
      data-tour={target}
      disabled={disabled || running !== false || done !== undefined}
      onClick={onClick}
    >
      {running !== false ? running : (done ?? label)}
    </button>
  );
}

function Result({ met, words }: { met: boolean; words?: string }) {
  return (
    <span className={`status status-${met ? "met" : "pending"}`}>
      {words ?? (met ? "Met" : "Missed")}
    </span>
  );
}

/** The two measures against the minimums, from Brackenridge's own credit file. */
function MeasuresTable({
  columns,
  due,
  testId,
}: {
  columns: readonly { label: string; coverage: number; balance: number }[];
  /** A test still to run: its name heads the last column, and no result is shown yet. */
  due?: string;
  testId: string;
}) {
  const last = columns.at(-1);
  if (last === undefined) return null;
  const result = (met: boolean) =>
    due === undefined ? <Result met={met} /> : <Result met={false} words="Not tested yet" />;
  return (
    <div className="table-wrap">
      <table className="table" data-testid={testId}>
        <thead>
          <tr>
            <th scope="col">Condition</th>
            <th scope="col">Minimum</th>
            {columns.map((column) => (
              <th key={column.label} scope="col">
                {column.label}
              </th>
            ))}
            <th scope="col">{due ?? "Result"}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Debt service coverage</th>
            <td className="num">{MIN_COVERAGE.toFixed(2)}x</td>
            {columns.map((column) => (
              <td key={column.label} className="num">
                {column.coverage.toFixed(2)}x
              </td>
            ))}
            <td>{result(last.coverage >= MIN_COVERAGE)}</td>
          </tr>
          <tr>
            <th scope="row">Average month-end balance</th>
            <td className="num">{usd(MIN_BALANCE)}</td>
            {columns.map((column) => (
              <td key={column.label} className="num">
                {usd(column.balance)}
              </td>
            ))}
            <td>{result(last.balance >= MIN_BALANCE)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Step 4: the application and the deal sheet.

async function loadAssessment(): Promise<CashFlowAssessment | undefined> {
  return (await lender()).readAssessment(await world());
}

const BANDS: Record<string, string> = {
  "1m-5m": "$1M to $5M",
  "500k-1m": "$500k to $1M",
  "over-5m": "over $5M",
  "under-500k": "under $500k",
};

/** What the borrower asked for, as a credit officer sees it before reading anything. */
function Request() {
  return (
    <section className="pane" aria-labelledby="request-heading">
      <h2 id="request-heading">The request</h2>
      <dl className="terms">
        <dt>Borrower</dt>
        <dd>Northwind Logistics LLC</dd>
        <dt>Amount</dt>
        <dd>{usd(LOAN.principalUsd)}</dd>
        <dt>Purpose</dt>
        <dd>{LOAN.purpose}</dd>
        <dt>Terms asked</dt>
        <dd>
          {LOAN.termMonths} months at {LOAN.interestRate}% fixed
        </dd>
        <dt>Payment</dt>
        <dd>{usd(LOAN_PAYMENT)} a month</dd>
        <dt>Security</dt>
        <dd>{COLLATERAL} (simulated)</dd>
      </dl>
    </section>
  );
}

const TO_READ = [
  ["Company identity", "Halyard, the business register"],
  ["Ownership record", "Halyard, the business register"],
  ["Tax clearance", "Department of Revenue"],
  ["Cash flow, 12 months", "Alder Bank"],
] as const;

/** The file before the assessment: what will be read, and who stands behind each record. */
function ToRead() {
  return (
    <section className="pane" aria-labelledby="to-read-heading">
      <h2 id="to-read-heading">What we may read, for 30 days</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Record</th>
              <th scope="col">Comes from</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {TO_READ.map(([record, from]) => (
              <tr key={record}>
                <th scope="row">{record}</th>
                <td>{from}</td>
                <td>
                  <Result met={false} words="Not read yet" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const CHECK_LABELS: Record<string, string> = {
  "Cash flow": "Cash flow, 12 months",
  Identity: "Company identity",
  Ownership: "Ownership record",
  "Tax compliance": "Tax clearance",
};

function DealSheet({ sheet }: { sheet: Assessment }) {
  const flow = sheet.cashFlow;
  const monthly = (total: number) => usd(total / flow.months);
  const headroom = monthlyHeadroomUsd(flow, MIN_COVERAGE);
  return (
    <div data-testid="lender-deal-sheet">
      <div className="deal">
        <section className="pane" aria-labelledby="coverage-heading">
          <h2 id="coverage-heading">Can the business carry the payment?</h2>
          <p className="loan-figure">
            <span data-testid="lender-sheet-dscr">{flow.dscr.toFixed(2)}x</span>{" "}
            <span className="loan-figure-note">coverage (minimum {MIN_COVERAGE}x)</span>
          </p>
          <p className="muted small">Monthly averages over the {flow.months} months read.</p>
          <dl className="loan-sum" data-testid="lender-coverage">
            <dt>Money in</dt>
            <dd>{monthly(flow.inflowUsd)}</dd>
            <dt>Operating costs</dt>
            <dd>−{monthly(flow.inflowUsd - flow.netOperatingUsd)}</dd>
            <dt className="total">Cash before debt payments</dt>
            <dd className="total">{monthly(flow.netOperatingUsd)}</dd>
            <dt>Current truck leases</dt>
            <dd>{usd(EXISTING_DEBT_SERVICE)}</dd>
            <dt>New loan payment</dt>
            <dd>{usd(LOAN_PAYMENT)}</dd>
            <dt className="total">Debt payments with this loan</dt>
            <dd className="total">{monthly(flow.debtServiceUsd)}</dd>
          </dl>
          <p className="muted small">
            Cash flow could fall by {usd(headroom)} a month before coverage reaches the minimum.
            Before income tax and owners' withdrawals.
          </p>
        </section>
        <section className="pane" aria-labelledby="sheet-heading">
          <h2 id="sheet-heading">Deal sheet</h2>
          <dl className="terms">
            <dt>Borrower</dt>
            <dd>{sheet.legalName}</dd>
            <dt>Owners at 25% or more</dt>
            <dd>{sheet.beneficialOwners.join(", ")}</dd>
            <dt>State tax filings</dt>
            <dd>Current through {dateOnly(sheet.filingsCurrentThrough)}</dd>
            <dt>Yearly deposits</dt>
            <dd data-testid="lender-band">
              {usd(flow.annualisedInflowUsd)}.{" "}
              {sheet.bandAgrees
                ? `Agrees with the state's revenue range, ${BANDS[sheet.turnoverBand ?? ""] ?? "–"}.`
                : "Outside the state's revenue range. Refer for review."}{" "}
              Deposits can include money other than sales.
            </dd>
            <dt>Average month-end balance</dt>
            <dd>
              {usd(flow.averageBalanceUsd)} (minimum {usd(MIN_BALANCE)})
            </dd>
            <dt>Recommendation</dt>
            <dd>
              <Result
                met={sheet.approve}
                words={sheet.approve ? "Approve with conditions" : "Refer"}
              />
            </dd>
          </dl>
          <p className="muted small">
            The register signed the ownership record. Northwind's certification of its beneficial
            owners and our checks of their identities are separate steps outside this demo.
          </p>
          <p className="muted small">
            Credit reports and truck valuations are not part of this demo.
          </p>
        </section>
      </div>
      <section className="pane loan-gap" aria-labelledby="sources-heading">
        <h2 id="sources-heading">Where the figures come from</h2>
        <div className="table-wrap">
          <table className="table" data-testid="lender-checks">
            <caption>Read from Northwind's data vault. Nothing was uploaded or retyped.</caption>
            <thead>
              <tr>
                <th scope="col">Record</th>
                <th scope="col">Signed</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {sheet.checks.map((check) => (
                <tr key={check.path} data-testid={`lender-check-${check.path.split("/").pop()}`}>
                  <th scope="row">{CHECK_LABELS[check.label] ?? check.label}</th>
                  <td>
                    {dateOnly(
                      check.check.result.credential?.validFrom === undefined
                        ? undefined
                        : new Date(check.check.result.credential.validFrom),
                    )}
                  </td>
                  <td>
                    <Result met={check.verified} words={check.verified ? "Verified" : "Failed"} />{" "}
                    {check.verified ? "signature, dates, not withdrawn" : check.errors.join("; ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** Step 4: `loan`. */
export function LoanApplication() {
  const { outcome, reload } = usePodState(loadAssessment, [LENDER]);
  const assess = useAction();
  const [sheet, setSheet] = useState<Assessment | undefined>();
  const saved = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <LoanPage title="Equipment loan application">
      <Loading outcome={outcome} />
      {sheet === undefined ? (
        <div className="deal">
          <Request />
          {saved === undefined ? (
            <ToRead />
          ) : (
            <section className="pane" aria-labelledby="measures-heading">
              <h2 id="measures-heading">Our assessment, {dateOnly(saved.checkedAt)}</h2>
              <MeasuresTable
                testId="lender-measures"
                columns={[
                  {
                    balance: saved.averageBalanceUsd,
                    coverage: saved.debtServiceCoverageRatio,
                    label: "At assessment",
                  },
                ]}
              />
              <p className="muted small">Kept in our own credit file.</p>
            </section>
          )}
        </div>
      ) : null}
      <div className="loan-action">
        <StepButton
          target="lender-loan-assess"
          label="Run the assessment"
          running={assess.outcome.state === "running" && "Reading and checking…"}
          done={saved === undefined ? undefined : `Assessed ${dateOnly(saved.checkedAt)}`}
          disabled={outcome.state === "loading"}
          onClick={() =>
            void assess.run(async () => {
              setSheet(await (await journey()).assessment(await world(DAY.apply)));
              reload();
            })
          }
        />
        <ActionResult
          outcome={assess.outcome}
          ok="The assessment is in our own credit file."
          refused="Northwind has not let us read its application records."
        />
      </div>
      {sheet !== undefined ? <DealSheet sheet={sheet} /> : null}
    </LoanPage>
  );
}

// ---------------------------------------------------------------------------------------------
// Step 5: the decision and the documents written back.

interface DecisionView {
  delivered: Delivered;
  /** Our own assessment, from our credit file. */
  assessment?: CashFlowAssessment;
}

async function loadDecision(): Promise<DecisionView> {
  const here = await world();
  const { readAssessment, readKeptCopies } = await lender();
  // From our own credit file, so the page says what was sent after our 30-day access has ended.
  const [delivered, assessment] = await Promise.all([readKeptCopies(here), readAssessment(here)]);
  return { delivered, ...(assessment === undefined ? {} : { assessment }) };
}

/** The memo in front of the credit officer before the decision goes out. */
function Memo({ assessment }: { assessment: CashFlowAssessment }) {
  return (
    <section className="pane" aria-labelledby="memo-heading" data-testid="lender-memo">
      <h2 id="memo-heading">Credit memo</h2>
      <MeasuresTable
        testId="lender-memo-measures"
        columns={[
          {
            balance: assessment.averageBalanceUsd,
            coverage: assessment.debtServiceCoverageRatio,
            label: "Northwind",
          },
        ]}
      />
      <dl className="terms loan-gap">
        <dt>Offer</dt>
        <dd>
          {usd(LOAN.principalUsd)} over {LOAN.termMonths} months at {LOAN.interestRate}% fixed,{" "}
          {usd(LOAN_PAYMENT)} a month
        </dd>
        <dt>Security</dt>
        <dd>{COLLATERAL} (simulated)</dd>
        <dt>Conditions</dt>
        <dd>
          Both minimums above, tested every quarter from the bank's signed record, or from a signed
          compliance certificate if Northwind prefers
        </dd>
        <dt>Northwind receives</dt>
        <dd>The decision, the loan terms and the notice, in its own data vault</dd>
      </dl>
    </section>
  );
}

function DeliveredDocuments({ delivered }: { delivered: Delivered }) {
  const { terms, notice } = delivered;
  return (
    <div className="deal" data-testid="lender-delivered">
      <section className="pane" aria-labelledby="terms-heading">
        <h2 id="terms-heading">Loan terms</h2>
        {terms === undefined ? (
          <p className="muted">Not written yet.</p>
        ) : (
          <dl className="terms" data-testid="lender-terms">
            <dt>Principal</dt>
            <dd>{usd(terms.principalUsd)}</dd>
            <dt>Rate</dt>
            <dd>{terms.interestRate}% fixed</dd>
            <dt>Term</dt>
            <dd>{terms.termMonths} months</dd>
            <dt>Payment</dt>
            <dd>{usd(terms.monthlyPaymentUsd)} a month</dd>
            {terms.covenants.map((covenant) => (
              <FragmentRow key={covenant.metric ?? covenant.name} label="Condition">
                {covenant.name}, tested quarterly
              </FragmentRow>
            ))}
          </dl>
        )}
      </section>
      <section className="pane" aria-labelledby="notice-heading">
        <h2 id="notice-heading">Notice to Northwind</h2>
        {notice === undefined ? (
          <p className="muted">Not written yet.</p>
        ) : (
          <>
            <p data-testid="lender-notice-name">
              <strong>{notice.name}</strong>
            </p>
            <p className="loan-notice">{notice.description}</p>
            <p className="muted small">
              Northwind's copy stays in its vault when our access ends. This one is from our own
              credit file.
            </p>
          </>
        )}
      </section>
    </div>
  );
}

function FragmentRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

/** Step 5: `loan/decision`. */
export function LoanDecision() {
  const { outcome, reload } = usePodState(loadDecision, [LENDER]);
  const decide = useAction();
  const view = outcome.state === "ok" ? outcome.value : undefined;
  const delivered = view?.delivered;
  const sent = delivered?.notice?.issued;
  return (
    <LoanPage title="Credit decision">
      <Loading outcome={outcome} />
      {outcome.state === "refused" ? (
        <p role="alert" className="alert">
          <strong>Refused by the vault.</strong> We may no longer write into Northwind's loan
          folder.
        </p>
      ) : null}
      {view !== undefined && view.assessment === undefined ? (
        <p className="muted">The application has not been assessed yet.</p>
      ) : null}
      {view?.assessment !== undefined && sent === undefined ? (
        <Memo assessment={view.assessment} />
      ) : null}
      <div className="loan-action">
        <StepButton
          target="lender-loan-decide"
          label="Approve and send"
          running={decide.outcome.state === "running" && "Writing three documents…"}
          done={sent === undefined ? undefined : `Approved and sent ${dateOnly(sent)}`}
          disabled={outcome.state === "loading"}
          onClick={() =>
            void decide.run(async () => {
              await (await journey()).decision(await world(DAY.decision));
              reload();
            })
          }
        />
        <ActionResult
          outcome={decide.outcome}
          ok="The decision, the terms and the notice are in Northwind's data vault."
          refused="We may write there only while Northwind's 30-day permission lasts."
        />
      </div>
      {delivered !== undefined && (delivered.terms ?? delivered.notice) !== undefined ? (
        <DeliveredDocuments delivered={delivered} />
      ) : null}
    </LoanPage>
  );
}

// ---------------------------------------------------------------------------------------------
// Step 7: the quarterly covenant test.

interface CovenantView {
  origin?: CashFlowAssessment;
  test?: CashFlowAssessment;
  /** When Northwind withdrew the quarterly read with the loan still open. */
  ended?: Date;
}

const advanceQuarter = async () => (await journey()).quarterArrives(await world(DAY.quarter));
let arriving: ReturnType<typeof advanceQuarter> | undefined;

/**
 * The quarterly page advances the same calendar in and out of the guide. The application
 * expires independently of the answer to the monitoring request.
 */
function arriveAtQuarter() {
  arriving ??= advanceQuarter().finally(() => {
    arriving = undefined;
  });
  return arriving;
}

async function loadCovenants(): Promise<CovenantView> {
  const here = await world();
  const { accessEndedOn, readAssessment, readCovenantTest, readKeptCopies } = await lender();
  const [assessed, test, ended, { notice }] = await Promise.all([
    readAssessment(here),
    readCovenantTest(here, 1),
    accessEndedOn(here),
    readKeptCopies(here),
  ]);
  // Until the decision is delivered there is no loan. Bringing the quarter on before that would
  // end the 30-day permission the decision is written under.
  const origin = notice === undefined ? undefined : assessed;
  return {
    ...(origin === undefined ? {} : { origin }),
    ...(test === undefined ? {} : { test }),
    ...(ended === undefined ? {} : { ended }),
  };
}

function MonthsTested({ rows }: { rows: readonly MonthlyCashFlowInit[] }) {
  const paying = rows.find((row) => row.debtServiceUsd > EXISTING_DEBT_SERVICE);
  return (
    <div className="table-wrap">
      <table className="table" data-testid="lender-quarter-months">
        <caption>
          We read the full record and checked Alder Bank's signature. The test uses the latest three
          months.
          {paying === undefined
            ? ""
            : ` Payments started in ${month(paying.periodStart)}. Coverage counts the new payment in all three months.`}
        </caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">In</th>
            <th scope="col">Debt payments</th>
            <th scope="col">Balance</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.periodStart.toISOString()}>
              <th scope="row">{month(row.periodStart)}</th>
              <td className="num">{usd(row.inflowUsd)}</td>
              <td className="num">{usd(row.debtServiceUsd)}</td>
              <td className="num">{usd(row.closingBalanceUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The alternative in this loan agreement covers the two financial conditions. */
const CERTIFICATE =
  "Under this loan agreement, Northwind sends us a signed compliance certificate each quarter instead. It shows cash flow coverage and the average month-end balance.";

/** Step 7: `loan/covenants`. */
export function LoanCovenants() {
  const { outcome, reload } = usePodState(loadCovenants, [LENDER]);
  const run = useAction();
  const again = useAction();
  const [result, setResult] = useState<
    { months: CovenantTest["months"]; saved: CashFlowAssessment } | undefined
  >();
  const [reread, setReread] = useState<number | undefined>();
  const view = outcome.state === "ok" ? outcome.value : undefined;
  // The result just filed, until the page has read its file again: the months and the verdict
  // appear together, never months read beside "Not tested yet".
  const test = view?.test ?? result?.saved;
  // Once the lender has a loan, it can take the visitor's click. The test and this
  // page share the same refresh, so neither reads cash flow before the 30 days end.
  const due = view?.origin !== undefined && test === undefined;
  const { outcome: access, reload: recheck } = usePodState(
    async () => {
      if (!due) return undefined;
      await arriveAtQuarter();
      return (await journey()).loanIsOpen(await world());
    },
    ["northwind"],
    [due],
  );
  const allowed = access.state === "ok" ? access.value : undefined;
  const checkFailed = due && (access.state === "refused" || access.state === "error");
  const column = (label: string, record: CashFlowAssessment) => ({
    balance: record.averageBalanceUsd,
    coverage: record.debtServiceCoverageRatio,
    label,
  });
  // Opened before there is a loan (a link into the middle of the tour): nothing is due.
  const noLoan = view !== undefined && view.origin === undefined && test === undefined;
  const columns = [
    ...(view?.origin === undefined ? [] : [column("When approved", view.origin)]),
    ...(test === undefined ? [] : [column("Quarter 1", test)]),
  ];
  return (
    <LoanPage title="Quarterly conditions">
      <Loading outcome={outcome} />
      {view?.ended === undefined ? null : (
        <p role="alert" className="alert" data-testid="lender-monitoring-ended">
          <strong>Northwind withdrew our access on {dateOnly(view.ended)}.</strong> {CERTIFICATE}
        </p>
      )}
      <section
        className="pane"
        aria-labelledby="quarter-heading"
        data-testid={test === undefined ? undefined : "lender-quarter"}
      >
        <h2 id="quarter-heading">
          {view === undefined || noLoan
            ? "Quarterly test"
            : test === undefined
              ? "Quarter 1 test is due"
              : "Quarter 1 test"}
        </h2>
        {noLoan ? (
          <p className="muted">There is no loan to test yet.</p>
        ) : due && allowed === undefined ? (
          checkFailed ? (
            <p role="alert" className="alert">
              {access.state === "error"
                ? access.message
                : "The vault refused the quarterly update. We cannot test the old cash flow record."}
            </p>
          ) : (
            <p role="status">Checking the cash flow record and permissions…</p>
          )
        ) : (
          <MeasuresTable
            testId="lender-covenant-table"
            columns={columns}
            {...(test === undefined ? { due: "Quarter 1" } : {})}
          />
        )}
        {due && allowed !== undefined ? (
          <p className="muted small">
            {view?.ended !== undefined || !allowed
              ? "Northwind does not let us read its cash flow each quarter. We test this quarter from its signed certificate, which this demo does not show."
              : "We read the full cash flow record, check Alder Bank's signature and use the latest three months. Northwind prepares no certificate for this quarterly check."}
          </p>
        ) : null}
        {result === undefined ? null : <MonthsTested rows={result.months} />}
      </section>
      <div className="loan-action">
        <StepButton
          target="lender-loan-quarter"
          label="Run the quarter's test"
          running={run.outcome.state === "running" && "Reading and testing…"}
          done={test === undefined ? undefined : `Tested ${dateOnly(test.checkedAt)}`}
          disabled={outcome.state !== "ok" || noLoan}
          onClick={() =>
            void run.run(async () => {
              if (checkFailed) recheck();
              await arriveAtQuarter();
              const here = await world(DAY.quarter);
              const { testQuarter, readCovenantTest } = await lender();
              const { months } = await testQuarter(here);
              const saved = await readCovenantTest(here, 1);
              if (saved === undefined) {
                throw new Error("We could not read the result from our credit file. Try again.");
              }
              setResult({ months, saved });
              reload();
            })
          }
        />
        {test === undefined ? null : (
          <button
            type="button"
            className="loan-button secondary"
            data-testid="lender-read-again"
            disabled={again.outcome.state === "running"}
            onClick={() =>
              void again.run(async () => {
                setReread(undefined);
                setReread((await (await lender()).readAgain(await world())).status);
              })
            }
          >
            Read the record again
          </button>
        )}
        {checkFailed ? null : (
          <ActionResult
            outcome={run.outcome}
            ok="The result is in our credit file."
            refused={
              view?.ended === undefined
                ? `We have no permission to read its cash flow each quarter. ${CERTIFICATE}`
                : "We test this quarter from Northwind's signed certificate, which this demo does not show."
            }
          />
        )}
        {again.outcome.state === "error" ? <Loading outcome={again.outcome} /> : null}
        {reread === undefined ? null : reread === 200 ? (
          <p role="status" className="loan-ok">
            Our last read of the cash flow record succeeded.
          </p>
        ) : reread === 401 || reread === 403 ? (
          <p role="alert" className="alert" data-testid="lender-refused">
            <strong>Refused by the vault.</strong> We keep our own credit file.
          </p>
        ) : (
          <p role="alert" className="alert">
            We could not read the cash flow record. Try again.
          </p>
        )}
      </div>
    </LoanPage>
  );
}
