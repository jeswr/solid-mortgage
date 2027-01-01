// AUTHORED-BY Claude Opus 5.6
/**
 * The application page (flows.md section 8, steps 2 to 5 and what follows step 6). The applicant
 * has two ways to prove who they are: let Pennant read the bank's signed statement once, or fill
 * in the long form. When the statement passes, the form is filled in from it and folded away, and
 * the application moves on to the credit decision. If the bank later withdraws the statement,
 * Pennant's back office checks its file again, and this page says what it found and what happens
 * next. Everything shown is read from Pennant's own data vault.
 */
import type { StatementClaims, VerifiedIdentity } from "@mortgage/content/reusable-kyc/card";
import { onAnswer } from "@mortgage/content/reusable-kyc/decisions";
import {
  DAY,
  DEMO,
  GRANT_WINDOW_MINUTES,
  PURPOSE_TEXT,
  RELIANCE,
  screenName,
} from "@mortgage/content/reusable-kyc/facts";
import type { Permission } from "@mortgage/content/reusable-kyc/journey";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type MouseEvent, useEffect, useReducer, useRef, useState } from "react";
import { dayText, IdentityFile, timeText } from "./IdentityFile.tsx";
import { org } from "./org.ts";
import {
  applicationDay,
  cardWorld,
  confirmConsent,
  endOnDecision,
  followTo,
  journey,
  onReset,
  presenting,
  updateEnding,
  useAction,
  usePodState,
  useTourStep,
  watch,
} from "./runtime.ts";

export const CARD_NAME = "Pennant Everyday Card";

/** The return link tells us where to put focus. Only the wallet can confirm an approval. */
function forgetAnswerInUrl(): boolean {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("answer")) return false;
  url.searchParams.delete("answer");
  window.history.replaceState(window.history.state, "", url);
  return true;
}

interface ApplyView {
  permission: Permission | null;
  claims?: StatementClaims;
  checkedAt?: Date;
  /** When Pennant found that the bank had withdrawn the statement it holds. */
  withdrawnAt?: Date;
  certifiedOn: string;
}

async function loadApply(): Promise<ApplyView> {
  const { readApplication } = await journey();
  const world = await cardWorld();
  const { claims, check, recheck, permission } = await readApplication({
    ...world,
    day: applicationDay(),
  });
  const certifiedOn = world.calendar.date(RELIANCE.certifiedDay);
  if (claims === undefined || check === undefined) return { certifiedOn, permission };
  return {
    certifiedOn,
    permission,
    checkedAt: check.asOf,
    claims,
    ...(recheck === undefined || recheck.statusChecked === true
      ? {}
      : { withdrawnAt: recheck.asOf }),
  };
}

type Stage = "identity" | "credit" | "held";

function Progress({ stage }: { stage: Stage }) {
  const steps: [string, string, string][] = [
    [
      "Identity",
      stage === "identity" ? "now" : stage === "held" ? "held" : "done",
      stage === "identity" ? "Now" : stage === "held" ? "Being reviewed" : "Accepted",
    ],
    [
      "Credit decision",
      stage === "credit" ? "now" : "later",
      stage === "credit" ? "Next" : stage === "held" ? "On hold" : "Later",
    ],
    ["Your card", "later", "Later"],
  ];
  return (
    <ol className="progress" aria-label="Your application" data-testid="card-progress">
      {steps.map(([name, state, text]) => (
        <li key={name} className={state}>
          <strong>{name}</strong>
          <span>{text}</span>
        </li>
      ))}
    </ol>
  );
}

function LongForm() {
  return (
    <details className="long-way">
      <summary>Or fill in the form and send photos of your ID</summary>
      <fieldset className="long-form">
        <legend>Your details</legend>
        <label>
          Full legal name
          <input name="name" autoComplete="name" />
        </label>
        <label>
          Date of birth
          <input name="birthDate" type="date" autoComplete="bday" />
        </label>
        <label>
          Street address
          <input name="street" autoComplete="street-address" />
        </label>
        <div className="row">
          <label>
            City
            <input name="city" autoComplete="address-level2" />
          </label>
          <label>
            State
            <input name="state" autoComplete="address-level1" />
          </label>
          <label>
            ZIP code
            <input name="zip" autoComplete="postal-code" inputMode="numeric" />
          </label>
        </div>
        <label>
          Identity document
          <select name="document" defaultValue="">
            <option value="" disabled>
              Choose a document
            </option>
            <option>Passport</option>
            <option>Driver's license</option>
            <option>State ID card</option>
          </select>
        </label>
        <label>
          Document number
          <input name="documentNumber" />
        </label>
        <label>
          Photo of the document, front and back
          <input name="documentImages" type="file" multiple disabled />
        </label>
        <p className="muted small">Uploads are switched off in this demonstration.</p>
      </fieldset>
    </details>
  );
}

/** What the applicant approved in the wallet, in the words of the wallet's own screen. */
function Receipt() {
  return (
    <dl className="claims receipt" data-testid="card-approved">
      <dt>What</dt>
      <dd>Your identity statement from Alder Bank, and nothing else in your data vault</dd>
      <dt>Who for</dt>
      <dd>Pennant Card</dd>
      <dt>Purpose</dt>
      <dd>{PURPOSE_TEXT}</dd>
      <dt>How often</dt>
      <dd>One read</dd>
      <dt>Ends</dt>
      <dd>After that read, or {GRANT_WINDOW_MINUTES} minutes after we asked</dd>
    </dl>
  );
}

/** The same evidence drives the step card and the action buttons. A completed step in the
 * log is history: it must not invite the visitor to use a permission that has since ended. */
function ending(view: Permission | null, hasFile: boolean, step: string) {
  if (step !== "card-consent" && step !== "card-verify" && step !== "used-up") return;
  // A visitor arriving at step 5 without a file can still ask the guide about earlier steps.
  if (step === "used-up" && !hasFile) return;
  if (!view)
    return {
      title: "Access is uncertain",
      body: "Pennant could not confirm the wallet’s answer. Try again on the application.",
    };
  if (view.retry)
    return {
      title: view.answer === "approve" ? "The approval is unfinished" : "The decline is unfinished",
      body: `${accessNow(view)} Return to the wallet to finish this request.`,
    };
  if (view.answer === "decline")
    return {
      title: view.read
        ? "Alex declined another read"
        : view.sharing === "none"
          ? "Alex kept the statement private"
          : "Alex declined the request",
      body: `${declinedText(view)} Alex can ask the wallet again.`,
    };
  if (view.expired)
    return {
      title: "The request expired",
      body: "Pennant needs a new request before Alex can approve a read.",
    };
  if (view.sharing === "ended" || (view.sharing === "used" && !hasFile))
    return {
      title: "A new read needs approval",
      body: "Pennant needs Alex’s approval to read the statement again.",
    };
  if (step === "used-up" && view.sharing === "open")
    return {
      title: "One read is available",
      body: "Use Check identity to verify the new statement. Asking a second time must wait.",
    };
}

function accessNow(view: Permission) {
  return view.sharing === "open"
    ? "Pennant can still read your statement once until the hour is up."
    : "Pennant cannot read your statement now.";
}

function declinedText(view: Permission) {
  return view.read
    ? "Pennant already read your statement. Pennant cannot read it again from your vault."
    : "Pennant cannot read your bank's statement.";
}

function usePermissionGuide(view: Permission | null | undefined, hasFile: boolean) {
  const step = useTourStep();
  const paused = useRef<{ step: string; resume(): Promise<void> } | undefined>(undefined);
  useEffect(() => {
    const active = step ?? paused.current?.step;
    if (!active || view === undefined) return;
    const message = ending(view, hasFile, active);
    if (!message) {
      const last = paused.current;
      paused.current = undefined;
      if (last) void last.resume();
      else if (view?.sharing === "open") confirmConsent();
      return;
    }
    const end = {
      ...message,
      links: [
        { href: appUrl("welcome"), label: "All demos" },
        { href: appUrl("welcome", `watch/${DEMO}`), label: "Watch the full application" },
      ],
    };
    if (!step && paused.current) {
      updateEnding(end);
      return;
    }
    const resume = endOnDecision(active, end);
    if (resume) paused.current = { step: active, resume };
  }, [step, view, hasFile]);
  return step === "card-consent" || paused.current !== undefined;
}

/** Ask for the statement through the applicant's wallet, then check what comes back. */
function ProveIdentity({
  day,
  permission,
  guided,
  again,
  reload,
}: {
  /** `undefined` until Pennant's records are read: which day it is depends on them. */
  day: number | undefined;
  permission: Permission | null | undefined;
  guided: boolean;
  again: boolean;
  reload(): void;
}) {
  const ask = useAction();
  const check = useAction();
  const { sharing, answer, retry } = permission ?? {};
  const refused = answer === "decline";
  const approved = !retry && !refused && sharing === "open";
  const [failed, setFailed] = useState<VerifiedIdentity["result"]>();
  // Back from the wallet: show the applicant's answer, which on a phone is below the first screen.
  useEffect(() => {
    if (forgetAnswerInUrl()) document.getElementById("identity-heading")?.scrollIntoView();
  }, []);
  useEffect(
    () =>
      onReset(() => {
        setFailed(undefined);
      }),
    [],
  );

  const askWallet = (event: MouseEvent<HTMLButtonElement>) => {
    // The tour's cursor clicks with a synthetic event (and the recorder presents): then the
    // wallet approves by itself and comes back. A person approves in the wallet.
    const auto = !event.nativeEvent.isTrusted || presenting();
    void ask.run(async () => {
      const { applyWithVerifiedIdentity } = await journey();
      const request = retry ?? (await applyWithVerifiedIdentity(await cardWorld(day)));
      window.location.assign(
        appUrl("wallet", "kyc/consent", {
          request,
          return: appUrl(
            "card-issuer",
            "apply",
            guided ? { tour: DEMO, step: "card-consent" } : {},
          ),
          ...(auto && !retry ? { auto: "1" } : {}),
        }),
      );
    });
  };

  const checkIdentity = () =>
    void check.run(async () => {
      if (!again) await followTo("card-verify");
      const { checkVerifiedIdentity } = await journey();
      const { result } = await checkVerifiedIdentity(await cardWorld(day), undefined, watch);
      setFailed(result.verified ? undefined : result);
      reload();
    });

  const askButton = (kind: "primary" | "quiet") => (
    <button
      type="button"
      className={`button ${kind}`}
      data-tour="card-use-verified-identity"
      disabled={day === undefined || ask.outcome.state === "running" || ask.outcome.state === "ok"}
      onClick={askWallet}
    >
      {ask.outcome.state === "running" || ask.outcome.state === "ok"
        ? "Taking you to your wallet…"
        : approved || refused || retry
          ? "Ask my wallet again"
          : again
            ? "Use the new statement"
            : "Use verified identity"}
    </button>
  );
  const checkButton = (kind: "primary" | "quiet") => (
    <button
      type="button"
      className={`button ${kind}`}
      data-tour="card-check-identity"
      disabled={day === undefined || check.outcome.state === "running"}
      onClick={checkIdentity}
    >
      {check.outcome.state === "running" ? "Checking…" : "Check identity"}
    </button>
  );

  return (
    <div className="choice">
      {permission === null ? (
        <>
          <p role="alert">
            Pennant could not confirm access to your statement.{" "}
            <a href={appUrl("wallet", "kyc")}>Check your wallet</a> or try again.
          </p>
          <button type="button" className="button primary" onClick={reload}>
            Try again
          </button>
        </>
      ) : retry && permission ? (
        <>
          <h3>{refused ? "Your decline is unfinished" : "Your approval is unfinished"}</h3>
          <p role="alert">
            {accessNow(permission)} Retry this request in your wallet and choose{" "}
            {refused ? "Decline" : "Approve once"} to finish.
          </p>
          <div className="actions">{askButton("primary")}</div>
        </>
      ) : permission?.expired ? (
        <>
          <h3>The request expired before approval</h3>
          <p>Ask your wallet about a new request to share this statement.</p>
          <div className="actions">{askButton("primary")}</div>
        </>
      ) : approved ? (
        <>
          <h3>You approved one read in your wallet</h3>
          <Receipt />
          <div className="actions">
            {checkButton("primary")}
            {askButton("quiet")}
          </div>
        </>
      ) : refused && permission ? (
        <>
          <h3>You declined in your wallet</h3>
          <p>{declinedText(permission)}</p>
          <div className="actions">{askButton("primary")}</div>
        </>
      ) : sharing === "ended" || (sharing === "used" && !again) ? (
        <>
          <h3>The earlier permission ended</h3>
          <p>Pennant needs your approval before it can read a statement from your vault again.</p>
          <div className="actions">
            {askButton("primary")}
            {checkButton("quiet")}
          </div>
        </>
      ) : (
        <>
          <h3>{again ? "Let Pennant read the new statement" : "Your bank already knows you"}</h3>
          <p>
            Let Pennant read one signed statement from your bank, once. Nothing to type or upload.
          </p>
          <div className="actions">{askButton("primary")}</div>
          <p className="small already">
            Already approved it in your wallet? {checkButton("quiet")}
          </p>
        </>
      )}
      {ask.outcome.state === "refused" || ask.outcome.state === "error" ? (
        <p role="alert" className="alert">
          Pennant could not send its request to your wallet.
        </p>
      ) : null}
      {check.outcome.state === "refused" ? (
        <p role="alert" className="alert">
          <strong>Your data vault refused Pennant.</strong> A new read needs your approval in the
          wallet.
        </p>
      ) : check.outcome.state === "error" ? (
        <p role="alert" className="alert">
          {check.outcome.message}
        </p>
      ) : null}
      {failed !== undefined ? (
        <p role="alert" className="alert" data-testid="card-not-verified">
          <strong>Pennant cannot accept this statement.</strong>{" "}
          {failed.errors[0]?.message ?? "One of the checks did not pass."} Please use the form.
        </p>
      ) : null}
    </div>
  );
}

function Accepted({ claims }: { claims: StatementClaims }) {
  return (
    <>
      <p className="accepted" role="status">
        <strong>Identity accepted.</strong> No form to fill in, no photos to send.
      </p>
      <dl className="claims" data-testid="card-claims">
        <dt>Full name</dt>
        <dd>{claims.name}</dd>
        <dt>Date of birth</dt>
        <dd>{dayText(claims.birthDate)}</dd>
        <dt>Home address</dt>
        <dd>{claims.address}</dd>
      </dl>
      <p className="muted small">Filled in from Alder Bank's signed statement.</p>
    </>
  );
}

function AskAgain({ day }: { day: number }) {
  const refresh = useAction();
  const [answer, setAnswer] = useState<number>();
  useEffect(() => onReset(() => setAnswer(undefined)), []);
  const ask = () =>
    void refresh.run(async () => {
      await followTo("used-up");
      const { demonstrateRefusal } = await journey();
      setAnswer(await demonstrateRefusal(await cardWorld(day)));
    });
  return (
    <div className="ask-again">
      <h3>Can Pennant look again?</h3>
      {answer !== undefined && answer !== 200 ? (
        <p role="alert" className="alert" data-testid="card-refresh-refused">
          <strong>Alex's data vault refused.</strong> Alex allowed one read, and Pennant has used
          it. Pennant still has the statement above, and nothing newer.
        </p>
      ) : (
        <>
          <p>Alex allowed one read. Try a second.</p>
          <button
            type="button"
            className="button secondary"
            data-tour="card-refresh-identity"
            disabled={refresh.outcome.state === "running"}
            onClick={ask}
          >
            {refresh.outcome.state === "running" ? "Asking…" : "Ask again"}
          </button>
          {answer === 200 ? <p role="status">The vault answered: Pennant has read it.</p> : null}
        </>
      )}
      {refresh.outcome.state === "error" ? (
        <p role="alert" className="alert">
          {refresh.outcome.message}
        </p>
      ) : null}
    </div>
  );
}

export function Apply() {
  // Pod updates normally keep the last result visible. Withdraw the old answer immediately
  // on a new click, even if another tab holds the lock and the lookup has to wait.
  const [revision, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const stop = onAnswer(refresh);
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) refresh();
    };
    window.addEventListener("pageshow", restored);
    return () => {
      stop();
      window.removeEventListener("pageshow", restored);
    };
  }, []);
  const { outcome, reload } = usePodState(
    async () => ({ revision, ...(await loadApply()) }),
    ["card-issuer", "alex", "bank"],
    [revision],
  );
  const view = outcome.state === "ok" ? outcome.value : undefined;
  const { claims, checkedAt, withdrawnAt } = view ?? {};
  const waiting = view !== undefined && view.revision !== revision;
  const permission =
    waiting || outcome.state === "error" || outcome.state === "refused" ? null : view?.permission;
  const guided = usePermissionGuide(permission, claims !== undefined);
  // The tour's fourth step is about Pennant's own file, further down this page.
  const showFile = useTourStep() === "not-shared" && claims !== undefined;
  useEffect(() => {
    if (!showFile) return;
    document.getElementById("record-heading")?.closest("section")?.scrollIntoView();
  }, [showFile]);
  const held = withdrawnAt !== undefined;
  const stage: Stage = claims === undefined ? "identity" : held ? "held" : "credit";
  const day = held ? DAY.lost : applicationDay();
  const choice = waiting ? (
    <p role="status">Checking your wallet…</p>
  ) : (
    <ProveIdentity
      permission={permission}
      guided={guided}
      again={held}
      day={view === undefined ? undefined : day}
      reload={reload}
    />
  );
  return (
    <>
      <h1>Apply for the {CARD_NAME}</h1>
      <p className="lede">Applying as {org.persona?.name}.</p>
      <Progress stage={stage} />
      <section className="panel" aria-labelledby="identity-heading">
        <h2 id="identity-heading">Your identity</h2>
        {claims === undefined ? (
          <>
            {choice}
            <LongForm />
            <p className="muted small">
              <strong>Why we ask</strong>
              <br />
              US banks generally collect identifying details before opening an account. For a credit
              card, a bank may get them from a third party before extending credit. The rule allows
              verification within a reasonable time after opening. Pennant chooses to verify your
              identity before opening the account.{" "}
              <a href="https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1020/subpart-B/section-1020.220#p-1020.220(a)(2)">
                31 CFR 1020.220(a)(2)
              </a>
            </p>
          </>
        ) : held ? (
          <>
            <div role="alert" className="alert" data-testid="card-withdrawn">
              <p>
                <strong>Alder Bank has withdrawn the statement we relied on.</strong> We checked our
                file again at {timeText(withdrawnAt)}. The bank does not say why.
              </p>
              <p>
                Your application is on hold until we have a statement that stands, or you use the
                form.
              </p>
            </div>
            {choice}
            <LongForm />
          </>
        ) : (
          <div data-testid="card-prefilled">
            <Accepted claims={claims} />
            {permission === null ||
            permission?.retry ||
            permission?.expired ||
            permission?.answer === "decline" ||
            permission?.sharing === "open"
              ? choice
              : null}
          </div>
        )}
      </section>

      {claims === undefined ? null : (
        <>
          <section className="panel" aria-labelledby="money-heading">
            <h2 id="money-heading">
              {held ? "Credit decision: on hold" : "Next: credit decision"}
            </h2>
            <dl className="claims">
              <dt>Tax number</dt>
              <dd>•••-••-4417</dd>
              <dt>Annual income</dt>
              <dd>$102,000</dd>
            </dl>
            <p className="muted small">
              Typed by Alex, not read from a vault (illustrative). The demonstration stops before
              the credit decision.
            </p>
          </section>
          {checkedAt === undefined || view === undefined ? null : (
            <IdentityFile
              claims={claims}
              checkedAt={checkedAt}
              certifiedOn={view.certifiedOn}
              screening={screenName(claims.name)}
              {...(withdrawnAt === undefined ? {} : { withdrawnAt })}
            >
              {permission?.sharing === "used" &&
              !permission.retry &&
              permission.answer !== "decline" ? (
                <AskAgain day={day} />
              ) : null}
            </IdentityFile>
          )}
        </>
      )}
    </>
  );
}
