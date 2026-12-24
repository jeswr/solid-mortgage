// AUTHORED-BY Claude Opus 5.6
/**
 * Wrenfield's claims desk (steps 3 and 7), as a claims handler sees it: the claim's header, the
 * open decision, the task list and the claim's own log. The header, the tasks and the log come
 * from Wrenfield's claim record. Alex's pod is read when the handler checks the claim, and when an
 * estimate is waiting for a decision; both under the claim grant, so the pod decides.
 */
import "./motor-claim.css";
import { entryOf, type LogEntry, parseCaseLog } from "@mortgage/content/motor-claim/case-log";
import { groupLines, splitBill, splitDetail, usd } from "@mortgage/content/motor-claim/estimate";
import {
  CAR,
  DAY,
  ESTIMATE,
  FIRST_RESERVE_USD,
  HANDLER,
  MOTOR_POLICY,
} from "@mortgage/content/motor-claim/facts";
import type { DeskReview, EstimateReview } from "@mortgage/content/motor-claim/insurer";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { Fragment, type ReactNode, useEffect, useState } from "react";
import { Link } from "wouter";
import { org } from "../../org.ts";
import {
  ActionProblem,
  Checks,
  day,
  dayAndTime,
  insurerWorld,
  journey,
  loadCase,
  ME,
  Photos,
  Result,
  useAction,
  usePodState,
} from "./shared.tsx";

/** The desk's tasks in order, each done once its line is in the claim's log. */
const TASKS: readonly { readonly code: string; readonly task: string }[] = [
  { code: "reported", task: "Take the first report" },
  { code: "checked", task: "Check licence and policy" },
  { code: "covered", task: "Confirm coverage" },
  { code: "assessed", task: "Assess the damage" },
  { code: "referred", task: "Refer to a repairer" },
  { code: "approved", task: "Approve the estimate" },
  { code: "paid", task: "Check the invoice and pay" },
  { code: "recovery", task: "Open recovery from the other insurer" },
];

/** The claim's status. `estimateIn`: the desk has just read an estimate that waits for a decision. */
function statusOf(log: readonly LogEntry[], estimateIn: boolean): string {
  if (entryOf(log, "paid")) return "Repair paid, recovery open";
  if (entryOf(log, "approved")) return "In repair";
  if (entryOf(log, "assessed")) return estimateIn ? "Estimate to approve" : "Waiting for estimate";
  return "New";
}

function Header({
  claimNumber,
  estimateIn,
  log,
}: {
  claimNumber: string;
  estimateIn: boolean;
  log: readonly LogEntry[];
}) {
  const approved = entryOf(log, "reserve-set");
  const reserve =
    approved !== undefined
      ? (/ to (\$[\d,.]+\d)/.exec(approved.text)?.[1] ?? "")
      : entryOf(log, "reserve") !== undefined
        ? usd(FIRST_RESERVE_USD)
        : "Not set";
  const loss = /^Loss on (\w+ \d+, \d+)(?:, (.+))?\.$/.exec(entryOf(log, "loss")?.text ?? "");
  const fields: [string, string][] = [
    ["Insured", "Alex Rivera"],
    ["Date of loss", loss?.[1] ?? ""],
    ["Place", loss?.[2] ?? "Not given"],
    ["Car", `${CAR.color} ${CAR.name}`],
    ["Policy", MOTOR_POLICY.policyNumber],
    ["Coverage", entryOf(log, "covered") ? "Collision, confirmed" : "Collision, to confirm"],
    ["Deductible", usd(MOTOR_POLICY.deductibleUsd)],
    ["Damage reserve", reserve],
  ];
  return (
    <header className="mc-claim" data-testid="mc-case">
      <div className="mc-claim-top">
        <h1>
          <span className="mc-kind">Car claim</span> {claimNumber}
        </h1>
        <span className="mc-status">{statusOf(log, estimateIn)}</span>
      </div>
      <dl>
        {fields.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

function Tasks({ log }: { log: readonly LogEntry[] }) {
  const next = TASKS.find((task) => entryOf(log, task.code) === undefined);
  return (
    <section className="mc-panel" aria-labelledby="mc-tasks">
      <h2 id="mc-tasks">Tasks</h2>
      <ol className="mc-tasks" data-testid="mc-tasks">
        {TASKS.map((task) => {
          const done = entryOf(log, task.code);
          return (
            <li key={task.code} className={done ? "done" : task === next ? "next" : undefined}>
              <span aria-hidden="true" className="mc-mark">
                {done ? "✓" : ""}
              </span>
              <span>
                {task.task}
                <small>{done ? dayAndTime(done.at) : task === next ? "Next" : "To do"}</small>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Log({ log }: { log: readonly LogEntry[] }) {
  return (
    <section className="mc-panel" aria-labelledby="mc-log">
      <h2 id="mc-log">Claim log</h2>
      <ol className="mc-log">
        {[...log].reverse().map((entry) => (
          <li key={entry.code}>
            <time dateTime={entry.at.toISOString()}>{dayAndTime(entry.at)}</time>
            {entry.text}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Review({ review }: { review: DeskReview }) {
  const { driver, policy } = review.facts;
  const source = ["Signed by State Online Services", "Signed by Wrenfield Mutual"];
  const read = [
    `${driver.name}, ${driver.address}${driver.validUntil === undefined ? "" : `. Valid to ${day(driver.validUntil)}`}`,
    `${policy.number}, ${policy.car}. ${policy.coverages.join(", ")}. In force ${day(policy.start)} to ${day(policy.end)}`,
  ];
  return (
    <>
      <Result title="Covered. Damage report written into Alex's claim file.">
        Referred to Anvil Collision Repair, a shop in our repair network. Anvil has asked Alex to
        share the damage report and the photos.
      </Result>
      <h3>What we checked</h3>
      <ul className="mc-records" aria-label="Licence and policy" data-testid="mc-checks">
        {review.checks.map((check, index) => (
          <li key={check.url}>
            <strong>{check.label}</strong>
            <span className="mc-ok">
              {check.verified ? "✓ Genuine and not cancelled" : "Failed"}
            </span>
            <p>{read[index]}</p>
            <p className="muted">{source[index]}. We keep a record of this check, not a copy.</p>
          </li>
        ))}
      </ul>
      <Checks checks={review.cover} label="Coverage" />
      <h3>What Alex reported</h3>
      <blockquote>{review.incident.description}</blockquote>
      <Photos photos={review.photos} />
      {review.otherParty !== undefined ? (
        <>
          <h3>Who should pay in the end</h3>
          <p>
            {review.otherParty.name} backed a {review.otherParty.vehicle.name} (
            {review.otherParty.vehicle.plate}) into a parked, empty car, so appears to be at fault.
            Insured by {review.otherParty.insurerName}, policy {review.otherParty.policyNumber}. We
            repair Alex's car now under collision coverage and seek the money back from{" "}
            {review.otherParty.insurerName} afterwards.
          </p>
        </>
      ) : null}
    </>
  );
}

function EstimateView({ review, children }: { review: EstimateReview; children: ReactNode }) {
  const { estimate } = review;
  const bill = splitBill(estimate);
  return (
    <div className="mc-estimate" data-testid="mc-estimate">
      <table>
        <caption>
          Estimate {estimate.estimateNumber} from Anvil, {day(estimate.created)}
        </caption>
        {groupLines(estimate.lineItems).map((group) => (
          <tbody key={group.group}>
            <tr className="mc-group">
              <th scope="colgroup">{group.group}</th>
              <td>{usd(group.subtotalUsd)}</td>
            </tr>
            {group.lines.map((line) => {
              const { detail, text } = splitDetail(line.name);
              return (
                <tr key={line.name}>
                  <th scope="row">
                    {text}
                    {detail === undefined ? null : <small>{detail}</small>}
                  </th>
                  <td>{usd(line.amountUsd)}</td>
                </tr>
              );
            })}
          </tbody>
        ))}
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{usd(estimate.totalUsd)}</td>
          </tr>
        </tfoot>
      </table>
      <div>
        <p data-testid="mc-parts">{ESTIMATE.partsNote}</p>
        <h3>Desk checks</h3>
        <Checks checks={review.checks} label="Checks on the estimate" />
        <h3>Who pays Anvil</h3>
        <dl className="mc-split">
          <div>
            <dt>Wrenfield pays</dt>
            <dd>{usd(bill.insurerUsd)}</dd>
          </div>
          <div>
            <dt>Alex pays (deductible)</dt>
            <dd>{usd(bill.customerUsd)}</dd>
          </div>
        </dl>
        {children}
        <p className="muted">
          We then ask the other driver's insurer for the full {usd(bill.totalUsd)}, including Alex's
          deductible. Amounts are illustrative.
        </p>
      </div>
    </div>
  );
}

/** Steps 3 and 7: the claims desk. */
export function MotorClaimsDesk() {
  const { outcome, reload } = usePodState(loadCase, [ME]);
  const check = useAction();
  const approve = useAction();
  const [review, setReview] = useState<DeskReview | undefined>();
  const [estimate, setEstimate] = useState<EstimateReview | "none" | undefined>();
  const claim = outcome.state === "ok" ? outcome.value : undefined;
  const log = parseCaseLog(claim?.description);
  const assessed = entryOf(log, "assessed") !== undefined;
  const approved = claim?.acceptedEstimateIri !== undefined;
  const busy = check.outcome.state === "running" || approve.outcome.state === "running";
  useEffect(() => applyDocumentMeta(org, "Claims desk"), []);

  // An estimate waiting for a decision is opened when the handler opens an assessed claim. Not
  // straight after the assessment, when Anvil cannot have written one yet.
  const look = assessed && review === undefined && estimate === undefined && !busy;
  useEffect(() => {
    if (!look) return;
    void (async () => {
      const found = await (await journey()).lookAtEstimate(await insurerWorld(), approved);
      setEstimate(found ?? "none");
    })().catch(() => setEstimate("none"));
  }, [look, approved]);

  const assessment = (
    <section className="mc-panel" aria-labelledby="mc-check">
      <h2 id="mc-check">Check and assess</h2>
      {review !== undefined ? (
        <Review review={review} />
      ) : assessed ? (
        <ul className="mc-done">
          {["checked", "covered", "assessed"].map((code) => {
            const line = entryOf(log, code);
            return line === undefined ? null : (
              <li key={code}>
                {line.text} <small>{dayAndTime(line.at)}</small>
              </li>
            );
          })}
        </ul>
      ) : (
        <>
          <p>This will:</p>
          <ol className="mc-will">
            <li>Check that Alex's driver's licence and policy are genuine and current</li>
            <li>Read Alex's report, photos and the other driver's details</li>
            <li>Confirm coverage and set a reserve</li>
            <li>Write the damage report and refer the car to a repairer</li>
          </ol>
          <button
            type="button"
            className="cta"
            data-tour="insurer-mc-check"
            disabled={busy || claim === undefined}
            onClick={() =>
              void check.run(async () => {
                setReview(await (await journey()).checkClaim(await insurerWorld(DAY.desk)));
                reload();
              })
            }
          >
            {check.outcome.state === "running" ? "Checking…" : "Check and assess"}
          </button>
        </>
      )}
      <ActionProblem outcome={check.outcome} what="Our access to this claim has ended." />
    </section>
  );

  const approval = (
    <>
      {approve.outcome.state === "ok" ? (
        <Result title="Estimate approved. Anvil has been told.">
          {entryOf(log, "reserve-set")?.text}
        </Result>
      ) : null}
      {approved ? null : (
        <button
          type="button"
          className="cta"
          data-tour="insurer-mc-approve-estimate"
          disabled={busy || estimate === undefined || estimate === "none"}
          onClick={() =>
            void approve.run(async () => {
              setEstimate(
                await (await journey()).approveEstimate(await insurerWorld(DAY.estimate)),
              );
              reload();
            })
          }
        >
          {approve.outcome.state === "running" ? "Approving…" : "Approve estimate"}
        </button>
      )}
      <ActionProblem outcome={approve.outcome} what="Our access to this claim has ended." />
    </>
  );
  const decision = (
    <section className="mc-panel" aria-labelledby="mc-approve">
      <h2 id="mc-approve">{approved ? "Repair estimate, approved" : "Repair estimate"}</h2>
      {estimate !== undefined && estimate !== "none" ? (
        <EstimateView review={estimate}>{approval}</EstimateView>
      ) : (
        <>
          <p className="muted">
            {assessed
              ? "Waiting for Anvil. It writes its estimate straight into Alex's claim file, and we read it there."
              : "Opens once the damage is assessed."}
          </p>
          {approval}
        </>
      )}
    </section>
  );
  // An estimate to decide comes first; otherwise the check, in the order the work happens.
  const panels: [string, ReactNode][] = [
    ["assessment", assessment],
    ["decision", decision],
  ];
  if (assessed && review === undefined) panels.reverse();

  return (
    <div className="mc-desk">
      <div className="mc-deskbar">
        <Link href="/claims" className="mc-deskname">
          Wrenfield <span>Claims desk</span>
        </Link>
        <p>
          {HANDLER.name}, {HANDLER.role}
        </p>
      </div>
      <main>
        {claim !== undefined ? (
          <Header
            claimNumber={claim.claimNumber}
            estimateIn={estimate !== undefined && estimate !== "none"}
            log={log}
          />
        ) : null}
        {claim === undefined ? <h1>Claims desk</h1> : null}
        {outcome.state === "loading" ? <p role="status">Opening the claim…</p> : null}
        {outcome.state === "error" ? (
          <p role="alert" className="error">
            {outcome.message}
          </p>
        ) : null}
        {outcome.state === "ok" && claim === undefined ? (
          <p>
            No claim yet. It opens when Alex reports it on{" "}
            <Link href="/claims">the claims page</Link>.
          </p>
        ) : null}
        <div className="mc-grid">
          <div>
            {panels.map(([key, panel]) => (
              <Fragment key={key}>{panel}</Fragment>
            ))}
          </div>
          <div>
            <Tasks log={log} />
            {log.length > 0 ? <Log log={log} /> : null}
            <section className="mc-panel mc-keep" aria-labelledby="mc-keep">
              <h2 id="mc-keep">What this claim file holds</h2>
              <p>
                {entryOf(log, "paid")
                  ? "Our own copies of the report, photos, damage report, estimate and invoice, so we can show how we handled the claim. No copy of the licence."
                  : "Our log and our checks. The documents stay in Alex's vault. We file copies of the ones we rely on when we approve and pay."}
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
