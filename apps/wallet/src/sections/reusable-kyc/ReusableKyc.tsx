// AUTHORED-BY Claude Opus 5.5
/**
 * Cairn's reusable-KYC screens (flows.md section 8): Alex's verified identity (the statement Alder
 * Bank signed, and who may read it), the consent screen for Pennant's one-time request, and
 * the access log with totals counted from the log.
 *
 * Approving it registers a one-time grant with the pod runtime before the grant itself: after
 * Pennant's first read the runtime closes it, as Alex's wallet. The wallet then writes the consent
 * record that says so (`recordOneTimeUsed`), whenever it next shows these screens.
 */
import "./reusable-kyc.css";
import type { World } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { onAnswer, queuedAnswer } from "@mortgage/content/reusable-kyc/decisions";
import { DEMO, SCHEME } from "@mortgage/content/reusable-kyc/facts";
import type { OneTimeState } from "@mortgage/content/reusable-kyc/grants";
import { PURPOSE_TEXT, UNTIL_LABEL } from "@mortgage/content/reusable-kyc/grants";
import type { Permission } from "@mortgage/content/reusable-kyc/journey";
import { type ReusableKycTotals, reusableKycTotals } from "@mortgage/content/reusable-kyc/ledger";
import { REUSABLE_KYC_HOLDER, reusableKycLens } from "@mortgage/content/reusable-kyc/mount";
import { TOUR } from "@mortgage/content/reusable-kyc/tour";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { isAppSlug } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import { onEvent, oneTimeGrant, onReset } from "@mortgage/pod-runtime";
import { TourCursor, waitForTarget } from "@mortgage/tour";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSearch } from "wouter";
import { Screen } from "../../App.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../../components/ui.tsx";
import { safeReturnUrl } from "../../explain.ts";
import { usePodData, useWallet } from "../../runtime.tsx";

import { walletAnswer } from "./answer.ts";

const journey = () => import("@mortgage/content/reusable-kyc/journey");
const grants = () => import("@mortgage/content/reusable-kyc/grants");

const BACK = { href: "/kyc", label: "Verified identity" };
const CARD = ORGS["card-issuer"];
const BANK = ORGS.bank;

/** How long the consent screen stays before the tour presses Approve once: time to read it. */
const READ_FIRST_MS = 4_000;

/** Tell the return page to bring the answer into view. It reads the answer from the pods. */
function answeredUrl(returnTo: string, answer: "approved" | "declined"): string {
  const url = new URL(returnTo);
  url.searchParams.set("answer", answer);
  return url.href;
}

const STATE_TEXT: Readonly<Record<OneTimeState, string>> = {
  ended: "Access has ended.",
  none: "Cannot read it. No permission given.",
  open: "May read it once, within the hour. Your wallet closes it after the first read.",
  unopened: "Cannot read it.",
  used: "Has read it once. Your wallet then closed its access.",
};

interface IdentityView extends Permission {
  version?: number;
  validUntil?: Date;
  checks: { method: string; date: string; description: string }[];
}

async function loadIdentity(world: World): Promise<IdentityView> {
  const { readAttestation, permission } = await journey();
  const view = await readAttestation(world);
  const access = await permission(world);
  const credential = view.credential;
  if (credential === undefined) return { checks: [], ...access };
  return {
    checks: credential.credentialSubject.checks
      .map((check) => ({
        date: check.date.toISOString().slice(0, 10),
        description: check.description,
        method: check.method.slice(check.method.lastIndexOf("-") + 1),
      }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    ...access,
    validUntil: credential.validUntil,
    version: view.versions.at(-1),
  };
}

/** After Pennant's read, the wallet writes the consent record that says the grant was used up. */
function useRecordUsed(sharing: OneTimeState | undefined) {
  const { run } = useWallet();
  const done = useRef(false);
  useEffect(() => {
    if (sharing !== "used" || done.current) return;
    done.current = true;
    run(async (world) => (await journey()).closeUsedGrant(world)).catch((error: unknown) =>
      console.warn("recording the used grant failed", error),
    );
  }, [sharing, run]);
}

const METHOD: Readonly<Record<string, string>> = {
  Documentary: "Photo ID",
  GovernmentList: "Government lists",
  NonDocumentary: "Address and tax number",
};

const dayText = (day: string | Date) =>
  new Date(typeof day === "string" ? `${day}T00:00:00Z` : day).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

/** The statement Alex holds, and who may read it. */
export function KycHome() {
  const queued = useSyncExternalStore(onAnswer, queuedAnswer);
  const { data, error } = usePodData(loadIdentity, [queued]);
  useRecordUsed(data?.sharing);
  return (
    <Screen title="Verified identity" page="Verified identity">
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? <Loading what="your verified identity" /> : null}
      {data !== undefined && data.version === undefined ? (
        <Empty>
          No statement yet. {BANK.organisation} signs one under Your identity, and it lands here.
        </Empty>
      ) : null}
      {data?.version !== undefined ? (
        <section className="card" aria-labelledby="kyc-statement">
          <div className="card-head">
            <OrgBadge slug="bank" />
            <div>
              <h2 id="kyc-statement">Identity statement</h2>
              <p className="muted small">
                Signed by {BANK.organisation}
                {data.validUntil === undefined ? "" : `, good until ${dayText(data.validUntil)}`}
              </p>
            </div>
          </div>
          <ul className="kyc-checks" data-testid="wallet-kyc-checks">
            {data.checks.map((check) => (
              <li key={`${check.method}-${check.date}`}>
                <strong>{METHOD[check.method] ?? check.method}</strong>, {dayText(check.date)}:{" "}
                {check.description}
              </li>
            ))}
          </ul>
          <p className="small muted">What the bank checked and how. No pictures of your ID.</p>
        </section>
      ) : null}
      {data !== undefined ? (
        <section className="card" aria-labelledby="kyc-sharing">
          <h2 id="kyc-sharing">Who can read it</h2>
          <div className="card-head">
            <OrgBadge slug="card-issuer" />
            <div>
              <p>
                <strong>{CARD.organisation}</strong>
              </p>
              <p className="small" data-testid="wallet-kyc-sharing" data-state={data.sharing}>
                {STATE_TEXT[data.sharing]}
              </p>
              {data.retry ? (
                <a href={appUrl("wallet", "kyc/consent", { request: data.retry })}>
                  {data.answer === "decline" ? "Finish declining" : "Finish approving"} this request
                </a>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
    </Screen>
  );
}

interface ConsentView {
  auto: boolean;
  removed: boolean;
  replaces: boolean;
  expired: boolean;
  reason?: string;
  sharing: OneTimeState;
  hasStatement: boolean;
}

/** Pennant's request (Y1): one record, read once, within an hour. */
export function KycConsent() {
  const search = new URLSearchParams(useSearch());
  const requestUrl = search.get("request");
  const queued = useSyncExternalStore(onAnswer, queuedAnswer);
  const returnTo = safeReturnUrl(search.get("return"), window.location, isAppSlug);
  const { run } = useWallet();
  const { data, error } = usePodData<ConsentView | undefined>(
    async (world) => {
      if (requestUrl === null) return undefined;
      const { reviewOneTimeRead, readAttestation } = await journey();
      const { reason, sharing, auto, expired, removed, replaces } = await reviewOneTimeRead(
        world,
        requestUrl,
      );
      const hasStatement = (await readAttestation(world)).credential !== undefined;
      return {
        auto,
        expired,
        removed,
        replaces,
        hasStatement,
        sharing,
        ...(reason === undefined ? {} : { reason }),
      };
    },
    [requestUrl, queued],
  );
  const [busy, setBusy] = useState<"approve" | "decline">();
  const [failure, setFailure] = useState<unknown>();
  const [answered, setAnswered] = useState<"approved" | "declined">();

  const answer = async (kind: "approve" | "decline", byTour = false) => {
    if (requestUrl === null) return;
    setBusy(kind);
    setFailure(undefined);
    try {
      if (byTour) {
        await run(async (world) =>
          (await journey()).approveForGuide(world, oneTimeGrant, requestUrl),
        );
      } else {
        await run(walletAnswer(requestUrl, kind));
      }
      const said = kind === "approve" ? "approved" : "declined";
      setAnswered(said);
      if (returnTo !== undefined) window.location.assign(answeredUrl(returnTo, said));
    } catch (caught) {
      setFailure(caught);
    } finally {
      setBusy(undefined);
    }
  };

  const approvable =
    data !== undefined &&
    data.reason === undefined &&
    !data.expired &&
    data.hasStatement &&
    (data.sharing !== "open" || data.replaces) &&
    answered === undefined;

  const auto = search.get("auto") === "1" && queued === null && data?.auto;
  // Handed over by the tour (or presenting): the tour's cursor presses Approve, once, after the
  // visitor has had time to read what is being approved.
  useEffect(() => {
    if (!auto || !approvable || busy || failure) return;
    let canceled = false;
    const timer = setTimeout(() => {
      void waitForTarget("wallet-kyc-approve", { timeoutMs: 20_000 })
        .then(async (button) => {
          if (!canceled)
            await new TourCursor().clickElement(
              button,
              document,
              () => !canceled && queuedAnswer() === null,
            );
        })
        .catch(() => undefined);
    }, READ_FIRST_MS);
    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [auto, approvable, busy, failure]);

  return (
    <Screen title="Requests" page="One-time request" back={BACK}>
      {requestUrl === null ? <Empty>No request to answer.</Empty> : null}
      {error !== undefined ? <Problem error={error} /> : null}
      {requestUrl !== null && data === undefined && error === undefined ? (
        <Loading what="the request" />
      ) : null}
      {data?.removed ? (
        <div className="notice success" role="status">
          <strong>Declined</strong>
          <p>You declined this request from Pennant. Check Verified identity for current access.</p>
        </div>
      ) : data !== undefined ? (
        <article className="card consent" aria-labelledby="kyc-request">
          <div className="card-head">
            <OrgBadge slug="card-issuer" />
            <div>
              <h2 id="kyc-request">{CARD.organisation}</h2>
              <p className="muted">wants to check your identity</p>
            </div>
          </div>
          <dl className="consent-facts">
            <div>
              <dt>What</dt>
              <dd>
                Read your identity statement from {BANK.organisation}. Nothing else in your data
                vault.
              </dd>
            </div>
            <div>
              <dt>Why</dt>
              <dd>{PURPOSE_TEXT}.</dd>
            </div>
            <div>
              <dt>Until</dt>
              <dd>{UNTIL_LABEL}. Your wallet closes it after the first read.</dd>
            </div>
            <div>
              <dt>Relies on</dt>
              <dd>
                An agreement with {BANK.organisation} under the {SCHEME.name}. {CARD.short} checks
                it.
              </dd>
            </div>
          </dl>
          {data.reason !== undefined ? (
            <p role="alert" className="notice problem" data-testid="wallet-kyc-unsafe">
              Cairn will not approve this request: it is {data.reason}.
            </p>
          ) : data.expired ? (
            <p role="status" className="notice">
              This request expired. You can still decline it to remove it from the inbox.
            </p>
          ) : !data.hasStatement ? (
            <p role="alert" className="notice problem">
              There is no statement in your data vault to share yet. Ask {BANK.organisation} for one
              under Your identity.
            </p>
          ) : data.sharing === "open" && answered === undefined ? (
            <p className="notice success" role="status">
              Already approved. {CARD.short} may read it once. Declining now also ends that unused
              read.
              {data.replaces
                ? " Approving this request replaces the earlier permission. Pennant still gets just one read."
                : null}
            </p>
          ) : data.sharing === "ended" && answered === undefined ? (
            <p className="notice" role="status">
              The earlier permission ended. Only you can approve another read.
            </p>
          ) : null}
          {failure !== undefined ? <Problem error={failure} /> : null}
          {answered !== undefined ? (
            <div className="notice success" role="status">
              <strong>{answered === "approved" ? "Shared once" : "Declined"}</strong>
              <p>
                {answered === "approved"
                  ? `You allowed ${CARD.short} one read within the hour. Check Verified identity for current access.`
                  : `You declined this request from ${CARD.short}.`}
                {returnTo === undefined ? null : " Taking you back…"}
              </p>
            </div>
          ) : (
            <div className="actions">
              <button
                type="button"
                className="button ghost"
                disabled={busy !== undefined || data.reason !== undefined}
                onClick={() => void answer("decline")}
              >
                {busy === "decline" ? "Declining…" : "Decline"}
              </button>
              <button
                type="button"
                className="button primary"
                data-tour="wallet-kyc-approve"
                disabled={busy !== undefined || !approvable}
                onClick={(event) => void answer("approve", !event.nativeEvent.isTrusted)}
              >
                {busy === "approve" ? "Approving…" : "Approve once"}
              </button>
            </div>
          )}
          {auto && approvable ? (
            <p className="small muted" role="status">
              The tour is about to press Approve once for you.
            </p>
          ) : null}
          {returnTo !== undefined && answered === undefined ? (
            <p className="small">
              <a href={returnTo}>Back to {CARD.organisation}</a>
            </p>
          ) : null}
        </article>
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

function Totals({ totals }: { totals: ReusableKycTotals }) {
  const items: [keyof ReusableKycTotals, string][] = [
    ["checks", totals.checks === 1 ? "set of checks" : "sets of checks"],
    ["institutions", "institutions"],
    ["reads", totals.reads === 1 ? "read of your statement" : "reads of your statement"],
    ["denied", totals.denied === 1 ? "refused read" : "refused reads"],
  ];
  return (
    <ul className="kyc-totals" aria-label="Totals counted from the log">
      {items.map(([key, label]) => (
        <li key={key} data-metric={`reusable-kyc.${key}`} data-value={totals[key]}>
          <strong>{totals[key]}</strong> {label}
        </li>
      ))}
    </ul>
  );
}

/** Step 7: the access log, with totals counted from the same log. */
export function KycLedger() {
  const entries = useLog();
  const totals = reusableKycTotals(entries);
  const sharing = usePodData(async (world) => (await grants()).oneTimeState(world));
  useRecordUsed(sharing.data);
  const mount = useRef<HTMLDivElement>(null);
  const ledger = useRef<JourneyLedger | null>(null);
  const pushed = useRef(0);
  useEffect(() => {
    defineJourneyLedger();
    const element = document.createElement("journey-ledger") as JourneyLedger;
    const calendar = createDemoCalendar();
    element.configure(
      {
        ...reusableKycLens(),
        app: "wallet",
        calendar: { dayOf: (d) => calendar.dayOf(d), label: (d) => calendar.label(d) },
        holder: REUSABLE_KYC_HOLDER,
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
      {totals.checks === 0 ? (
        <Empty>
          Nothing has happened yet.{" "}
          <a href={appUrl("bank", "kyc", { step: "attestation", tour: DEMO })}>
            Start Alex's story from the beginning
          </a>
        </Empty>
      ) : (
        <>
          <p className="muted small">
            Counted from the log this demo keeps of every request to the vaults, not typed in.
          </p>
          <Totals totals={totals} />
        </>
      )}
      <section className="card" aria-labelledby="kyc-two-ways">
        <h2 id="kyc-two-ways">Two ways to take it back</h2>
        <p
          className="muted small"
          data-metric="reusable-kyc.withdrawals"
          data-value={totals.withdrawals}
        >
          Used so far: {totals.withdrawals}
        </p>
        <p data-metric="reusable-kyc.accessWithdrawn" data-value={totals.accessWithdrawn}>
          <strong>You close access.</strong>{" "}
          {totals.accessWithdrawn > 0
            ? `${CARD.short} read your statement once; after that your vault refuses it.`
            : "Your wallet does that after one read."}
        </p>
        <p data-metric="reusable-kyc.statementsWithdrawn" data-value={totals.statementsWithdrawn}>
          <strong>The bank withdraws its word.</strong>{" "}
          {totals.statementsWithdrawn > 0
            ? `${BANK.organisation} withdrew the statement signed on the lost ID. ${CARD.short} was told and checked its file again.`
            : `${BANK.organisation} can do that if you lose your ID.`}
        </p>
        <a className="button primary wide" href={appUrl("card-issuer", "apply")}>
          See {CARD.short}'s file
        </a>
      </section>
      <div ref={mount} className="kyc-ledger" data-tour="kyc-journey-ledger" />
    </Screen>
  );
}
