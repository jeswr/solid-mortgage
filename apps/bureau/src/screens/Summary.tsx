// AUTHORED-BY Claude Opus 5.5

import { BORROWER, CREDIT, CURRENT_ADDRESS, FIGURE_TAG } from "@mortgage/content/mortgage/facts";
import { stopSharing } from "@mortgage/content/mortgage/grants";
import { issuanceStage } from "@mortgage/content/mortgage/history";
import { shareCreditSummary } from "@mortgage/content/mortgage/journey";
import { permissionsFor } from "@mortgage/content/mortgage/tour";
import { SharingAction } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { getDay } from "@mortgage/pod-runtime";
import { useEffect, useState } from "react";
import { ErrorNote, IssuedTable, ReadBack } from "../components.tsx";
import { loadIssuances } from "../data.ts";
import { org } from "../org.ts";
import { usePodData, usePods } from "../pods.tsx";
import { dollars } from "../view.ts";

/** Tour step 4: the consumer's own credit file summary, sent to the pod on request. */
export function Summary() {
  useEffect(() => applyDocumentMeta(org, "Your credit file summary"), []);
  const pods = usePods();
  const issued = usePodData((p) => loadIssuances(p.world()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const sent = issued.state === "ready" ? issued.data : [];
  const delivery = issuanceStage(sent, "credit-summary");

  return (
    <div className="page">
      <h1>Your credit file summary</h1>
      <p>
        Consumer disclosure. Requesting your own summary is a soft inquiry and does not affect your
        score.
      </p>

      <fieldset>
        <legend>Consumer</legend>
        <dl className="form">
          <dt>Name</dt>
          <dd>{BORROWER.name}</dd>
          <dt>Current address</dt>
          <dd>
            {CURRENT_ADDRESS.streetAddress}, {CURRENT_ADDRESS.addressLocality},{" "}
            {CURRENT_ADDRESS.addressRegion} {CURRENT_ADDRESS.postalCode}
          </dd>
          <dt>Social Security number</dt>
          <dd>XXX-XX-{BORROWER.taxIdLast4}</dd>
        </dl>
      </fieldset>

      <fieldset>
        <legend>Summary</legend>
        <dl className="form">
          <dt>Credit score</dt>
          <dd className="figure">{CREDIT.consumerSummaryScore}</dd>
          <dt>Total monthly debt payments</dt>
          <dd className="figure">{dollars(CREDIT.totalMonthlyDebtUsd)}</dd>
        </dl>
        <p className="note">Figures: {FIGURE_TAG}.</p>
      </fieldset>

      <fieldset data-tour-request="" tabIndex={-1}>
        <legend>Send to your data vault</legend>
        <p>
          The signed summary contains the two figures above and nothing else. Quillon also signs a
          second statement about the score, so you can later prove it is above a lender's threshold
          without showing it. Accounts, payment history and inquiries stay in your file at Quillon.
        </p>
        <p>
          A lender does not accept this summary for underwriting. It orders its own report from
          Quillon.
        </p>
        <p>
          Sending lets Quillon add or replace both records in your data vault for seven days from
          this request. Quillon cannot read them back.
        </p>
        {delivery === "partial" && !busy ? (
          <p role="status">
            Only one of the two records was filed. Finish sending to complete the pair.
          </p>
        ) : null}
        <SharingAction
          onDecline={async () => {
            if (pods) await stopSharing(pods.world(await getDay()), permissionsFor("bureau-share"));
          }}
          codes={permissionsFor("bureau-share")}
          yes="Yes, send my credit summary"
          declineClassName="decline"
          type="button"
          data-tour="bureau-send"
          disabled={pods === null || busy || issued.state !== "ready" || delivery === "complete"}
          onClick={async () => {
            if (pods === null) return;
            setBusy(true);
            setError(undefined);
            try {
              await pods.runBeat(shareCreditSummary);
            } catch (caught) {
              setError(caught);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy
            ? "Sending…"
            : delivery === "complete"
              ? "Summary sent"
              : delivery === "partial"
                ? "Finish sending both records"
                : "Send summary to my data vault"}
        </SharingAction>
        {error === undefined ? null : <ErrorNote error={error} />}
      </fieldset>

      {sent.length === 0 ? null : (
        <section aria-labelledby="sent-heading">
          <h2 id="sent-heading">Sent</h2>
          <IssuedTable issuances={sent} />
          <ReadBack />
        </section>
      )}
      {issued.state === "failed" ? <ErrorNote error={issued.error} /> : null}
    </div>
  );
}
