// AUTHORED-BY Claude Opus 5.6
/**
 * Cairn's motor-claim screens (flows.md section 7): Alex's claim file, as a draft and then saved
 * (step 1), the requests for the claim's grants (step 4), who saw which record (step 6), and the
 * end of Alex's part: the settlement, who can still open what, the last revoke, the matrix of
 * who saw what and the access log (step 10).
 *
 * The motor-claim functions take the grant lock themselves (content/mortgage/grant-lock.ts), so
 * they run through `runApart`, outside the wallet's own queue: each grant change waits for the
 * lock on its own, and the page does not hold it while Anvil's back office answers.
 */
import "./motor-claim.css";
import { type ClaimFileView, dateLabel } from "@mortgage/content/motor-claim/claim";
import { usd } from "@mortgage/content/motor-claim/estimate";
import {
  CAR,
  DAY,
  INCIDENT,
  OTHER_PARTY,
  PHOTOS,
  REPAIR_ORDER,
} from "@mortgage/content/motor-claim/facts";
import { MOTOR_CODES, MOTOR_GRANTS, motorGrants } from "@mortgage/content/motor-claim/grants";
import type { ClaimRequest } from "@mortgage/content/motor-claim/journey";
import {
  claimMatrix,
  type MatrixRow,
  type MotorClaimTotals,
  motorClaimTotals,
  NOT_FOR_THE_REPAIRER,
  PARTIES,
  type Party,
  type Touch,
} from "@mortgage/content/motor-claim/ledger";
import { MOTOR_CLAIM_HOLDER, motorClaimLens } from "@mortgage/content/motor-claim/mount";
import { type PhotoFile, photoFiles } from "@mortgage/content/motor-claim/photos";
import { TOUR } from "@mortgage/content/motor-claim/tour";
import { ORGS } from "@mortgage/content/orgs";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import {
  onDeclineChange,
  rememberDeclined,
  takeBackDeclined,
  wasDeclined,
} from "@mortgage/demo-kit/declined";
import { appUrl } from "@mortgage/demo-kit/urls";
import { defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import { onEvent, onReset } from "@mortgage/pod-runtime";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Screen } from "../../App.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../../components/ui.tsx";
import { usePodData, useWallet, type WalletWorld } from "../../runtime.tsx";
import { endOnDecision, useTourStep } from "../../tour-link.ts";

const journey = () => import("@mortgage/content/motor-claim/journey");

const BACK = { href: "/claim", label: "Car claim" };

/** A world on a fixed day of the claim: the documents carry that day's time. */
const onDay = (world: WalletWorld, day: number): WalletWorld => ({ ...world, day });

/** A motor-claim action with its outcome shown, never swallowed (see the module comment). */
function useRun() {
  const { runApart } = useWallet();
  const [state, setState] = useState<{ running: boolean; error?: unknown; done?: unknown }>({
    running: false,
  });
  const go = (action: (world: WalletWorld) => Promise<unknown>) => {
    setState({ running: true });
    runApart(action).then(
      (done) => setState({ done: done ?? true, running: false }),
      (error: unknown) => setState({ error, running: false }),
    );
  };
  return { go, state, reset: () => setState({ running: false }) };
}

const photoSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

interface ClaimScreenData {
  file: ClaimFileView;
  photos: { url: string; svg: string; caption: string }[];
  /** The photos on the draft, with the date of the day they were taken. */
  draft: PhotoFile[];
}

async function loadClaim(world: WalletWorld): Promise<ClaimScreenData> {
  const { openNewClaim } = await journey();
  const { readPhoto } = await import("@mortgage/content/motor-claim/claim");
  const file = await openNewClaim(world);
  const photos = [];
  for (const url of file.incident?.photos ?? []) {
    const caption = PHOTOS.find((photo) => url.endsWith(photo.file))?.caption ?? "Photo";
    photos.push({ caption, svg: await readPhoto(world, "alex", url), url });
  }
  return { draft: photoFiles(dateLabel(world.calendar.clock(DAY.incident))), file, photos };
}

const dateTime = (date: Date) =>
  date.toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    timeZone: "UTC",
  });

function PhotoList({
  photos,
  label,
}: {
  photos: readonly { svg: string; caption: string }[];
  label: string;
}) {
  return (
    <ul className="mc-photos" aria-label={label}>
      {photos.map((photo) => (
        <li key={photo.caption}>
          <img src={photoSrc(photo.svg)} alt={photo.caption} />
          <span>{photo.caption}</span>
        </li>
      ))}
    </ul>
  );
}

/** What just happened. It scrolls into view when it appears after an action further down. */
function Result({
  title,
  testId,
  children,
}: {
  title: string;
  testId: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  // In braces: some browsers return a promise here, which React would take for a clean-up.
  useEffect(() => {
    box.current?.scrollIntoView?.({ block: "center" });
  }, []);
  return (
    <div className="notice success" role="status" data-testid={testId} ref={box}>
      <strong>{title}</strong>
      <p>{children}</p>
    </div>
  );
}

const UNDATED = photoFiles();

/** Step 1 before it is saved: what Alex has entered, to read and change. */
function Draft({ photos, ready }: { photos: readonly PhotoFile[]; ready: boolean }) {
  const { go, state } = useRun();
  const [what, setWhat] = useState<string>(INCIDENT.description);
  const missing = what.trim() === "";
  return (
    <section className="card" aria-labelledby="mc-new">
      <div className="mc-draft-head">
        <h2 id="mc-new">New claim file</h2>
        <span className="mc-pill mc-pill-none">Draft, not saved</span>
      </div>
      <dl className="fields">
        <div className="field">
          <dt>Car</dt>
          <dd>
            {CAR.color} {CAR.name}
          </dd>
        </div>
        <div className="field">
          <dt>Where</dt>
          <dd>{INCIDENT.location}</dd>
        </div>
        <div className="field">
          <dt>When</dt>
          <dd>Today, 8:40 AM</dd>
        </div>
      </dl>
      <label className="mc-label" htmlFor="mc-what">
        What happened
      </label>
      <textarea
        id="mc-what"
        className="mc-text"
        rows={5}
        value={what}
        disabled={state.running}
        aria-invalid={missing}
        aria-describedby={missing ? "mc-what-required" : undefined}
        onChange={(event) => setWhat(event.target.value)}
      />
      {missing ? (
        <p id="mc-what-required" role="alert">
          Describe what happened before starting your claim.
        </p>
      ) : null}
      <PhotoList photos={photos} label="Photos to add" />
      <h3 className="mc-sub">The other driver</h3>
      <dl className="fields">
        <div className="field">
          <dt>Name</dt>
          <dd>
            {OTHER_PARTY.name}, {OTHER_PARTY.telephone}
          </dd>
        </div>
        <div className="field">
          <dt>Car</dt>
          <dd>
            {OTHER_PARTY.vehicle.name}, {OTHER_PARTY.vehicle.plate}
          </dd>
        </div>
        <div className="field">
          <dt>Insurer</dt>
          <dd>
            {OTHER_PARTY.insurerName}, {OTHER_PARTY.policyNumber}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        className="button primary wide"
        data-tour="wallet-mc-start"
        disabled={!ready || missing || state.running}
        onClick={() =>
          go(async (world) =>
            (await journey()).startClaimFile(onDay(world, DAY.incident), { description: what }),
          )
        }
      >
        {ready ? (state.running ? "Saving…" : "Start claim") : "Opening your data vault…"}
      </button>
      <p className="muted small">Saves these to your data vault. Nothing is sent to anyone.</p>
      {state.error !== undefined ? <Problem error={state.error} /> : null}
    </section>
  );
}

/** What the claim has cost, and who pays it: Wrenfield's letter, in Alex's vault. */
function Settlement({ file }: { file: ClaimFileView | undefined }) {
  if (file?.settlement === undefined) return null;
  return (
    <section className="card" aria-labelledby="mc-letter" data-testid="mc-settlement">
      <h2 id="mc-letter">Settlement letter from Wrenfield</h2>
      <p>{file.settlement.description}</p>
      <p className="muted small">{dateLabel(file.settlement.issued)}. Amounts are illustrative.</p>
    </section>
  );
}

function AddedByOthers({ file }: { file: ClaimFileView }) {
  const rows: [string, string, string | undefined][] = [
    ["Damage report", "Wrenfield Mutual", file.damageReport?.damage.join(". ")],
    [
      "Repair estimate",
      "Anvil Collision Repair",
      file.estimate && `${file.estimate.estimateNumber}, ${usd(file.estimate.totalUsd)}`,
    ],
    [
      "Repair invoice",
      "Anvil Collision Repair",
      file.invoice && `${file.invoice.invoiceNumber}, ${usd(file.invoice.totalUsd)}`,
    ],
  ];
  if (rows.every(([, , value]) => value === undefined)) return null;
  return (
    <section className="card" aria-labelledby="mc-added">
      <h2 id="mc-added">Added by others</h2>
      <ul className="mc-added">
        {rows.map(([what, who, value]) =>
          value === undefined ? null : (
            <li key={what}>
              <strong>{what}</strong> <span className="muted small">{who}</span>
              <br />
              {value}
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

/** What happened, as Alex wrote it. It is Alex's report, so Alex can change it at any time. */
function WhatHappened({ description, seen }: { description: string; seen: boolean }) {
  const { go, state, reset } = useRun();
  const [text, setText] = useState<string | undefined>();
  if (text === undefined || state.done !== undefined)
    return (
      <>
        <p>{description}</p>
        {state.done === description ? (
          <p className="small" role="status" data-testid="mc-report-changed">
            <strong>Your change is saved.</strong>{" "}
            {seen
              ? "Wrenfield keeps a copy of the version it read. It can see that the report has changed while it has access."
              : "Anyone with access to your report will see this version when they next open it."}
          </p>
        ) : null}
        <button
          type="button"
          className="button ghost"
          onClick={() => {
            reset();
            setText(description);
          }}
        >
          Change your report
        </button>
      </>
    );
  return (
    <>
      <label className="mc-label" htmlFor="mc-change">
        What happened
      </label>
      <textarea
        id="mc-change"
        className="mc-text"
        rows={5}
        value={text}
        disabled={state.running}
        onChange={(event) => setText(event.target.value)}
      />
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      <div className="actions">
        <button
          type="button"
          className="button ghost"
          disabled={state.running}
          onClick={() => setText(undefined)}
        >
          Cancel
        </button>
        <button
          type="button"
          className="button primary"
          disabled={state.running || text.trim() === "" || text.trim() === description}
          onClick={() =>
            go(async (world) => {
              await (await journey()).changeReport(world, text);
              // Only confirm the change alongside the matching report read back from the vault.
              return text.trim();
            })
          }
        >
          {state.running ? "Saving…" : "Save change"}
        </button>
      </div>
    </>
  );
}

/** Step 1: the claim file in Alex's pod. */
export function MotorClaimFile() {
  const { data, error } = usePodData(loadClaim);
  const file = data?.file;
  const incident = file?.incident;
  const awaitingAssessment =
    file !== undefined && file.damageReport === undefined && file.settlement === undefined;
  return (
    <Screen title="Car claim" page="Car claim">
      {error !== undefined ? <Problem error={error} /> : null}
      {incident === undefined ? (
        <Draft photos={data?.draft ?? UNDATED} ready={data !== undefined} />
      ) : null}
      {incident !== undefined && awaitingAssessment ? (
        <Result title="Saved in your data vault" testId="mc-saved">
          Your report, two photos and the other driver's details. Check the Access tab to see who
          can open them.
        </Result>
      ) : null}
      <Settlement file={file} />
      {incident !== undefined ? (
        <section className="card" aria-labelledby="mc-incident" data-testid="mc-incident">
          <h2 id="mc-incident">Incident report</h2>
          <dl className="fields">
            <div className="field">
              <dt>When</dt>
              <dd>{dateTime(incident.occurredAt)}</dd>
            </div>
            <div className="field">
              <dt>Where</dt>
              <dd>{incident.location}</dd>
            </div>
            <div className="field">
              <dt>Car</dt>
              <dd>
                {incident.vehicle.color} {incident.vehicle.name}
              </dd>
            </div>
          </dl>
          <WhatHappened
            description={incident.description}
            seen={file?.damageReport !== undefined}
          />
        </section>
      ) : null}
      {data !== undefined && data.photos.length > 0 ? (
        <PhotoList photos={data.photos} label="Photos in your data vault" />
      ) : null}
      {file?.otherParty !== undefined ? (
        <section className="card" aria-labelledby="mc-other">
          <h2 id="mc-other">The other driver</h2>
          <dl className="fields">
            <div className="field">
              <dt>Name</dt>
              <dd>
                {file.otherParty.name}, {file.otherParty.telephone}
              </dd>
            </div>
            <div className="field">
              <dt>Car</dt>
              <dd>
                {file.otherParty.vehicle.name}, {file.otherParty.vehicle.plate}
              </dd>
            </div>
            <div className="field">
              <dt>Insurer</dt>
              <dd>
                {file.otherParty.insurerName}, {file.otherParty.policyNumber}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}
      {file !== undefined ? <AddedByOthers file={file} /> : null}
    </Screen>
  );
}

const STATE_TEXT = {
  active: "Allowed",
  expired: "Ended",
  none: "Not given",
  pending: "Asking",
  revoked: "Ended by you",
} as const;

/** Step 4: the requests for the claim's grants, the one that needs an answer first. */
export function MotorClaimRequests() {
  const requests = usePodData(async (world) => (await journey()).claimRequests(world));
  const { go, state } = useRun();
  const declined = useSyncExternalStore(onDeclineChange, () => wasDeclined("C2"));
  const step = useTourStep();
  const resume = useRef<(() => Promise<void>) | undefined>(undefined);
  useEffect(() => {
    if (step !== "repairer-consent" || !declined || state.running) return;
    resume.current = endOnDecision({
      title: "Alex declined the repair shop's request",
      body: "Anvil cannot see the damage report or photos. It needs them to prepare an estimate.",
      links: [
        { href: appUrl("welcome"), label: "All demos" },
        { href: appUrl("welcome", "watch/motor-claim"), label: "Watch the full claim" },
      ],
    });
  }, [step, declined, state.running]);
  // The repairer's first: it is the one answered here, and it stays put once given.
  const rows = [...(requests.data ?? [])].reverse();
  return (
    <Screen title="Requests" page="Claim requests" back={BACK}>
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      {state.done !== undefined ? (
        <Result title={`Anvil has opened your repair job, ${REPAIR_ORDER}`} testId="mc-approved">
          It can read the damage report and the photos until the job is complete. You still sign for
          the repair itself when you drop the car off.
        </Result>
      ) : null}
      {requests.error !== undefined ? <Problem error={requests.error} /> : null}
      {requests.data === undefined && requests.error === undefined ? (
        <Loading what="your requests" />
      ) : null}
      {requests.data !== undefined && requests.data.length === 0 ? (
        <Empty>No requests yet. Report the claim to Wrenfield Mutual first.</Empty>
      ) : null}
      <ul className="mc-list">
        {rows.map((row: ClaimRequest) => {
          const spec = MOTOR_GRANTS[row.code];
          const repairer = row.code === "C2";
          const terms =
            row.state === "active"
              ? { read: "Can read", add: "Can add", limit: "Ends" }
              : { read: "Asked to read", add: "Asked to add", limit: "Time limit" };
          return (
            <li key={row.url} className="card" data-testid={`mc-request-${row.code.toLowerCase()}`}>
              <div className="card-head">
                <OrgBadge slug={spec.to} />
                <div>
                  <p>
                    <strong>{ORGS[spec.to].organisation}</strong>
                  </p>
                  <p className="muted small">
                    {repairer ? "Body shop Wrenfield referred you to" : "Your car insurer"}
                  </p>
                </div>
                <span className={`mc-pill mc-pill-${row.state}`}>
                  {row.state === "pending" && repairer && declined
                    ? "Declined"
                    : STATE_TEXT[row.state]}
                </span>
              </div>
              {repairer ? (
                <dl className="mc-terms">
                  <dt>{terms.read}</dt>
                  <dd>Damage report, photos</dd>
                  <dt>{terms.add}</dt>
                  <dd>New documents, such as its estimate and invoice</dd>
                  <dt>Cannot see</dt>
                  <dd>Your license, your policy, your report, the other driver's details</dd>
                  <dt>{terms.limit}</dt>
                  <dd>When the job is complete</dd>
                </dl>
              ) : (
                <dl className="mc-terms">
                  <dt>{terms.read}</dt>
                  <dd>Driver's license, auto policy, this claim file</dd>
                  <dt>{terms.add}</dt>
                  <dd>New documents, such as its damage report and settlement letter</dd>
                  <dt>Cannot change</dt>
                  <dd>Your report, your photos or the other driver's details</dd>
                  <dt>{terms.limit}</dt>
                  <dd>When the claim closes, or when you end it</dd>
                </dl>
              )}
              {row.state === "pending" && repairer ? (
                <>
                  {declined ? (
                    <p className="small" role="status" data-testid="mc-declined">
                      <strong>Not shared.</strong> Anvil can open nothing of yours, so it cannot
                      price the repair. Its request stays here if you change your mind.
                    </p>
                  ) : null}
                  <div className="actions">
                    {declined ? null : (
                      <button
                        type="button"
                        className="button ghost"
                        disabled={state.running}
                        onClick={() => {
                          rememberDeclined("C2");
                        }}
                      >
                        Decline
                      </button>
                    )}
                    <button
                      type="button"
                      className="button primary"
                      data-tour="wallet-mc-approve-repairer"
                      disabled={state.running}
                      onClick={() =>
                        go(async (world) => {
                          await resume.current?.();
                          const result = await (await journey()).approveRepairer(
                            onDay(world, DAY.desk),
                          );
                          takeBackDeclined(["C2"]);
                          return result;
                        })
                      }
                    >
                      {state.running ? "Approving…" : "Approve"}
                    </button>
                  </div>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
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

/** What a party did with a record in a word, and a second word when the vault refused it once. */
function touchWords(touch: Touch): string[] {
  return [
    ...(touch.wrote ? ["Added"] : touch.read ? ["Read"] : []),
    ...(touch.refused ? ["Refused"] : []),
  ];
}

const PARTY_NAMES: Readonly<Record<Party, string>> = {
  alex: "Alex",
  insurer: ORGS.insurer.short,
  repairer: ORGS.repairer.short,
};

/** Three parties by record, counted from the vault's log. A record nobody touched yet is left out. */
function Matrix({ rows }: { rows: readonly MatrixRow[] }) {
  const shown = rows.filter((row) =>
    PARTIES.some((party) => touchWords(row.parties[party]).length > 0),
  );
  if (shown.length === 0) return <p className="muted">Nothing opened yet.</p>;
  return (
    <table className="mc-seen" data-testid="mc-seen">
      <caption className="mc-sr">Who read or added each record of the claim</caption>
      <thead>
        <tr>
          <th scope="col">Record</th>
          {PARTIES.map((party) => (
            <th key={party} scope="col">
              {PARTY_NAMES[party]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {shown.map((row) => (
          <tr key={row.path}>
            <th scope="row">{row.label}</th>
            {PARTIES.map((party) => {
              const words = touchWords(row.parties[party]);
              return (
                <td key={party}>
                  {words.length === 0 ? (
                    <span className="mc-never">Not seen</span>
                  ) : (
                    words.map((word) => (
                      <span key={word} className={`mc-touch mc-touch-${word.toLowerCase()}`}>
                        {word}
                      </span>
                    ))
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Step 6: who opened which record, from the log. */
export function MotorClaimSeen() {
  const log = useLog();
  const totals = motorClaimTotals(log);
  return (
    <Screen title="Who saw what" page="Who saw what" back={BACK}>
      <section className="card" aria-labelledby="mc-not-seen">
        <h2 id="mc-not-seen">Anvil has not seen</h2>
        <ul className="mc-not-seen" data-testid="mc-not-seen">
          {NOT_FOR_THE_REPAIRER.map((item) => (
            <li key={item.path}>
              {item.label}
              {totals.notSeen.includes(item.label) ? "" : " (read)"}
            </li>
          ))}
        </ul>
        <p
          className="small"
          data-metric="motor-claim.repairer-things"
          data-value={totals.repairerThings}
        >
          {totals.repairerThings === 0
            ? "Anvil has read nothing yet."
            : "It read the damage report and the photos, all it needs to price the repair. You have not given it permission for anything else."}
        </p>
      </section>
      <Matrix rows={claimMatrix(log)} />
      <p className="muted small">
        Counted from the log this demo keeps of every request to the vault. "Added" means that party
        put the record there. Your wallet added the license and the policy when they were issued to
        you.
      </p>
    </Screen>
  );
}

function Totals({ totals }: { totals: MotorClaimTotals }) {
  const items: [string, number, string][] = [
    ["parties", totals.parties, "parties used the claim file"],
    ["denied", totals.denied, totals.denied === 1 ? "request refused" : "requests refused"],
  ];
  return (
    <ul className="mc-totals" aria-label="Totals counted from the log">
      {items.map(([key, value, label]) => (
        <li key={key} data-metric={`motor-claim.${key}`} data-value={value}>
          <strong>{value}</strong> {label}
        </li>
      ))}
    </ul>
  );
}

async function loadSharing(world: WalletWorld) {
  const { readClaimFile } = await import("@mortgage/content/motor-claim/claim");
  const records = await motorGrants(world);
  const file = await readClaimFile(world);
  const grants = MOTOR_CODES.map((code) => ({
    code,
    state: records.find((record) => record.code === code)?.state ?? ("none" as const),
  }));
  return { file, grants };
}

/** What each permission is for, and what its end leaves behind, in a line. */
const SHARING: Readonly<Record<(typeof MOTOR_CODES)[number], { what: string; ended: string }>> = {
  C1: {
    ended: "Can no longer open the license or the claim file.",
    what: "Reads your license, policy and claim file, for this claim.",
  },
  C2: {
    ended: "Ended when the job was completed. Can no longer open anything of yours.",
    what: "Reads the damage report and photos, for this repair.",
  },
  P1: { ended: "", what: "Keeps your auto policy up to date, while you are insured with it." },
};

/**
 * Step 10: the grants, the end of Wrenfield's claim access, and the access log. Alex ends the
 * access; only Wrenfield can close its claim, which stays open while it recovers the money. Before
 * Wrenfield has settled, which Alex knows from its letter, ending the access stops the claim, and
 * Alex can share again.
 */
export function MotorClaimSharing() {
  const grants = usePodData(loadSharing);
  const { go, state } = useRun();
  const entries = useLog();
  const totals = motorClaimTotals(entries);
  const mount = useRef<HTMLDivElement>(null);
  const ledger = useRef<JourneyLedger | null>(null);
  const pushed = useRef(0);
  useEffect(() => {
    defineJourneyLedger();
    const element = document.createElement("journey-ledger") as JourneyLedger;
    const calendar = createDemoCalendar();
    element.configure(
      {
        ...motorClaimLens(),
        app: "wallet",
        calendar: { dayOf: (d) => calendar.dayOf(d), label: (d) => calendar.label(d) },
        holder: MOTOR_CLAIM_HOLDER,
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
  const c1 = grants.data?.grants.find((row) => row.code === "C1");
  const ended = c1?.state === "revoked";
  const settled = grants.data?.file.settlement !== undefined;
  const whoSaw = (
    <>
      <h2 className="mc-heading">Who saw what</h2>
      <Matrix rows={claimMatrix(entries)} />
      <Totals totals={totals} />
      <p className="muted small">
        Counted from the log this demo keeps of every request to the vault. Your wallet added the
        license and the policy when they were issued to you.
      </p>
    </>
  );
  return (
    <Screen
      title={ended ? "Wrenfield's access has ended" : "Who can open your claim"}
      page="Access to your claim"
      back={BACK}
    >
      {grants.error !== undefined ? <Problem error={grants.error} /> : null}
      {grants.data === undefined && grants.error === undefined ? (
        <Loading what="your claim" />
      ) : null}
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      {c1?.state === "active" && state.done === "shared" ? (
        <Result title="Shared again with Wrenfield" testId="mc-shared-again">
          {settled
            ? "It has checked Anvil's invoice and approved its share."
            : "It can carry on with your claim."}
        </Result>
      ) : null}
      {ended && !settled ? (
        <>
          <Result title="Wrenfield can no longer open your claim file" testId="mc-stopped">
            Your claim has stopped. Wrenfield keeps what it had already read, but it cannot read the
            estimate or pay for the repair until you share again.
          </Result>
          <button
            type="button"
            className="button primary wide"
            disabled={state.running}
            onClick={() =>
              go(async (world) => {
                await (await journey()).shareAgain(world);
                return "shared";
              })
            }
          >
            {state.running ? "Sharing…" : "Share again with Wrenfield"}
          </button>
          <p className="muted small">
            On the same terms: your license, your policy and this claim file, until the claim closes
            or you end it.
          </p>
        </>
      ) : null}
      {ended && settled ? (
        <Result title="Wrenfield can no longer open your claim file" testId="mc-closed">
          It keeps its own claim open while it recovers the money from Pellmore, working from its
          own copies. It can no longer open your license either, but can still read the policy it
          issued to you.
        </Result>
      ) : null}
      {ended ? whoSaw : null}
      <Settlement file={grants.data?.file} />
      {c1 !== undefined && !ended ? (
        <>
          <button
            type="button"
            className="button revoke wide"
            data-tour="wallet-mc-close"
            disabled={state.running || c1.state !== "active"}
            onClick={() =>
              go(async (world) =>
                (await journey()).closeClaim(settled ? onDay(world, DAY.close) : world),
              )
            }
          >
            {state.running ? "Ending…" : "End Wrenfield's access"}
          </button>
          <p className="muted small">
            {settled
              ? "Wrenfield has approved its share of the bill. It can no longer open the claim file or your license after this. Its own claim stays open while it recovers the money from Pellmore."
              : "Wrenfield has not finished your claim. If you end its access now, it cannot read the estimate and your claim will stop until you share again."}
          </p>
        </>
      ) : null}
      {grants.data === undefined ? null : (
        <h2 className="mc-heading">Who can still open your records</h2>
      )}
      <ul className="mc-list">
        {(grants.data?.grants ?? []).map((row) => {
          const spec = MOTOR_GRANTS[row.code];
          const text = SHARING[row.code];
          const ended = row.state === "expired" || row.state === "revoked";
          return (
            <li key={row.code} className="card" data-testid={`mc-grant-${row.code.toLowerCase()}`}>
              <div className="card-head">
                <OrgBadge slug={spec.to} />
                <div>
                  <p>
                    <strong>
                      {ORGS[spec.to].short}, {spec.name.toLowerCase()}
                    </strong>
                  </p>
                  <p className="muted small">{ended ? text.ended : text.what}</p>
                </div>
                <span className={`mc-pill mc-pill-${row.state}`}>{STATE_TEXT[row.state]}</span>
              </div>
            </li>
          );
        })}
      </ul>
      {ended ? null : whoSaw}
      <h2 className="mc-heading">Every request, day by day</h2>
      <div ref={mount} className="mc-ledger" data-tour="mc-journey-ledger" />
    </Screen>
  );
}
