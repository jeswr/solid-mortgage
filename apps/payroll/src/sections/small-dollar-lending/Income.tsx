// AUTHORED-BY Claude Opus 5.6
/**
 * Ledgerly's lending section (flows.md section 4, step 3): Maya's income from both kinds of work,
 * with the pay behind it. Ledgerly signs the statement into her data vault, with a second signed
 * value that lets her answer "at least this much?" without the figure. It may add that record and
 * read nothing.
 */
import "./lending.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { podUrl, statusOf } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { TAKE_HOME_PER_PAYDAY_USD } from "@mortgage/content/small-dollar-lending/account";
import { lendingPages } from "@mortgage/content/small-dollar-lending/browser";
import {
  DAY,
  DELIVERY_DAYS,
  EMPLOYMENT,
  INCOME_STREAMS,
  lastPayday,
  longDate,
  PERSON,
  usd,
  VALID_DAYS,
} from "@mortgage/content/small-dollar-lending/facts";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect } from "react";

const ISSUER = "payroll" as const;
const org = ORGS[ISSUER];

const { useAction, usePodState } = createPodHooks({ events: { onEvent, onReset }, refusalOf });
const worldOf = lendingPages({ note, podFetch, ready, setDay }, ISSUER);
const journey = () => import("@mortgage/content/small-dollar-lending/journey");

/** This organisation's own records of what it issued to Maya. */
const RECORDS = ["maya-employment-income", "maya-employment-income-anchor"] as const;

async function load(): Promise<boolean> {
  const world = await worldOf();
  const fetcher = world.fetchAs(ISSUER);
  for (const record of RECORDS) {
    if ((await statusOf(fetcher, podUrl(world, ISSUER, `issued/${record}`))) !== 200) return false;
  }
  return true;
}

/** One fortnight's pay, before and after tax: 26 paydays a year. */
const GROSS = ((INCOME_STREAMS[0]?.monthlyAmountUsd ?? 0) * 12) / 26;
const HOW_PAID = ["Every other Friday", "Weekly, after each weekend"];

export function LendingIncome() {
  useEffect(() => applyDocumentMeta(org, "Income statement"), []);
  const { outcome, reload } = usePodState(load, [ISSUER, "maya"]);
  const send = useAction();
  const done = outcome.state === "ok" && outcome.value;
  return (
    <div className="sd-section">
      <h1>Income statement</h1>
      <p className="sd-lede">
        {PERSON.name}, {EMPLOYMENT.jobTitle.toLowerCase()} at {EMPLOYMENT.employerName} since{" "}
        <time dateTime={EMPLOYMENT.startDate}>
          {new Date(EMPLOYMENT.startDate).toLocaleDateString("en-US", {
            dateStyle: "long",
            timeZone: "UTC",
          })}
        </time>
        . This is what a lender will read if you share it.
      </p>
      <dl className="sd-stats">
        <div>
          <dt>Income a month, before tax</dt>
          <dd data-testid="payroll-lending-income">{usd(EMPLOYMENT.monthlyGrossIncomeUsd)}</dd>
        </div>
        <div>
          <dt>Latest pay, after tax</dt>
          <dd>{usd(TAKE_HOME_PER_PAYDAY_USD, true)}</dd>
        </div>
      </dl>
      <section className="sd-card" aria-labelledby="sd-what">
        <h2 id="sd-what">Where it comes from</h2>
        <table className="sd-table">
          <thead>
            <tr>
              <th scope="col">Paid through Ledgerly</th>
              <th scope="col" className="sd-num">
                A month, before tax
              </th>
            </tr>
          </thead>
          <tbody>
            {INCOME_STREAMS.map((stream, index) => (
              <tr key={stream.name}>
                <th scope="row">
                  {stream.name}
                  <small>{HOW_PAID[index]}</small>
                </th>
                <td className="sd-num">{usd(stream.monthlyAmountUsd)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td className="sd-num">{usd(EMPLOYMENT.monthlyGrossIncomeUsd)}</td>
            </tr>
          </tfoot>
        </table>
        <p className="sd-note">
          Latest Brightline pay, {lastPayday()}: {usd(GROSS, true)} before tax,{" "}
          {usd(GROSS - TAKE_HOME_PER_PAYDAY_USD, true)} tax and deductions,{" "}
          {usd(TAKE_HOME_PER_PAYDAY_USD, true)} paid.
        </p>
      </section>
      <section className="sd-card" aria-labelledby="sd-share">
        <h2 id="sd-share">{done ? "In your data vault" : "Send it to your data vault"}</h2>
        {done ? (
          <p className="sd-ok" role="status" data-testid="payroll-lending-issued">
            Signed by Ledgerly and added {longDate(DAY.apply)}: employer, job, start date and{" "}
            {usd(EMPLOYMENT.monthlyGrossIncomeUsd)} a month. Good for {VALID_DAYS.income} days.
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
          data-tour="payroll-lending-send"
          disabled={done || send.outcome.state === "running"}
          onClick={() =>
            void send.run(async () => {
              const { shareIncome } = await journey();
              await shareIncome(await worldOf(DAY.apply));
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
          Sending gives Ledgerly {DELIVERY_DAYS} days to add your pay statement and one signed value
          for the income check. That value lets you answer “at least $2,200?” without giving the
          exact amount. This permission gives no read access.
        </p>
      </section>
    </div>
  );
}
