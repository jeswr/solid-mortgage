// AUTHORED-BY Claude Opus 5.5

import { DAY } from "@mortgage/content/mortgage/facts";
import { isGrantCode, readAcl, stopSharing } from "@mortgage/content/mortgage/grants";
import { declineSharing } from "@mortgage/demo-kit/decision";
import { useState } from "react";
import { Link } from "wouter";
import { Screen } from "../App.tsx";
import { Autopay } from "../components/Autopay.tsx";
import { Icon } from "../components/Icon.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../components/ui.tsx";
import {
  consentState,
  consentTiming,
  endOfPermissions,
  explainEnd,
  explainGrantState,
  explainPermissions,
  explainPurpose,
  labelOfPath,
  listOf,
  nameOfWebid,
  orgOfWebid,
  podPathOf,
} from "../explain.ts";
import { type GrantItem, holderRoot, readGrants, readWithdrawal } from "../pod-data.ts";
import { usePodData, useWallet } from "../runtime.tsx";
import { useClosingRecap, useTourStep } from "../tour-link.ts";
import { ConsentCard } from "./Requests.tsx";

/** What ending an agreement does, and what it does not, for the day the visitor is on. */
function consequence(code: string, day: number): string | undefined {
  const closed = day >= DAY.closing;
  switch (code) {
    case "G1":
    case "G2":
    case "G3":
      return "If you end this, no new version of the record can be delivered. The one you have stays.";
    case "G4":
      if (closed && day < DAY.sale)
        return "Ending this does not change your loan, which has closed. Juniper keeps its loan file, but its next notices to you would have to come another way.";
      return closed
        ? "Ending this does not change your loan. Juniper keeps the loan file the law requires. If it has to check the loan again, it asks you, or asks your employer and bank directly."
        : "If you end this before closing, Juniper cannot read your records or deliver documents here, so your application stops. It keeps what is already in its file.";
    case "G5":
    case "G6":
      return closed ? undefined : "If you end this now, the work your loan depends on stops.";
    case "G7":
      return "If you end this, your policy does not change, but new papers about it cannot be delivered here.";
    case "G8":
      return "Ending access does not change your loan. If you use autopay, cancel it separately under Autopay with Marigold.";
    default:
      return undefined;
  }
}

/** The access rules in force on each target of a grant that name its organisations. */
function AccessRules({ grant }: { grant: GrantItem }) {
  const agreement = grant.record.agreement;
  const rules = usePodData(async (w) => {
    const root = holderRoot(w);
    const agents = new Set(agreement.permissions.map((permission) => permission.assigneeIri));
    const targets = [
      ...new Set(agreement.permissions.flatMap((permission) => [...permission.targetIris])),
    ].sort();
    const lines: string[] = [];
    for (const target of targets) {
      const authorizations = await readAcl(w.fetchAs(w.holder), `${target}.acl`);
      for (const authorization of authorizations) {
        for (const agent of authorization.agent) {
          if (!agents.has(agent)) continue;
          const modes = [...authorization.mode].map((mode) => mode.split("#").pop() ?? mode);
          const path = podPathOf(target, root) ?? target;
          lines.push(
            `${nameOfWebid(agent)}: ${listOf(modes)} on ${labelOfPath(path)}${
              authorization.default === undefined ? "" : " and what is in it"
            }`,
          );
        }
      }
    }
    return lines;
  });
  return (
    <div className="rules" aria-live="polite">
      {rules.error !== undefined ? <Problem error={rules.error} /> : null}
      {rules.data === undefined && rules.error === undefined ? (
        <Loading what="the access rules" />
      ) : null}
      {rules.data?.length === 0 ? (
        <p>
          <Icon name="shield" /> No access rule in your data vault names{" "}
          {nameOfWebid(agreement.assigneeIri)} any more.
        </p>
      ) : null}
      {rules.data !== undefined && rules.data.length > 0 ? (
        <ul>
          {rules.data.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function GrantCard({
  grant,
  onRevoked,
  onReview,
}: {
  grant: GrantItem;
  onRevoked(): void;
  onReview(url: string): void;
}) {
  const { day, run, world } = useWallet();
  const w = world();
  const { record, history } = grant;
  const agreement = record.agreement;
  const who = nameOfWebid(agreement.assigneeIri);
  const sentences = explainPermissions(
    agreement.permissions.map((permission) => ({
      assignee: permission.assigneeIri,
      modes: permission.modes,
      targets: [...permission.targetIris].sort(),
    })),
    agreement.assigneeIri,
    holderRoot(w),
  );
  const end = endOfPermissions(agreement.permissions.map((permission) => permission.end));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [showRules, setShowRules] = useState(false);
  // Step 22 withdraws G4, Juniper's application grant (content/mortgage/journey.ts revokeJuniper).
  const isJuniper = record.code === "G4" && orgOfWebid(agreement.assigneeIri) === "lender";
  const headingId = `grant-${record.code}`;
  const description = `${headingId} ${headingId}-purpose`;
  const ending = consequence(record.code, day);

  const revoke = async () => {
    if (!isGrantCode(record.code)) return;
    const code = record.code;
    setBusy(true);
    setError(undefined);
    try {
      declineSharing([code]);
      await run((current) => stopSharing(current, [code]));
      onRevoked();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={`card grant state-${record.state}`} aria-labelledby={headingId}>
      <div className="card-head">
        <OrgBadge webid={agreement.assigneeIri} />
        <div>
          <h2 id={headingId} tabIndex={isJuniper ? -1 : undefined}>
            {who}
          </h2>
          <p className="muted" id={`${headingId}-purpose`}>
            {agreement.name}
          </p>
        </div>
        <span className={`state state-${record.state}`}>{explainGrantState(record.state)}</span>
      </div>
      <ul className="plain">
        {sentences.map((sentence) => (
          <li key={`${sentence.who}-${sentence.text}`}>
            {sentence.onward ? <span className="onward">Onward: </span> : null}
            {sentence.who} {sentence.text}.
          </li>
        ))}
      </ul>
      <dl className="consent-facts compact">
        <div>
          <dt>Why</dt>
          <dd>
            {agreement.description}.{" "}
            <span className="muted">({explainPurpose(agreement.permissions[0]?.purposeIri)})</span>
          </dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{explainEnd(end, record.state === "active")}</dd>
        </div>
      </dl>
      <ol className="history" aria-label={`Consent history for ${who}: ${agreement.name}`}>
        {history.map((item) => {
          const state = consentState(item.receipt.consentStatus);
          const timing = consentTiming(state, item.receipt.issued, end);
          return (
            <li key={item.url} className={`history-${state}`}>
              <span>
                {item.url.endsWith("credit-report-authorisation") && state === "given"
                  ? "Credit check authorized"
                  : timing.label}
              </span>{" "}
              <span className="muted">{timing.date}</span>
              {timing.later ? <span className="muted applied">{timing.later}</span> : null}
            </li>
          );
        })}
      </ol>
      {error !== undefined ? <Problem error={error} /> : null}
      {record.state === "active" && ending !== undefined ? (
        <p className="small consequence" id={`${headingId}-ending`}>
          {ending}
        </p>
      ) : null}
      <div className="actions">
        <button
          type="button"
          className="button ghost"
          aria-describedby={description}
          aria-expanded={showRules}
          onClick={() => setShowRules((shown) => !shown)}
        >
          {showRules ? "Hide access rules" : "Show access rules"}
        </button>
        {record.state === "active" ? (
          <button
            type="button"
            className="button revoke"
            aria-describedby={ending ? `${description} ${headingId}-ending` : description}
            data-tour={isJuniper ? "wallet-revoke-juniper" : undefined}
            data-tour-inline-hint={isJuniper ? "" : undefined}
            disabled={busy}
            onClick={revoke}
          >
            {busy ? "Revoking…" : "Revoke"}
          </button>
        ) : null}
        {record.state === "revoked" && agreement.sourceIri && isGrantCode(record.code) ? (
          <button
            type="button"
            className="button ghost"
            onClick={() => {
              if (agreement.sourceIri) onReview(agreement.sourceIri);
            }}
          >
            Review sharing again
          </button>
        ) : null}
      </div>
      {showRules ? <AccessRules grant={grant} /> : null}
    </article>
  );
}

/** Revoke is at the foot of a long card, which then moves to "Ended": say what happened up here. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: "center" });

function showReview(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "start" });
}

/** Reuse the original request and keep access off until a new, manual yes. */
function Review({ url, done }: { url: string; done(who?: string): void }) {
  const { data, error } = usePodData((world) => readWithdrawal(world, url), [url]);
  return (
    <section aria-labelledby="review-sharing" tabIndex={-1} ref={showReview}>
      <h2 id="review-sharing">Review sharing again</h2>
      {error !== undefined ? (
        <Problem error={error} />
      ) : data === undefined ? (
        <Loading what="the original request" />
      ) : data === null ? (
        <p>The original permission can no longer be used. The organization must ask again.</p>
      ) : (
        <>
          <p>
            Access is off. Sharing again restores the permissions below for the rest of the original
            term.
          </p>
          <ConsentCard
            key={data.url}
            item={data}
            tourTarget={undefined}
            reconsider
            onOutcome={(outcome) => {
              if (outcome.kind === "approved") {
                done(outcome.who);
              } else done();
            }}
          />
        </>
      )}
      {!data ? (
        <button type="button" className="button ghost" onClick={() => done()}>
          Back to Sharing
        </button>
      ) : null}
    </section>
  );
}

/** Sharing: every grant by organisation, with scope, end and state; Revoke for active ones. */
export function Sharing() {
  const grants = usePodData(readGrants);
  const recap = useClosingRecap();
  const [withdrawn, setWithdrawn] = useState<{ who: string; url: string | undefined }>();
  const [review, setReview] = useState<string>();
  const [restored, setRestored] = useState<string>();
  /** The consent each withdrawal ended, by policy: approving again gives a newer one. */
  const [withdrawals, setWithdrawals] = useState<ReadonlyMap<string, number>>(new Map());
  // The grant just withdrawn is shown as withdrawn at once: the list is read again from the vault
  // a moment later, and must not say "Active" under "Access withdrawn" until then.
  const items = (grants.data ?? []).map((grant) =>
    grant.record.state === "active" &&
    withdrawals.get(grant.record.policy) === grant.record.since.getTime()
      ? { ...grant, record: { ...grant.record, state: "revoked" as const } }
      : grant,
  );
  const active = items.filter((grant) => grant.record.state === "active");
  const reviewJuniper =
    useTourStep() === "revoke-juniper" && active.some(({ record }) => record.code === "G4");
  const servicing = items.find((grant) => grant.record.code === "G8");
  const ended = items.filter((grant) => grant.record.state !== "active");
  const card = (grant: GrantItem) => (
    <GrantCard
      key={grant.record.policy}
      grant={grant}
      onReview={setReview}
      onRevoked={() => {
        setReview(undefined);
        setRestored(undefined);
        setWithdrawn({
          who: nameOfWebid(grant.record.agreement.assigneeIri),
          url: grant.record.agreement.sourceIri,
        });
        setWithdrawals((map) =>
          new Map(map).set(grant.record.policy, grant.record.since.getTime()),
        );
      }}
    />
  );
  return (
    <Screen title="Sharing">
      {recap ? (
        <section className="card recap" aria-labelledby="closing-recap">
          <h2 id="closing-recap">What the demo did for you</h2>
          <p>
            The demo acknowledged your{" "}
            <Link href="/papers/mortgage/juniper/closing-disclosure?from=sharing">
              Closing Disclosure
            </Link>{" "}
            and signed as Alex.
          </p>
          <p>
            Juniper sold the loan to Castellan. Marigold now collects payments and received contact
            and insurance details.
          </p>
          <p>
            <strong>Autopay stayed off.</strong> Only you can turn it on.
          </p>
        </section>
      ) : null}
      {reviewJuniper ? (
        <a className="button ghost" href="#grant-G4">
          Review Juniper’s access
        </a>
      ) : (
        <p className="lede">Who can use what in your data vault, and until when.</p>
      )}
      {review ? (
        <Review
          key={review}
          url={review}
          done={(who) => {
            setReview(undefined);
            if (who) {
              setWithdrawn(undefined);
              setRestored(who);
            }
          }}
        />
      ) : withdrawn ? (
        <div className="withdrawn" role="status" ref={intoView}>
          <Icon name="shield" />
          <div>
            Access withdrawn. The next request {withdrawn.who} makes under this permission is
            refused.
            {withdrawn.url ? (
              <button
                type="button"
                className="button ghost"
                onClick={() => setReview(withdrawn.url)}
              >
                Review sharing again
              </button>
            ) : null}
          </div>
        </div>
      ) : restored ? (
        <p role="status" className="withdrawn" ref={intoView}>
          Sharing restored for {restored}. You can revoke access again at any time.
        </p>
      ) : null}
      {grants.error !== undefined ? <Problem error={grants.error} /> : null}
      {grants.data === undefined && grants.error === undefined ? (
        <Loading what="your sharing" />
      ) : null}
      {grants.data?.length === 0 ? <Empty>You are not sharing anything yet.</Empty> : null}
      {servicing ? <Autopay sharing={servicing.record.state === "active"} /> : null}
      {active.length > 0 ? <h2 className="section-title">Sharing now</h2> : null}
      {active.map(card)}
      {ended.length > 0 ? <h2 className="section-title">Ended</h2> : null}
      {ended.map(card)}
      <p className="more-links">
        <Link href="/activity">
          Consent history <Icon name="chevron-right" />
        </Link>
      </p>
    </Screen>
  );
}
