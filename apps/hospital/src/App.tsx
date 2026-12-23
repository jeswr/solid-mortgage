// AUTHORED-BY Claude Opus 5.5
/**
 * Riverbend General Hospital's ward system: a clinical record with a patient banner and dense
 * tabs. On the Discharge medicines tab the ward pharmacist reconciles Rosa's list with the
 * physician's orders and signs: each
 * change goes to Rosa's pod with its reason (a FHIR Provenance record), with the discharge
 * prescriptions and summary. Everything is fictional and none of it is clinical guidance.
 */
import {
  ageOn,
  dateLabel,
  nameOnly,
  PATIENT,
  purposeOf,
  RESULT_DAYS,
  WARD_RESULTS,
} from "@mortgage/content/medication-handover/clinical";
import {
  ADMISSION_LIST,
  ALLERGY,
  CLINICIANS,
  DAY,
  DISCHARGE_CHANGES,
  type MedicineChange,
  NOT_CLINICAL,
} from "@mortgage/content/medication-handover/facts";
import type { DischargeView } from "@mortgage/content/medication-handover/journey";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useLocation } from "wouter";
import { org } from "./org.ts";
import { appWorld, journey, useAction, useDateOf, usePodState } from "./runtime.ts";

/** The router base: Vite's `base` without its trailing slash ("/hospital"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function Masthead() {
  return (
    <header className="masthead">
      <p className="masthead-name">{org.organisation}</p>
      <p className="masthead-sub">Ward system · Ward 4 East</p>
      <p className="masthead-user">
        {org.persona?.name}, {org.persona?.role}
      </p>
    </header>
  );
}

/** The patient banner: who this record is, and what must never be missed. */
function PatientBanner() {
  const dateOf = useDateOf();
  const born = new Date(`${PATIENT.born}T00:00:00Z`);
  return (
    <section className="patient-banner" aria-label="Patient">
      <p className="pb-name">
        <strong>RIVERA, Rosa</strong> <span>Mrs</span>
      </p>
      <dl className="pb-facts">
        <div>
          <dt>Born</dt>
          <dd>
            {dateLabel(born, true)} ({ageOn(dateOf(DAY.discharge))})
          </dd>
        </div>
        <div>
          <dt>Record no.</dt>
          <dd>{PATIENT.hospitalNumber}</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>{PATIENT.weight}</dd>
        </div>
        <div>
          <dt>Admitted</dt>
          <dd>{dateLabel(dateOf(DAY.admission))}</dd>
        </div>
        <div>
          <dt>Going home</dt>
          <dd>{dateLabel(dateOf(DAY.discharge))}</dd>
        </div>
        <div className="pb-allergy">
          <dt>Allergy</dt>
          <dd>{ALLERGY.product}: rash, mild</dd>
        </div>
      </dl>
    </section>
  );
}

const TABS: [string, string][] = [
  ["/", "Summary"],
  ["/medicines", "Medicines on admission"],
  ["/discharge", "Discharge medicines"],
];

function Tabs() {
  const [location] = useLocation();
  return (
    <nav aria-label="Patient record" className="tabs">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={location === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

function Page({
  title,
  shown = false,
  children,
}: {
  title: string;
  /** Show the page's heading (the record's tabs name every other page). */
  shown?: boolean;
  children: ReactNode;
}) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  return (
    <main className="record">
      <h1 className={shown ? "page-title" : "sr-only"}>{title}</h1>
      <PatientBanner />
      <Tabs />
      <div className="tab-body">{children}</div>
      <p className="footnote">{NOT_CLINICAL}</p>
    </main>
  );
}

function Refused() {
  return (
    <div role="alert" className="alert">
      <p>
        <strong>Rosa's data vault refused.</strong> The hospital's access to her list was for her
        stay, and it has ended. The hospital keeps its own chart of the stay, as the law requires.
      </p>
    </div>
  );
}

/** The results the discharge decisions rest on, from the ward's own system. */
function Results() {
  const dateOf = useDateOf();
  return (
    <table className="grid results" data-testid="hospital-results">
      <caption>Results this stay, from the ward's own system</caption>
      <thead>
        <tr>
          <th scope="col">Result</th>
          {RESULT_DAYS.map((day) => (
            <th scope="col" key={day}>
              {dateLabel(dateOf(day))}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {WARD_RESULTS.map((result) => (
          <tr key={result.name}>
            <th scope="row">
              {result.name} <span className="unit">{result.unit}</span>
            </th>
            {result.values.map((value, index) => (
              <td key={RESULT_DAYS[index]}>{value ?? "–"}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Summary() {
  const dateOf = useDateOf();
  return (
    <Page title="Summary">
      <h2>This stay</h2>
      <p>
        Admitted {dateLabel(dateOf(DAY.admission))} with chest pain. Heart attack ruled out; stress
        echocardiogram normal. Kidney function fell on day 2 and was back to usual before going home
        on {dateLabel(dateOf(DAY.discharge))}. Under {nameOnly(CLINICIANS.hospitalPrescriber)},
        hospital physician.
      </p>
      <Results />
      <p>
        Rosa keeps her own medication list in her data vault. When she was admitted she let the ward
        read it and write changes back for the length of her stay, so nothing is retyped when she
        goes home.
      </p>
      <p>
        <Link href="/discharge">Reconcile discharge medicines</Link> ·{" "}
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

function AdmissionList() {
  return (
    <Page title="Medicines on admission">
      <h2>Medicines on admission, as Rosa listed them</h2>
      <table className="grid">
        <thead>
          <tr>
            <th scope="col">Medicine</th>
            <th scope="col">Instruction</th>
            <th scope="col">For</th>
            <th scope="col">RxNorm</th>
          </tr>
        </thead>
        <tbody>
          {ADMISSION_LIST.map((medicine) => (
            <tr key={medicine.key}>
              <td>{medicine.product}</td>
              <td>{medicine.dosage}</td>
              <td>{purposeOf(medicine)}</td>
              <td className="code">{medicine.rxcui}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}

const MARK: Record<MedicineChange["kind"], string> = {
  "dose-changed": "Dose changed",
  new: "New",
  stopped: "Stopped",
};

interface DischargeState {
  view: DischargeView;
  signed: boolean;
}

async function loadDischarge(): Promise<DischargeState> {
  const view = await (await journey()).openDischarge(await appWorld());
  const lisinopril = view.statements.find((s) => s.medicine.ingredient === "lisinopril");
  const signed = lisinopril?.medicine.product === "Lisinopril 20 mg tablet";
  return { signed, view };
}

function Dose({ product, dosage }: { product: string; dosage: string }) {
  return (
    <>
      {product}
      <span className="small block">{dosage}</span>
    </>
  );
}

/** One row per medicine: at home, going home, the decision and its reason. */
function Reconciliation({ view }: { view: DischargeView }) {
  const unchanged = view.statements.filter(
    (s) => !DISCHARGE_CHANGES.some((c) => c.medicine.ingredient === s.medicine.ingredient),
  );
  return (
    <table className="grid reconcile" data-testid="hospital-changes">
      <thead>
        <tr>
          <th scope="col">At home</th>
          <th scope="col">Going home</th>
          <th scope="col">Decision</th>
          <th scope="col">Reason that goes with it</th>
        </tr>
      </thead>
      <tbody>
        {DISCHARGE_CHANGES.map(({ kind, medicine, why }) => {
          const home = ADMISSION_LIST.find((m) => m.key === medicine.key);
          return (
            <tr key={medicine.key} data-change={kind}>
              <td data-label="At home">{home === undefined ? "Not taking" : <Dose {...home} />}</td>
              <td data-label="Going home">
                {kind === "stopped" ? <strong>Do not take</strong> : <Dose {...medicine} />}
              </td>
              <td data-label="Decision">
                <span className={`marker marker-${kind}`}>{MARK[kind]}</span>
              </td>
              <td data-label="Reason" className="small">
                {why}
              </td>
            </tr>
          );
        })}
        {unchanged.map((s) => (
          <tr key={s.value} data-change="none">
            <td data-label="At home">
              <Dose product={s.medicine.product} dosage={s.dosage} />
            </td>
            <td data-label="Going home">
              <Dose product={s.medicine.product} dosage={s.dosage} />
            </td>
            <td data-label="Decision">
              <span className="marker">
                {s.medicine.ingredient === "metformin" ? "Continue" : "Undecided"}
              </span>
            </td>
            <td data-label="Reason" className="small">
              {s.medicine.ingredient === "metformin" ? (
                "Kidney function back to usual (eGFR 70). No change needed."
              ) : (
                <strong className="undecided" data-tour="hospital-undecided">
                  No decision recorded
                </strong>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Discharge() {
  const { outcome } = usePodState(loadDischarge, ["rosa"]);
  const sign = useAction();
  const dateOf = useDateOf();
  const state = outcome.state === "ok" ? outcome.value : undefined;
  const signed = state?.signed === true || sign.outcome.state === "ok";
  return (
    <Page title="Discharge medicines">
      <h2>Discharge medicines reconciliation</h2>
      {outcome.state === "loading" ? (
        <p role="status">Reading Rosa's list from her data vault…</p>
      ) : null}
      {outcome.state === "refused" ? <Refused /> : null}
      {outcome.state === "error" ? (
        <p role="alert" className="alert">
          {outcome.message}
        </p>
      ) : null}
      {state !== undefined ? (
        <>
          <p className="small">
            {signed
              ? "Rosa's own list, as it was when she came in, against the discharge orders."
              : `Read just now from Rosa's data vault: ${state.view.statements.length} medicines and ${state.view.allergies.length} allergy, compared with the discharge orders.`}{" "}
            Orders signed by {CLINICIANS.hospitalPrescriber}, {dateLabel(dateOf(DAY.discharge))},
            10:40 AM.
          </p>
          <Reconciliation view={state.view} />
          <aside className="aside" data-testid="hospital-missed">
            <p>
              <strong>Demo note, not on the hospital's screen.</strong> Simvastatin should have
              stopped: the two statins do the same job. The ward missed it. A real ward system may
              warn before signing.
            </p>
          </aside>
          <button
            type="button"
            className="sign"
            data-tour="hospital-sign-discharge"
            disabled={signed || sign.outcome.state === "running"}
            onClick={() =>
              void sign.run(async () => {
                await (await journey()).signDischarge(await appWorld(DAY.discharge));
              })
            }
          >
            {sign.outcome.state === "running"
              ? "Signing…"
              : signed
                ? "Signed by Imani Brooks, 11:00 AM"
                : "Sign"}
          </button>
          {signed ? (
            <div role="status" className="ok" data-testid="hospital-signed">
              <p>
                <strong>Now in Rosa's data vault:</strong>
              </p>
              <ul>
                <li>3 changes to her list, each with who ordered it, who recorded it and why</li>
                <li>2 discharge prescriptions: lisinopril 20 mg and atorvastatin 40 mg</li>
                <li>The discharge summary, with the tests her family doctor should do</li>
              </ul>
              <p>The hospital's access to her list ends this afternoon.</p>
            </div>
          ) : (
            <p className="small">
              Signing confirms the list was reconciled against the orders. It writes the three
              changes, two prescriptions and the discharge summary to Rosa's data vault.
            </p>
          )}
          {sign.outcome.state === "refused" ? <Refused /> : null}
          {sign.outcome.state === "error" ? (
            <p role="alert" className="alert">
              {sign.outcome.message}
            </p>
          ) : null}
          <Results />
        </>
      ) : null}
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found" shown>
      <Link href="/">Back to the summary</Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <Masthead />
        <Switch>
          <Route path="/" component={Summary} />
          <Route path="/medicines" component={AdmissionList} />
          <Route path="/discharge" component={Discharge} />
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
