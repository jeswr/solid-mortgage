// AUTHORED-BY Claude Opus 5.5

import { DAY, FIGURE_TAG, INSURANCE } from "@mortgage/content/mortgage/facts";
import { bindInsurance } from "@mortgage/content/mortgage/journey";
import { permissionsFor } from "@mortgage/content/mortgage/tour";
import { SharingAction } from "@mortgage/demo-kit/react";
import { useCallback } from "react";
import { Link } from "wouter";
import { useAction } from "../action.ts";
import { CatchUp, useCatchingUp } from "../catch-up.ts";
import { usePodLog } from "../log.ts";
import { worldOn } from "../pods.ts";
import { bindState, usd } from "../view.ts";
import { Shell } from "./Shell.tsx";

/** Wrenfield's own rate card for this home: the insurer's figures, not data from the pod. */
const TERMS = [
  { label: "Dwelling cover", value: usd(INSURANCE.dwellingCoverageUsd) },
  { label: "Deductible", value: usd(INSURANCE.deductibleUsd) },
  { label: "Lender named as mortgagee", value: INSURANCE.mortgageeClause },
];

export function Quote() {
  const log = usePodLog();
  const state = bindState(log);
  const bind = useCallback(async () => bindInsurance(await worldOn(DAY.insurance)), []);
  const [action, run] = useAction(bind);
  const catchingUp = useCatchingUp();
  const bound = state === "bound" || action.phase === "done";
  const label =
    action.phase === "running" ? "Binding…" : bound ? "Coverage bound" : "Bind coverage";
  return (
    <Shell stage={2} page="Your quote">
      <p className="eyebrow">Question 2 of 2</p>
      <h1>Your price for a year of coverage</h1>
      <p className="price">
        <span className="amount">{usd(INSURANCE.annualPremiumUsd)}</span>
        <span className="per">a year · {usd(INSURANCE.annualPremiumUsd / 12, true)} a month</span>
      </p>
      <p className="tag">{FIGURE_TAG}</p>
      <dl className="terms">
        {TERMS.map((term) => (
          <div key={term.label}>
            <dt>{term.label}</dt>
            <dd>{term.value}</dd>
          </div>
        ))}
      </dl>
      <section aria-label="Permission for Wrenfield" data-tour-request="" tabIndex={-1}>
        <p className="lede">
          Bind coverage lets Wrenfield read the property record and appraisal and send proof of
          insurance to your data vault. Juniper can read it there. Wrenfield’s access lasts while
          the policy is in effect. You can end access in Sharing.
        </p>
        <SharingAction
          codes={permissionsFor("insurance-bind")}
          yes="Yes, share and bind coverage"
          declineClassName="secondary"
          type="button"
          className="cta"
          data-tour="insurer-bind"
          disabled={state !== "ready" || catchingUp || action.phase === "running" || bound}
          onClick={run}
        >
          {label}
        </SharingAction>
      </section>
      <CatchUp
        needed={state === "waiting-for-appraisal" && !bound}
        step="insurance-bind"
        label="The quote uses your copy of the appraisal. It is not in your data vault yet, so binding has to wait."
      />
      {action.phase === "failed" ? (
        <p className="error" role="alert">
          Binding stopped: {action.message}
        </p>
      ) : null}
      {bound ? (
        <div className="success" role="status">
          <strong>You are covered.</strong> The evidence of insurance is in your data vault.{" "}
          <Link href="/evidence">See what was written</Link>
        </div>
      ) : null}
    </Shell>
  );
}
