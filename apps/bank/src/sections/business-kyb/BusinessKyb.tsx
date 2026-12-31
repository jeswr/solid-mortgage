// AUTHORED-BY Claude Opus 5.5
/**
 * Business onboarding at Alder Bank (business KYB demo, flows.md section 3, steps 6, 10 and 12).
 * Due diligence reads Northwind's three register credentials from Northwind's pod under grant K1,
 * checks each at source (signature against Halyard's published key, shape, validity, Halyard's
 * status list), screens the names and rates the risk (the bank's own steps, simulated), and writes
 * the bank's own CDD decision record in the bank's pod. The account waits for each named person's
 * own identity to be verified, which this demo does not show. Monitoring reads the ownership
 * credential again; if Northwind withdraws K1 the pod refuses it, and the bank keeps its record
 * (31 CFR 1010.230(i)). Step 12 is the bank's examiner screen, over its own entries only.
 */
// Checking a credential needs the signing library's Buffer stand-in, installed before it loads.
import "@mortgage/vc-kit/browser/buffer";
import "./business-kyb.css";
import type { DueDiligence, Reread } from "@mortgage/content/business-kyb/banks";
import { kybWorld } from "@mortgage/content/business-kyb/browser";
import {
  BANK_ANALYST,
  DAY,
  ENTITY,
  percent,
  THRESHOLD_BPS,
} from "@mortgage/content/business-kyb/facts";
import {
  ALDER_STEPS,
  BUSINESS_KYB_HOLDER,
  businessKybLens,
  KYB_COMPLIANCE,
  onBanksFile,
} from "@mortgage/content/business-kyb/mount";
import { SCREENING_LIST, type Screened } from "@mortgage/content/business-kyb/screening";
import { TOUR } from "@mortgage/content/business-kyb/tour";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { ORGS } from "@mortgage/content/orgs";
import type { CddDecisionRecord } from "@mortgage/data-model";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { type ComplianceItem, defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";

const BANK = "bank" as const;
const org = ORGS[BANK];
const runtime = { note, podFetch, ready, setDay };
const journey = () => import("@mortgage/content/business-kyb/journey");
const banks = () => import("@mortgage/content/business-kyb/banks");

const { useAction, usePodState } = createPodHooks({ events: { onEvent, onReset }, refusalOf });

const CREDENTIAL_LABELS: Record<string, string> = {
  "beneficial-ownership": "Ownership",
  "officer-authorisation": "Signing authority",
  "org-identity": "Company identity",
};

const dateOnly = (date: Date) =>
  date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });
const dateOf = (iso: string | undefined) => (iso === undefined ? "–" : dateOnly(new Date(iso)));

function Header({ title }: { title: string }) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  return (
    <>
      <p className="kyb-eyebrow">Business onboarding · staff screen</p>
      <h1>{title}</h1>
    </>
  );
}

/** What Northwind told the bank when it applied: the bank's starting point, before any check. */
function Application() {
  return (
    <section className="kyb-card" aria-labelledby="kyb-application">
      <h2 id="kyb-application">The application</h2>
      <dl className="kyb-dl">
        <dt>Applicant</dt>
        <dd>{ENTITY.legalName}</dd>
        <dt>Product</dt>
        <dd>Business checking account</dd>
        <dt>Business</dt>
        <dd>{ENTITY.business}</dd>
        <dt>Applied by</dt>
        <dd>Jordan Blake</dd>
      </dl>
    </section>
  );
}

interface BankFile {
  record?: CddDecisionRecord;
  rating?: { name: string; description: string };
  review?: { name: string; description: string; issued: Date };
}

async function loadFile(): Promise<BankFile> {
  const world = await kybWorld(runtime, BANK);
  const { readCddRecord, readRating, readReview } = await banks();
  const [record, rating, review] = await Promise.all([
    readCddRecord(world),
    readRating(world),
    readReview(world),
  ]);
  return {
    // The rating is the last part saved. A partial decision still needs the run button.
    ...(record === undefined || rating === undefined ? {} : { record, rating }),
    ...(review === undefined ? {} : { review }),
  };
}

/** Where the account stands, in words. A name that matched waits for an analyst first. */
function verdict({ record, rating }: { record: CddDecisionRecord; rating?: { name: string } }) {
  if (record.decision === "declined") return "Not opened";
  if (record.decision !== "pending-review") return "Unknown";
  return rating?.name === "High risk"
    ? "Referred to an analyst"
    : "Company and ownership checks passed";
}

/** The people whose own identity the bank must verify: owners at 25% or more, and who controls it. */
const people = (record: CddDecisionRecord) => [
  ...new Set([record.controlPerson, ...record.beneficialOwners]),
];
/** "Jordan's and Priya's", by first name. */
const possessives = (names: readonly string[]) =>
  names.map((name) => `${name.split(" ")[0]}'s`).join(" and ");

function RecordCard({ file }: { file: BankFile & { record: CddDecisionRecord } }) {
  const { record, rating } = file;
  return (
    <section
      className="kyb-card kyb-decision"
      aria-labelledby="kyb-record"
      data-testid="bank-cdd-record"
    >
      <h2 id="kyb-record">Our decision</h2>
      <p className="kyb-verdict" data-testid="bank-cdd-decision">
        {verdict(file)}
      </p>
      {record.decision === "pending-review" ? (
        <p data-testid="bank-cdd-waiting">
          The account opens once {possessives(people(record))} own identities are verified,
          Northwind certifies the ownership details and the bank completes its other checks. Those
          steps, including collecting the company's tax ID, are outside this demo.
        </p>
      ) : null}
      <dl className="kyb-dl">
        <dt>Decided on</dt>
        <dd>{dateOnly(record.checkDate)}</dd>
        <dt>Owners at 25% or more</dt>
        <dd>{record.beneficialOwners.join(", ") || "None"}</dd>
        <dt>Control person</dt>
        <dd>{record.controlPerson}</dd>
        {rating === undefined ? null : (
          <>
            <dt>Original risk assessment</dt>
            <dd data-testid="bank-risk-rating">
              <strong>{rating.name}.</strong> On {dateOnly(record.checkDate)} we recorded “
              {rating.description}”
            </dd>
          </>
        )}
      </dl>
      <p className="kyb-small">
        Ending access leaves the bank's copy in place. For beneficial ownership checks, the bank
        generally keeps identifying information for five years after account closure and records of
        how it verified identities for five years after each record is made.
      </p>
    </section>
  );
}

function Refused({ what }: { what: string }) {
  return (
    <p role="alert" className="kyb-alert">
      <strong>Refused by the vault.</strong> {what}
    </p>
  );
}

const OUTCOMES: Record<Screened["outcome"], string> = {
  clear: "No match",
  cleared: "Similar name, cleared",
  match: "Match: refer",
};

/** Everything the run read, checked and worked out, in the order an analyst would. */
function Findings({ result }: { result: DueDiligence }) {
  const officer = result.officers.find((person) => person.name === result.controlPerson);
  return (
    <>
      <section className="kyb-card" aria-labelledby="kyb-checks">
        <h2 id="kyb-checks">1. The records, checked with the register</h2>
        <p className="kyb-small">
          Read from Northwind's data vault. For each we checked Halyard's signature against its
          published key, the dates, and that Halyard has not withdrawn it.
        </p>
        <div className="kyb-scroll">
          <table className="kyb-table kyb-stack">
            <thead>
              <tr>
                <th scope="col">Record</th>
                <th scope="col">Signed</th>
                <th scope="col">Valid to</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {result.checks.map((check) => (
                <tr key={check.name} data-testid={`bank-check-${check.name}`}>
                  <th scope="row">{CREDENTIAL_LABELS[check.name]}</th>
                  <td data-label="Signed">{dateOf(check.check.result.credential?.validFrom)}</td>
                  <td data-label="Valid to">{dateOf(check.check.result.credential?.validUntil)}</td>
                  <td data-label="Result">
                    {check.verified
                      ? "Verified: signature, dates, not withdrawn"
                      : `Failed: ${check.errors.join("; ")}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="kyb-dl kyb-gap">
          <dt>Legal name</dt>
          <dd>{result.legalName}</dd>
          <dt>Registered at</dt>
          <dd>{result.address}</dd>
          <dt>LEI</dt>
          <dd>
            <span className="kyb-mono">{result.lei}</span> (illustrative)
          </dd>
        </dl>
      </section>
      <section className="kyb-card" aria-labelledby="kyb-owners">
        <h2 id="kyb-owners">2. Who owns it, who controls it</h2>
        <div className="kyb-scroll">
          <table className="kyb-table" data-testid="bank-owners">
            <thead>
              <tr>
                <th scope="col">Owner</th>
                <th scope="col">Share</th>
                <th scope="col">Identify as an owner?</th>
              </tr>
            </thead>
            <tbody>
              {result.owners.map((owner) => (
                <tr
                  key={owner.name}
                  className={owner.bps >= THRESHOLD_BPS ? "kyb-over" : undefined}
                >
                  <th scope="row">{owner.name}</th>
                  <td>{percent(owner.bps)}</td>
                  <td>{owner.bps >= THRESHOLD_BPS ? "Yes: 25% or more" : "No: under 25%"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>Control person:</strong> {result.controlPerson}
          {officer === undefined ? "" : `, ${officer.jobTitle.toLowerCase()}`}.
        </p>
        <p className="kyb-small">
          Outside this demo, Northwind certifies the ownership details and we verify the identities
          of the qualifying owners and control person.
        </p>
      </section>
      <section className="kyb-card" aria-labelledby="kyb-screening">
        <h2 id="kyb-screening">3. Screening and risk rating</h2>
        <p className="kyb-small">
          This simulation uses a fictional list of {SCREENING_LIST.length} names and a fictional
          rating policy. We screen the company, its owners at 25% or more and the control person.
        </p>
        <div className="kyb-scroll">
          <table className="kyb-table" data-testid="bank-screening">
            <thead>
              <tr>
                <th scope="col">Name screened</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {result.screened.map((party) => (
                <tr key={party.name}>
                  <th scope="row">{party.name}</th>
                  <td>
                    {OUTCOMES[party.outcome]}
                    {party.outcome === "cleared" ? (
                      <span className="kyb-small">
                        {" "}
                        ({party.entry} has a different LEI, so it is another company)
                      </span>
                    ) : party.outcome === "match" ? (
                      ` (${party.entry})`
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="kyb-factors">
          {result.rating.factors.map((factor) => (
            <li key={factor.factor}>
              <strong>{factor.factor}:</strong> {factor.level}. {factor.finding}.
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Review({ review }: { review: NonNullable<BankFile["review"]> }) {
  return (
    <section className="kyb-card" aria-labelledby="kyb-review" data-testid="bank-review">
      <h2 id="kyb-review">{review.name}</h2>
      <p>
        {dateOnly(review.issued)}. {review.description}
      </p>
      <p className="kyb-small">
        We saw the change by reading the register's update in Northwind's vault.
      </p>
    </section>
  );
}

/** The onboarding overview (`kyb`). */
export function KybOnboarding() {
  const { outcome } = usePodState(loadFile, [BANK]);
  const file = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <div className="kyb">
      <Header title="Business onboarding" />
      <Application />
      <ol className="kyb-steps">
        <li>
          <strong>Northwind gives access.</strong> Jordan Blake approves our request to read three
          signed records, for one year.
        </li>
        <li>
          <strong>We run due diligence.</strong> Each record is read from Northwind's vault and
          checked with Halyard, the register that signed it.
        </li>
        <li>
          <strong>We keep our decision.</strong> Before we open the account, Northwind certifies the
          ownership details and we verify the identities of the qualifying owners and the control
          person. These steps happen outside the demo.
        </li>
      </ol>
      {outcome.state === "loading" ? <p role="status">Reading our records…</p> : null}
      {file?.record !== undefined ? <RecordCard file={{ ...file, record: file.record }} /> : null}
      {file?.review !== undefined ? <Review review={file.review} /> : null}
      <p>
        <Link href="/kyb/due-diligence" className="kyb-button">
          Go to due diligence
        </Link>{" "}
        <Link href="/kyb/examiner">Examiner view</Link>
      </p>
    </div>
  );
}

/** Step 6, and a monitoring read whenever the analyst wants one: `kyb/due-diligence`. */
export function KybDueDiligence() {
  const { outcome, reload } = usePodState(loadFile, [BANK]);
  const run = useAction();
  const again = useAction();
  const [result, setResult] = useState<DueDiligence | undefined>();
  const [reread, setReread] = useState<Reread | undefined>();
  const file = outcome.state === "ok" ? outcome.value : undefined;
  const record = file?.record;
  const running = run.outcome.state === "running";
  return (
    <div className="kyb">
      <Header title={`Due diligence: ${ENTITY.legalName}`} />
      {record === undefined ? <Application /> : null}
      {record === undefined ? (
        <section className="kyb-card" aria-labelledby="kyb-todo">
          <h2 id="kyb-todo">Before we can open the account</h2>
          <ul className="kyb-steps">
            <li>Company identity: legal name, address and LEI. Not checked yet.</li>
            <li>Who owns 25% or more, and one person in control. Not checked yet.</li>
            <li>Name screening and a risk rating. Not done yet.</li>
          </ul>
          <p className="kyb-small">
            Northwind has uploaded nothing. The register's signed records are in its data vault, and
            it decides whether we may read them.
          </p>
        </section>
      ) : null}
      <button
        type="button"
        className={record === undefined ? "kyb-button" : "kyb-button done"}
        data-tour="bank-kyb-run-cdd"
        disabled={file === undefined || running || record !== undefined}
        onClick={() =>
          void run.run(async () => {
            const world = await kybWorld(runtime, BANK, DAY.onboarding);
            setResult(await (await journey()).dueDiligence(world));
            reload();
          })
        }
      >
        {running
          ? "Reading and checking…"
          : record === undefined
            ? "Run due diligence"
            : `Due diligence done, ${dateOnly(record.checkDate)}`}
      </button>
      {run.outcome.state === "refused" ? (
        <Refused what="Northwind has not given Alder Bank access to its records. Jordan Blake decides that in Northwind's wallet." />
      ) : null}
      {run.outcome.state === "error" ? (
        <p role="alert" className="kyb-alert">
          {run.outcome.message}
        </p>
      ) : null}
      {file !== undefined && record !== undefined ? (
        <RecordCard file={{ ...file, record }} />
      ) : null}
      {file?.review !== undefined ? <Review review={file.review} /> : null}
      {result !== undefined ? <Findings result={result} /> : null}
      {record !== undefined ? (
        <section className="kyb-card" aria-labelledby="kyb-monitor">
          <h2 id="kyb-monitor">Monitoring</h2>
          <p className="kyb-small">
            Read the ownership record again to check for changes since our first review.
          </p>
          <button
            type="button"
            className="kyb-button secondary"
            disabled={again.outcome.state === "running"}
            onClick={() =>
              void again.run(async () => {
                // On the demo's current day: this button never moves the story's calendar.
                const world = await kybWorld(runtime, BANK);
                setReread(await (await banks()).rereadOwnership(world, BANK, "16:30"));
              })
            }
          >
            {again.outcome.state === "running" ? "Reading…" : "Read the ownership again"}
          </button>
          {again.outcome.state === "error" ? (
            <p role="alert" className="kyb-alert">
              {again.outcome.message}
            </p>
          ) : null}
          {reread !== undefined && reread.status === 200 ? (
            <ul className="kyb-owners" data-testid="bank-monitor-owners">
              {reread.ownership?.owners.map((owner) => (
                <li key={owner.name}>
                  {owner.name}: {percent(owner.bps)}
                </li>
              ))}
            </ul>
          ) : null}
          {reread !== undefined && reread.status !== 200 ? (
            <Refused what="Northwind has ended our access. We keep our decision record and can no longer refresh it, so we ask Northwind for its documents instead." />
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

/**
 * Step 12: what Alder Bank shows an examiner (`kyb/examiner`). Its own entries only: Brackenridge's
 * file and Northwind's own activity are not Alder's to show.
 */
export function KybExaminer() {
  const { outcome } = usePodState(loadFile, [BANK]);
  const file = outcome.state === "ok" ? outcome.value : undefined;
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    defineJourneyLedger();
    const calendar = createDemoCalendar();
    const make = () => {
      const element = document.createElement("journey-ledger") as JourneyLedger;
      element.configure(
        {
          ...businessKybLens(),
          app: BANK,
          calendar: { dayOf: (d) => calendar.dayOf(d), label: (d) => calendar.label(d) },
          holder: BUSINESS_KYB_HOLDER,
          registry: ORGS,
        },
        {
          compliance: KYB_COMPLIANCE.map((item) => ({ ...item }) as ComplianceItem),
          headingLevel: 2,
          steps: TOUR.filter((step) => ALDER_STEPS.includes(step.id)).map((step) => ({
            chapter: step.chapter,
            id: step.id,
            title: step.title,
            ...(step.clock ? { day: step.clock.day } : {}),
          })),
          view: "examiner",
        },
      );
      mount.current?.replaceChildren(element);
      return element;
    };
    let element = make();
    const stop = onEvent(
      (entry: LensEntry) => {
        if (onBanksFile(entry, BANK)) element.push(entry, { replayed: true });
      },
      { replay: true },
    );
    const stopReset = onReset(() => {
      element = make();
    });
    return () => {
      stop();
      stopReset();
      element.remove();
    };
  }, []);
  return (
    <div className="kyb">
      <Header title={`For the examiner: ${ENTITY.legalName}`} />
      <p>
        Prepared by {BANK_ANALYST.name}, {BANK_ANALYST.role}. These entries show what Northwind
        allowed and what Alder Bank read, checked and saved. A matching entry documents one step. It
        cannot establish full compliance or how long a record will be kept.
      </p>
      <div ref={mount} className="kyb-ledger" data-tour="kyb-journey-ledger" />
      {file?.record !== undefined ? <RecordCard file={{ ...file, record: file.record }} /> : null}
      {file?.review !== undefined ? <Review review={file.review} /> : null}
    </div>
  );
}
