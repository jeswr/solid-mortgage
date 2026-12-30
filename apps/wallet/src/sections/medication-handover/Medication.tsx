// AUTHORED-BY Claude Opus 5.5
/**
 * Cairn's medication-handover screens (flows.md section 5): Rosa's medicines and allergy with the
 * change history each change carries, the requests she answers (and her carer), the grants she
 * can withdraw, Alex's "Shared with me", and the access log with totals counted from the log.
 * Every clinical detail is fictional and none of it is clinical guidance.
 */
import "../moving-house/moving-house.css";
import "./medication.css";
import { isStatin } from "@mortgage/content/medication-handover/checks";
import {
  byTimeOfDay,
  dateLabel,
  nameOnly,
  purposeOf,
  signedBy,
  timesOf,
} from "@mortgage/content/medication-handover/clinical";
import { DAY, NOT_CLINICAL } from "@mortgage/content/medication-handover/facts";
import type {
  AllergyIntolerance,
  MedicationDispense,
  MedicationStatement,
  ProvenanceRecord,
} from "@mortgage/content/medication-handover/fhir";
import {
  approveMedGrants,
  expireMedGrants,
  type GrantRecord,
  isMedCode,
  M1_UNTIL_LABEL,
  MED_CODES,
  MED_GRANTS,
  type MedCode,
  pendingRequests,
  reviewMedGrants,
  UNTIL_WITHDRAWN,
  withdrawMedGrant,
} from "@mortgage/content/medication-handover/grants";
import { PHARMACY_SEES } from "@mortgage/content/medication-handover/labels";
import {
  type MedicationTotals,
  medicationTotals,
} from "@mortgage/content/medication-handover/ledger";
import { MEDICATION_HOLDER, medicationLens } from "@mortgage/content/medication-handover/mount";
import { prepareMedicationHandover } from "@mortgage/content/medication-handover/prepare";
import { TOUR } from "@mortgage/content/medication-handover/tour";
import { PodRequestError, type World } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import {
  declinedCodes,
  onDeclineChange,
  rememberDeclined,
  takeBackDeclined,
  wasDeclined,
} from "@mortgage/demo-kit/declined";
import { HOLDERS } from "@mortgage/demo-kit/holders";
import type { OrgSlug } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import { onEvent, onReset } from "@mortgage/pod-runtime";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "wouter";
import { Screen } from "../../App.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../../components/ui.tsx";
import { usePodData, useWallet } from "../../runtime.tsx";
import { endOnDecision, useTourStep } from "../../tour-link.ts";

const journey = () => import("@mortgage/content/medication-handover/journey");

const BACK = { href: "/health", label: "Health" };

let preparing: Promise<boolean> | undefined;

/** Bring the pods to the demo's start (once per page; it checks the pods first). */
function prepared<T extends World>(world: T): Promise<T> {
  preparing ??= prepareMedicationHandover(world).catch((error: unknown) => {
    preparing = undefined;
    throw error;
  });
  return preparing.then(() => world);
}

/** A run of a wallet action with its outcome shown, never swallowed. */
function useRun() {
  const { run } = useWallet();
  const [state, setState] = useState<{ running: boolean; error?: unknown; done?: string }>({
    running: false,
  });
  const go = (label: string, action: Parameters<typeof run>[0]) => {
    setState({ running: true });
    run(action).then(
      () => setState({ done: label, running: false }),
      (error: unknown) => setState({ error, running: false }),
    );
  };
  return { go, state };
}

/** Rosa's screens act for Rosa; the carer's screen for Alex. */
function NotThisHolder({ who }: { who: "alex" | "rosa" }) {
  const { switchHolder } = useWallet();
  const { short } = HOLDERS[who];
  return (
    <>
      <Empty>This screen is {short}'s.</Empty>
      <button type="button" className="button primary wide" onClick={() => switchHolder(who)}>
        Open it as {short}
      </button>
    </>
  );
}

/** What a list is drawn from: the medicines, why each changed, and what the pharmacy did. */
interface ListData {
  statements: readonly MedicationStatement[];
  history: readonly ProvenanceRecord[];
  dispenses: readonly MedicationDispense[];
}

interface Entry {
  statement: MedicationStatement;
  dosage: string;
  medicine: MedicationStatement["medicine"];
  /** The latest change, when a clinician has made one. */
  change: ProvenanceRecord | undefined;
  /** The pharmacy's hold, with what Rosa was told, while the medicine is still on the list. */
  hold: MedicationDispense | undefined;
}

const holdOn = (dispenses: readonly MedicationDispense[], statement: MedicationStatement) =>
  dispenses.find((d) => d.isHeld && d.medicine.rxcui === statement.medicine.rxcui);

function entriesOf({ statements, history, dispenses }: ListData): Entry[] {
  return statements
    .map((statement) => ({
      change: history
        .filter((record) => record.targets.some((target) => target.iri === statement.value))
        .at(-1),
      dosage: statement.dosage,
      hold: statement.isActive ? holdOn(dispenses, statement) : undefined,
      medicine: statement.medicine,
      statement,
    }))
    .sort(byTimeOfDay);
}

const badgeOf = ({ change, statement }: Entry): "New" | "Changed" | undefined =>
  change === undefined || !statement.isActive
    ? undefined
    : change.activity === "CREATE"
      ? "New"
      : "Changed";

function Why({ change }: { change: ProvenanceRecord }) {
  return (
    <p className="med-why">
      {change.why}{" "}
      <span className="muted small">
        {signedBy(change)}, {change.onBehalfOf.display}, {dateLabel(change.recorded)}
      </span>
    </p>
  );
}

/** ["Morning", "Evening"] → "Morning and evening". */
const sentenceOf = (times: readonly string[]) =>
  times.map((time, index) => (index === 0 ? time : time.toLowerCase())).join(" and ");

// The discharge list can contain both statins until the pharmacy or doctor resolves it.
const unresolved = (entries: readonly Entry[]) =>
  entries.filter((entry) => entry.statement.isActive && !entry.hold && isStatin(entry.medicine))
    .length > 1;

/** The list in one line: active medicines, holds and stops. */
function countLine(data: ListData): string {
  const entries = entriesOf(data);
  const held = entries.filter((entry) => entry.hold !== undefined);
  const taking = entries.filter((entry) => entry.statement.isActive).length - held.length;
  const stopped = entries.filter((entry) => !entry.statement.isActive);
  const count = (label: string, some: readonly Entry[]) =>
    some.length === 0
      ? ""
      : ` ${some.length} ${label}: ${some.map((entry) => entry.medicine.ingredient).join(" and ")}.`;
  return `${taking} medicines ${unresolved(entries) ? "listed as active" : "to take"}.${count("on hold", held)}${count("stopped", stopped)}`;
}

function TakeItem({ entry }: { entry: Entry }) {
  const { change, dosage, medicine } = entry;
  const badge = badgeOf(entry);
  const purpose = purposeOf(medicine);
  return (
    <li className="card med-card" data-testid={`med-${medicine.ingredient}`}>
      <p className="med-when">{sentenceOf(timesOf(dosage))}</p>
      <p className="med-name">
        <strong>{medicine.product}</strong>
        {badge !== undefined ? (
          <span className={`med-badge ${badge.toLowerCase()}`}>{badge}</span>
        ) : null}
      </p>
      <p>
        {dosage}
        {purpose === undefined ? null : <span className="muted"> · {purpose}</span>}
      </p>
      {change !== undefined ? <Why change={change} /> : null}
    </li>
  );
}

/** The list a patient or carer uses: what to take, through the day; then what stopped, and why. */
function TakeList({ data }: { data: ListData }) {
  const entries = entriesOf(data);
  const current = entries.filter((entry) => entry.statement.isActive && entry.hold === undefined);
  const held = entries.filter((entry) => entry.hold !== undefined);
  const stopped = entries.filter((entry) => !entry.statement.isActive);
  return (
    <>
      {unresolved(entries) ? (
        <>
          <h2 className="med-h2">On the discharge list</h2>
          <p className="notice">
            Two statins are listed. The care team needs to confirm which one was intended.
          </p>
        </>
      ) : (
        <h2 className="med-h2">Take now</h2>
      )}
      <ul className="mh-list" data-testid="med-take-now">
        {current.map((entry) => (
          <TakeItem key={entry.statement.value} entry={entry} />
        ))}
      </ul>
      {held.length > 0 ? (
        <>
          <h2 className="med-h2 stopped">On hold: do not take</h2>
          <ul className="mh-list" data-testid="med-held">
            {held.map(({ hold, medicine, statement }) => (
              <li
                key={statement.value}
                className="card med-card stopped"
                data-testid={`med-${medicine.ingredient}`}
              >
                <p className="med-name">
                  <strong>{medicine.product}</strong>
                </p>
                <p className="med-why">
                  {hold?.dosage}{" "}
                  <span className="muted small">
                    {hold?.performer.display},{" "}
                    {hold === undefined ? "" : dateLabel(hold.whenHandedOver)}. Your doctor can take
                    it off the list.
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {stopped.length > 0 ? (
        <>
          <h2 className="med-h2 stopped">Stopped: do not take</h2>
          <ul className="mh-list" data-testid="med-stopped">
            {stopped.map(({ change, medicine, statement }) => (
              <li
                key={statement.value}
                className="card med-card stopped"
                data-testid={`med-${medicine.ingredient}`}
              >
                <p className="med-name">
                  <strong>
                    <s>{medicine.product}</s>
                  </strong>
                </p>
                {change !== undefined ? <Why change={change} /> : <p>{statement.stopReason}</p>}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

function AllergyCard({ allergy }: { allergy: AllergyIntolerance }) {
  return (
    <li className="card med-card allergy" data-testid={`allergy-${allergy.substance.ingredient}`}>
      <p className="med-name">
        <strong>{allergy.substance.product}</strong>
      </p>
      <p>{allergy.notes.join(" ")}</p>
    </li>
  );
}

function Allergies({ allergies }: { allergies: readonly AllergyIntolerance[] }) {
  return (
    <>
      <h2 className="med-h2">Allergies</h2>
      <ul className="mh-list">
        {allergies.map((allergy) => (
          <AllergyCard key={allergy.value} allergy={allergy} />
        ))}
      </ul>
    </>
  );
}

interface HealthData {
  statements: MedicationStatement[];
  allergies: AllergyIntolerance[];
  history: ProvenanceRecord[];
  dispenses: MedicationDispense[];
}

/** One line under the title: whose list this is, and what has happened to it since. */
function listState(history: readonly ProvenanceRecord[]): string {
  const last = history.at(-1);
  if (last === undefined) return "You wrote this list yourself. Nobody has changed it.";
  return `Last changed ${dateLabel(last.recorded)} by ${nameOnly(last.author)}, ${last.onBehalfOf.display}.`;
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function granteeName(code: MedCode): string {
  const { to } = MED_GRANTS[code];
  return to === "alex" ? HOLDERS.alex.name : ORGS[to].organisation;
}

/** What a button calls them. */
function shortName(code: MedCode): string {
  const { to } = MED_GRANTS[code];
  return to === "alex" ? HOLDERS.alex.short : ORGS[to].short;
}

/** Step 1: Rosa's medicines and allergy, with each change's history. */
export function MedHealth() {
  const { holder } = useWallet();
  const { data, error } = usePodData<HealthData>(async (world) => {
    if (world.holder !== MEDICATION_HOLDER.id)
      return { allergies: [], dispenses: [], history: [], statements: [] };
    const j = await journey();
    await prepared(world);
    // The history first: the page's last read is the allergy, which completes the tour step.
    const history = await j.readProvenance(world, "rosa");
    const dispenses = await j.readDispenses(world, "rosa");
    const view = await j.openHealth(world);
    return { ...view, dispenses, history };
  });
  if (holder !== MEDICATION_HOLDER.id) {
    return (
      <Screen title="Health" page="Health">
        <NotThisHolder who="rosa" />
      </Screen>
    );
  }
  return (
    <Screen title="Health" page="Health">
      <p className="muted small">
        Your medicines and allergies, in your data vault.{" "}
        {data === undefined ? "" : `${listState(data.history)} `}
        {NOT_CLINICAL}
      </p>
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? <Loading what="your medicines" /> : null}
      {data !== undefined ? (
        <>
          <TakeList data={data} />
          <Allergies allergies={data.allergies} />
        </>
      ) : null}
    </Screen>
  );
}

interface RequestsData {
  pending: { code: MedCode; name: string; from: string }[];
  grants: GrantRecord[];
  /** What the hospital changed, and which of those it stopped. */
  changes: { record: ProvenanceRecord; stopped: boolean }[];
}

/** Who may be given access here, in the order they are asked about. */
const ASKED = ["M2", "M3", "M4"] as const;
type AskedCode = (typeof ASKED)[number];
const DECISION_TIME = "14:30";

async function endStay(world: World): Promise<void> {
  const day = Math.max(world.day, DAY.discharge);
  await expireMedGrants({ ...world, day }, DECISION_TIME);
}

async function loadGrants(world: World) {
  await prepared(world);
  // The last no can be saved just before the page closes. Finish the stay whether
  // Rosa comes back to Requests or goes straight to Access. Requires a signed discharge.
  if (ASKED.every(wasDeclined)) await endStay(world);
  return reviewMedGrants(world);
}

async function loadRequests(world: World): Promise<RequestsData> {
  const grants = await loadGrants(world);
  const active = new Set(grants.filter((g) => g.state === "active").map((g) => g.code));
  const requests = await pendingRequests(world);
  const pending = requests
    .filter((request) => isMedCode(request.grantCode) && !active.has(request.grantCode))
    .map((request) => ({
      code: request.grantCode as MedCode,
      from: request.assigneeIri,
      name: request.name,
    }));
  const j = await journey();
  const history = await j.readProvenance(world, "rosa");
  const stopped = new Set(
    (await j.readMedicationList(world, "rosa")).filter((s) => !s.isActive).map((s) => s.value),
  );
  const changes = history
    .filter((record) => record.onBehalfOf.display === ORGS.hospital.organisation)
    .map((record) => ({ record, stopped: stopped.has(record.targets[0]?.iri ?? "") }));
  return { changes, grants, pending };
}

const CHANGE_WORDS = { CREATE: "New", UPDATE: "Changed" } as const;

/** What the hospital changed, in three lines, above the question of who should see it. */
function HospitalChanges({ changes }: { changes: RequestsData["changes"] }) {
  const [first] = changes;
  if (first === undefined) return null;
  return (
    <section className="card med-changes" aria-labelledby="med-changes">
      <h2 id="med-changes">Your list changed on {dateLabel(first.record.recorded)}</h2>
      <ul data-testid="med-hospital-changes">
        {changes.map(({ record, stopped }) => (
          <li key={record.value}>
            <strong>{stopped ? "Stopped" : CHANGE_WORDS[record.activity]}:</strong>{" "}
            {record.targets[0]?.display}
          </li>
        ))}
      </ul>
      <p className="small">
        <Link href="/health">See the list, with the reasons</Link>
      </p>
    </section>
  );
}

/** What each grantee may do now, after the approval. */
function NowShared({ grants }: { grants: readonly GrantRecord[] }) {
  const active = grants.filter((grant) => grant.state === "active" && isMedCode(grant.code));
  // It replaces the request cards the visitor scrolled down to: bring it into view.
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    card.current?.scrollIntoView({ block: "center" });
  }, []);
  const hospital = grants.find((grant) => grant.code === "M1");
  return (
    <section ref={card} className="notice success" role="status" data-testid="med-approved">
      <strong>Approved. Who can see your list now</strong>
      <ul>
        {active.map((grant) => (
          <li key={grant.code}>
            <strong>{granteeName(grant.code as MedCode)}</strong>:{" "}
            {lowerFirst(MED_GRANTS[grant.code as MedCode].scope)}.
          </li>
        ))}
      </ul>
      {hospital !== undefined && hospital.state !== "active" ? (
        <p>
          {ORGS.hospital.organisation} no longer can: its access was for your stay. Its own chart of
          the stay remains with it.
        </p>
      ) : null}
    </section>
  );
}

/** What a no means for the one who gets it. */
const WITHOUT: Readonly<Record<AskedCode, string>> = {
  M2: "It cannot see your list, or check it before it gives you your medicines.",
  M3: "It cannot see your list, or what the hospital changed.",
  M4: "He cannot see your list.",
};

const END_LINKS = [
  { href: appUrl("welcome"), label: "All demos" },
  { href: appUrl("welcome", "watch/medication-handover"), label: "Watch the full handover" },
];

/** Step 3: answer the pharmacy's and the practice's requests, and add Alex as carer. */
export function MedRequests() {
  const { holder } = useWallet();
  const declined = useSyncExternalStore(onDeclineChange, declinedCodes);
  const { data, error } = usePodData(
    async (world) => (world.holder === MEDICATION_HOLDER.id ? loadRequests(world) : undefined),
    [...declined],
  );
  const { go, state } = useRun();
  const step = useTourStep();
  const resume = useRef<(() => Promise<void>) | undefined>(undefined);
  const active = (code: MedCode) =>
    data?.grants.some((g) => g.code === code && g.state === "active") ?? false;
  const open = ASKED.filter(
    (code) => !active(code) && (code === "M4" || data?.pending.some((p) => p.code === code)),
  );
  const ended = (code: AskedCode) =>
    data?.grants.some((grant) => grant.code === code && grant.state === "revoked");
  const refused = open.filter((code) => declined.has(code) || ended(code));
  const waiting = open.filter((code) => !refused.includes(code));
  const withdrawn = refused.some(ended);
  const allDeclined = refused.length === ASKED.length;
  const answered = ASKED.every((code) => active(code) || refused.includes(code));
  // The rest of the guided example depends on all three permissions. A refusal is a valid
  // stopping point, including on reload. The wallet still offers each individual choice.
  useEffect(() => {
    if (step !== "grants" || !answered || !refused.length || state.running) return;
    resume.current = endOnDecision({
      title:
        allDeclined && !withdrawn
          ? "Rosa declined all three requests"
          : "Rosa limited who can see her list",
      body: allDeclined
        ? "The pharmacy, the practice and Alex have no access. Rosa can still change her mind."
        : "Only the people Rosa approved can see her list. The full handover needs all three permissions.",
      links: END_LINKS,
    });
  }, [step, answered, allDeclined, withdrawn, refused.length, state.running]);
  if (holder !== MEDICATION_HOLDER.id) {
    return (
      <Screen title="Requests" page="Health requests" back={BACK}>
        <NotThisHolder who="rosa" />
      </Screen>
    );
  }
  const decline = (code: AskedCode) => {
    rememberDeclined(code);
    if (refused.length + 1 < ASKED.length) return;
    // The last no takes place at the same time as approval. The hospital's access
    // for the stay still ends, even though nobody else gets access.
    go("declined", endStay);
  };
  const approve = (codes: readonly MedCode[]) =>
    go("approved", async (world) => {
      await resume.current?.();
      resume.current = undefined;
      // Not before the discharge, whatever the clock says: that is what these requests follow.
      const day = Math.max(world.day, DAY.discharge);
      await approveMedGrants({ ...world, day }, codes, DECISION_TIME);
    });
  return (
    <Screen title="Requests" page="Health requests" back={BACK}>
      <p className="muted small">Choose who may see your list. You can withdraw it at any time.</p>
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? <Loading what="your requests" /> : null}
      {data !== undefined && waiting.length === 0 && ASKED.some(active) ? (
        <NowShared grants={data.grants} />
      ) : null}
      {data !== undefined && allDeclined ? (
        <section className="notice" role="status" data-testid="med-private">
          <strong>No new access</strong>
          <p>
            The pharmacy, the practice and Alex can’t read your list. You can change any answer
            below.
          </p>
          <Link href="/health/sharing">See who has access</Link>
        </section>
      ) : null}
      {data !== undefined ? <HospitalChanges changes={data.changes} /> : null}
      {data !== undefined && waiting.length > 0 ? (
        <section className="card" aria-labelledby="med-requests">
          <h2 id="med-requests">Waiting for you</h2>
          <ul className="mh-list">
            {waiting.map((code) => (
              <li
                key={code}
                className={code === "M4" ? "med-request med-carer" : "med-request"}
                data-testid={`med-request-${code}`}
              >
                <div className="card-head">
                  {code === "M4" ? null : <OrgBadge slug={MED_GRANTS[code].to as OrgSlug} />}
                  <div>
                    <p>
                      <strong>
                        {code === "M4"
                          ? `Add ${HOLDERS.alex.name}, my son, as my caregiver`
                          : granteeName(code)}
                      </strong>
                    </p>
                    <p className="small">{MED_GRANTS[code].scope}</p>
                    <p className="muted small">
                      Purpose: {MED_GRANTS[code].purpose} · {UNTIL_WITHDRAWN}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="button ghost"
                  disabled={state.running}
                  onClick={() => decline(code)}
                >
                  Decline {shortName(code)}
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="button primary wide"
            data-tour="wallet-med-approve"
            disabled={state.running}
            onClick={() => approve(waiting)}
          >
            {state.running
              ? "Approving…"
              : waiting.length < 3
                ? `Approve ${waiting.map(shortName).join(" and ")}`
                : "Approve"}
          </button>
        </section>
      ) : null}
      {data !== undefined && refused.length > 0 ? (
        <section
          className="card"
          aria-labelledby="med-declined"
          aria-live="polite"
          data-testid="med-declined"
        >
          <h2 id="med-declined">{withdrawn ? "No current access" : "You declined"}</h2>
          <ul className="mh-list">
            {refused.map((code) => (
              <li key={code} className="med-request">
                <p>
                  <strong>{granteeName(code)}</strong>:{" "}
                  {ended(code) ? "access ended." : "nothing was shared."} {WITHOUT[code]}
                </p>
                <button
                  type="button"
                  className="button ghost"
                  disabled={state.running}
                  onClick={() => {
                    // Only this explicit change of mind may clear a no. A group approval
                    // that was already running in another tab must never clear it.
                    takeBackDeclined([code]);
                    approve([code]);
                  }}
                >
                  Approve {shortName(code)} after all
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {state.error !== undefined ? <Problem error={state.error} /> : null}
    </Screen>
  );
}

function grantLine(record: GrantRecord): string {
  const code = record.code as MedCode;
  const until = code === "M1" ? M1_UNTIL_LABEL : UNTIL_WITHDRAWN;
  const state =
    record.state === "active"
      ? until
      : record.state === "expired"
        ? `Ended ${dateLabel(record.since)}`
        : `Withdrawn ${dateLabel(record.since)}`;
  return record.state === "active" ? `${MED_GRANTS[code].scope} · ${state}` : state;
}

/**
 * After the withdrawal: what the pharmacy keeps, what it no longer sees, and the refusal itself,
 * from the vault's log.
 */
function AfterPharmacy({ dispenses }: { dispenses: readonly MedicationDispense[] }) {
  const log = useLog();
  const withdrawal = log.findLastIndex(
    (entry) =>
      entry.source === "pod" &&
      entry.pod === "rosa" &&
      entry.kind === "write" &&
      entry.path === "/consents/m2-withdrawn",
  );
  const refused = log.findLast(
    (entry, index) =>
      withdrawal >= 0 &&
      index > withdrawal &&
      entry.source === "pod" &&
      entry.pod === "rosa" &&
      entry.kind === "denied" &&
      entry.path === "/medications/" &&
      entry.actor.org === "pharmacy" &&
      entry.actor.viaAgent,
  );
  return (
    <section className="card med-after" aria-labelledby="med-after" data-testid="med-after">
      <h2 id="med-after">What changed for {ORGS.pharmacy.organisation}</h2>
      {refused !== undefined ? (
        <p className="med-refused" role="status" data-testid="med-refused">
          It was told, tried your list again on {dateLabel(new Date(refused.at))}, and your vault
          refused.
        </p>
      ) : null}
      <h3>It no longer sees</h3>
      <ul>
        {PHARMACY_SEES.yes.map((item) => (
          <li key={item}>{item.replace(/^Her/, "Your")}, from now on</li>
        ))}
      </ul>
      <h3>It keeps its own records</h3>
      <ul>
        {dispenses.map((d) => (
          <li key={d.value}>
            {dateLabel(d.whenHandedOver)}: {d.medicine.product}
            {d.isHeld ? ", refill held" : `, ${d.quantity} tablets`}
          </li>
        ))}
        <li>Its records of earlier supplies</li>
      </ul>
      <h3>Your new pharmacy</h3>
      <p>
        A new pharmacy would need your permission to open this list. This demo ends before you
        choose one.
      </p>
    </section>
  );
}

/** Step 9: the grants on record; withdraw one. */
export function MedSharing() {
  const { holder } = useWallet();
  const declined = useSyncExternalStore(onDeclineChange, declinedCodes);
  const grants = usePodData(
    async (world) => (world.holder === MEDICATION_HOLDER.id ? loadGrants(world) : []),
    [...declined],
  );
  const pharmacyLeft =
    grants.data?.some((record) => record.code === "M2" && record.state === "revoked") === true;
  const dispenses = usePodData(
    async (world) =>
      pharmacyLeft ? (await journey()).readDispenses(world, MEDICATION_HOLDER.id) : [],
    [pharmacyLeft],
  );
  const { go, state } = useRun();
  if (holder !== MEDICATION_HOLDER.id) {
    return (
      <Screen title="Who can see it" page="Who can see your health record" back={BACK}>
        <NotThisHolder who="rosa" />
      </Screen>
    );
  }
  const shown = (grants.data ?? []).filter((record) => isMedCode(record.code));
  const withdrawn = shown.find(
    (record) => record.code === state.done && record.state === "revoked",
  );
  return (
    <Screen title="Who can see it" page="Who can see your health record" back={BACK}>
      {grants.error !== undefined ? <Problem error={grants.error} /> : null}
      {grants.data === undefined && grants.error === undefined ? (
        <Loading what="who can see your list" />
      ) : null}
      {pharmacyLeft ? <AfterPharmacy dispenses={dispenses.data ?? []} /> : null}
      {grants.data !== undefined && shown.length === 0 ? (
        <Empty>Nobody can see your health record.</Empty>
      ) : null}
      <ul className="mh-list">
        {MED_CODES.flatMap((code) => {
          const record = shown.find((candidate) => candidate.code === code);
          if (record === undefined) return [];
          const to = MED_GRANTS[code].to;
          return [
            <li key={code} className="card" data-testid={`med-grant-${code}`}>
              <div className="card-head">
                {to === "alex" ? null : <OrgBadge slug={to} />}
                <div>
                  <p>
                    <strong>{granteeName(code)}</strong>
                  </p>
                  <p className="small">{grantLine(record)}</p>
                </div>
              </div>
              {record.state === "active" && code !== "M1" ? (
                <button
                  type="button"
                  className="button revoke"
                  data-tour={code === "M2" ? "wallet-med-revoke-pharmacy" : undefined}
                  disabled={state.running}
                  onClick={() =>
                    go(code, async (world) => {
                      await withdrawMedGrant(world, code, "10:15");
                    })
                  }
                >
                  Withdraw {shortName(code)}
                </button>
              ) : null}
            </li>,
          ];
        })}
      </ul>
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      {withdrawn !== undefined && withdrawn.code !== "M2" ? (
        <div className="notice success" role="status">
          <strong>Access withdrawn</strong>
          <p>
            {withdrawn.code === "M4"
              ? "Alex could only read your list. He can no longer open it."
              : `${shortName("M3")} has been told. It keeps its own chart. It can no longer open your list.`}
          </p>
        </div>
      ) : null}
    </Screen>
  );
}

function listChanged(history: readonly ProvenanceRecord[]): string {
  const last = history.at(-1);
  return last === undefined
    ? "Nobody has changed it."
    : `Last changed ${dateLabel(last.recorded)} by ${nameOnly(last.author)}.`;
}

/** His page reads Rosa's list only once she has shared it, so a refusal means that she ended it. */
const isRefusal = (error: unknown): boolean =>
  error instanceof PodRequestError && (error.status === 401 || error.status === 403);

/** Step 8: Alex's "Shared with me": Rosa's medicines and allergies, read-only, under M4. */
export function MedSharedWithMe() {
  const { holder } = useWallet();
  const { data, error } = usePodData(async (world) =>
    world.holder === "alex" ? (await journey()).openSharedWithMe(world) : undefined,
  );
  if (holder !== "alex") {
    return (
      <Screen title="Shared with me" page="Shared with me">
        <NotThisHolder who="alex" />
      </Screen>
    );
  }
  return (
    <Screen title="Shared with me" page="Shared with me">
      <p className="muted small">
        Records your family shares with you. You can read them; you cannot change them.{" "}
        {NOT_CLINICAL}
      </p>
      {isRefusal(error) ? (
        <div className="notice refused" role="status" data-testid="med-ended">
          <strong>{HOLDERS.rosa.short} has ended your access to her list.</strong>
          <p>Ask her if you need to see it again.</p>
        </div>
      ) : error !== undefined ? (
        <Problem error={error} />
      ) : null}
      {data === undefined && error === undefined ? (
        <Loading what="what is shared with you" />
      ) : null}
      {data !== undefined && data.sharedBy.length === 0 ? (
        <Empty>Nothing is shared with you yet.</Empty>
      ) : null}
      {data !== undefined && data.sharedBy.length > 0 ? (
        <section
          aria-labelledby="med-shared"
          className="med-shared"
          data-testid="med-shared"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: this page has no link or button, so without a focus stop a keyboard cannot scroll the list
          tabIndex={0}
        >
          <h2 id="med-shared">{HOLDERS.rosa.name}'s medicines and allergies</h2>
          <p className="small">Read just now from her data vault. {listChanged(data.provenance)}</p>
          <p className="med-count" data-testid="med-count">
            {countLine({
              dispenses: data.dispenses,
              history: data.provenance,
              statements: data.statements,
            })}
          </p>
          <Allergies allergies={data.allergies} />
          <TakeList
            data={{
              dispenses: data.dispenses,
              history: data.provenance,
              statements: data.statements,
            }}
          />
        </section>
      ) : null}
    </Screen>
  );
}

/** Every entry of the pods' request log, now and as it grows (a restart empties it). */
function useLog(): LensEntry[] {
  const [entries, setEntries] = useState<LensEntry[]>([]);
  useEffect(() => {
    let buffer: LensEntry[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => setEntries([...buffer]);
    const stop = onEvent(
      (entry) => {
        buffer.push(entry);
        clearTimeout(timer);
        timer = setTimeout(flush, 50);
      },
      { replay: true },
    );
    const stopReset = onReset(() => {
      buffer = [];
      flush();
    });
    return () => {
      clearTimeout(timer);
      stop();
      stopReset();
    };
  }, []);
  return entries;
}

function Totals({ totals }: { totals: MedicationTotals }) {
  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
  const items: [string, number, string][] = [
    ["lists", totals.lists, plural(totals.lists, "medication list", "medication lists")],
    [
      "writers",
      totals.writers,
      plural(totals.writers, "organization wrote to it", "organizations wrote to it"),
    ],
    ["readers", totals.readers, plural(totals.readers, "reader", "readers")],
    ["changes", totals.changes, plural(totals.changes, "change", "changes")],
    ["attributed", totals.attributed, "recorded with a name and a reason"],
    ["denied", totals.denied, plural(totals.denied, "refused read", "refused reads")],
  ];
  return (
    <ul className="mh-totals" aria-label="Totals counted from the log">
      {items.map(([key, value, label]) => (
        <li key={key} data-metric={`medication-handover.${key}`} data-value={value}>
          <strong>{value}</strong> {label}
        </li>
      ))}
    </ul>
  );
}

/** Step 10: the access log, with totals counted from the same log. */
export function MedLedger() {
  const entries = useLog();
  const totals = medicationTotals(entries);
  const mount = useRef<HTMLDivElement>(null);
  const ledger = useRef<JourneyLedger | null>(null);
  const pushed = useRef(0);
  useEffect(() => {
    defineJourneyLedger();
    const element = document.createElement("journey-ledger") as JourneyLedger;
    const calendar = createDemoCalendar();
    element.configure(
      {
        ...medicationLens(),
        app: "wallet",
        calendar: { dayOf: (d) => calendar.dayOf(d), label: (d) => calendar.label(d) },
        holder: MEDICATION_HOLDER,
        registry: ORGS,
      },
      {
        headingLevel: 2,
        steps: TOUR.map((step) => ({
          chapter: step.chapter,
          id: step.id,
          title: step.title,
          ...(step.clock ? { day: step.clock.day } : {}),
        })),
      },
    );
    mount.current?.append(element);
    ledger.current = element;
    pushed.current = 0;
    return () => {
      element.remove();
      ledger.current = null;
    };
  }, []);
  useEffect(() => {
    const element = ledger.current;
    if (element === null) return;
    for (const entry of entries.slice(pushed.current)) element.push(entry, { replayed: true });
    pushed.current = entries.length;
  }, [entries]);
  return (
    <Screen title="Access log" page="Access log" back={BACK}>
      <p className="muted small">
        See who read or updated your list, who recorded each change and why, and any reads your
        vault refused.
      </p>
      <Totals totals={totals} />
      <div ref={mount} className="mh-ledger" data-tour="med-journey-ledger" />
    </Screen>
  );
}
