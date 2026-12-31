// AUTHORED-BY Claude Opus 5.5
/**
 * Larch Lane Family Practice's consultation screen: a timeline of encounters down the side, the
 * problem list, and Rosa's medicines read live from her pod under grant M3, each change with the
 * reason recorded beside it. Dr Marsh sees the hospital's change and the pharmacy's hold, stops
 * the duplicate statin and saves; the practice files the visit in its own records, with its
 * decision and the list as it stood. Everything is fictional and none of it is clinical guidance.
 */
import {
  ageOn,
  dateLabel,
  nameOnly,
  PATIENT,
  PROBLEMS,
  purposeOf,
  signedBy,
} from "@mortgage/content/medication-handover/clinical";
import {
  CLINICIANS,
  DAY,
  NOT_CLINICAL,
  PRACTICE_CHANGE,
} from "@mortgage/content/medication-handover/facts";
import type {
  MedicationStatement,
  ProvenanceRecord,
} from "@mortgage/content/medication-handover/fhir";
import type { ConsultationView } from "@mortgage/content/medication-handover/journey";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch } from "wouter";
import { org } from "./org.ts";
import { appWorld, journey, useAction, useDateOf, usePodState } from "./runtime.ts";

/** The router base: Vite's `base` without its trailing slash ("/clinic"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function Header() {
  return (
    <header className="header">
      <p className="header-name">{org.organisation}</p>
      <nav aria-label="Practice" className="header-nav">
        <Link href="/">Today</Link>
        <Link href="/consultation">Consultation</Link>
      </nav>
    </header>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  return (
    <main className="page">
      {children}
      <p className="footnote">{NOT_CLINICAL}</p>
    </main>
  );
}

function Refused() {
  return (
    <div role="alert" className="alert">
      <p>
        <strong>Rosa's data vault refused.</strong> She has not shared her record with the practice
        yet, or has ended the sharing.
      </p>
    </div>
  );
}

function Today() {
  const dateOf = useDateOf();
  return (
    <Page title="Today">
      <h1>Today's list</h1>
      <p className="lede">
        {dateLabel(dateOf(DAY.consultation), true)}. One follow-up after a hospital stay.
      </p>
      <ol className="appointments">
        <li>
          <span className="time">9:30 AM</span>
          <span>
            <strong>Rosa Rivera</strong>, follow-up after discharge from Riverbend General Hospital
          </span>
          <Link href="/consultation">Open consultation</Link>
        </li>
      </ol>
      <p>
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

/** The latest record of a change to this medicine, if it was ever changed. */
function latestChange(
  view: ConsultationView,
  statement: MedicationStatement,
): ProvenanceRecord | undefined {
  return view.provenance
    .filter((record) => record.targets.some((target) => target.iri === statement.value))
    .sort((a, b) => b.recorded.getTime() - a.recorded.getTime())[0];
}

async function loadConsultation(): Promise<ConsultationView> {
  return (await journey()).openConsultation(await appWorld());
}

const holdOn = (view: ConsultationView, statement: MedicationStatement) =>
  view.dispenses.find((d) => d.isHeld && d.medicine.rxcui === statement.medicine.rxcui);

function Medicines({ view }: { view: ConsultationView }) {
  const now = (statement: MedicationStatement) =>
    !statement.isActive
      ? "Stopped"
      : holdOn(view, statement) !== undefined
        ? "Held by the pharmacy"
        : "Taking";
  return (
    <table className="meds" data-testid="clinic-medicines">
      <caption className="sr-only">Rosa's medicines, read from her data vault</caption>
      <thead>
        <tr>
          <th scope="col">Medicine</th>
          <th scope="col">Now</th>
          <th scope="col">Last change, and why</th>
        </tr>
      </thead>
      <tbody>
        {view.statements.map((statement) => {
          const change = latestChange(view, statement);
          return (
            <tr
              key={statement.value}
              data-testid={`med-${statement.medicine.ingredient}`}
              data-active={String(statement.isActive)}
            >
              <td>
                <strong>{statement.medicine.product}</strong>
                <span className="small block">
                  {statement.dosage}. For: {purposeOf(statement.medicine)?.toLowerCase()}
                </span>
              </td>
              <td>{now(statement)}</td>
              <td className="small">
                {change === undefined
                  ? `No change since Rosa listed it, ${dateLabel(statement.dateAsserted)}`
                  : `${change.why} (${signedBy(change)}, ${dateLabel(change.recorded)})`}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Who is in front of the doctor, from the practice's own chart, and the allergy on Rosa's list. */
function PatientStrip({ view }: { view: ConsultationView | undefined }) {
  const dateOf = useDateOf();
  return (
    <dl className="strip">
      <div>
        <dt>Born</dt>
        <dd>
          {dateLabel(new Date(`${PATIENT.born}T00:00:00Z`), true)} (
          {ageOn(dateOf(DAY.consultation))})
        </dd>
      </div>
      <div>
        <dt>Chart</dt>
        <dd>{PATIENT.practiceNumber}</dd>
      </div>
      <div>
        <dt>Blood pressure today</dt>
        <dd>134/82</dd>
      </div>
      {view !== undefined ? (
        <div className="strip-allergy">
          <dt>Allergy</dt>
          <dd>
            {view.allergies
              .map((allergy) => `${allergy.substance.product}. ${allergy.notes.join(" ")}`)
              .join("; ") || "none on record"}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

/** What each organisation did about the two statins, read from Rosa's vault. */
function StatinTrail({ view }: { view: ConsultationView }) {
  const find = (ingredient: string) =>
    view.statements.find((s) => s.medicine.ingredient === ingredient);
  const added = find("atorvastatin");
  const change = added === undefined ? undefined : latestChange(view, added);
  const hold = view.dispenses.find((d) => d.isHeld && d.medicine.ingredient === "simvastatin");
  return (
    <ul className="trail">
      {change !== undefined ? (
        <li>
          <strong>{dateLabel(change.recorded)}, the hospital</strong> started atorvastatin 40 mg: “
          {change.why}” It continued simvastatin too: the order did not say to stop it.
        </li>
      ) : null}
      {hold !== undefined ? (
        <li data-testid="clinic-hold">
          <strong>
            {dateLabel(hold.whenHandedOver)}, {hold.performer.display}
          </strong>{" "}
          held the simvastatin refill, and told Rosa: “{hold.dosage}”
        </li>
      ) : null}
    </ul>
  );
}

function Statins({ view, stopped }: { view: ConsultationView; stopped: boolean }) {
  const statins = view.statements.filter((s) => purposeOf(s.medicine) === "Cholesterol");
  const active = view.statements.filter((s) => s.isActive).length;
  return (
    <div className="before-after" data-testid="clinic-before-after">
      <div>
        <h3>{stopped ? "Before" : "On her list now"}</h3>
        <ul>
          {statins.map((s) => (
            <li key={s.value}>{s.medicine.product}, at night</li>
          ))}
        </ul>
        <p className="small">
          {active + (stopped ? 1 : 0)} medicines, {statins.length} statins
        </p>
      </div>
      <div className="after">
        <h3>{stopped ? "Now on her list" : "After you save"}</h3>
        <ul>
          {statins.map((s) => (
            <li key={s.value}>
              {s.medicine.ingredient === PRACTICE_CHANGE.medicine.key ? (
                <>
                  <s>{s.medicine.product}</s>, stopped
                </>
              ) : (
                `${s.medicine.product}, at night`
              )}
            </li>
          ))}
        </ul>
        <p className="small">{active - (stopped ? 0 : 1)} medicines, 1 statin</p>
      </div>
    </div>
  );
}

/** The visit in the practice's own records, read back from its own store. */
function Filed() {
  const { outcome } = usePodState(
    async () => (await journey()).readVisitRecord(await appWorld()),
    ["clinic"],
  );
  if (outcome.state === "error") {
    return (
      <p role="alert" className="alert">
        {outcome.message}
      </p>
    );
  }
  if (outcome.state !== "ok") return null;
  const { decision, list, start } = outcome.value;
  return (
    <div className="filed" data-testid="clinic-filed">
      <h3>Filed in the practice's own chart</h3>
      <p>
        {dateLabel(start, true)}, {nameOnly(decision.author)}. {decision.targets[0]?.display}:
        stopped. <q>{decision.why}</q>
      </p>
      <p>Rosa's list as it stood after the visit:</p>
      <ul>
        {list.map((item) => (
          <li key={item.value}>
            {item.isActive ? item.medicine.product : <s>{item.medicine.product}</s>}
            {item.isActive ? `, ${item.dosage.toLowerCase()}` : ", stopped"}
          </li>
        ))}
      </ul>
      <p className="small">
        The practice keeps this record, whatever Rosa shares later. Her own list stays the current
        one.
      </p>
    </div>
  );
}

function HospitalSummary({ view }: { view: ConsultationView }) {
  return (
    <section aria-labelledby="summary-title" data-testid="clinic-summary">
      <h2 id="summary-title">From the hospital</h2>
      <p>
        {view.summary.title}, {dateLabel(view.summary.date)}, {view.summary.author}.{" "}
        {view.summary.notes.filter((note) => note !== NOT_CLINICAL).join(" ")}
      </p>
      <p>The hospital asks you to:</p>
      <ul>
        {view.summary.sections
          .filter((section) => section.entries.length === 0)
          .map((section) => (
            <li key={section.title}>{section.title}</li>
          ))}
      </ul>
    </section>
  );
}

function Consultation() {
  const { outcome } = usePodState(loadConsultation, ["rosa", "clinic"]);
  const save = useAction();
  const dateOf = useDateOf();
  const view = outcome.state === "ok" ? outcome.value : undefined;
  const active = (ingredient: string) =>
    view?.statements.some((s) => s.medicine.ingredient === ingredient && s.isActive) === true;
  const duplicate = active("simvastatin") && active("atorvastatin");
  const stopped = view !== undefined && !active("simvastatin");
  const saved = view?.filed === true;
  return (
    <Page title="Consultation">
      <div className="consult">
        <aside className="timeline" aria-labelledby="timeline-title">
          <h2 id="timeline-title">Encounters</h2>
          <ol>
            <li>
              <span className="when">{dateLabel(dateOf(DAY.admission))}</span> Admitted, Riverbend
              General Hospital
            </li>
            <li>
              <span className="when">{dateLabel(dateOf(DAY.discharge))}</span> Discharged home
            </li>
            <li aria-current="step">
              <span className="when">{dateLabel(dateOf(DAY.consultation))}</span> Follow-up,{" "}
              {nameOnly(CLINICIANS.clinic)}
            </li>
          </ol>
          <h2>Problems</h2>
          <ul>
            {PROBLEMS.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </aside>
        <section className="notes" aria-labelledby="consult-title">
          <h1 id="consult-title">Rosa Rivera: follow-up</h1>
          <PatientStrip view={view} />
          {outcome.state === "loading" ? (
            <p role="status">Reading Rosa's record from her data vault…</p>
          ) : null}
          {outcome.state === "refused" ? <Refused /> : null}
          {outcome.state === "error" ? (
            <p role="alert" className="alert">
              {outcome.message}
            </p>
          ) : null}
          {view !== undefined ? (
            <>
              <section
                className={saved ? "decision decided" : "decision"}
                aria-labelledby="decision-title"
              >
                <h2 id="decision-title" data-testid={duplicate ? "clinic-duplicate" : undefined}>
                  {stopped ? "One statin on her list" : "Two statins on her list"}
                </h2>
                <StatinTrail view={view} />
                <Statins view={view} stopped={stopped} />
                {saved ? null : stopped ? (
                  <p>
                    Simvastatin has been stopped on Rosa's list. Save to finish filing the visit.
                  </p>
                ) : (
                  <p>
                    Your decision: stop simvastatin. Reason to record: <q>{PRACTICE_CHANGE.why}</q>
                  </p>
                )}
                <button
                  type="button"
                  className="save"
                  data-tour="clinic-save-consultation"
                  disabled={saved || save.outcome.state === "running"}
                  onClick={() =>
                    void save.run(async () => {
                      await (await journey()).stopDuplicate(await appWorld(DAY.consultation));
                    })
                  }
                >
                  {save.outcome.state === "running"
                    ? "Saving…"
                    : saved
                      ? "Saved by Dr Marsh, 9:40 AM"
                      : "Save"}
                </button>
                {saved ? (
                  <p role="status" className="ok" data-testid="clinic-saved">
                    Simvastatin is stopped on Rosa's own list, with your name and reason. Everyone
                    she shares it with sees that on their next read.
                  </p>
                ) : null}
                {saved && save.outcome.state !== "running" ? <Filed /> : null}
                {save.outcome.state === "refused" ? <Refused /> : null}
                {save.outcome.state === "error" ? (
                  <p role="alert" className="alert">
                    {save.outcome.message}
                  </p>
                ) : null}
              </section>
              <h2>Medicines, from Rosa's data vault</h2>
              <Medicines view={view} />
              <HospitalSummary view={view} />
              <h2>Today's plan</h2>
              <ul>
                <li>Blood test today: creatinine and potassium, after the lisinopril increase</li>
                <li>Cholesterol test in 6 weeks, on atorvastatin alone</li>
                <li>Knee pain: acetaminophen; no ibuprofen or naproxen</li>
              </ul>
            </>
          ) : null}
        </section>
      </div>
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <h1>Page not found</h1>
      <Link href="/">Back to today's list</Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <Header />
        <Switch>
          <Route path="/" component={Today} />
          <Route path="/consultation" component={Consultation} />
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
