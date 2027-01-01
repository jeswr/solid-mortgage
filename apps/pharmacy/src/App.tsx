// AUTHORED-BY Claude Opus 5.5
// AUTHORED-BY Codex GPT-6
/**
 * Corner Dispensary's dispensing workstation: the queue on the left, the patient and the label
 * preview on the right. Rosa's medicines and allergies are read from her pod under grant M2 and
 * checked before supply (`checks.ts`); the pharmacy's own records live in its own pod. Everything is fictional and none of it is
 * clinical guidance.
 */
import { type CheckResult, dispensingChecks } from "@mortgage/content/medication-handover/checks";
import {
  ageOn,
  dateLabel,
  nameOnly,
  PATIENT,
  timeLabel,
} from "@mortgage/content/medication-handover/clinical";
import {
  CLINICIANS,
  DAY,
  isMedicineKey,
  NOT_CLINICAL,
  PRESCRIBER_CALL,
  SUPPLY,
  TOLD_ROSA,
} from "@mortgage/content/medication-handover/facts";
import type { MedicationDispense } from "@mortgage/content/medication-handover/fhir";
import type { QueueLine, QueueView } from "@mortgage/content/medication-handover/journey";
import { PHARMACY_SEES } from "@mortgage/content/medication-handover/labels";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch } from "wouter";
import { org } from "./org.ts";
import { appWorld, journey, useAction, useDateOf, usePodState } from "./runtime.ts";

/** The router base: Vite's `base` without its trailing slash ("/pharmacy"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function Bar() {
  return (
    <header className="bar">
      <p className="bar-name">
        <span className="bar-mark" aria-hidden="true">
          +
        </span>
        {org.organisation}
      </p>
      <nav aria-label="Dispensary" className="bar-nav">
        <Link href="/queue">Queue</Link>
        <Link href="/records">Our records</Link>
      </nav>
      <p className="bar-user">
        {org.persona?.name}, {org.persona?.role}
      </p>
    </header>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  return <main className="station">{children}</main>;
}

function Refused() {
  return (
    <div role="alert" className="alert">
      <p>
        <strong>Rosa's data vault refused.</strong> She has not shared her medicines with Corner
        Dispensary, or has ended the sharing. Our own dispensing records are not affected.
      </p>
    </div>
  );
}

/** What the workstation shows: the live view when Rosa's record was read, or our own records. */
interface Station {
  /** Discharge prescriptions not yet supplied. */
  pending: boolean;
  /** The live view of Rosa's list, when it was read on this visit. */
  live: QueueView | undefined;
  /** What we supplied, from our own pod. */
  supplies: MedicationDispense[];
}

async function loadStation(): Promise<Station> {
  const world = await appWorld();
  const j = await journey();
  const supplies = await j.readPharmacyRecords(world);
  const supplied = j.pharmacyRecordUrl(world, "atorvastatin", DAY.discharge);
  const pending = !supplies.some((supply) => supply.value === supplied);
  // A new prescription puts Rosa in the queue: the workstation opens her record. Once supplied,
  // it shows our own records until the pharmacist reads her list again (Refresh).
  const live = pending ? await j.openQueue(world) : undefined;
  return { live, pending, supplies };
}

const STATUS_LABEL: Record<QueueLine["status"], string> = {
  changed: "Changed",
  new: "New",
  stopped: "Stopped",
  unchanged: "No change",
};

// The clinic writes the stop before its details. An older reason cannot explain this stop.
function stopDetailsPending(line: QueueLine) {
  return (
    line.status === "stopped" &&
    (!line.why || (line.heldOn !== undefined && line.why.recorded <= line.heldOn))
  );
}

function Lines({ lines, testid }: { lines: readonly QueueLine[]; testid: string }) {
  return (
    <table className="lines" data-testid={testid}>
      <caption>Rosa's list against our last supply</caption>
      <thead>
        <tr>
          <th scope="col">Medicine</th>
          <th scope="col">Against last supply</th>
          <th scope="col">Why</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <tr key={line.key} data-status={line.status} data-testid={`line-${line.key}`}>
            <td>
              <strong>{line.now.product}</strong>
              <br />
              <span className="small">{line.dosage}</span>
            </td>
            <td>
              <span className={`tag tag-${line.status}`}>{STATUS_LABEL[line.status]}</span>
              {line.lastSupplied !== undefined ? (
                <span className="small block">
                  {line.status === "changed" ? `Was ${line.lastSupplied.product}, ` : "Last "}
                  {dateLabel(line.lastSupplied.day)}
                </span>
              ) : null}
              {line.heldOn !== undefined ? (
                <span className="small block">Refill held {dateLabel(line.heldOn)}</span>
              ) : line.status === "unchanged" && line.refillDue !== undefined ? (
                <span className="small block">Refill due {dateLabel(line.refillDue)}</span>
              ) : null}
            </td>
            <td className="small">
              {stopDetailsPending(line)
                ? "Details pending."
                : line.why === undefined
                  ? "On Rosa's own list. No change recorded."
                  : `${line.why.text} (${line.why.author}, ${dateLabel(line.why.recorded)})`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Prescription numbers and refills on the labels, from the workstation (fictional). */
const RX: Readonly<Record<string, { number: string; refills: number; caution: string }>> = {
  atorvastatin: {
    caution: "Tell your doctor about unexplained muscle pain.",
    number: "DEMO-70215",
    refills: 5,
  },
  lisinopril: {
    caution: "Do not use potassium salt substitutes unless your doctor agrees.",
    number: "DEMO-70214",
    refills: 5,
  },
};

const quantityOf = (key: string) => (isMedicineKey(key) ? SUPPLY[key].quantity : 0);

/** One label per item to dispense, as the printer will produce them. */
function Labels({ lines, date }: { lines: readonly QueueLine[]; date: Date }) {
  if (lines.length === 0) return null;
  return (
    <div className="labels" data-testid="label-preview">
      {lines.map((line) => {
        const rx = RX[line.key];
        return (
          <figure className="label" key={line.key} aria-labelledby={`label-${line.key}`}>
            <figcaption id={`label-${line.key}`}>Label preview: {line.now.ingredient}</figcaption>
            <div className="label-body">
              <p>
                {org.organisation} · Rx {rx?.number} · {dateLabel(date)}
              </p>
              <p>
                <strong>RIVERA, ROSA</strong>
              </p>
              <p className="label-drug">{line.now.product.toUpperCase()}</p>
              <p className="label-dose">{line.dosage}</p>
              <p>
                Qty {quantityOf(line.key)} · Refills {rx?.refills} ·{" "}
                {nameOnly(CLINICIANS.hospitalPrescriber)}
              </p>
              <p>{rx?.caution}</p>
              <p className="label-from">Fictional label, not clinical guidance</p>
            </div>
          </figure>
        );
      })}
    </div>
  );
}

/** The check before supply: what was found, and what the pharmacist does about it. */
function Checks({ result }: { result: CheckResult }) {
  return (
    <section aria-labelledby="checks-title" className="checks">
      <h3 id="checks-title">Check before supply</h3>
      <ul data-testid="pharmacy-checks">
        {result.checks.map((check) => (
          <li key={check.id} data-check={check.id} data-result={check.result}>
            <p className="check-head">
              <strong>{check.title}</strong>{" "}
              <span className={`tag tag-${check.result === "action" ? "stopped" : "new"}`}>
                {check.result === "action" ? "Act on this" : "Clear"}
              </span>
            </p>
            <p>{check.finding}</p>
            {check.action !== undefined ? <p className="check-action">{check.action}</p> : null}
          </li>
        ))}
      </ul>
      <p className="small muted">
        Worked out from the list just read and our last supply, with demo rules for these medicines
        only.
      </p>
    </section>
  );
}

/** The same-day call that settles the duplicate, before anything is supplied. */
function PrescriberCall() {
  const dateOf = useDateOf();
  return (
    <section aria-labelledby="call-title" className="call" data-testid="pharmacy-call">
      <h3 id="call-title">Checked with the hospital prescriber today</h3>
      <dl>
        <dt>Phone call</dt>
        <dd>
          {PRESCRIBER_CALL.with}, {dateLabel(dateOf(DAY.discharge))}, {PRESCRIBER_CALL.time}
        </dd>
        <dt>Asked</dt>
        <dd>{PRESCRIBER_CALL.question}</dd>
        <dt>Answer</dt>
        <dd>{PRESCRIBER_CALL.answer}</dd>
        <dt>Tell Rosa</dt>
        <dd>
          <strong>{TOLD_ROSA}</strong>
        </dd>
      </dl>
      <p className="small muted">
        Our note of the call. Her own doctor takes simvastatin off the list at her follow-up.
      </p>
    </section>
  );
}

function PatientHead() {
  const dateOf = useDateOf();
  return (
    <>
      <h2 id="patient-title">Rosa Rivera</h2>
      <p className="small">
        Born {dateLabel(new Date(`${PATIENT.born}T00:00:00Z`), true)} (
        {ageOn(dateOf(DAY.discharge))})
      </p>
    </>
  );
}

/** Both parts of the workstation use the same recorded fill, even when nothing was held. */
function latestFill(supplies: readonly MedicationDispense[]) {
  const date = supplies[0]?.whenHandedOver;
  if (!date) return undefined;
  const items = supplies.filter((s) => s.whenHandedOver.getTime() === date.getTime());
  return { date, supplied: items.filter((s) => !s.isHeld), held: items.filter((s) => s.isHeld) };
}

function Receipt({
  fill,
  lines,
  justDispensed,
}: {
  fill: NonNullable<ReturnType<typeof latestFill>>;
  justDispensed: boolean;
  /** Rosa's list as last read, to say whether a hold still waits. */
  lines: readonly QueueLine[] | undefined;
}) {
  const refillStatus = (supply: MedicationDispense) => {
    const stop = lines?.find(
      (l) => l.now.rxcui === supply.medicine.rxcui && l.status === "stopped",
    );
    if (!stop) return "atorvastatin replaces it.";
    return stopDetailsPending(stop)
      ? "marked as stopped on Rosa's list."
      : "her doctor has since stopped it.";
  };
  const { date, supplied, held } = fill;
  return (
    <div className="receipt" data-testid="pharmacy-supplied">
      <h3>
        Dispensed {dateLabel(date)}, {timeLabel(date)}
      </h3>
      <ul>
        {supplied.map((s) => (
          <li key={s.value}>
            <span className="tag tag-new">Supplied</span> {s.medicine.product} × {s.quantity}
          </li>
        ))}
        {held.map((s) => (
          <li key={s.value}>
            <span className="tag tag-stopped">Held</span> {s.medicine.product} refill:{" "}
            {refillStatus(s)} Rosa was told: “{s.dosage}”
          </li>
        ))}
      </ul>
      <p className="small">
        We recorded this in Rosa's data vault and in our own dispensing records.
      </p>
      {held.length > 0 && lines === undefined ? (
        <p className="small" data-testid="pharmacy-rosa-sees">
          <a href={appUrl("wallet", "health")}>
            {justDispensed
              ? "See “On hold: do not take” on Rosa's list"
              : "Open Rosa's current list in her wallet"}
          </a>
        </p>
      ) : null}
    </div>
  );
}

/** What Rosa's sharing covers, and what it leaves out. */
function Scope() {
  return (
    <div className="scope" data-testid="pharmacy-scope">
      <div>
        <h3>What Rosa shared for this fill</h3>
        <ul>
          {PHARMACY_SEES.yes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div>
        <h3>Not shared with us</h3>
        <ul>
          {PHARMACY_SEES.no.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** What the new read tells the pharmacist: refills held since, now decided by a prescriber. */
function Decided({ lines }: { lines: readonly QueueLine[] }) {
  const decided = lines.filter((line) => line.heldOn !== undefined && line.status === "stopped");
  const pending = decided.find(stopDetailsPending);
  if (pending) {
    return (
      <p className="small" role="status">
        Rosa's list shows {pending.now.product} as stopped. Refresh again for the details.
      </p>
    );
  }
  if (decided.length === 0) {
    return (
      <p className="small" role="status">
        Rosa's list, read just now.{" "}
        {lines.some((line) => line.heldOn !== undefined)
          ? "The held refill is still awaiting a decision."
          : "We did not hold any refills."}
      </p>
    );
  }
  return (
    <div className="decided" role="status" data-testid="pharmacy-decided">
      {decided.map((line) => (
        <div key={line.key}>
          <p>
            <strong>
              {line.now.product}: stopped by {line.why?.author}, {line.why?.organisation},{" "}
              {line.why === undefined ? "" : dateLabel(line.why.recorded)}
            </strong>
          </p>
          <p>“{line.why?.text}”</p>
          <p>The refill we held can be closed. The list now matches what we told Rosa.</p>
        </div>
      ))}
    </div>
  );
}

function Queue() {
  const { outcome, reload } = usePodState(loadStation, ["pharmacy"]);
  const dispense = useAction();
  const refresh = useAction();
  const dateOf = useDateOf();
  const [refreshed, setRefreshed] = useState<QueueLine[] | undefined>(undefined);
  const station = outcome.state === "ok" ? outcome.value : undefined;
  const fill = station && !station.pending ? latestFill(station.supplies) : undefined;
  // What an action did replaces the long check above it: bring the result into view.
  const result = useRef<HTMLDivElement>(null);
  const dispensed = dispense.outcome.state === "ok" && station?.pending === false;
  useEffect(() => {
    if (dispensed || refreshed !== undefined) result.current?.scrollIntoView({ block: "start" });
  }, [dispensed, refreshed]);
  const live = station?.live;
  const checked = live === undefined ? undefined : dispensingChecks(live);
  const prescribed =
    live?.lines.filter((line) => live.prescriptions.includes(line.key as never)) ?? [];
  return (
    <Page title="Queue">
      <aside className="queue" aria-labelledby="queue-title">
        <h1 id="queue-title">Queue</h1>
        <ol className="queue-list">
          <li aria-current="true">
            <strong>Rosa Rivera</strong>
            <span className="small block">
              {station === undefined
                ? "…"
                : station.pending
                  ? live === undefined || live.prescriptions.length === 0
                    ? "No prescription waiting"
                    : `${live.prescriptions.length} prescriptions from Riverbend General Hospital`
                  : refreshed !== undefined
                    ? "List read again"
                    : fill
                      ? `${fill.supplied.length} supplied${fill.held.length ? `, ${fill.held.length} refill held` : ""}`
                      : "…"}
            </span>
          </li>
        </ol>
        <p className="small muted">{NOT_CLINICAL}</p>
      </aside>
      <section className="patient" aria-labelledby="patient-title">
        <PatientHead />
        {outcome.state === "loading" ? <p role="status">Connecting to the data vaults…</p> : null}
        {outcome.state === "refused" ? <Refused /> : null}
        {outcome.state === "error" ? (
          <p role="alert" className="alert">
            {outcome.message}
          </p>
        ) : null}
        {live !== undefined && checked !== undefined ? (
          <>
            <p className="allergy" data-testid="pharmacy-allergies">
              Allergy:{" "}
              {live.allergies
                .map((allergy) => `${allergy.substance.product}. ${allergy.notes.join(" ")}`)
                .join("; ") || "none on record"}
            </p>
            <Checks result={checked} />
            {checked.hold.includes("simvastatin") ? <PrescriberCall /> : null}
            <Lines lines={live.lines} testid="pharmacy-lines" />
            <h3>Ready to supply</h3>
            {prescribed.length === 0 ? (
              <p data-testid="pharmacy-no-prescription">
                No prescription yet. The hospital has not signed Rosa's discharge medicines.
              </p>
            ) : null}
            <Labels lines={prescribed} date={dateOf(DAY.discharge)} />
            <button
              type="button"
              className="primary"
              data-tour="pharmacy-dispense"
              disabled={
                !station?.pending || prescribed.length === 0 || dispense.outcome.state === "running"
              }
              onClick={() =>
                void dispense.run(async () => {
                  await (await journey()).dispense(await appWorld(DAY.discharge), checked.hold);
                  reload();
                })
              }
            >
              {dispense.outcome.state === "running" ? "Recording…" : "Dispense"}
            </button>
            <p className="small" hidden={prescribed.length === 0}>
              Records {prescribed.length} supplies
              {checked.hold.length === 0
                ? ""
                : ` and the hold on ${checked.hold.join(", ")}, with what Rosa was told,`}{" "}
              in Rosa's data vault and in our own records.
            </p>
          </>
        ) : null}
        {fill !== undefined ? (
          <>
            <div ref={result} />
            {refreshed !== undefined ? <Decided lines={refreshed} /> : null}
            <Receipt
              fill={fill}
              lines={refreshed}
              justDispensed={dispensed && refresh.outcome.state === "idle"}
            />
            {refreshed === undefined ? <Scope /> : null}
            <button
              type="button"
              className="primary"
              data-tour="pharmacy-refresh"
              disabled={refresh.outcome.state === "running"}
              onClick={() =>
                void refresh.run(async () => {
                  setRefreshed(undefined);
                  setRefreshed(await (await journey()).refreshQueue(await appWorld()));
                })
              }
            >
              {refresh.outcome.state === "running"
                ? "Reading…"
                : refreshed === undefined
                  ? "Refresh"
                  : "Refresh again"}
            </button>
            {refresh.outcome.state === "refused" ? <Refused /> : null}
            {refresh.outcome.state === "error" ? (
              <p role="alert" className="alert">
                {refresh.outcome.message}
              </p>
            ) : null}
            {refreshed !== undefined ? (
              <Lines lines={refreshed} testid="pharmacy-refreshed" />
            ) : null}
          </>
        ) : null}
        {dispense.outcome.state === "refused" ? <Refused /> : null}
        {dispense.outcome.state === "error" ? (
          <p role="alert" className="alert">
            {dispense.outcome.message}
          </p>
        ) : null}
      </section>
    </Page>
  );
}

function Records() {
  const { outcome } = usePodState(
    async () => (await journey()).readPharmacyRecords(await appWorld()),
    ["pharmacy"],
  );
  return (
    <Page title="Our records">
      <section className="patient wide" aria-labelledby="records-title">
        <h1 id="records-title">Our dispensing records</h1>
        <p className="small">
          What we supplied to Rosa Rivera and what we held back. These records stay here if she ends
          our access to her list.
        </p>
        {outcome.state === "loading" ? <p role="status">Connecting to the data vaults…</p> : null}
        {outcome.state === "error" ? (
          <p role="alert" className="alert">
            {outcome.message}
          </p>
        ) : null}
        {outcome.state === "ok" ? (
          <ul className="records" data-testid="pharmacy-records">
            {outcome.value.map((supply) => (
              <li key={supply.value}>
                <span className="mono">{dateLabel(supply.whenHandedOver)}</span>{" "}
                {supply.medicine.product}
                {supply.isHeld ? ": refill held, not supplied" : ` × ${supply.quantity}`}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="small">
          <a href={appUrl("welcome")}>All demo apps</a>
        </p>
      </section>
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <section className="patient wide">
        <h1>Page not found</h1>
        <Link href="/queue">Go to the queue</Link>
      </section>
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
          <Route path="/" component={Queue} />
          <Route path="/queue" component={Queue} />
          <Route path="/records" component={Records} />
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
