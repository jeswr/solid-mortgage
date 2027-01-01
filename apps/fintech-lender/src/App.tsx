// AUTHORED-BY Claude Opus 5.5
/**
 * Finchly Loans: an online instalment lender (flows.md section 4, steps 7, 8 and 11). For Maya: the
 * quote it gave on her proofs, the application (grant L1, consent record first), her offer with
 * the disclosure written into her pod (under grant L3, given when she accepts), and the payments of a year. For Finchly's credit desk (the
 * top of the decision page): one application decided on the score alone and with cash flow, rule by
 * rule, with the affordability check and what a risk officer would ask before using it.
 */

import { podUrl, statusOf } from "@mortgage/content/mortgage/world";
import {
  APPLICATION,
  DAY,
  LOAN,
  longDate,
  PAYMENT_DAYS,
  PERSON,
  POLICY,
  scheduleText,
  shortDate,
  usd,
} from "@mortgage/content/small-dollar-lending/facts";
import {
  CREDENTIAL_PATHS,
  DOCUMENT_PATHS,
  LENDING_GRANTS,
  reviewLendingGrants,
} from "@mortgage/content/small-dollar-lending/grants";
import type { DecisionAccess } from "@mortgage/content/small-dollar-lending/journey";
import { checkDecision, declineSharing } from "@mortgage/demo-kit/decision";
import { onDeclineChange, wasDeclined } from "@mortgage/demo-kit/declined";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useLocation } from "wouter";
import { org } from "./org.ts";
import { appWorld, endOnDecision, journey, useAction, usePodState } from "./runtime.ts";

/** The router base: Vite's `base` without its trailing slash ("/fintech-lender"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const { L1, L3 } = LENDING_GRANTS;

/** Finchly's fictional member of staff on the credit desk. */
const CREDIT_DESK = { name: "Renata Osei", role: "credit risk at Finchly" };

function Top() {
  return (
    <header className="top">
      <Link href="/" className="brand">
        <span aria-hidden="true" className="brand-mark">
          f
        </span>
        {org.organisation}
      </Link>
      <nav aria-label="Your loan" className="top-nav">
        <Link href="/apply">Apply</Link>
        <Link href="/decision">Decision</Link>
        <Link href="/servicing">Servicing</Link>
      </nav>
    </header>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  return (
    <main className="screen">
      <h1>{title}</h1>
      {children}
    </main>
  );
}

/** The big number at the head of every card stack. */
function BigNumber({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="big">
      <span className="big-label">{label}</span>
      <span className="big-value">{value}</span>
      {note === undefined ? null : <span className="big-note">{note}</span>}
    </div>
  );
}

function Refused({ what }: { what: string }) {
  return (
    <p role="alert" className="alert">
      <strong>Refused by Maya's data vault.</strong> {what}
    </p>
  );
}

function Failure({ outcome }: { outcome: { readonly state: string; readonly message?: string } }) {
  return outcome.state === "error" ? (
    <p role="alert" className="alert">
      {outcome.message}
    </p>
  ) : null;
}

// --- Home ---------------------------------------------------------------------------------------

function Home() {
  return (
    <Page title="Small loans, decided on what you earn">
      <BigNumber
        label="Up to"
        value={usd(LOAN.amountFinancedUsd)}
        note={`over ${LOAN.termMonths} months, ${LOAN.annualPercentageRate}% APR`}
      />
      <p className="lede">
        We look at your income and how your account runs, not only a credit score. You keep the
        data; we ask to read it for 30 days, to decide on one loan, or less if you say so.
      </p>
      <ul className="stack">
        <li className="card">
          <h2>
            <Link href="/apply">Apply</Link>
          </h2>
          <p>Your quote, and the three records we ask to read.</p>
        </li>
        <li className="card">
          <h2>
            <Link href="/decision">Decision</Link>
          </h2>
          <p>How we decide, and your offer.</p>
        </li>
        <li className="card">
          <h2>
            <Link href="/servicing">Servicing</Link>
          </h2>
          <p>Your payments, and the credit record they build.</p>
        </li>
      </ul>
      <p className="small">
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

// --- Apply (step 7) ------------------------------------------------------------------------------

interface ApplyView {
  quoted: boolean;
  available: readonly boolean[];
  /** Does Finchly's permission to decide stand? */
  access: DecisionAccess;
}

/** The three records L1 lets Finchly read, and who signed each. */
const ASKS = [
  ["Identity record", "Trueline", CREDENTIAL_PATHS.identity],
  ["Employment and income", "Ledgerly", CREDENTIAL_PATHS.income],
  ["Bank account summary", "Alder Bank", CREDENTIAL_PATHS.cashFlow],
] as const;

async function loadApply(): Promise<ApplyView> {
  const world = await appWorld();
  const { readQuote, quoteText } = await import(
    "@mortgage/content/small-dollar-lending/prequalification"
  );
  const { decisionAccess } = await journey();
  // Maya's wallet can check what she has before giving Finchly any access.
  const [access, quote, available] = await Promise.all([
    decisionAccess(world),
    readQuote(world, "fintech-lender"),
    Promise.all(
      ASKS.map(
        async ([, , path]) =>
          (await statusOf(world.fetchAs("maya"), podUrl(world, "maya", path))) === 200,
      ),
    ),
  ]);
  return { access, available, quoted: quote?.startsWith(quoteText("fintech-lender")) === true };
}

const canApply = (view?: ApplyView) =>
  (view?.access === "none" || view?.access === "stopped") &&
  view.quoted &&
  view.available.every(Boolean);

function Apply() {
  const { outcome, reload } = usePodState(loadApply, ["fintech-lender", "maya"]);
  const apply = useAction();
  const declined = useSyncExternalStore(onDeclineChange, () => wasDeclined("L1"));
  const view = outcome.state === "ok" ? outcome.value : undefined;
  const ended = view?.access === "ended";
  const granted = view?.access === "open" || ended;
  const stopped = view?.access === "stopped";
  const resume = useRef<(() => Promise<void>) | undefined>(undefined);
  useEffect(() => {
    if ((!declined && !stopped) || !view || granted || apply.outcome.state === "running") return;
    resume.current ??= endOnDecision("apply", {
      title: view.quoted ? "Maya kept her quote" : "No application in progress",
      body: "Finchly cannot read Maya's records or run a credit check. Only Maya can decide to apply.",
      links: [
        { href: appUrl("welcome"), label: "All demos" },
        { href: appUrl("welcome", "watch/small-dollar-lending"), label: "Watch the full loan" },
      ],
    });
  }, [declined, stopped, view, granted, apply.outcome.state]);
  const mark = (yes: string, no: string) =>
    view === undefined ? "…" : ended ? "Ended" : granted ? yes : no;
  const tag = view?.access === "open" ? "tag tag-yes" : "tag";
  return (
    <Page title={granted ? "Application sent" : "Your application"}>
      {view?.quoted ? (
        <BigNumber
          label="Your quote"
          value={usd(LOAN.amountFinancedUsd)}
          note={`${scheduleText()}. ${LOAN.annualPercentageRate}% APR.`}
        />
      ) : null}
      {outcome.state === "loading" ? <p role="status">Opening your application…</p> : null}
      <Failure outcome={outcome} />
      <ol className="stack">
        {view?.quoted ? (
          <li className="card">
            <h2>Pre-qualified</h2>
            <p data-testid="fintech-quote">
              This quote is an estimate. Your wallet answered our three questions with a yes, each
              backed by the organization that holds the figure. Those answers left out your income,
              scores and transactions.
            </p>
            <dl className="pairs">
              <div>
                <dt>What it is for</dt>
                <dd>{APPLICATION.purpose}</dd>
              </div>
              <div>
                <dt>Rent, as you state it</dt>
                <dd>{usd(APPLICATION.monthlyRentUsd)} a month</dd>
              </div>
              <div>
                <dt>Other usual spending, as you state it</dt>
                <dd>{usd(APPLICATION.monthlyOtherSpendingUsd)} a month</dd>
              </div>
            </dl>
          </li>
        ) : null}
        {view && !granted && !canApply(view) ? (
          <li className="card">
            <h2>{view.quoted ? "Records missing" : "No quote yet"}</h2>
            <p>
              Start in your wallet to collect the three records and answer Finchly's questions
              before you apply.
            </p>
            <a href={appUrl("wallet", "lending", { tour: "small-dollar-lending", step: "vault" })}>
              Open Maya's wallet
            </a>
          </li>
        ) : null}
        <li className="card">
          <h2>
            {ended
              ? "What you shared with Finchly"
              : granted
                ? "What you share with Finchly"
                : "What Finchly asks to read"}
          </h2>
          <ul className="shares" data-testid="fintech-access">
            {ASKS.map(([record, from], index) => (
              <li key={record}>
                <span>
                  {record} <span className="muted">from {from}</span>
                </span>
                {granted && !ended && !view?.available[index] ? (
                  <span className="tag">Missing from vault</span>
                ) : (
                  <span className={tag}>{mark("Shared", "Not shared")}</span>
                )}
              </li>
            ))}
            <li>
              <span>
                Credit check{" "}
                <span className="muted">by Quillon{granted ? "" : ", once you agree"}</span>
              </span>
              <span className={tag}>{mark("Agreed", "Not agreed")}</span>
            </li>
          </ul>
          <p className="small">
            To decide on this loan only. {L1.endLabel}, or sooner if you withdraw it. Your wallet
            records your consent before we can read anything. We cannot see your credit summary or
            transactions in your vault.
          </p>
          {stopped && !declined ? (
            <p role="status">Sharing stopped before a decision. Only you can apply again.</p>
          ) : null}
          {declined &&
          view &&
          !granted &&
          apply.outcome.state !== "running" &&
          (stopped || apply.outcome.state !== "error") ? (
            <p role="status" data-testid="fintech-declined">
              <strong>You declined.</strong>{" "}
              {stopped
                ? "We cannot read these records or use this permission to check your credit."
                : "We cannot read these records, and no credit check was made by Finchly."}
              {canApply(view) ? " Your quote stands. You can still apply below." : null}
            </p>
          ) : null}
          <button
            type="button"
            className="cta"
            data-tour="fintech-apply"
            disabled={!canApply(view) || apply.outcome.state === "running"}
            onClick={() => {
              const confirm = checkDecision(["L1"], declined);
              void apply.run(async () => {
                if (!canApply(await loadApply())) return reload();
                confirm();
                await resume.current?.();
                resume.current = undefined;
                const { applyToFinchly } = await journey();
                await applyToFinchly(await appWorld(DAY.apply), confirm);
                reload();
              });
            }}
          >
            {apply.outcome.state === "running"
              ? "Asking your wallet…"
              : ended
                ? "Sharing ended"
                : granted
                  ? "✓ Applied and shared"
                  : "Apply and share"}
          </button>
          {view === undefined || granted || declined ? null : (
            <button
              type="button"
              className="ghost"
              disabled={apply.outcome.state === "running"}
              onClick={() => {
                declineSharing(["L1"]);
                void apply.run(async () => {
                  await loadAccess();
                  reload();
                });
              }}
            >
              Decline
            </button>
          )}
          {apply.outcome.state === "refused" ? (
            <Refused what="The application could not be recorded." />
          ) : null}
          {!granted ? <Failure outcome={apply.outcome} /> : null}
        </li>
      </ol>
    </Page>
  );
}

// --- Decision (step 8) ---------------------------------------------------------------------------

type Decision = Awaited<ReturnType<Awaited<ReturnType<typeof journey>>["finchlyDecides"]>>;

let deciding: Promise<Decision> | undefined;

/** Run the decision once per page: it reads under L1, asks Quillon, and keeps a record. */
function decideOnce(): Promise<Decision> {
  deciding ??= (async () => {
    const { finchlyDecides } = await journey();
    return finchlyDecides(await appWorld(DAY.apply));
  })().catch((error: unknown) => {
    deciding = undefined;
    throw error;
  });
  return deciding;
}

async function loadDisclosure(): Promise<boolean> {
  const world = await appWorld();
  return (
    (await statusOf(
      // Maya's own view: Finchly may open the drawer only once she accepts.
      world.fetchAs("maya"),
      podUrl(world, "maya", DOCUMENT_PATHS.disclosure),
    )) === 200
  );
}

type Check = Decision["bureauOnly"]["checks"][number];

function Verdict({
  title,
  model,
  testid,
  children,
}: {
  title: string;
  model: Decision["bureauOnly"];
  testid: string;
  children: ReactNode;
}) {
  return (
    <section
      className={model.approved ? "verdict-card verdict-yes" : "verdict-card verdict-no"}
      aria-labelledby={`${testid}-h`}
      data-testid={testid}
    >
      <h2 id={`${testid}-h`}>{title}</h2>
      <p className="verdict">{model.approved ? "Approved" : "Declined"}</p>
      <p className="why">{children}</p>
    </section>
  );
}

function Checks({ caption, checks }: { caption: string; checks: readonly Check[] }) {
  return (
    <table className="checks">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Rule</th>
          <th scope="col">Maya</th>
          <th scope="col">Needs</th>
          <th scope="col">Result</th>
        </tr>
      </thead>
      <tbody>
        {checks.map((check) => (
          <tr key={check.label}>
            <th scope="row">
              {check.label}
              <small>{check.source}</small>
            </th>
            <td className="num">{check.value}</td>
            <td className="num">{check.needs}</td>
            <td>
              <span className={check.passed ? "tag tag-yes" : "tag tag-no"}>
                {check.passed ? "✓ Pass" : "✕ Fail"}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** What Finchly's credit desk sees: both answers, the rules behind them, and the open questions. */
function CreditDesk({ decision }: { decision: Decision }) {
  const { read } = decision;
  const short = POLICY.bureauMinimumScore - read.score;
  return (
    <section className="desk" aria-label="Finchly's credit desk">
      <p className="role">
        Staff view: {CREDIT_DESK.name}
        <span className="wide-only">
          , {CREDIT_DESK.role}. Application {LOAN.loanNumber}, {PERSON.name},{" "}
          {usd(LOAN.amountFinancedUsd)}
        </span>
      </p>
      <div className="models">
        <Verdict
          title="Credit score alone"
          model={decision.bureauOnly}
          testid="fintech-bureau-only"
        >
          {read.score}, {short} points under the {POLICY.bureauMinimumScore} cut-off. The file is
          short, not bad.
        </Verdict>
        <Verdict
          title="With cash flow"
          model={decision.withCashFlow}
          testid="fintech-with-cash-flow"
        >
          Same person, same score. {usd(read.income)} a month earned, a cash-flow score of{" "}
          {read.cashFlowScore}, no returned payments.
        </Verdict>
      </div>
      <div className="card">
        <Checks caption="Why the answer changed" checks={decision.withCashFlow.checks} />
        <Checks caption="Can she afford it?" checks={decision.affordability.checks} />
        <p className="small" data-testid="fintech-affordability">
          {usd(LOAN.paymentAmountUsd, true)} every two weeks is about{" "}
          {usd(Math.round(LOAN.monthlyEquivalentUsd))} a month, from {usd(read.takeHome)} take-home
          pay. Alder Bank recorded the deposits. Maya reported her rent and other spending.{" "}
          {decision.shorterTerm.affordable
            ? null
            : `A six-month loan would cost ${usd(decision.shorterTerm.paymentAmountUsd, true)} every two weeks. That exceeds our limit of ${POLICY.maximumPaymentShare * 100}% of take-home pay, so we offer ${LOAN.termMonths} months.`}
        </p>
        <h3>Factors that lowered Maya's credit score</h3>
        <ol className="reasons" data-testid="fintech-reasons">
          {decision.scoreFactors.map((factor) => (
            <li key={factor}>{factor}</li>
          ))}
        </ol>
        <p className="small">
          Quillon reported these factors. A lender that denies an application must be able to
          explain its own decision. Finchly checked the signatures and status of all three records
          and keeps its decision on file.
        </p>
      </div>
      <details className="card">
        <summary>Before a lender relies on this</summary>
        <ul>
          <li>
            <strong>Validation.</strong> The scores and cut-offs here are illustrative. No loan
            performance stands behind them.
          </li>
          <li>
            <strong>Fair lending.</strong> Deposit patterns can stand in for a protected
            characteristic. Test approvals and pricing by group, and look for a less discriminatory
            model that does the job as well.
          </li>
          <li>
            <strong>Part-time income.</strong> Weekend work counts. Regulation B does not let a
            lender discount income because it is part-time (12 CFR 1002.6(b)(5)).
          </li>
          <li>
            <strong>Declines still need reasons.</strong> If cash flow is why the answer is no, the
            notice has to say what in it (12 CFR 1002.9(b)(2)).
          </li>
        </ul>
      </details>
    </section>
  );
}

/** Reg Z's four figures, with the descriptions it asks for (12 CFR 1026.18(d), (e), (b), (h)). */
const TILA: readonly [string, string, string][] = [
  [
    "Annual percentage rate",
    "The cost of your credit as a yearly rate",
    `${LOAN.annualPercentageRate}%`,
  ],
  [
    "Finance charge",
    "The dollar amount the credit will cost you",
    usd(LOAN.financeChargeUsd, true),
  ],
  ["Amount financed", "The amount of credit provided to you", usd(LOAN.amountFinancedUsd, true)],
  [
    "Total of payments",
    "What you will have paid after all scheduled payments",
    usd(LOAN.totalOfPaymentsUsd, true),
  ],
];

function Offer({ disclosed, reload }: { disclosed: boolean; reload: () => void }) {
  const accept = useAction();
  return (
    <section className="offer" aria-labelledby="offer-h">
      <p className="role">Maya's view: the offer on her phone</p>
      <div className="card">
        <h2 id="offer-h">
          {disclosed
            ? "Loan accepted"
            : `Maya, you are approved for ${usd(LOAN.amountFinancedUsd)}`}
        </h2>
        <h3>Sample Truth in Lending disclosure</h3>
        <dl className="tila">
          {TILA.map(([label, meaning, value]) => (
            <div key={label}>
              <dt>
                {label}
                <small>{meaning}</small>
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>
          {scheduleText()}, from {longDate(DAY.firstPayment)} to {longDate(DAY.payoff)}.
        </p>
        <dl className="pairs" data-testid="fintech-terms">
          <div>
            <dt>Late charge</dt>
            <dd>None</dd>
          </div>
          <div>
            <dt>Security</dt>
            <dd>None: we take no interest in your car or anything else you own</dd>
          </div>
          <div>
            <dt>Paying early</dt>
            <dd>No penalty</dd>
          </div>
        </dl>
        <h3>What accepting lets Finchly do in your vault</h3>
        <p data-testid="fintech-servicing-permission">
          This permission lets Finchly read and save loan papers and add your repayment record. It
          is separate from access to your application records. {L3.endLabel}. Paying off the loan
          early does not end this permission.
        </p>
        <p className="small">
          This example shows selected terms. It leaves out state licensing and rate limits.
        </p>
        <button
          type="button"
          className="cta"
          data-tour="fintech-accept"
          disabled={disclosed || accept.outcome.state === "running"}
          onClick={() =>
            void accept.run(async () => {
              const { acceptLoan } = await journey();
              await acceptLoan(await appWorld(DAY.apply));
              reload();
            })
          }
        >
          {accept.outcome.state === "running"
            ? "Saving your disclosure…"
            : disclosed
              ? "✓ Accepted"
              : "Accept the loan"}
        </button>
        {accept.outcome.state === "refused" ? (
          <Refused what="The disclosure could not be saved." />
        ) : null}
        <Failure outcome={accept.outcome} />
        {disclosed ? (
          <p role="status" className="ok" data-testid="fintech-disclosed">
            The disclosure is in {PERSON.short}'s data vault, under Loans. It is hers to keep,
            whatever happens to this account.
          </p>
        ) : null}
      </div>
    </section>
  );
}

async function loadAccess() {
  const { decisionAccess } = await journey();
  return decisionAccess(await appWorld());
}

/** Why the vault refused: she never applied, or the permission to decide has ended. */
function DecisionRefused() {
  const { outcome } = usePodState(loadAccess, ["maya"]);
  if (outcome.state === "loading") return null;
  return (
    <Refused
      what={
        outcome.state === "ok" && outcome.value === "ended"
          ? "Finchly's permission to read her records has ended, so it cannot open them again. Any decision it already made stays on its own file."
          : "Maya has not applied, so Finchly may not read anything. Apply first."
      }
    />
  );
}

function DecisionPage() {
  const [attempt, setAttempt] = useState(0);
  const { outcome } = usePodState(decideOnce, [], [attempt]);
  const disclosure = usePodState(loadDisclosure, ["maya"]);
  const decision = outcome.state === "ok" ? outcome.value : undefined;
  const approved = decision?.withCashFlow.approved && decision.affordability.approved;
  return (
    <Page title="One application, decided twice">
      {outcome.state === "loading" ? (
        <p role="status">Checking Maya's three records and asking Quillon for the score…</p>
      ) : null}
      {outcome.state === "refused" ? (
        <>
          <DecisionRefused />
          <button type="button" className="ghost" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </>
      ) : null}
      <Failure outcome={outcome} />
      {decision !== undefined ? <CreditDesk decision={decision} /> : null}
      {approved ? (
        <Offer
          disclosed={disclosure.outcome.state === "ok" && disclosure.outcome.value}
          reload={disclosure.reload}
        />
      ) : null}
    </Page>
  );
}

// --- Servicing (steps 11 and 12) -------------------------------------------------------------------

async function loadServicing() {
  const world = await appWorld();
  const { loanRepaid } = await journey();
  const [grants, accepted, paid, issued] = await Promise.all([
    reviewLendingGrants(world),
    loadDisclosure(),
    loanRepaid(world),
    statusOf(
      world.fetchAs("fintech-lender"),
      podUrl(world, "fintech-lender", "issued/maya-repayment-history"),
    ),
  ]);
  return {
    accepted,
    credentialIssued: issued === 200,
    decision: grants.find(({ code }) => code === "L1")?.state,
    paid,
    servicing: grants.find(({ code }) => code === "L3")?.state,
  };
}

/** How long each payment's tick takes while the year runs, in milliseconds. */
const TICK_MS = 70;

/** Tick the schedule off while the payments are recorded; all of it at once for reduced motion. */
function useTicks(running: boolean, paid: boolean): number {
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    if (!running) return;
    const still = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    if (still) return;
    const timer = setInterval(
      () => setTicks((n) => Math.min(n + 1, LOAN.numberOfPayments - 1)),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [running]);
  return paid ? LOAN.numberOfPayments : running ? ticks : 0;
}

function BankSummaryCheck() {
  const refresh = useAction();
  const [status, setStatus] = useState<number>();
  const result = refresh.outcome.state === "ok" ? status : undefined;
  return (
    <>
      <button
        type="button"
        className="ghost"
        disabled={refresh.outcome.state === "running"}
        onClick={() =>
          void refresh.run(async () => {
            const { finchlyTriesBankSummary } = await journey();
            setStatus(await finchlyTriesBankSummary(await appWorld()));
          })
        }
      >
        Let Finchly try your bank summary now
      </button>
      {result === 200 ? (
        <p role="status" data-testid="fintech-refresh">
          Finchly opened your bank summary. Your permission still stands.
        </p>
      ) : result === 401 || result === 403 || refresh.outcome.state === "refused" ? (
        <p role="alert" className="alert" data-testid="fintech-refresh">
          <strong>Refused by your data vault.</strong> Finchly has no permission to open it now.
        </p>
      ) : result !== undefined || refresh.outcome.state === "error" ? (
        <p role="alert" className="alert" data-testid="fintech-refresh">
          Finchly could not check your bank summary. Try again.
        </p>
      ) : null}
    </>
  );
}

function Servicing() {
  const { outcome, reload } = usePodState(loadServicing, ["fintech-lender", "maya"]);
  const pay = useAction();
  const view = outcome.state === "ok" ? outcome.value : undefined;
  const paid = view?.paid === true;
  const added = view?.credentialIssued === true;
  const ticks = useTicks(pay.outcome.state === "running", paid);
  const left = LOAN.totalOfPaymentsUsd - ticks * LOAN.paymentAmountUsd;
  return (
    <Page title={paid ? "Loan paid in full" : "Your loan"}>
      {view?.accepted ? (
        <BigNumber
          label={paid ? `Paid in full on ${longDate(DAY.payoff)}` : "Left to pay"}
          value={usd(Math.max(0, left), true)}
          note={`${ticks} of ${LOAN.numberOfPayments} payments made, ${paid ? "every one on time" : `${usd(LOAN.paymentAmountUsd, true)} every other Monday`}`}
        />
      ) : view ? (
        <p role="status">You have no loan to repay yet.</p>
      ) : null}
      {outcome.state === "loading" ? <p role="status">Opening your loan…</p> : null}
      <Failure outcome={outcome} />
      <ol className="stack">
        <li className="card">
          <h2 id="schedule-title">
            {paid ? "A year of payments" : view?.accepted ? "Payments" : "Sample payment dates"}
          </h2>
          <ol className="schedule" aria-labelledby="schedule-title">
            {PAYMENT_DAYS.map((day, index) => (
              <li key={day} className={index < ticks ? "met" : undefined}>
                <span aria-hidden="true">{index < ticks ? "✓" : index + 1}</span>
                <small aria-hidden="true">{shortDate(day)}</small>
                <span className="payment-description">
                  {index < ticks
                    ? "Paid installment"
                    : view?.accepted
                      ? "Scheduled payment"
                      : "Sample payment"}{" "}
                  {index + 1}, {longDate(day)}
                </span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="cta"
            data-tour="fintech-pay"
            disabled={!view?.accepted || paid || pay.outcome.state === "running"}
            onClick={() =>
              void pay.run(async () => {
                const { EXPIRY_DAYS, endWhatRanOut, makePayments } = await journey();
                // The year passes the days permissions run out; the wallet ends each on its day.
                for (const day of EXPIRY_DAYS) await endWhatRanOut(await appWorld(day));
                await makePayments(await appWorld(DAY.payoff));
                reload();
              })
            }
          >
            {pay.outcome.state === "running"
              ? "A year goes by…"
              : paid
                ? "✓ All payments made"
                : "Make the payments"}
          </button>
          {paid && !added ? (
            <p role="status" className="ok" data-testid="fintech-paid-not-added">
              Loan paid in full. Finchly could not add the repayment record
              {view?.servicing === "revoked"
                ? ", because you ended its access."
                : view?.servicing === "expired"
                  ? ", because its permission expired."
                  : "."}
            </p>
          ) : null}
          <Failure outcome={pay.outcome} />
        </li>
        {view?.accepted ? (
          <li className="card">
            <h2>What the payments do for your credit</h2>
            {paid ? (
              <ul className="built" data-testid="fintech-repayment">
                <li>
                  <strong>Reported to Quillon.</strong> {LOAN.numberOfPayments} of{" "}
                  {LOAN.numberOfPayments} payments on time, none late. Your credit file now has a
                  third account and a year more history.
                </li>
                {added ? (
                  <li>
                    <strong>Yours to show.</strong> A repayment record signed by Finchly is in your
                    data vault. You can show it to the next lender yourself.
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="muted">
                Finchly reports your payments to Quillon. It can add a signed repayment record to
                your vault if its servicing permission is still active at payoff.
              </p>
            )}
          </li>
        ) : null}
        <li className="card">
          <h2>What Finchly may open in your data vault</h2>
          <dl className="pairs" data-testid="fintech-permissions">
            <div>
              <dt>Identity, income and bank records, to decide</dt>
              <dd>
                {view === undefined
                  ? "Looking…"
                  : view.decision === "active"
                    ? "For 30 days from your application"
                    : view.decision
                      ? "Ended"
                      : "Not given"}
              </dd>
            </div>
            <div>
              <dt>Loan papers, and adding your repayment record</dt>
              <dd>
                {view === undefined ? (
                  "Looking…"
                ) : view.servicing === "active" ? (
                  "For 12 months from accepting, or until you withdraw it"
                ) : view.servicing === "revoked" ? (
                  <span data-testid="fintech-access-ended">You withdrew it</span>
                ) : view.servicing === "expired" ? (
                  "Ended"
                ) : (
                  "Not given"
                )}
              </dd>
            </div>
          </dl>
          {view?.decision === "active" || view?.servicing === "active" ? (
            <p className="small">
              {paid && view.servicing === "active"
                ? "The loan is repaid. You can end Finchly's remaining access in your wallet."
                : "You can end an active permission in your wallet."}
            </p>
          ) : null}
          {/* A result only describes the decision permission at the time of the read. */}
          {view ? <BankSummaryCheck key={view.decision} /> : null}
        </li>
      </ol>
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Link href="/">Back to Finchly</Link>
    </Page>
  );
}

/** The decision page is Finchly's credit desk; every other page is Maya's own account. */
function PageBanner() {
  const [location] = useLocation();
  return location === "/decision" ? <TrustBanner signedInAs={CREDIT_DESK} /> : <TrustBanner />;
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <PageBanner />
        <Top />
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/apply" component={Apply} />
          <Route path="/decision" component={DecisionPage} />
          <Route path="/servicing" component={Servicing} />
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
