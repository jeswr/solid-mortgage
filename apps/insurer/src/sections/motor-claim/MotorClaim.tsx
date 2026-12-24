// AUTHORED-BY Claude Opus 5.6
/**
 * Wrenfield Mutual's claims page (motor-claim demo, step 2): where Alex reports the claim and
 * agrees to what Wrenfield may read for it. The claims desk behind it is `Desk.tsx`. A page load
 * reads only Wrenfield's own records; Alex's pod is read when a button is pressed, as Wrenfield,
 * so the pod decides every read.
 */
import "./motor-claim.css";
import { usd } from "@mortgage/content/motor-claim/estimate";
import { CAR, DAY, HANDLER, MOTOR_POLICY } from "@mortgage/content/motor-claim/facts";
import { MOTOR_GRANTS } from "@mortgage/content/motor-claim/grants";
import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { Shell } from "../../screens/Shell.tsx";
import {
  ActionProblem,
  insurerWorld,
  journey,
  loadCase,
  ME,
  useAction,
  usePodState,
} from "./shared.tsx";

export { MotorClaimsDesk } from "./Desk.tsx";

/** What the claim permission covers, one line per record, with the reason. */
const ASKS = [
  ["Your driver's licence", "To confirm who is claiming"],
  ["Your auto policy", "The one we issued you, to confirm the car was covered that day"],
  ["This claim file", "Your report and photos. We add our damage report and letter"],
] as const;

/** Step 2: report a claim. */
export function MotorClaims() {
  const { outcome, reload } = usePodState(loadCase, [ME]);
  const report = useAction();
  const claim = outcome.state === "ok" ? outcome.value : undefined;
  const opened = useRef<HTMLElement>(null);
  const justOpened = claim !== undefined && report.outcome.state === "ok";
  // The button was further down the page: bring its result into view.
  useEffect(() => {
    if (justOpened) opened.current?.scrollIntoView?.({ block: "center" });
  }, [justOpened]);
  return (
    <Shell stage={undefined} page="Report a car claim">
      <p className="eyebrow">Car claims</p>
      <h1>{claim === undefined ? "Report a claim" : "Your claim is open"}</h1>
      {claim !== undefined ? (
        <section
          ref={opened}
          className="card mc-opened"
          data-testid="mc-case"
          aria-labelledby="mc-reported"
        >
          <h2 id="mc-reported">Claim {claim.claimNumber}</h2>
          <p>
            {HANDLER.name}, {HANDLER.role}, has your claim. We read your report where you wrote it,
            so there is no form to fill in again.
          </p>
          <ol className="mc-next">
            <li>We check your licence and your coverage, and assess the damage.</li>
            <li>A repairer sends us an estimate. You decide what it may see.</li>
            <li>
              You pay the {usd(MOTOR_POLICY.deductibleUsd)} deductible. We pay the rest of an
              approved repair.
            </li>
          </ol>
          <p className="muted">
            You can end our access to the claim file and your licence at any time in Cairn. Until we
            have paid, that stops the claim. <Link href="/claims/desk">See the claims desk</Link>
          </p>
        </section>
      ) : (
        <>
          <dl className="mc-cover" aria-label="Your coverage">
            <div>
              <dt>Car</dt>
              <dd>
                {CAR.color} {CAR.name}
              </dd>
            </div>
            <div>
              <dt>Policy</dt>
              <dd>{MOTOR_POLICY.policyNumber}</dd>
            </div>
            <div>
              <dt>Coverage you are using</dt>
              <dd>Collision, {usd(MOTOR_POLICY.deductibleUsd)} deductible</dd>
            </div>
          </dl>
          <h2>What we need to read</h2>
          <ul className="asks" aria-label="What we ask to read">
            {ASKS.map(([what, why]) => (
              <li key={what}>
                <span>
                  {what} <span className="mc-why">{why}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="muted">
            Shared {MOTOR_GRANTS.C1.endLabel.toLowerCase()}, or you end it sooner. As we read them,
            we file copies of the claim documents we rely on. Reporting the claim agrees to this.
          </p>
        </>
      )}
      {outcome.state === "loading" ? <p role="status">Opening your account…</p> : null}
      {outcome.state === "error" ? (
        <p role="alert" className="error">
          {outcome.message}
        </p>
      ) : null}
      {claim === undefined ? (
        <button
          type="button"
          className="cta"
          data-tour="insurer-mc-report"
          disabled={report.outcome.state === "running" || outcome.state === "loading"}
          onClick={() =>
            void report.run(async () => {
              await (await journey()).reportClaim(await insurerWorld(DAY.incident));
              reload();
            })
          }
        >
          {report.outcome.state === "running" ? "Reporting…" : "Report claim"}
        </button>
      ) : null}
      <ActionProblem outcome={report.outcome} what="We could not open the claim file." />
    </Shell>
  );
}
