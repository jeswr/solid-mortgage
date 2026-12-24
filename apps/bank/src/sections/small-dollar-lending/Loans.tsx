// AUTHORED-BY Claude Opus 5.6
/**
 * Alder Bank's personal loans page in the lending story (flows.md section 4, step 9). Alder's loan
 * policy looks at the credit score only, although it holds Maya's account. When the page opens it
 * asks Quillon for her score under her authorisation (grant A1), declines below the cut-off, and
 * delivers a notice of adverse action into her data vault. This page shows the notice as Maya gets
 * it. Alder may deliver into `loans/alder/`, never read it.
 */
import "./lending.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { ORGS } from "@mortgage/content/orgs";
import { lendingPages } from "@mortgage/content/small-dollar-lending/browser";
import {
  CASH_FLOW,
  CONTACTS,
  CREDIT,
  DAY,
  LOAN,
  longDate,
  PERSON,
  POLICY,
  usd,
} from "@mortgage/content/small-dollar-lending/facts";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect } from "react";

const LENDER = "bank" as const;
const org = ORGS[LENDER];

const { usePodState } = createPodHooks({ events: { onEvent, onReset }, refusalOf });
const worldOf = lendingPages({ note, podFetch, ready, setDay }, LENDER);
const journey = () => import("@mortgage/content/small-dollar-lending/journey");

async function decideOnOpen() {
  const { alderDecides, ADVERSE_ACTION_REASONS, ECOA_NOTICE, REPORT_RIGHTS } = await journey();
  const notice = await alderDecides(await worldOf(DAY.apply));
  return { ecoa: ECOA_NOTICE, notice, reasons: ADVERSE_ACTION_REASONS, rights: REPORT_RIGHTS };
}

const onScale = (score: number) => `${((score - 300) / 550) * 100}%`;

export function LendingLoans() {
  useEffect(() => applyDocumentMeta(org, "Personal loans"), []);
  // Only Maya's pod is watched: the decision writes to ours, and must not run itself again.
  const { outcome } = usePodState(decideOnOpen, ["maya"]);
  const view = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <div className="sd-section">
      <h1>Your personal loan application</h1>
      <p className="sd-lede">
        {usd(LOAN.amountFinancedUsd)}, {PERSON.name}. You meet our income minimum. Our policy for
        this loan then uses one thing: your credit score, from Quillon.
      </p>
      {outcome.state === "loading" ? (
        <p role="status">Asking Quillon for your score, as you authorised…</p>
      ) : null}
      {outcome.state === "refused" ? (
        <p role="alert" className="sd-alert">
          <strong>No credit check yet.</strong> Maya has not authorised one for Alder Bank, so
          Quillon cannot answer. She does that when she answers our question about her income.
        </p>
      ) : null}
      {outcome.state === "error" ? (
        <p role="alert" className="sd-alert">
          {outcome.message}
        </p>
      ) : null}
      {view !== undefined && view.notice === undefined ? (
        <section className="sd-card">
          <h2>Approved</h2>
        </section>
      ) : null}
      {view?.notice !== undefined ? (
        <>
          <section className="sd-card sd-letter" aria-labelledby="sd-decision">
            <p className="sd-note">
              {CONTACTS.alder} · {longDate(DAY.apply)}
            </p>
            <h2 id="sd-decision">Notice of action taken: declined</h2>
            <p>We cannot offer you this loan.</p>
            <h3>Principal reasons</h3>
            <ol data-testid="bank-lending-reasons">
              {view.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ol>
            <h3>The credit score we used</h3>
            <div className="sd-scale" aria-hidden="true">
              <i style={{ left: onScale(CREDIT.creditScoreValue) }} />
              <b style={{ left: onScale(CREDIT.creditScoreValue) }}>{CREDIT.creditScoreValue}</b>
            </div>
            <div className="sd-ends-plain" aria-hidden="true">
              <span>300</span>
              <span>850</span>
            </div>
            <p>
              Your score is {CREDIT.creditScoreValue}, on a scale of 300 to 850. We lend from{" "}
              {POLICY.bureauMinimumScore}. It came from Quillon on {longDate(DAY.apply)}.
            </p>
            <h3>Key factors that lowered the score</h3>
            <ul data-testid="bank-lending-factors">
              {CREDIT.keyFactors.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
            <h3>Your credit report</h3>
            <p className="sd-note" data-testid="bank-lending-rights">
              {view.rights}
            </p>
            <h3>Equal credit opportunity</h3>
            {view.ecoa.map((paragraph) => (
              <p key={paragraph} className="sd-note" data-testid="bank-lending-ecoa">
                {paragraph}
              </p>
            ))}
            <p className="sd-ok" data-testid="bank-lending-notice">
              This notice is in your data vault, under Loans. Alder's permission to deliver there,
              and Quillon's to answer its credit check, ended when it arrived.
            </p>
          </section>
          <section className="sd-card" aria-labelledby="sd-unused">
            <h2 id="sd-unused">What this decision did not use</h2>
            <p>
              Your account with us shows {CASH_FLOW.observationMonths} months of regular pay,{" "}
              {usd(CASH_FLOW.averageDailyBalanceUsd)} average balance and no returned payments. Our
              policy for this loan uses the credit score only, so none of that counted.
            </p>
            <p>
              You hold the same record, signed by us, in your data vault. You can share it with a
              lender whose policy uses it.
            </p>
            <p className="sd-note">
              If your credit history does not reflect how you repay, you can ask us to consider
              information that shows it.
            </p>
          </section>
        </>
      ) : null}
    </div>
  );
}
