// AUTHORED-BY Claude Opus 5.5
import { DAY, FIGURE_TAG, INSURANCE, LOAN } from "@mortgage/content/mortgage/facts";
import { bindInsurance } from "@mortgage/content/mortgage/journey";
import { useCallback } from "react";
import { Link } from "wouter";
import { useAction } from "../action.ts";
import { CatchUp, useCatchingUp } from "../catch-up.ts";
import { hasWritten, usePodLog } from "../log.ts";
import { resumeCheck, worldOn } from "../pods.ts";
import { bindState, usd } from "../view.ts";
import { Shell } from "./Shell.tsx";

/** Wrenfield's own rate card for this home: the insurer's figures, not data from the pod. */
const TERMS = [
  { label: "Dwelling cover", value: usd(INSURANCE.dwellingCoverageUsd) },
  { label: "Deductible", value: usd(INSURANCE.deductibleUsd) },
  { label: "Mortgagee at closing", value: INSURANCE.mortgageeClause },
];

export function Quote() {
  const log = usePodLog();
  const state = bindState(log);
  const bind = useCallback(async () => {
    if (state === "bound" && resumeCheck) return resumeCheck();
    await bindInsurance(await worldOn(DAY.insurance));
  }, [state]);
  const [action, run] = useAction(bind);
  const catchingUp = useCatchingUp();
  const bound = state === "bound" || action.phase === "done";
  const pending =
    bound && !hasWritten(log, "lender", `/loans/${LOAN.loanNumber}/pointers/evidence-of-insurance`);
  const label =
    action.phase === "running"
      ? "Binding…"
      : pending
        ? "Resume Juniper’s check"
        : bound
          ? "Coverage bound"
          : "Bind coverage";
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
      <p className="lede">
        Wrenfield uses the property record and appraisal to bind coverage from closing day. Juniper
        checks the signed evidence in your vault. You can skip sending a copy.
      </p>
      <button
        type="button"
        className="cta"
        data-tour="insurer-bind"
        disabled={(!pending && state !== "ready") || catchingUp || action.phase === "running"}
        onClick={run}
      >
        {label}
      </button>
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
          <strong>You are covered.</strong> The policy starts on closing day.{" "}
          {pending && "Juniper still needs to check the evidence. "}
          <Link href="/evidence">See what was written</Link>
        </div>
      ) : null}
    </Shell>
  );
}
