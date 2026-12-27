// AUTHORED-BY Claude Opus 5.5

import { EMPLOYMENT, FIGURE_TAG } from "@mortgage/content/mortgage/facts";
import { stopSharing } from "@mortgage/content/mortgage/grants";
import { issuanceStage } from "@mortgage/content/mortgage/history";
import { permissionsFor } from "@mortgage/content/mortgage/tour";
import { SharingAction } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { getDay } from "@mortgage/pod-runtime";
import { useEffect, useState } from "react";
import { ErrorNote, IssuanceTable, ReadBack } from "../components.tsx";
import { loadIssuances, shareEmployment } from "../data.ts";
import { org } from "../org.ts";
import { usePodData, usePods } from "../pods.tsx";
import { shortDate, usd } from "../view.ts";

/** Tour step 2: Alex asks Ledgerly for a signed statement of job and income. */
export function Share() {
  useEffect(() => applyDocumentMeta(org, "Share verified employment"), []);
  const pods = usePods();
  const issued = usePodData((p) => loadIssuances(p.world()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const mine =
    issued.state === "ready"
      ? issued.data.filter((issuance) => issuance.name.startsWith("employment-income"))
      : [];
  const delivery = issuanceStage(mine, "employment-income");

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Employee self-service</p>
        <h1>Share verified employment</h1>
        <p className="lede">
          Ledgerly signs a statement from Northfield Engineering's payroll record and writes it into
          your data vault. Lenders can check it with Ledgerly's public key without calling us.
        </p>
      </header>

      <div className="tiles two">
        <section className="tile" aria-labelledby="fields-heading">
          <h2 id="fields-heading">What the credential says</h2>
          <dl className="fields">
            <div>
              <dt>Employer</dt>
              <dd>{EMPLOYMENT.employerName}</dd>
            </div>
            <div>
              <dt>Job title</dt>
              <dd>{EMPLOYMENT.jobTitle}</dd>
            </div>
            <div>
              <dt>Start date</dt>
              <dd>{shortDate(EMPLOYMENT.startDate)}</dd>
            </div>
            <div>
              <dt>Base pay</dt>
              <dd>{usd(EMPLOYMENT.monthlyGrossIncomeUsd)} a month, gross</dd>
            </div>
          </dl>
          <p className="figure-tag">{FIGURE_TAG}</p>
          <p className="small">
            Kept by Ledgerly and not shared: pay stubs, pay history, tax and bank details.
          </p>
          <p className="small">
            Simplified for the demo: a production credential would also carry year-to-date and
            prior-year earnings.
          </p>
        </section>

        <section
          className="tile accent"
          aria-labelledby="where-heading"
          data-tour-request=""
          tabIndex={-1}
        >
          <h2 id="where-heading">Where it goes</h2>
          <ol className="steps">
            <li>
              Ledgerly asks your wallet for one place to write: your employment and income record.
            </li>
            <li>Sign and send lets Ledgerly deliver that record and update it until closing.</li>
            <li>
              Ledgerly signs the statement, and a second one that lets you prove facts about your
              income without showing it, and writes both.
            </li>
          </ol>
          {delivery === "partial" && !busy ? (
            <p role="status">
              Only one of the two records was filed. Finish sending to complete the pair.
            </p>
          ) : null}
          <SharingAction
            onDecline={async () => {
              if (pods)
                await stopSharing(pods.world(await getDay()), permissionsFor("payroll-share"));
            }}
            codes={permissionsFor("payroll-share")}
            yes="Yes, sign and send"
            declineClassName="ghost"
            type="button"
            className="primary"
            data-tour="payroll-sign-send"
            disabled={pods === null || busy || issued.state !== "ready" || delivery === "complete"}
            onClick={async () => {
              if (pods === null) return;
              setBusy(true);
              setError(undefined);
              try {
                await pods.runBeat(shareEmployment);
              } catch (caught) {
                setError(caught);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy
              ? "Signing…"
              : delivery === "complete"
                ? "Already in your data vault"
                : delivery === "partial"
                  ? "Finish sending both records"
                  : "Sign and send"}
          </SharingAction>
          {error === undefined ? null : <ErrorNote error={error} />}
        </section>
      </div>

      {mine.length === 0 ? null : (
        <section className="tile wide" aria-labelledby="sent-heading">
          <h2 id="sent-heading">Sent to your data vault</h2>
          <p className="small">Ledgerly’s record of what it sent and whether it’s still valid.</p>
          <IssuanceTable issuances={mine} />
          <ReadBack />
        </section>
      )}
      {issued.state === "failed" ? <ErrorNote error={issued.error} /> : null}
    </div>
  );
}
