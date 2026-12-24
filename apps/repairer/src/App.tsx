// AUTHORED-BY Claude Opus 5.6
/**
 * Anvil Collision Repair: the workshop tablet. A job board and one job card, with large buttons
 * for gloved hands. Everything the card shows from Alex's pod is read as Anvil, so the pod decides
 * it under grant C2; the card never reads Alex's pod on its own, only when a button is pressed.
 * The progress, the workshop log, and the estimate and invoice after a reload come from Anvil's
 * own job record.
 */

import { entryOf, type LogEntry, parseCaseLog } from "@mortgage/content/motor-claim/case-log";
import { groupLines, splitBill, splitDetail, usd } from "@mortgage/content/motor-claim/estimate";
import {
  CAR,
  CLAIM_FOLDER,
  CLAIM_NUMBER,
  DAY,
  ESTIMATE,
  type Operation,
  PHOTOS,
  REPAIR_ORDER,
} from "@mortgage/content/motor-claim/facts";
import type { JobView } from "@mortgage/content/motor-claim/repairer";
import type { ClaimCase, RepairEstimate, RepairInvoice } from "@mortgage/data-model";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect, useState } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch } from "wouter";
import { org } from "./org.ts";
import { journey, type Outcome, repairerWorld, useAction, usePodState } from "./runtime.ts";

/** The router base: Vite's `base` without its trailing slash ("/repairer"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const JOB_PATH = `/jobs/${CLAIM_FOLDER}`;

function Bar() {
  return (
    <header className="bar">
      <div className="bar-inner">
        <p className="bar-name">
          <span className="bar-mark" aria-hidden="true" />
          {org.organisation}
        </p>
        <p className="bar-who">
          Bay 2 · {org.persona?.name}, {org.persona?.role}
        </p>
      </div>
      <nav aria-label="Workshop" className="bar-nav">
        <Link href="/">Job board</Link>
        <Link href={JOB_PATH}>Job {REPAIR_ORDER}</Link>
      </nav>
    </header>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  return (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  );
}

const dayAndTime = (date: Date) =>
  date.toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    timeZone: "UTC",
  });

interface OwnRecords {
  readonly job?: ClaimCase;
  readonly estimate?: RepairEstimate;
  readonly invoice?: RepairInvoice;
}

/** Anvil's own record of the job, with its own copies of what it wrote, from Anvil's own pod. */
async function loadJob(): Promise<OwnRecords> {
  const world = await repairerWorld();
  const { readJob, readOwnPapers } = await journey();
  const job = await readJob(world);
  return job === undefined ? {} : { job, ...(await readOwnPapers(world)) };
}

function statusOf(job: ClaimCase | undefined): string {
  if (job === undefined) return "Waiting for access";
  if (job.completed) return "Complete";
  if (job.acceptedEstimateIri !== undefined) return "Estimate approved";
  if (entryOf(parseCaseLog(job.description), "estimated")) return "Estimate sent";
  return "Open";
}

function Status({ job }: { job: ClaimCase | undefined }) {
  const label = statusOf(job);
  return (
    <span className={`pill pill-${label.split(" ")[0]?.toLowerCase()}`} data-testid="job-status">
      {label}
    </span>
  );
}

function Home() {
  const { outcome } = usePodState(loadJob, ["repairer"]);
  const job = outcome.state === "ok" ? outcome.value.job : undefined;
  return (
    <Page title="Job board">
      {outcome.state === "loading" ? <p role="status">Connecting to the data vaults…</p> : null}
      {outcome.state === "error" ? (
        <p role="alert" className="alert">
          {outcome.message}
        </p>
      ) : null}
      <ul className="board">
        <li className="ticket">
          <p className="ticket-no">{REPAIR_ORDER}</p>
          <p className="ticket-car">
            {CAR.color} {CAR.name}
          </p>
          <p className="ticket-from">Referred by Wrenfield Mutual, claim {CLAIM_NUMBER}</p>
          <Status job={job} />
          <Link href={JOB_PATH} className="big">
            Open job card
          </Link>
        </li>
      </ul>
      <p className="muted">
        Jobs come from insurers' referrals. A job card opens what the customer shared for the job,
        until the job is complete. <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

/** The pod refused a read. Said in words; the status is in the Lens. */
function Refusal({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="refused" data-testid="job-refused">
      <p className="refused-stamp">Refused</p>
      <p>{children}</p>
    </div>
  );
}

function Problem({ outcome }: { outcome: Outcome<true> | { state: string } }) {
  if (outcome.state === "refused") {
    return <Refusal>Alex's data vault did not let Anvil open this record.</Refusal>;
  }
  if (outcome.state === "error" && "message" in outcome) {
    return (
      <p role="alert" className="alert">
        {outcome.message}
      </p>
    );
  }
  return null;
}

const photoSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

function captionOf(url: string): string {
  return PHOTOS.find((photo) => url.endsWith(photo.file))?.caption ?? "Photo";
}

function PhotoGrid({ photos }: { photos: readonly { url: string; svg: string }[] }) {
  return (
    <ul className="photos" aria-label="Photos from Alex's data vault">
      {photos.map((photo) => (
        <li key={photo.url}>
          <img src={photoSrc(photo.svg)} alt={captionOf(photo.url)} />
          <p>{captionOf(photo.url)}</p>
        </li>
      ))}
    </ul>
  );
}

const hours = (value: number | undefined) => (value === undefined ? "" : value.toFixed(1));

/** The work sheet behind the estimate: one row per operation, as a body shop writes it. */
function WorkSheet() {
  return (
    <div className="scroll">
      <table className="lines sheet" data-testid="job-operations">
        <caption>Work to do</caption>
        <thead>
          <tr>
            <th scope="col">Operation</th>
            <th scope="col">Part</th>
            <th scope="col">Body h</th>
            <th scope="col">Paint h</th>
            <th scope="col">Mech h</th>
          </tr>
        </thead>
        <tbody>
          {(ESTIMATE.operations as readonly Operation[]).map((row) => (
            <tr key={row.item}>
              <th scope="row">
                <strong>{row.op}</strong> {row.item}
              </th>
              <td>{row.partUsd === undefined ? "" : usd(row.partUsd)}</td>
              <td>{hours(row.bodyHours)}</td>
              <td>{hours(row.refinishHours)}</td>
              <td>{hours(row.mechanicalHours)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bill({
  bill,
  caption,
  testId,
}: {
  bill: Pick<RepairEstimate, "lineItems" | "totalUsd">;
  caption: string;
  testId: string;
}) {
  return (
    <table className="lines" data-testid={testId}>
      <caption>{caption}</caption>
      {groupLines(bill.lineItems).map((group) => (
        <tbody key={group.group}>
          {group.lines.map((line, index) => (
            <tr key={line.name}>
              <th scope="row">
                {index === 0 ? <span className="kind">{group.group}</span> : null}
                {splitDetail(line.name).text}
              </th>
              <td>{usd(line.amountUsd)}</td>
            </tr>
          ))}
        </tbody>
      ))}
      <tfoot>
        <tr>
          <th scope="row">Total (illustrative)</th>
          <td>{usd(bill.totalUsd)}</td>
        </tr>
      </tfoot>
    </table>
  );
}

const STAGES: readonly { readonly code: string; readonly label: string }[] = [
  { code: "opened", label: "Job opened" },
  { code: "estimated", label: "Estimate sent" },
  { code: "approved", label: "Approved" },
  { code: "checked", label: "Repaired" },
  { code: "invoiced", label: "Invoiced" },
];

function Progress({ log }: { log: readonly LogEntry[] }) {
  return (
    <ol className="stages" aria-label="Job progress">
      {STAGES.map((stage) => {
        const done = entryOf(log, stage.code);
        return (
          <li key={stage.code} className={done ? "done" : undefined}>
            <span>{stage.label}</span>
            <small>{done ? dayAndTime(done.at) : "To do"}</small>
          </li>
        );
      })}
    </ol>
  );
}

function WorkshopLog({ log }: { log: readonly LogEntry[] }) {
  return (
    <div>
      <h3>Workshop log</h3>
      <ol className="log" data-testid="job-log">
        {log.map((entry) => (
          <li key={entry.code}>
            <time dateTime={entry.at.toISOString()}>{dayAndTime(entry.at)}</time>
            <span>{entry.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function JobCard() {
  const { outcome, reload } = usePodState(loadJob, ["repairer"]);
  const own = outcome.state === "ok" ? outcome.value : {};
  const { job } = own;
  const log = parseCaseLog(job?.description);
  const estimateAction = useAction();
  const completeAction = useAction();
  const photosAction = useAction();
  const [opened, setOpened] = useState<JobView | undefined>();
  const [again, setAgain] = useState<{ status: number; url: string; svg?: string } | undefined>();
  const busy = [estimateAction, completeAction, photosAction].some(
    (action) => action.outcome.state === "running",
  );
  const sent = entryOf(log, "estimated") !== undefined;
  const approved = job?.acceptedEstimateIri !== undefined;
  const completed = job?.completed === true;
  const bill = own.invoice ?? own.estimate;
  const split = bill === undefined ? undefined : splitBill(bill);

  const estimatePanel = (
    <section className="panel" aria-labelledby="job-damage" key="estimate">
      <h2 id="job-damage">
        {sent ? `Estimate ${ESTIMATE.estimateNumber}` : "Damage and estimate"}
      </h2>
      {estimateAction.outcome.state === "ok" ? (
        <p role="status" className="ok">
          Estimate sent. It is in Alex's claim file, where Wrenfield reads it. We kept our own copy.
        </p>
      ) : null}
      {opened !== undefined ? (
        <>
          <ul className="damage" data-testid="job-damage-items">
            {opened.damageReport.damage.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <PhotoGrid photos={opened.photos} />
        </>
      ) : sent ? null : job === undefined ? (
        <p className="muted">Opens once Alex shares the damage report and photos.</p>
      ) : (
        <p>
          Alex has shared Wrenfield's damage report and two photos. Writing the estimate opens them
          and prices the work.
        </p>
      )}
      {own.estimate !== undefined ? (
        <>
          <WorkSheet />
          <Bill bill={own.estimate} caption="What it costs" testId="job-estimate" />
          <p data-testid="job-parts">{ESTIMATE.partsNote}</p>
          {approved ? null : (
            <p className="muted">
              Covers the damage we can see. If we find more with the bumper off, we send Wrenfield a
              supplement before going on.
            </p>
          )}
        </>
      ) : null}
      {sent ? null : (
        <button
          type="button"
          className="big primary"
          data-tour="repairer-write-estimate"
          disabled={busy || job === undefined}
          onClick={() =>
            void estimateAction.run(async () => {
              const world = await repairerWorld(DAY.estimate);
              setOpened(await (await journey()).sendEstimate(world));
              reload();
            })
          }
        >
          {estimateAction.outcome.state === "running" ? "Writing…" : "Write estimate"}
        </button>
      )}
      <Problem outcome={estimateAction.outcome} />
    </section>
  );

  const finishPanel = (
    <section className="panel" aria-labelledby="job-complete" key="finish">
      <h2 id="job-complete">
        {completed ? `Invoice ${ESTIMATE.invoiceNumber}` : "Finish and invoice"}
      </h2>
      {completed && own.invoice !== undefined && split !== undefined ? (
        <>
          <p className="ok" role="status" data-testid="job-invoice">
            {entryOf(log, "unpaid") !== undefined && entryOf(log, "paid") === undefined
              ? "Invoice filed in Alex's claim file. Wrenfield could not open it, because Alex has ended its access, so it has not approved payment yet."
              : "Invoice filed in Alex's claim file. Wrenfield matched it to the estimate and approved its share."}
          </p>
          <div className="two">
            <div>
              <dl className="due">
                <div>
                  <dt>Invoice total</dt>
                  <dd>{usd(split.totalUsd)}</dd>
                </div>
                <div>
                  <dt>Wrenfield pays</dt>
                  <dd>{usd(split.insurerUsd)}</dd>
                </div>
                <div>
                  <dt>Alex pays at pick-up (deductible)</dt>
                  <dd>{usd(split.customerUsd)}</dd>
                </div>
              </dl>
              <p>Same total as the approved estimate. No supplement was needed.</p>
            </div>
            <WorkshopLog log={log} />
          </div>
        </>
      ) : approved && split !== undefined ? (
        <p>
          Wrenfield approved {usd(split.totalUsd)}. It pays {usd(split.insurerUsd)}, and Alex pays
          the {usd(split.customerUsd)} deductible at pick-up. Completing the job files the invoice
          and ends our access to Alex's records.
        </p>
      ) : (
        <p className="muted">Opens once Wrenfield approves the estimate.</p>
      )}
      {completed ? null : (
        <button
          type="button"
          className="big primary"
          data-tour="repairer-complete-job"
          disabled={busy || !approved}
          onClick={() =>
            void completeAction.run(async () => {
              const world = await repairerWorld(DAY.complete);
              await (await journey()).completeJob(world);
              reload();
            })
          }
        >
          {completeAction.outcome.state === "running" ? "Filing the invoice…" : "Complete job"}
        </button>
      )}
      <Problem outcome={completeAction.outcome} />
    </section>
  );

  const photosPanel = (
    <section className="panel" aria-labelledby="job-photos" key="photos">
      <h2 id="job-photos">Customer's photos</h2>
      <p>
        {again !== undefined && again.svg === undefined
          ? "We opened these to price the job. Now that it is complete:"
          : "Kept in Alex's data vault, not on our system."}
      </p>
      {again === undefined ? (
        <button
          type="button"
          className="big"
          data-tour="repairer-open-photos"
          disabled={busy || job === undefined}
          onClick={() =>
            void photosAction.run(async () => {
              const world = await repairerWorld(completed ? DAY.complete : DAY.estimate);
              setAgain(await (await journey()).openPhotosAgain(world));
            })
          }
        >
          {photosAction.outcome.state === "running" ? "Opening…" : "Open photos"}
        </button>
      ) : again.svg !== undefined ? (
        <PhotoGrid photos={[{ svg: again.svg, url: again.url }]} />
      ) : (
        <>
          <Refusal>
            <strong>Alex's data vault did not open the photos.</strong> Anvil could read them for
            this job, and the job is complete.
          </Refusal>
          <p className="kept">
            <strong>What we keep:</strong> our job record, estimate {ESTIMATE.estimateNumber} and
            invoice {ESTIMATE.invoiceNumber}. To see the photos again, we would have to ask Alex.
          </p>
        </>
      )}
      <Problem outcome={photosAction.outcome} />
    </section>
  );

  // What there is to do comes first. The order is by the job's own record, so it changes only
  // when a step is finished, never while the visitor is reading the step's result.
  const panels =
    completed && completeAction.outcome.state !== "ok"
      ? [photosPanel, finishPanel, estimatePanel]
      : approved
        ? [finishPanel, photosPanel, estimatePanel]
        : [estimatePanel, finishPanel, photosPanel];

  return (
    <Page title={`Job ${REPAIR_ORDER}`}>
      <div className="job-head">
        <p className="job-car">
          {CAR.color} {CAR.name}
          {opened?.damageReport.vehicle.vin === undefined ? null : (
            <>
              , VIN <span className="mono">{opened.damageReport.vehicle.vin}</span>
            </>
          )}
          <br />
          <span className="job-from">
            Alex Rivera. Insurer: Wrenfield Mutual, claim {CLAIM_NUMBER}
          </span>
        </p>
        <Status job={job} />
      </div>
      {outcome.state === "loading" ? <p role="status">Opening the job…</p> : null}
      {outcome.state === "error" ? (
        <p role="alert" className="alert">
          {outcome.message}
        </p>
      ) : null}
      <Progress log={log} />
      <p className="grant" data-testid="job-grant">
        {completed ? (
          <>
            <strong>Our access to Alex's records has ended.</strong> It was for this job, and the
            job is complete.
          </>
        ) : job === undefined ? (
          <>
            <strong>Waiting for Alex.</strong> This job opens when Alex shares the damage report and
            the photos with us.
          </>
        ) : (
          <>
            <strong>Shared by Alex until the job is complete:</strong> the damage report and the
            photos. We can add our estimate and invoice. Nothing else is open to us.
          </>
        )}
      </p>
      {panels}
      {log.length > 0 && !completed ? (
        <section className="panel">
          <WorkshopLog log={log} />
        </section>
      ) : null}
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Link href="/" className="big">
        Back to the job board
      </Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <Bar />
        <Switch>
          <Route path="/" component={Home} />
          <Route path={JOB_PATH} component={JobCard} />
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
