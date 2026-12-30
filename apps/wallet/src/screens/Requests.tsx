// AUTHORED-BY Claude Opus 5.5
import { AUTOPAY, LOAN } from "@mortgage/content/mortgage/facts";
import { approveRequest, isGrantCode, isLimitedUse } from "@mortgage/content/mortgage/grants";
import type { World } from "@mortgage/content/mortgage/world";
import { remove } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { GRANT_CODE as ONE_TIME_IDENTITY } from "@mortgage/content/reusable-kyc/facts";
import type { AccessRequest } from "@mortgage/data-model";
import { checkDecision, declineSharing } from "@mortgage/demo-kit/decision";
import { rememberDeclined, takeBackDeclined, wasDeclined } from "@mortgage/demo-kit/declined";
import { isAppSlug, type OrgSlug } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { useEffect, useRef, useState } from "react";
import { Link, useSearch } from "wouter";
import { Screen } from "../App.tsx";
import { Icon } from "../components/Icon.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../components/ui.tsx";
import {
  endOfPermissions,
  explainEnd,
  explainPermissions,
  explainPurpose,
  nameOfWebid,
  ordinal,
  safeReturnUrl,
  usd,
} from "../explain.ts";
import {
  finishDeclines,
  holderRoot,
  type RequestItem,
  readRequest,
  readRequests,
  readWithdrawal,
} from "../pod-data.ts";
import { usePodData, useWallet } from "../runtime.tsx";
import { walletAnswer } from "../sections/reusable-kyc/answer.ts";
import { continueTour, currentStepId, useTourStep } from "../tour-link.ts";

/** The `data-tour` names of the two approvals the tour drives (content/mortgage/README.md). */
const TOUR_TARGETS: Readonly<Record<string, string>> = {
  G4: "wallet-approve-g4",
  G8: "wallet-approve-g8",
};

/** What the visitor's no means, for the step they are on. */
const AFTER_NO: Readonly<Record<string, string>> = {
  G4: "It cannot see anything in your data vault, and this application stops here. In real life you could send it the documents yourself, or choose another lender.",
  G8: "It cannot see anything in your data vault. Your loan does not change: you would send Marigold your insurance details and set up your payments yourself.",
};

/** The consent screen's words, read from the request itself. */
export function useRequestWords(request: AccessRequest) {
  const { world } = useWallet();
  const w = world();
  const permissions = request.permissions;
  const sentences = explainPermissions(
    permissions.map((permission) => ({
      assignee: permission.assigneeIri,
      modes: permission.modes,
      targets: [...permission.targetIris].sort(),
    })),
    request.assigneeIri,
    holderRoot(w),
  );
  return {
    end: explainEnd(endOfPermissions(permissions.map((permission) => permission.end)), true),
    main: sentences.filter((sentence) => !sentence.onward),
    onward: sentences.filter((sentence) => sentence.onward),
    purpose: explainPurpose(permissions[0]?.purposeIri),
    who: nameOfWebid(request.assigneeIri),
  };
}

/**
 * Steps 7 and 21 start in another app: Juniper's Start screen and Marigold's Connect screen post
 * the request, the wallet approves it, and the visitor goes back for the completion half
 * (content/mortgage/tour.ts). When the tour is on one of these steps and the request has not
 * arrived, the wallet says where it starts, and offers to have that organisation ask now, which
 * is what "Do it for me" presses.
 */
interface Handoff {
  readonly code: string;
  readonly org: OrgSlug;
  /** Where the request starts in the other app. */
  readonly start: string;
  readonly startLabel: string;
  /** Where the other app finishes the step once the grant is in force. */
  readonly back: string;
  readonly deliveries: readonly string[];
  readonly ask: (world: World) => Promise<string>;
  /** In the holder's vault once the journey has come this far: before it, nobody would ask. */
  readonly after: string;
}

const HANDOFFS: Readonly<Record<string, Handoff>> = {
  "apply-consent": {
    ask: async (world) =>
      (await import("@mortgage/content/mortgage/journey")).requestApplicationAccess(world),
    after: "credentials/employment-income",
    back: "/application",
    code: "G4",
    deliveries: ["consents/g4-credit-report-authorisation"],
    org: "lender",
    start: "/",
    startLabel: "Start screen",
  },
  "servicer-connect": {
    ask: async (world) =>
      (await import("@mortgage/content/mortgage/journey")).requestServicerAccess(world),
    after: "mortgage/juniper/sale-notice",
    back: "/connect",
    code: "G8",
    deliveries: ["mortgage/servicing/transfer-notice", "mortgage/servicing/escrow-statement"],
    org: "servicer",
    start: "/connect",
    startLabel: "Connect screen",
  },
};

/** A request the wallet had another organisation send (the hand-off stand-in). */
interface Asked {
  readonly url: string;
  /** The inbox as it was when the request was sent: until it is read again, it is not there yet. */
  readonly before?: readonly RequestItem[];
  /** Pressed by the tour's cursor: carry on to Approve once the request is on screen. */
  readonly byTour: boolean;
}

/**
 * The organisation whose request the visitor is waiting for. On arriving at the step the request
 * is sent straight away (`auto`), so the consent screen the step is about is what they see. The
 * button is there instead if they declined it, if it could not be sent, or if the journey has not
 * come this far (a link straight to the step).
 */
function HandoffCard({
  handoff,
  auto,
  declined,
  onAsked,
}: {
  handoff: Handoff;
  auto: boolean;
  /** The visitor has said no to this request. */
  declined: boolean;
  onAsked: (asked: Asked) => void;
}) {
  const { run } = useWallet();
  const { world } = useWallet();
  const [busy, setBusy] = useState(auto);
  const [error, setError] = useState<unknown>();
  const name = ORGS[handoff.org].organisation;
  const ask = async (byTour: boolean) => {
    if (byTour && wasDeclined(handoff.code)) return;
    setBusy(true);
    setError(undefined);
    try {
      const url = await run((world) => handoff.ask(world));
      onAsked({ byTour, url });
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  };
  const sent = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, on arriving at the step.
  useEffect(() => {
    if (!auto || sent.current) return;
    sent.current = true;
    const w = world();
    const url = `${holderRoot(w)}${handoff.after}`;
    w.fetchAs(w.holder)(url, { method: "HEAD" })
      .then((response) => (response.ok ? ask(false) : setBusy(false)))
      .catch(() => setBusy(false));
  }, []);
  if (busy) {
    return (
      <section className="card handoff" aria-labelledby="handoff-heading">
        <h2 id="handoff-heading">{name} is sending its request</h2>
        <Loading what="the request" />
      </section>
    );
  }
  return (
    <section
      className="card handoff"
      data-tour-request=""
      tabIndex={-1}
      aria-labelledby="handoff-heading"
    >
      <h2 id="handoff-heading">{declined ? `You said no to ${name}` : `Waiting for ${name}`}</h2>
      {declined ? (
        <p>{AFTER_NO[handoff.code]} If you change your mind, you can review a new request.</p>
      ) : (
        <p>
          {name} has not sent its request yet. It starts on the{" "}
          <a href={appUrl(handoff.org, handoff.start)}>{handoff.startLabel}</a> of {name}, and comes
          here for your answer.
        </p>
      )}
      {error !== undefined ? <Problem error={error} /> : null}
      <div className="actions">
        <a className="button ghost" href={appUrl(handoff.org, handoff.start)}>
          Go to {name}
        </a>
        <button
          type="button"
          className="button primary"
          data-tour={TOUR_TARGETS[handoff.code]}
          // The tour's cursor clicks with a synthetic event; a person's click is trusted.
          onClick={(event) => ask(!event.nativeEvent.isTrusted)}
        >
          {declined ? `Let ${name} ask again` : `Have ${name} ask now`}
        </button>
      </div>
    </section>
  );
}

/** How long the consent screen stays up when the tour, not a person, presses Approve. */
const READING_MS = 2500;

type Outcome = { kind: "approved" | "declined"; who: string; code: string };

export function ConsentCard({
  item,
  reconsider = false,
  tourTarget,
  onOutcome,
}: {
  item: RequestItem;
  reconsider?: boolean;
  tourTarget: string | undefined;
  onOutcome: (outcome: Outcome) => void;
}) {
  const { run } = useWallet();
  const { request } = item;
  const words = useRequestWords(request);
  const code = request.grantCode;
  // Only an explicit yes to this question can change a refusal the visitor has seen.
  const [stillCurrent] = useState(() => checkDecision([code], reconsider || wasDeclined(code)));
  const [busy, setBusy] = useState<"reading" | "approve" | "decline" | undefined>();
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(pending.current), []);
  const [error, setError] = useState<unknown>();
  const headingId = `request-${request.grantCode}-${item.url.split("/").pop()}`;
  const creditCheck = request.grantCode === "G4";
  const servicing = request.grantCode === "G8";
  // A request limited in uses is answered on the one-time screen, which registers the runtime's
  // one-time grant; the generic approval refuses it (content/mortgage/grants.ts).
  const limited = isLimitedUse(request);

  const act = async (kind: "approve" | "decline", byTour = false) => {
    // A real decline cancels the cursor's pending yes. Leaving the step cancels it too.
    clearTimeout(pending.current);
    if (byTour) {
      if (reconsider || wasDeclined(request.grantCode)) return;
      const step = currentStepId();
      setBusy("reading");
      pending.current = setTimeout(() => {
        if (wasDeclined(request.grantCode) || currentStepId() !== step) setBusy(undefined);
        else void act("approve");
      }, READING_MS);
      return;
    }
    setBusy(kind);
    setError(undefined);
    try {
      if (kind === "approve") {
        await run(async (world) => {
          if (!isGrantCode(code)) return approveRequest(world, item.url);
          const latest = reconsider
            ? await readWithdrawal(world, item.url)
            : await readRequest(world, item.url);
          if (
            !latest ||
            latest.request.grantCode !== code ||
            (!reconsider &&
              (item.incomplete ? !latest.active || wasDeclined(code) : latest.answered))
          )
            throw new Error("This permission is no longer available. Check Sharing.");
          stillCurrent();
          const wasOff = wasDeclined(code);
          if (wasOff) takeBackDeclined([code]);
          try {
            return await approveRequest(world, item.url);
          } catch (error) {
            if (wasOff) rememberDeclined(code, "shared");
            throw error;
          }
        });
      } else if (code === ONE_TIME_IDENTITY) {
        await run(walletAnswer(item.url, "decline"));
      } else if (isGrantCode(code)) {
        declineSharing([code], reconsider ? undefined : item.url);
        await run((world) => finishDeclines(world, item));
      } else if (!reconsider) {
        await run((world) => remove(world.fetchAs(world.holder), item.url));
      }
      onOutcome({
        code: request.grantCode,
        kind: kind === "approve" ? "approved" : "declined",
        who: words.who,
      });
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <article
      className="card consent"
      data-tour-request=""
      tabIndex={-1}
      aria-labelledby={headingId}
    >
      <div className="card-head">
        <OrgBadge webid={request.assigneeIri} />
        <div>
          <h2 id={headingId}>{words.who}</h2>
          <p className="muted">asks for “{request.name}”</p>
        </div>
      </div>
      <dl className="consent-facts">
        <div>
          <dt>What</dt>
          <dd>
            <ul>
              {words.main.map((sentence) => (
                <li key={sentence.text}>
                  {sentence.who} {sentence.text}.
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>Who else</dt>
          <dd>
            {words.onward.length === 0 ? (
              "Nobody else."
            ) : (
              <ul>
                {words.onward.map((sentence) => (
                  <li key={`${sentence.who}-${sentence.text}`}>
                    {sentence.who} {sentence.text}.
                  </li>
                ))}
              </ul>
            )}
          </dd>
        </div>
        <div>
          <dt>Why</dt>
          <dd>
            {request.description}. <span className="muted">({words.purpose})</span>
          </dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{words.end}</dd>
        </div>
      </dl>
      {servicing ? (
        <p>
          Optional autopay would send {usd(LOAN.estimatedTotalMonthlyPaymentUsd)} on the{" "}
          {ordinal(AUTOPAY.debitDayOfMonth)} of each month from {AUTOPAY.account.providerName} ··
          {AUTOPAY.account.accountLast4} to Marigold. You can turn it on or cancel it in Sharing.
        </p>
      ) : null}
      <p className="small muted">
        You can end this at any time in Sharing. Your data vault records and enforces permissions
        you give.
      </p>
      {error !== undefined ? <Problem error={error} /> : null}
      {item.answered && !item.incomplete && !reconsider ? (
        <p className="answered">
          <Icon name="check" /> Already answered. See <Link href="/sharing">Sharing</Link>.
        </p>
      ) : (
        <div className="actions answer">
          {item.incomplete ? (
            <p>Your approval is on file. Finish sharing to complete this step.</p>
          ) : null}
          {creditCheck || servicing ? (
            <p className="decision-note" id={`${headingId}-decision`}>
              {creditCheck ? (
                <>
                  <strong>Credit check</strong> · Approving also lets Juniper order your full credit
                  report from Quillon Credit Bureau.
                </>
              ) : (
                <>
                  <strong>Autopay is a separate choice.</strong> Approving only shares data.
                </>
              )}
            </p>
          ) : null}
          {code === ONE_TIME_IDENTITY ? (
            <p className="decision-note">Declining also ends any unused read you gave Pennant.</p>
          ) : null}
          <button
            type="button"
            className="button ghost"
            disabled={busy === "approve" || busy === "decline"}
            onClick={() => act("decline")}
          >
            {reconsider ? "Keep access off" : busy === "decline" ? "Declining…" : "Decline"}
          </button>
          {limited ? (
            // A full navigation: the one-time screen mounts its own demo's tour.
            <a
              className="button primary"
              data-testid="request-one-time"
              href={appUrl("wallet", "kyc/consent", { request: item.url })}
            >
              Answer on the one-time screen
            </a>
          ) : (
            <button
              type="button"
              className="button primary"
              data-tour={tourTarget}
              aria-describedby={creditCheck || servicing ? `${headingId}-decision` : undefined}
              disabled={busy !== undefined}
              onClick={(event) => act("approve", !event.nativeEvent.isTrusted)}
            >
              {busy === "reading"
                ? "Approving soon…"
                : busy === "approve"
                  ? "Approving…"
                  : reconsider
                    ? "Yes, share again"
                    : item.incomplete
                      ? "Finish sharing"
                      : "Approve"}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

/** Requests: organisations asking for access. The consent screen of design.md section b.3. */
export function Requests() {
  const search = new URLSearchParams(useSearch());
  const [asked, setAsked] = useState<Asked>();
  const focus = search.get("request") ?? asked?.url ?? null;
  const step = useTourStep();
  const explicit = search.get("return");
  const returnTo = safeReturnUrl(explicit, window.location, isAppSlug);
  // On reload the sender's request is still in the inbox, but Asked is gone.
  // Recover only the matching handoff. An explicit return always goes through safeReturnUrl.
  const handoff = step === undefined ? undefined : HANDOFFS[step];
  const destination = (next: Outcome) =>
    explicit === null && next.kind === "approved" && next.code === handoff?.code
      ? appUrl(handoff.org, handoff.back)
      : returnTo;
  const requests = usePodData((world) => readRequests(world, handoff), [step]);
  const inbox = useRef(requests.data);
  inbox.current = requests.data;
  const [outcome, setOutcome] = useState<Outcome | undefined>();

  const onOutcome = (next: Outcome) => {
    setOutcome(next);
    if (next.kind === "declined") {
      if (!isGrantCode(next.code) && next.code !== ONE_TIME_IDENTITY) rememberDeclined(next.code);
      // Nobody sent the visitor here from another page: they stay, and can have it asked again.
      if (search.get("return") === null) {
        setAsked(undefined);
        return;
      }
    } else if (!isGrantCode(next.code)) takeBackDeclined([next.code]);
    // Back to the organisation that asked: only to an app of this site (safeReturnUrl).
    const back = destination(next);
    if (back !== undefined) window.location.assign(back);
  };

  const items = requests.data ?? [];
  const focused = focus === null ? undefined : items.find((item) => item.url === focus);
  // "Do it for me" carries on once the request it had sent is on screen: the cursor moves to
  // that request's Approve button. Once only: the stand-in is gone by then.
  const continued = useRef(false);
  const arriving =
    asked !== undefined &&
    focused === undefined &&
    (requests.loading || requests.data === asked.before);
  const arrived = asked !== undefined && focused?.url === asked.url;
  useEffect(() => {
    if (!arrived || asked?.byTour !== true || continued.current) return;
    continued.current = true;
    void continueTour().catch(() => undefined);
  }, [arrived, asked]);
  const needsAction = (item: RequestItem) => !item.answered || item.incomplete;
  const waiting = items.filter((item) => needsAction(item) && item !== focused);
  const answered = items.filter((item) => !needsAction(item) && item !== focused);
  // The tour target goes on the newest unanswered request of each code, and only one of each.
  const targeted = new Map<string, string>();
  for (const item of [...(focused === undefined ? [] : [focused]), ...waiting]) {
    const code = item.request.grantCode;
    if (needsAction(item) && TOUR_TARGETS[code] !== undefined && !targeted.has(code)) {
      targeted.set(code, item.url);
    }
  }
  // Only while that grant's request has neither arrived nor been answered.
  const awaiting =
    handoff !== undefined &&
    asked === undefined &&
    requests.data !== undefined &&
    !items.some((item) => item.request.grantCode === handoff.code)
      ? handoff
      : undefined;
  const targetOf = (item: RequestItem) =>
    targeted.get(item.request.grantCode) === item.url
      ? TOUR_TARGETS[item.request.grantCode]
      : undefined;

  return (
    <Screen title="Requests">
      {outcome !== undefined ? (
        <div className="notice success" role="status">
          <strong>{outcome.kind === "approved" ? "Shared" : "Declined"}</strong>
          <p>
            {outcome.kind === "approved"
              ? `${outcome.who} can now use what you approved. You can see or end it in Sharing.`
              : outcome.code === ONE_TIME_IDENTITY
                ? "You declined this request from Pennant. It keeps any copy it already received."
                : isGrantCode(outcome.code)
                  ? `Sharing is off for ${outcome.who}. This does not undo any earlier deliveries.`
                  : `Nothing was shared with ${outcome.who}, and its request is gone from your inbox.`}
            {destination(outcome) === undefined ? null : " Taking you back…"}
          </p>
        </div>
      ) : null}
      {requests.error !== undefined ? <Problem error={requests.error} /> : null}
      {requests.data === undefined && requests.error === undefined ? (
        <Loading what="your requests" />
      ) : null}
      {arriving ? <Loading what="the request" /> : null}
      {focus !== null && requests.data !== undefined && focused === undefined && !arriving ? (
        <div className="notice problem" role="alert">
          <strong>Request not found</strong>
          <p>That request is not in your inbox. It may have been answered already.</p>
        </div>
      ) : null}
      {focused !== undefined ? (
        <ConsentCard
          key={focused.url}
          item={focused}
          tourTarget={targetOf(focused)}
          onOutcome={onOutcome}
        />
      ) : null}
      {awaiting !== undefined ? (
        <HandoffCard
          key={awaiting.code}
          handoff={awaiting}
          declined={wasDeclined(awaiting.code)}
          auto={
            outcome === undefined &&
            focus === null &&
            !wasDeclined(awaiting.code) &&
            // The popped-out Lens shows this page too: only the visitor's own window asks.
            search.get("solidLens") !== "window"
          }
          onAsked={(sent) => setAsked({ ...sent, before: inbox.current })}
        />
      ) : null}
      {requests.data !== undefined &&
      waiting.length === 0 &&
      focused === undefined &&
      !arriving &&
      awaiting === undefined ? (
        <Empty>No organization is waiting for an answer.</Empty>
      ) : null}
      {waiting.map((item) => (
        <ConsentCard key={item.url} item={item} tourTarget={targetOf(item)} onOutcome={onOutcome} />
      ))}
      {answered.length > 0 ? (
        <details className="card answered-list">
          <summary>Answered requests ({answered.length})</summary>
          <ul>
            {answered.map((item) => (
              <li key={item.url}>
                {nameOfWebid(item.request.assigneeIri)}: {item.request.name}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Screen>
  );
}
