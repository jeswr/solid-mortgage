// AUTHORED-BY Claude Opus 5.6
/**
 * Alder Bank's lending section (flows.md section 4, step 4): what a credit officer looks for in
 * Maya's checking account. Thirteen weeks of deposits and balances, and an illustrative cash-flow
 * score with every part shown. Alder signs the summary into her data vault, with signed values for
 * the score and the returned payments. It may add those and read nothing.
 */
import "./lending.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { podUrl, statusOf } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import {
  ACCOUNT_SUMMARY,
  ACCOUNT_WEEKS,
  CASH_FLOW_SCORE_BASE,
  cashFlowScoreParts,
  TOWING_USD,
} from "@mortgage/content/small-dollar-lending/account";
import { lendingPages } from "@mortgage/content/small-dollar-lending/browser";
import {
  CASH_FLOW,
  DAY,
  longDate,
  usd,
  VALID_DAYS,
} from "@mortgage/content/small-dollar-lending/facts";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect } from "react";

const ISSUER = "bank" as const;
const org = ORGS[ISSUER];

const { useAction, usePodState } = createPodHooks({ events: { onEvent, onReset }, refusalOf });
const worldOf = lendingPages({ note, podFetch, ready, setDay }, ISSUER);
const journey = () => import("@mortgage/content/small-dollar-lending/journey");

/** This organisation's own records of what it issued to Maya. */
const RECORDS = [
  "maya-cash-flow",
  "maya-cash-flow-score-anchor",
  "maya-returned-payments-anchor",
] as const;

async function load(): Promise<boolean> {
  const world = await worldOf();
  const fetcher = world.fetchAs(ISSUER);
  for (const record of RECORDS) {
    if ((await statusOf(fetcher, podUrl(world, ISSUER, `issued/${record}`))) !== 200) return false;
  }
  return true;
}

const WEEKS = ACCOUNT_WEEKS.slice(-13);
const TOP = 3000;
const share = (amount: number) => `${(amount / TOP) * 100}%`;
const dayMonth = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

/** Deposits (bars) and the balance at each week's end (line), all in dollars on one scale. */
function AccountChart() {
  const first = WEEKS[0];
  const last = WEEKS.at(-1);
  const line = WEEKS.map(
    (week, index) =>
      `${((index + 0.5) / WEEKS.length) * 100},${100 - (week.closingBalance / TOP) * 100}`,
  ).join(" ");
  return (
    <>
      <div
        className="sd-chart"
        role="img"
        aria-label={`Thirteen weeks of deposits and week-end balances. Pay arrives every second week. The balance never falls below ${usd(Math.min(...WEEKS.map((week) => week.lowestBalance)))}.`}
      >
        <div className="sd-axis" aria-hidden="true">
          {[0, 500, 1000, 1500, 2000, 2500, 3000].map((tick) => (
            <span key={tick} style={{ bottom: share(tick) }}>
              {usd(tick)}
            </span>
          ))}
        </div>
        <div className="sd-plot" aria-hidden="true">
          {WEEKS.map((week) => (
            <div
              key={week.start}
              className="sd-week"
              title={`Week of ${dayMonth(week.start)}: pay ${usd(week.payroll)}, delivery ${usd(week.delivery)}, balance at the end ${usd(week.closingBalance)}`}
            >
              <span className="sd-delivery" style={{ height: share(week.delivery) }} />
              {week.payroll > 0 ? (
                <span className="sd-pay" style={{ height: share(week.payroll) }} />
              ) : null}
            </div>
          ))}
          <svg className="sd-line" viewBox="0 0 100 100" preserveAspectRatio="none">
            <title>Balance at the end of each week</title>
            <polyline points={line} />
          </svg>
        </div>
        <div className="sd-ends" aria-hidden="true">
          <span>Week of {first === undefined ? "" : dayMonth(first.start)}</span>
          <span>{last === undefined ? "" : dayMonth(last.start)}</span>
        </div>
      </div>
      <ul className="sd-legend">
        <li>
          <i className="sd-pay" /> Brightline pay
        </li>
        <li>
          <i className="sd-delivery" /> Delivery payouts
        </li>
        <li>
          <i className="sd-key-line" /> Balance at week's end
        </li>
      </ul>
      <details>
        <summary>Show the weeks as a table</summary>
        <table className="sd-table">
          <thead>
            <tr>
              <th scope="col">Week of</th>
              <th scope="col" className="sd-num">
                In
              </th>
              <th scope="col" className="sd-num">
                Out
              </th>
              <th scope="col" className="sd-num">
                Lowest
              </th>
              <th scope="col" className="sd-num">
                At the end
              </th>
            </tr>
          </thead>
          <tbody>
            {WEEKS.map((week) => (
              <tr key={week.start}>
                <th scope="row">{dayMonth(week.start)}</th>
                <td className="sd-num">{usd(week.payroll + week.delivery)}</td>
                <td className="sd-num">{usd(week.spent)}</td>
                <td className="sd-num">{usd(week.lowestBalance)}</td>
                <td className="sd-num">{usd(week.closingBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

function ScoreParts() {
  return (
    <table className="sd-table" data-testid="bank-lending-score">
      <thead>
        <tr>
          <th scope="col">What it looks at</th>
          <th scope="col" className="sd-num">
            Points
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Everyone starts at</th>
          <td className="sd-num">{CASH_FLOW_SCORE_BASE}</td>
        </tr>
        {cashFlowScoreParts().map((part) => (
          <tr key={part.label}>
            <th scope="row">
              {part.label}
              <small>{part.fact}</small>
              <span className="sd-meter" aria-hidden="true">
                <span style={{ width: `${(part.points / part.most) * 100}%` }} />
              </span>
            </th>
            <td className="sd-num">
              {part.points} of {part.most}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Cash-flow score, 300 to 850</th>
          <td className="sd-num">{CASH_FLOW.cashFlowScoreValue}</td>
        </tr>
      </tfoot>
    </table>
  );
}

export function LendingCashFlow() {
  useEffect(() => applyDocumentMeta(org, "Bank account summary"), []);
  const { outcome, reload } = usePodState(load, [ISSUER, "maya"]);
  const send = useAction();
  const done = outcome.state === "ok" && outcome.value;
  return (
    <div className="sd-section">
      <h1>Bank account summary</h1>
      <p className="sd-lede">
        Checking account ending {CASH_FLOW.accountLast4}, the last six months. A lender that reads
        this sees totals, never a single transaction.
      </p>
      <dl className="sd-stats">
        <div>
          <dt>Paid in a month</dt>
          <dd>{usd(ACCOUNT_SUMMARY.depositsMonthlyUsd)}</dd>
        </div>
        <div>
          <dt>Average balance</dt>
          <dd>{usd(CASH_FLOW.averageDailyBalanceUsd)}</dd>
        </div>
        <div>
          <dt>Returned payments, 90 days</dt>
          <dd>{CASH_FLOW.nsf90Count === 0 ? "None" : CASH_FLOW.nsf90Count}</dd>
        </div>
        <div>
          <dt>Cash-flow score</dt>
          <dd>{CASH_FLOW.cashFlowScoreValue}</dd>
        </div>
      </dl>
      <section className="sd-card" aria-labelledby="sd-weeks">
        <h2 id="sd-weeks">The last 13 weeks</h2>
        <AccountChart />
        <p className="sd-note" data-testid="bank-lending-left">
          Usually unspent each month: about {usd(ACCOUNT_SUMMARY.usuallyLeftMonthlyUsd)}, leaving
          out the {usd(TOWING_USD)} for towing and a rental car in the last week.
        </p>
      </section>
      <section className="sd-card" aria-labelledby="sd-made">
        <h2 id="sd-made">What the {CASH_FLOW.cashFlowScoreValue} is made of</h2>
        <ScoreParts />
        <p className="sd-note">
          Illustrative: a simple scorecard written for this demo, not a real scoring product, and
          not tested against loan performance.
        </p>
      </section>
      <section className="sd-card" aria-labelledby="sd-share">
        <h2 id="sd-share">{done ? "In your data vault" : "Send it to your data vault"}</h2>
        {done ? (
          <p className="sd-ok" role="status" data-testid="bank-lending-issued">
            Signed by Alder Bank and added {longDate(DAY.apply)}: monthly deposits by source,
            average balance, returned payments and the score. Good for {VALID_DAYS.cashFlow} days.
            Two more signed values let you answer a lender’s yes-or-no questions without the
            figures.
          </p>
        ) : (
          <p>
            You choose who sees it after that. {org.short} signs the record, so a lender can check
            that it is genuine and unchanged.
          </p>
        )}
        {outcome.state === "error" ? <p role="alert">{outcome.message}</p> : null}
        <button
          type="button"
          className="sd-send"
          data-tour="bank-lending-send"
          disabled={done || send.outcome.state === "running"}
          onClick={() =>
            void send.run(async () => {
              const { shareCashFlow } = await journey();
              await shareCashFlow(await worldOf(DAY.apply));
              reload();
            })
          }
        >
          {send.outcome.state === "running"
            ? "Signing…"
            : done
              ? "✓ Sent to your data vault"
              : "Send to my data vault"}
        </button>
        {send.outcome.state === "refused" ? (
          <p role="alert" className="sd-alert">
            <strong>Your data vault refused the record.</strong> It needs your permission first.
          </p>
        ) : null}
        {send.outcome.state === "error" ? (
          <p role="alert" className="sd-alert">
            {send.outcome.message}
          </p>
        ) : null}
        <p className="sd-note">
          You let Alder add this one record. It cannot open anything in your vault. The transactions
          stay at the bank.
        </p>
      </section>
    </div>
  );
}
