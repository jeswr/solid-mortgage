// AUTHORED-BY Claude Opus 5.6
/**
 * Quillon's lending section (flows.md section 4, step 5): the file behind Maya's score. Nothing on
 * it is negative; it is short. Quillon signs a summary into her data vault; it may add that record
 * and read nothing. Lenders ask Quillon for the score itself, under her authorisation.
 */
import "./lending.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { podUrl, statusOf } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { lendingPages } from "@mortgage/content/small-dollar-lending/browser";
import {
  CREDIT,
  DAY,
  DELIVERY_DAYS,
  longDate,
  PERSON,
  usd,
  VALID_DAYS,
} from "@mortgage/content/small-dollar-lending/facts";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect } from "react";

const ISSUER = "bureau" as const;
const org = ORGS[ISSUER];

const { useAction, usePodState } = createPodHooks({ events: { onEvent, onReset }, refusalOf });
const worldOf = lendingPages({ note, podFetch, ready, setDay }, ISSUER);
const journey = () => import("@mortgage/content/small-dollar-lending/journey");

/** This organisation's own records of what it issued to Maya. */
const RECORDS = ["maya-credit-summary"] as const;

async function load(): Promise<boolean> {
  const world = await worldOf();
  const fetcher = world.fetchAs(ISSUER);
  for (const record of RECORDS) {
    if ((await statusOf(fetcher, podUrl(world, ISSUER, `issued/${record}`))) !== 200) return false;
  }
  return true;
}

export function LendingCreditSummary() {
  useEffect(() => applyDocumentMeta(org, "Credit summary"), []);
  const { outcome, reload } = usePodState(load, [ISSUER, "maya"]);
  const send = useAction();
  const done = outcome.state === "ok" && outcome.value;
  return (
    <div className="sd-section">
      <h1>Credit summary</h1>
      <p className="sd-lede">{PERSON.name} · consumer credit file</p>
      <section className="sd-card" aria-labelledby="sd-what">
        <h2 id="sd-what">Credit score</h2>
        <div className="sd-score">
          <strong data-testid="bureau-lending-score">{CREDIT.creditScoreValue}</strong>
          <span className="sd-note">on a scale of 300 to 850. Illustrative.</span>
        </div>
        <p>
          Late payments: none. Collections: none. The score is low because the file is thin:{" "}
          {CREDIT.tradeLines} accounts, {CREDIT.historyMonths} months.
        </p>
      </section>
      <section className="sd-card" aria-labelledby="sd-accounts">
        <h2 id="sd-accounts">Accounts on file: {CREDIT.tradeLines}</h2>
        <table className="sd-table">
          <thead>
            <tr>
              <th scope="col">Account</th>
              <th scope="col" className="sd-num">
                Owed
              </th>
              <th scope="col" className="sd-num">
                A month
              </th>
            </tr>
          </thead>
          <tbody>
            {CREDIT.tradeLineList.map((line) => (
              <tr key={line.name}>
                <th scope="row">
                  {line.name}
                  <small>Open {line.monthsOpen} months, paid as agreed</small>
                </th>
                <td className="sd-num">{usd(line.balanceUsd)}</td>
                <td className="sd-num">{usd(line.monthlyPaymentUsd)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Payments a month</th>
              <td />
              <td className="sd-num">{usd(CREDIT.totalMonthlyDebtUsd)}</td>
            </tr>
          </tfoot>
        </table>
        <h2 style={{ marginTop: "1rem" }}>What lowers the score most</h2>
        <ol>
          {CREDIT.keyFactors.map((factor) => (
            <li key={factor}>{factor}</li>
          ))}
        </ol>
      </section>
      <section className="sd-card" aria-labelledby="sd-share">
        <h2 id="sd-share">{done ? "In your data vault" : "Send it to your data vault"}</h2>
        {done ? (
          <p className="sd-ok" role="status" data-testid="bureau-lending-issued">
            Signed by Quillon and added {longDate(DAY.apply)}: the score and{" "}
            {usd(CREDIT.totalMonthlyDebtUsd)} a month in payments. Good for {VALID_DAYS.credit}{" "}
            days.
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
          data-tour="bureau-lending-send"
          disabled={done || send.outcome.state === "running"}
          onClick={() =>
            void send.run(async () => {
              const { shareCreditSummary } = await journey();
              await shareCreditSummary(await worldOf(DAY.apply));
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
          Sending gives Quillon {DELIVERY_DAYS} days to add this summary without reading it back. In
          this demo, each lender asks Quillon for your score. Quillon needs a separate permission to
          read your authorization for that check.
        </p>
      </section>
    </div>
  );
}
