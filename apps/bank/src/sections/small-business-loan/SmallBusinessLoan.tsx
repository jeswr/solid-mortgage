// AUTHORED-BY Claude Opus 5.5
/**
 * Business banking at Alder Bank (small business loan demo, flows.md section 6, step 1). Northwind
 * asks Alder to keep its cash flow record up to date in Northwind's pod. The click is the consent:
 * Alder's request (grant S1: write one resource, read nothing) is approved by Jordan Blake in
 * Northwind's wallet in the same step, and Alder signs and writes twelve months of its own ledger
 * figures.
 * Alder then tries to read the record back: the pod refuses, because S1 is write-only.
 */
// Signing in the cold-start preparation needs the signing library's Buffer stand-in.
import "@mortgage/vc-kit/browser/buffer";
import "./small-business-loan.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { ORGS } from "@mortgage/content/orgs";
import { loanWorld } from "@mortgage/content/small-business-loan/browser";
import {
  ACCOUNT_LAST4,
  ACCOUNT_OPENED,
  DAY,
  HOLDER,
  usd,
} from "@mortgage/content/small-business-loan/facts";
import type { MonthlyCashFlowInit } from "@mortgage/data-model";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect, useRef, useState } from "react";

const BANK = "bank" as const;
const org = ORGS[BANK];
const runtime = { note, podFetch, ready, setDay };
const journey = () => import("@mortgage/content/small-business-loan/journey");
const cashFlow = () => import("@mortgage/content/small-business-loan/cash-flow");
const grants = () => import("@mortgage/content/small-business-loan/grants");
const worldModule = () => import("@mortgage/content/mortgage/world");

const { useAction, usePodState } = createPodHooks({ events: { onEvent, onReset }, refusalOf });

const month = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC", year: "numeric" });

interface Published {
  readonly months: readonly MonthlyCashFlowInit[];
  /** What the pod answered when Alder read the record back. */
  readonly readBack: number;
}

interface AccountView {
  /** The record is writable even if the page closed before the first publication. */
  allowed: boolean;
  /** Alder has signed and written the record at least once. */
  written: boolean;
  /** Alder's own ledger for the account: the last twelve months. */
  ledger: readonly MonthlyCashFlowInit[];
}

async function loadAccount(): Promise<AccountView> {
  const world = await loanWorld(runtime, BANK);
  const allowed = await (await grants()).loanGrantInForce(world, "S1");
  const { cashFlowVersions, monthsUpTo } = await cashFlow();
  const ledger = monthsUpTo(world, DAY.cashFlow, DAY.cashFlow);
  const written = (await cashFlowVersions(world)).length > 0;
  return { allowed, ledger, written };
}

function Months({ caption, rows }: { caption: string; rows: readonly MonthlyCashFlowInit[] }) {
  return (
    <div className="sbl-scroll">
      <table className="sbl-table">
        <caption className="sbl-small">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col" className="num">
              In
            </th>
            <th scope="col" className="num">
              Out
            </th>
            <th scope="col" className="num">
              Balance
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.periodStart.toISOString()}>
              <th scope="row">{month(row.periodStart)}</th>
              <td className="num">{usd(row.inflowUsd)}</td>
              <td className="num">{usd(row.outflowUsd)}</td>
              <td className="num">{usd(row.closingBalanceUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Step 1: `business`. */
export function BusinessBanking() {
  useEffect(() => applyDocumentMeta(org, "Business banking"), []);
  const { outcome, reload } = usePodState(loadAccount, [BANK, HOLDER]);
  const publish = useAction();
  const [published, setPublished] = useState<Published | undefined>();
  const permission = useRef<HTMLParagraphElement>(null);
  const view = outcome.state === "ok" ? outcome.value : undefined;
  // reload keeps the last outcome until the next read settles, even on a retry.
  const [retryOf, setRetryOf] = useState<typeof outcome>();
  const readFailed =
    published === undefined &&
    outcome !== retryOf &&
    (outcome.state === "error" || outcome.state === "refused");
  // A successful PUT confirms both facts before the background read catches up.
  // With permission alone, a tab closed before the write and the button can finish it.
  const active = published !== undefined || (view?.allowed && view.written);
  const allowed = active || view?.allowed;
  const permissionText = allowed === undefined ? "checking…" : allowed ? "active" : "not given yet";
  const latest = view?.ledger.at(-1);
  return (
    <div className="sbl">
      <p className="sbl-eyebrow">Business banking · Northwind Logistics LLC</p>
      <h1>Operating account</h1>
      <p className="sbl-lede">
        Business checking ending <span className="sbl-mono">{ACCOUNT_LAST4}</span>
      </p>
      <p className="sbl-small" data-testid="bank-separate-story">
        This example starts with fresh records. Northwind has banked with Alder since{" "}
        {ACCOUNT_OPENED}.
      </p>
      {latest === undefined ? null : (
        <p className="sbl-balance">
          <span className="sbl-small">Balance at the end of {month(latest.periodStart)}</span>
          <strong>{usd(latest.closingBalanceUsd)}</strong>
        </p>
      )}
      <section className="sbl-card" aria-labelledby="sbl-pod">
        <h2 id="sbl-pod">A cash flow record for your loan application</h2>
        <p>
          We can put a signed record of monthly totals in Northwind's data vault. You decide which
          lender can read it. With your permission, we can update the record for the quarterly
          review.
        </p>
        <dl className="sbl-dl">
          <dt>What we write</dt>
          <dd>Money in, money out, debt payments and closing balance, by month</dd>
          <dt>What we leave out</dt>
          <dd>Individual transactions, payees and payers</dd>
          <dt>What this lets us read</dt>
          <dd>Nothing</dd>
          <dt>Until</dt>
          <dd>You withdraw it</dd>
        </dl>
        <p
          ref={permission}
          tabIndex={-1}
          className={readFailed ? "sbl-alert" : "sbl-small"}
          data-testid="bank-s1-state"
          role={readFailed ? "alert" : "status"}
        >
          {readFailed
            ? outcome.state === "refused"
              ? "The data vault refused the account check."
              : "We could not check your account."
            : `Your permission: ${permissionText}`}
        </p>
        {readFailed ? (
          <p>
            <button
              type="button"
              className="sbl-button secondary"
              onClick={() => {
                permission.current?.focus();
                setRetryOf(outcome);
                reload();
              }}
            >
              Check again
            </button>
          </p>
        ) : null}
        <button
          type="button"
          className={active ? "sbl-button done" : "sbl-button"}
          data-tour="bank-business-publish-cash-flow"
          disabled={view === undefined || publish.outcome.state === "running" || active}
          onClick={() =>
            void publish.run(async () => {
              const world = await loanWorld(runtime, BANK, DAY.cashFlow);
              const done = await (await journey()).publishCashFlowStep(world);
              const months = (await cashFlow()).monthsUpTo(world, DAY.cashFlow, DAY.cashFlow);
              const readBack = await (await worldModule()).statusOf(world.fetchAs(BANK), done.url);
              setPublished({ months, readBack });
              reload();
            })
          }
        >
          {publish.outcome.state === "running"
            ? "Signing twelve months…"
            : active
              ? "On: we keep your data vault up to date"
              : "Keep my data vault up to date"}
        </button>
        {publish.outcome.state === "refused" ? (
          <p role="alert" className="sbl-alert">
            <strong>Refused by the vault.</strong> Northwind has not let Alder Bank write its cash
            flow record.
          </p>
        ) : null}
        {publish.outcome.state === "error" ? (
          <p role="alert" className="sbl-alert">
            {publish.outcome.message}
          </p>
        ) : null}
      </section>
      {published !== undefined ? (
        <section className="sbl-card" aria-labelledby="sbl-written" data-testid="bank-published">
          <h2 id="sbl-written">Signed and written to Northwind's vault</h2>
          {published.readBack === 200 ? null : (
            <p className="sbl-ok" data-testid="bank-read-back">
              <strong>We can write this record, not read it.</strong> We asked to read it back just
              now, and Northwind's vault refused. Our signature covers every month, so a changed
              figure would not check out.
            </p>
          )}
          <Months
            caption={`${published.months.length} months, from our ledger`}
            rows={published.months}
          />
        </section>
      ) : view !== undefined ? (
        <section className="sbl-card" aria-labelledby="sbl-ledger">
          <h2 id="sbl-ledger">Recent months</h2>
          <Months caption="In online banking only" rows={view.ledger.slice(-3)} />
        </section>
      ) : null}
    </div>
  );
}
