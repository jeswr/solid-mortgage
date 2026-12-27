// AUTHORED-BY Claude Opus 5.5

import { DAY, FIGURE_TAG, INSURANCE, LOAN } from "@mortgage/content/mortgage/facts";
import { stopSharing } from "@mortgage/content/mortgage/grants";
import { bindInsurance } from "@mortgage/content/mortgage/journey";
import { permissionsFor } from "@mortgage/content/mortgage/tour";
import { SharingAction } from "@mortgage/demo-kit/react";
import { getDay } from "@mortgage/pod-runtime";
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
      <section aria-label="Permission for Wrenfield" data-tour-request="" tabIndex={-1}>
        <p className="lede">
          Bind coverage lets Wrenfield read the property record and appraisal. It can add or replace
          documents in your insurance folder while the policy is in effect. Juniper checks proof of
          insurance there. Coverage starts at closing. You can end access in Sharing.
        </p>
        <SharingAction
          onDecline={async () =>
            stopSharing(await worldOn(await getDay()), permissionsFor("insurance-bind"))
          }
          codes={pending ? [] : permissionsFor("insurance-bind")}
          yes="Yes, share and bind coverage"
          declineClassName="secondary"
          type="button"
          className="cta"
          data-tour="insurer-bind"
          disabled={(!pending && state !== "ready") || catchingUp || action.phase === "running"}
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
          <strong>You are covered.</strong> The policy starts on closing day.{" "}
          {pending && "Juniper still needs to check the evidence. "}
          <Link href="/evidence">See what was written</Link>
        </div>
      ) : null}
    </Shell>
  );
}
