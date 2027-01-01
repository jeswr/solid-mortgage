// AUTHORED-BY Claude Opus 5.5
// AUTHORED-BY Codex GPT-6
/**
 * Cairn's business KYB screens (flows.md section 3): Northwind Logistics' credentials drawer,
 * the two banks' requests (K1, K2), the in-browser ownership proof for Brackenridge, the grants
 * with the withdrawal of Brackenridge's, and Northwind's own access log. Jordan Blake, the managing
 * member, operates Northwind's pod in the wallet. (The examiner view is Alder Bank's: `apps/bank`.)
 */
import "./business-kyb.css";
import { DAY, ENTITY, percent } from "@mortgage/content/business-kyb/facts";
import {
  KYB_GRANT_CODES,
  KYB_GRANTS,
  type KybGrantCode,
  type KybGrantRecord,
} from "@mortgage/content/business-kyb/grants";
import { BUSINESS_KYB_HOLDER, businessKybLens } from "@mortgage/content/business-kyb/mount";
import type { KybPresentation, PreDecision } from "@mortgage/content/business-kyb/proof";
import { TOUR } from "@mortgage/content/business-kyb/tour";
import { ORGS } from "@mortgage/content/orgs";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { checkDecision, declineSharing } from "@mortgage/demo-kit/decision";
import { takeBackDeclined } from "@mortgage/demo-kit/declined";
import { defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import { onEvent, onReset } from "@mortgage/pod-runtime";
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { Screen } from "../../App.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../../components/ui.tsx";
import { usePodData, useWallet, type WalletWorld } from "../../runtime.tsx";
import { currentStepId } from "../../tour-link.ts";
import { AnswerButtons, Declined, useRequestAnswers } from "./RequestAnswer.tsx";
import { single } from "./single.ts";

const journey = () => import("@mortgage/content/business-kyb/journey");

const BACK = { href: "/kyb", label: "Northwind" };

/** A run of a wallet action with its outcome shown, never swallowed. */
function useRun<T>() {
  const { run } = useWallet();
  const [state, setState] = useState<{ running: boolean; error?: unknown; done?: T }>({
    running: false,
  });
  const go = (action: (world: WalletWorld) => Promise<T>) => {
    setState({ running: true });
    run(action).then(
      (done) => setState({ done, running: false }),
      (error: unknown) => setState({ error, running: false }),
    );
  };
  return { go, state };
}

/** The day a request's access would end, were it approved on the day the bank asks. */
const endsOn = (code: KybGrantCode) => {
  const from = code === "K1" ? DAY.onboarding : DAY.credit;
  const day = createDemoCalendar().date(from + KYB_GRANTS[code].validDays);
  return dateOnly(new Date(`${day}T00:00:00Z`));
};

const SHARED = ["Company identity", "Who may sign", "Ownership record"] as const;

const dateOnly = (date: Date | undefined) =>
  date === undefined
    ? "–"
    : date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
      });

// --- Step 1: the credentials drawer -------------------------------------------------------------

/** Step 1: Northwind's credentials drawer (`kyb`). */
export function KybHome() {
  const { data, error } = usePodData(async (world) => (await journey()).openVault(world));
  const empty =
    data !== undefined &&
    data.identity === undefined &&
    data.officers === undefined &&
    data.ownership === undefined;
  return (
    <Screen title="Northwind" page="Northwind Logistics">
      <p className="muted small">
        {ENTITY.legalName}, {ENTITY.address.addressLocality}. {ENTITY.business}. This is the
        company's own data vault, run by Jordan Blake, managing member.
      </p>
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? (
        <Loading what="Northwind's credentials" />
      ) : null}
      {data !== undefined ? (
        <section className="card" aria-labelledby="kyb-asked" data-testid="kyb-asked">
          <h2 id="kyb-asked">What a bank will ask</h2>
          <ul className="kyb-asked">
            {(
              [
                ["Who is the company?", data.identity],
                ["Who may sign for it?", data.officers],
                ["Who owns it?", data.ownership],
              ] as const
            ).map(([question, held]) => (
              <li key={question}>
                <span>{question}</span>
                <span className={held === undefined ? "kyb-tag" : "kyb-tag held"}>
                  {held === undefined ? "Nothing signed yet" : "Signed by the register"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {empty ? (
        <section className="card" aria-labelledby="kyb-plans">
          <h2 id="kyb-plans">Coming up</h2>
          <ul className="kyb-plain">
            <li>Alder Bank: open a business checking account</li>
            <li>Brackenridge Bank: apply for a credit line</li>
          </ul>
          <p className="muted small">
            A bank may ask for formation papers, ownership details and identification. In this demo,
            Northwind chooses which bank can read each set of signed records.
          </p>
        </section>
      ) : null}
      {data?.identity !== undefined ? (
        <section className="card" aria-labelledby="kyb-identity" data-testid="kyb-held-identity">
          <h2 id="kyb-identity">Company identity</h2>
          <dl className="fields">
            <div className="field">
              <dt>Legal name</dt>
              <dd>{data.identity.credentialSubject.legalName}</dd>
            </div>
            <div className="field">
              <dt>Address</dt>
              <dd>
                {data.identity.credentialSubject.address.streetAddress},{" "}
                {data.identity.credentialSubject.address.addressLocality},{" "}
                {data.identity.credentialSubject.address.addressRegion}
              </dd>
            </div>
            <div className="field">
              <dt>LEI</dt>
              <dd className="kyb-mono">
                {data.identity.credentialSubject.lei.text}
                {data.identity.credentialSubject.lei.illustrative ? " (illustrative)" : ""}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}
      {data?.officers !== undefined ? (
        <section className="card" aria-labelledby="kyb-officers" data-testid="kyb-held-officers">
          <h2 id="kyb-officers">Who may sign</h2>
          <ul className="kyb-plain">
            {data.officers.credentialSubject.officers.map((officer) => (
              <li key={officer.personName}>
                {officer.personName}, {officer.jobTitle}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {data?.ownership !== undefined ? (
        <section className="card" aria-labelledby="kyb-ownership" data-testid="kyb-held-ownership">
          <h2 id="kyb-ownership">Ownership</h2>
          <table className="kyb-table">
            <caption className="muted small">
              Signed by the register on {dateOnly(data.ownership.validFrom)}
            </caption>
            <thead>
              <tr>
                <th scope="col">Owner</th>
                <th scope="col">Share</th>
              </tr>
            </thead>
            <tbody>
              {data.ownership.credentialSubject.ownerships.map((ownership) => (
                <tr key={ownership.owner.personName}>
                  <th scope="row">{ownership.owner.personName}</th>
                  <td>{percent(ownership.bps)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </Screen>
  );
}

// --- Steps 5 and 8: the requests ---------------------------------------------------------------

/** What each bank does when Northwind says no. */
const WITHOUT: Record<KybGrantCode, string> = {
  K1: "It asks for the company's documents instead, or does not open the account.",
  K2: "It asks for the ownership record another way, or does not lend.",
};

/** The step's own page always has Brackenridge's request, also when the proof was skipped. */
const skippedProof = () => currentStepId() === "disclosed-grant";

/** Steps 5 and 8: the banks' requests (`kyb/requests`). */
export function KybRequests() {
  // A fresh page must remember earlier answers before it asks either bank for a request.
  const { declined, reopen } = useRequestAnswers(KYB_GRANT_CODES);
  const { data, error } = usePodData(
    (world) =>
      single(
        "requests",
        async () =>
          (await journey()).requestsWaiting(world, {
            declined,
            skippedProof: skippedProof(),
          }),
        [...declined].join(),
      ),
    [...declined],
  );
  const { go, state } = useRun<{ code: KybGrantCode; answer: "approved" | "declined" | "again" }>();
  const decided = data?.rows.filter((row) => row.record !== undefined) ?? [];
  const active = (code: KybGrantCode) =>
    decided.some((row) => row.code === code && row.record?.state === "active");
  // After a second approval the earlier request can still be in the inbox.
  // The bank already has permission, so there is no question to answer.
  const pending = data?.pending.filter((code) => !declined.has(code) && !active(code));
  const done = state.done && active(state.done.code) ? state.done : undefined;
  const answer = (code: KybGrantCode, kind: "approved" | "declined" | "again") => {
    // Record a no before waiting for another tab's approval to release the lock.
    if (kind === "declined") {
      reopen(code, false);
      declineSharing([code]);
    }
    const confirm = checkDecision([code], true);
    go(async (world) => {
      if (kind === "declined") {
        const { declineKybRequest } = await import("@mortgage/content/business-kyb/grants");
        await declineKybRequest(world, code);
      } else if (kind === "again") {
        // This reopens the question. Only a successful approval lifts the catch-up block.
        reopen(code, true);
      } else {
        const steps = await journey();
        confirm();
        if (code === "K1") await steps.approveOnboarding(world, confirm);
        else await steps.approveCredit(world, confirm);
        confirm();
        reopen(code, false);
        takeBackDeclined([code]);
      }
      return { answer: kind, code };
    });
  };
  return (
    <Screen title="Requests" page="Requests to read Northwind's credentials" back={BACK}>
      <p className="muted small">
        You decide for Northwind. Approval lets that bank read the records until the date shown or
        until you withdraw access. The bank can keep a copy of what it reads.
      </p>
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? <Loading what="Northwind's inbox" /> : null}
      {pending?.length === 0 && !declined.size ? <Empty>No request is waiting.</Empty> : null}
      <ul className="kyb-list">
        {pending?.map((code) => {
          const spec = KYB_GRANTS[code];
          const previous = decided.find((row) => row.code === code)?.record;
          return (
            <li key={code} className="card" data-testid={`kyb-request-${code.toLowerCase()}`}>
              <div className="card-head">
                <OrgBadge slug={spec.to} />
                <div>
                  <p>
                    <strong>{ORGS[spec.to].organisation}</strong>
                  </p>
                </div>
              </div>
              <dl className="fields">
                <div className="field">
                  <dt>Reads</dt>
                  <dd>
                    <ul className="kyb-reads">
                      {SHARED.map((label) => (
                        <li key={label}>{label}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
                <div className="field">
                  <dt>Purpose</dt>
                  <dd>{spec.name}</dd>
                </div>
                <div className="field">
                  <dt>Why</dt>
                  <dd>{spec.why}</dd>
                </div>
                <div className="field">
                  <dt>For</dt>
                  <dd>
                    {spec.untilLabel}, to {endsOn(code)}. {spec.renewal}
                  </dd>
                </div>
              </dl>
              <AnswerButtons
                busy={state.running}
                needsAnswer={previous !== undefined && previous.state !== "active"}
                step={code === "K1" ? "onboarding-consent" : "disclosed-grant"}
                onApprove={() => answer(code, "approved")}
                onDecline={() => answer(code, "declined")}
                target={`wallet-kyb-approve-${code.toLowerCase()}`}
              />
            </li>
          );
        })}
      </ul>
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      {[...declined].map((code) => (
        <Declined
          key={code}
          busy={state.running}
          inboxReady={data !== undefined}
          demo="business-kyb"
          step={code === "K1" ? "onboarding-consent" : "disclosed-grant"}
          name={ORGS[KYB_GRANTS[code].to].organisation}
          onAskAgain={() => answer(code, "again")}
        >
          {WITHOUT[code]}
        </Declined>
      ))}
      {done?.answer === "approved" ? (
        <div className="notice success" role="status">
          <strong>{ORGS[KYB_GRANTS[done.code].to].organisation} can now read three records</strong>
          <p>
            {done.code === "K1" ? "To do its due diligence" : "To decide on the credit line"}, until{" "}
            {endsOn(done.code)}. Northwind's vault keeps the consent record.
            {done.code === "K2"
              ? " Its credit desk has already read them and put the signed ownership record on its file."
              : ""}
          </p>
        </div>
      ) : null}
      {decided.length > 0 ? (
        <p className="muted small">
          Already decided:{" "}
          {decided
            .map(
              (row) =>
                `${ORGS[row.spec.to].organisation} (${row.record?.state === "active" ? "can read" : "access ended"})`,
            )
            .join(", ")}
          . <Link href="/kyb/sharing">See who can read</Link>
        </p>
      ) : null}
    </Screen>
  );
}

// --- Step 7: the proof -------------------------------------------------------------------------

interface ProveView {
  challenge?: { threshold: number };
  answered: boolean;
  /** The question went unanswered, and Northwind let Brackenridge read the record itself. */
  overtaken?: true;
}

async function loadProve(world: WalletWorld): Promise<ProveView> {
  const { ensureChallenge, grantRows } = await journey();
  const { pendingRequest } = await import("@mortgage/content/business-kyb/grants");
  // Once Brackenridge has asked for K2 (or holds it), the proof has been answered.
  const k2 = (await grantRows(world)).find((row) => row.code === "K2")?.record;
  if (k2 !== undefined || (await pendingRequest(world, "K2")) !== undefined) {
    const { readPreDecision } = await import("@mortgage/content/business-kyb/proof");
    const answered = (await readPreDecision(world)) !== undefined;
    return answered ? { answered } : { answered, overtaken: true };
  }
  const challenge = await single("challenge", () => ensureChallenge(world));
  return { answered: false, ...(challenge === undefined ? {} : { challenge }) };
}

const STAGE_WORDS: Record<string, string> = {
  completeness: "Proving that no one else holds 25% or more",
};

/** Step 7: prove to Brackenridge (`prove/kyb`, a cross-origin isolated page). */
export function KybProve() {
  const { runApart } = useWallet();
  const view = usePodData(loadProve);
  const [stage, setStage] = useState<string>();
  const [result, setResult] = useState<{
    decision: PreDecision;
    presentation: KybPresentation;
  }>();
  const [error, setError] = useState<unknown>();
  const [proving, setProving] = useState(false);

  // Load the prover while the visitor reads, so the time shown is proving, not downloading.
  useEffect(() => {
    void import("@mortgage/vc-kit").then((kit) => kit.prewarmCompleteness()).catch(() => undefined);
  }, []);

  const prove = async () => {
    setProving(true);
    setError(undefined);
    try {
      // A proof grants nothing, so it runs outside the grant queue (runtime.tsx).
      const outcome = await runApart(async (world) =>
        (await journey()).proveOwnership(world, (next) => setStage(next)),
      );
      setResult(outcome);
    } catch (caught) {
      setError(caught);
    } finally {
      setProving(false);
      setStage(undefined);
    }
  };

  const seconds = (ms: number) => (ms / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 });
  return (
    <Screen title="Prove ownership" page="Prove ownership to Brackenridge" back={BACK}>
      <p className="lede">
        Brackenridge Bank first asks about the signed ownership table. You can answer without
        showing the whole table.
      </p>
      <section className="card" aria-labelledby="kyb-question">
        <h2 id="kyb-question">The question</h2>
        {view.error !== undefined ? <Problem error={view.error} /> : null}
        {view.data === undefined && view.error === undefined ? (
          <Loading what="Brackenridge's question" />
        ) : null}
        <p>“Who is listed as owning at least 25%?”</p>
        {/* The answer takes the explanation's place, so it is in view where the visitor pressed. */}
        {result === undefined && !view.data?.overtaken ? (
          <dl className="fields">
            <div className="field">
              <dt>What the proof shows</dt>
              <dd>
                The names of all owners at or above 25% in the signed record used for the proof
              </dd>
            </div>
            <div className="field">
              <dt>What the proof leaves out</dt>
              <dd>Exact percentages and the other owners' names</dd>
            </div>
            <div className="field">
              <dt>What the bank can check</dt>
              <dd>
                The bank checks the answer against what the register signed. It cannot detect owners
                missing from the register.
              </dd>
            </div>
          </dl>
        ) : null}
        {result !== undefined ? (
          <div data-testid="kyb-answer">
            <h3 id="kyb-proved">Brackenridge's answer</h3>
            <p data-testid="kyb-pre-decision">
              {result.decision.passed
                ? `Proceed. Brackenridge verified that only ${result.decision.disclosed.join(" and ")} held at least 25% in the signed table used for this proof. The proof left out exact percentages.`
                : `Brackenridge could not verify the proofs: ${result.decision.errors.join("; ")}`}
            </p>
            <p
              className="muted small"
              data-testid="kyb-proved-live"
              data-ms={result.presentation.provedMs}
            >
              Proved live in this browser in {seconds(result.presentation.provedMs)} s:{" "}
              {1 + result.presentation.shares.length} proofs.
            </p>
            <p>
              <Link href="/kyb/requests">See what Brackenridge asks next</Link>
            </p>
          </div>
        ) : null}
        {view.data?.answered === true && result === undefined ? (
          <p className="notice success" role="status">
            Answered. Brackenridge has the proof and has asked to read the records.
          </p>
        ) : null}
        {view.data?.overtaken === true ? (
          <p className="notice" role="status" data-testid="kyb-overtaken">
            No longer needed. Brackenridge requested the signed ownership record directly. No
            separate proof was sent.
          </p>
        ) : null}
        {error !== undefined ? <Problem error={error} /> : null}
        <button
          type="button"
          className="button primary wide"
          data-tour="wallet-kyb-prove"
          disabled={view.data?.challenge === undefined || proving || result !== undefined}
          onClick={prove}
        >
          {proving
            ? "Proving on this device…"
            : result !== undefined || view.data?.answered === true
              ? "Proved and sent"
              : "Prove"}
        </button>
        <p className="small muted" role="status" data-testid="kyb-prove-status">
          {proving
            ? `${stage === undefined ? "Preparing the proof" : (STAGE_WORDS[stage] ?? `Checking that ${stage.replace("share:", "")} holds at least 25%`)}.`
            : result === undefined && view.data?.answered !== true && view.data?.overtaken !== true
              ? "This can take a minute or more on a slower device."
              : null}
        </p>
      </section>
      <p className="small muted">Proving gives Brackenridge no access to Northwind's vault.</p>
    </Screen>
  );
}

// --- Step 11: the grants -----------------------------------------------------------------------

/** The date a grant ends, from the agreement in the vault. */
function endOf(record: KybGrantRecord): string {
  const end = record.agreement.permissions[0]?.end;
  return dateOnly(end !== undefined && "until" in end ? end.until : undefined);
}

/** What a bank keeps once its access is withdrawn, and what it still does. */
function after(code: KybGrantCode, onFile: boolean): string {
  if (code === "K1") {
    return onFile
      ? "It keeps its own due diligence record. From now on it asks Northwind for the documents instead."
      : "It had not done its due diligence, so it has no record of Northwind's owners. It asks for the documents instead, or does not open the account.";
  }
  return `Northwind's application for the credit line is withdrawn.${onFile ? " The bank keeps the signed ownership details it relied on and cannot refresh them." : ""}`;
}

/** Step 11: Northwind's grants; withdrawing the credit application ends K2 (`kyb/sharing`). */
export function KybSharing() {
  const grants = usePodData(async (world) => (await journey()).grantRows(world));
  const { go, state } = useRun<{ code: KybGrantCode; onFile: boolean; status: number }>();
  const shown = grants.data?.filter((row) => row.record !== undefined) ?? [];
  const withdrawn = shown.find(
    (row) => row.code === state.done?.code && row.record?.state === "revoked",
  );
  return (
    <Screen title="Who has access" page="Who can read Northwind's records" back={BACK}>
      {grants.error !== undefined ? <Problem error={grants.error} /> : null}
      {grants.data === undefined && grants.error === undefined ? (
        <Loading what="Northwind's sharing" />
      ) : null}
      {grants.data !== undefined && shown.length === 0 ? (
        <Empty>No bank can read Northwind's records yet.</Empty>
      ) : null}
      <ul className="kyb-list">
        {shown.map(({ code, record, spec }) => (
          <li key={code} className="card" data-testid={`kyb-grant-${code.toLowerCase()}`}>
            <div className="card-head">
              <OrgBadge slug={spec.to} />
              <div>
                <p>
                  <strong>{ORGS[spec.to].organisation}</strong>
                </p>
                <p className="muted small">
                  {spec.purposeText} ·{" "}
                  {record?.state === "active"
                    ? `ends ${endOf(record)}`
                    : record?.state === "expired"
                      ? "Ended"
                      : "Withdrawn"}
                </p>
              </div>
            </div>
            <p className="small">
              {record?.state === "active" ? "Can read: " : "Could read: "}
              company identity, who may sign, ownership record
            </p>
            {record?.state === "active" ? (
              <button
                type="button"
                className="button revoke"
                data-tour={code === "K2" ? "wallet-kyb-close-alder" : undefined}
                disabled={state.running}
                onClick={() =>
                  go(async (world) => {
                    const { onFile, reread } = await (await journey()).endAccess(world, code);
                    return { code, onFile, status: reread.status };
                  })
                }
              >
                Withdraw {ORGS[spec.to].short}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      {state.done !== undefined && withdrawn !== undefined ? (
        <div className="notice success" role="status" data-testid="kyb-withdrawn">
          <strong>
            {ORGS[KYB_GRANTS[state.done.code].to].organisation} can no longer read Northwind's
            records
          </strong>
          {state.done.status !== 200 ? (
            <p>Its next read, just now, was refused by the vault.</p>
          ) : null}
          <p>
            {after(state.done.code, state.done.onFile)} Northwind's vault keeps the record of the
            withdrawal.
          </p>
        </div>
      ) : null}
    </Screen>
  );
}

// --- The access log ------------------------------------------------------------------------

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

/** Northwind's own access log: every request to the vaults, step by step (`kyb/ledger`). */
export function KybLedger() {
  const entries = useLog();
  const mount = useRef<HTMLDivElement>(null);
  const ledger = useRef<JourneyLedger | null>(null);
  const pushed = useRef(0);
  useEffect(() => {
    defineJourneyLedger();
    const element = document.createElement("journey-ledger") as JourneyLedger;
    const calendar = createDemoCalendar();
    element.configure(
      {
        ...businessKybLens(),
        app: "wallet",
        calendar: { dayOf: (d) => calendar.dayOf(d), label: (d) => calendar.label(d) },
        holder: BUSINESS_KYB_HOLDER,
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
        view: "journey",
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
        Counted from the log this demo keeps of every request to the vaults: who read Northwind's
        records, and with what permission.
      </p>
      <div ref={mount} className="kyb-ledger" />
    </Screen>
  );
}
