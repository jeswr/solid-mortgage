// AUTHORED-BY Claude Opus 5.5
/**
 * Cairn's small-dollar lending screens (flows.md section 4), for Maya: her pod and the credentials
 * the issuers wrote into it, the threshold proofs to two lenders (made on this device), her grants
 * with the withdrawal that ends Finchly's access, and the access log with totals counted from
 * the pod's request log.
 */
import "./lending.css";
import { ORGS } from "@mortgage/content/orgs";
import {
  APPLICATION,
  CREDIT,
  CREDIT_AFTER,
  DEMO,
  LOAN,
  POLICY,
  usd,
} from "@mortgage/content/small-dollar-lending/facts";
import {
  CREDENTIAL_PATHS,
  DOCUMENT_PATHS,
  type FinchlyGrant,
  isLendingGrantCode,
  LENDING_GRANTS,
} from "@mortgage/content/small-dollar-lending/grants";
import { type LendingTotals, lendingTotals } from "@mortgage/content/small-dollar-lending/ledger";
import {
  SMALL_DOLLAR_DRAWERS,
  SMALL_DOLLAR_HOLDER,
  smallDollarLens,
} from "@mortgage/content/small-dollar-lending/mount";
import { TOUR } from "@mortgage/content/small-dollar-lending/tour";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import { isOrgSlug, type OrgSlug } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import { onEvent, onReset } from "@mortgage/pod-runtime";
import { useEffect, useRef, useState } from "react";
import { Screen } from "../../App.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../../components/ui.tsx";
import { usePodData, useWallet } from "../../runtime.tsx";

const journey = () => import("@mortgage/content/small-dollar-lending/journey");
const prequalification = () => import("@mortgage/content/small-dollar-lending/prequalification");

const BACK = { href: "/lending", label: "Your data vault" };

const orgName = (slug: string) => (isOrgSlug(slug) ? ORGS[slug].organisation : slug);

const RECORD_NAMES: Readonly<Record<string, string>> = {
  [CREDENTIAL_PATHS.cashFlow]: "Bank account summary",
  [CREDENTIAL_PATHS.creditSummary]: "Credit summary",
  [CREDENTIAL_PATHS.identity]: "Identity",
  [CREDENTIAL_PATHS.income]: "Employment and income",
  [CREDENTIAL_PATHS.repayment]: "Repayment history",
};

const DRAWER_NOTES: Readonly<Record<string, string>> = {
  "/banking/": "Where to pay you",
  "/consents/": "What you agreed to, and when",
  "/credentials/": "Signed records about you",
  "/inbox/": "Requests to you",
  "/loans/": "Offers, decisions, disclosures",
  "/policies/": "Who may do what",
  "/profile/": "Your name and public profile",
};

/** Step 1 (and every issuer step after it): Maya's pod, its drawers and its credentials. */
export function LendingHome() {
  const vault = usePodData(async (world) => {
    const { openVault, readCredentials } = await journey();
    const view = await openVault(world);
    return { ...view, cards: await readCredentials(world) };
  });
  const data = vault.data;
  return (
    <Screen title="Your data vault" page="Your data vault">
      {vault.error !== undefined ? <Problem error={vault.error} /> : null}
      {data === undefined && vault.error === undefined ? <Loading what="your records" /> : null}
      {data !== undefined ? (
        <>
          {data.cards.length === 0 ? (
            <section className="card sd-need" aria-labelledby="sd-need">
              <h2 id="sd-need">What Maya needs</h2>
              <p>
                <strong>{usd(LOAN.amountFinancedUsd)} this week</strong> for a{" "}
                {APPLICATION.purpose.toLowerCase()}. She drives to work.
              </p>
              <p className="muted small">
                Lenders will ask who she is, what she earns, how her account runs and what her
                credit file says. Four organizations hold the answers. Next, each adds its own.
              </p>
            </section>
          ) : null}
          <section className="card" aria-labelledby="sd-credentials">
            <h2 id="sd-credentials">
              {data.cards.length === 0
                ? "Records in your vault"
                : `${data.cards.length} records in your vault`}
            </h2>
            {data.cards.length === 0 ? (
              <Empty>None yet. Your credentials drawer is empty.</Empty>
            ) : (
              <ul className="sd-cards" data-testid="sd-credentials">
                {data.cards.map((card) => (
                  <li key={card.path} className="sd-credential">
                    <OrgBadge slug={card.issuer as OrgSlug} />
                    <div>
                      <strong>{RECORD_NAMES[card.path] ?? "Record"}</strong>
                      {card.lines.map((line) => (
                        <p key={line} className="small">
                          {line}
                        </p>
                      ))}
                      <p className="small muted">Signed by {orgName(card.issuer)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card" aria-labelledby="sd-drawers">
            <h2 id="sd-drawers">Drawers</h2>
            <ul className="sd-drawers" data-testid="sd-drawers">
              {SMALL_DOLLAR_DRAWERS.map((drawer) => (
                <li key={drawer.path}>
                  {drawer.label}
                  <span className="muted small">{DRAWER_NOTES[drawer.path]}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </Screen>
  );
}

/** Step 6: prove each lender's thresholds, on this device. */
export function LendingProve() {
  const { run, runApart } = useWallet();
  const questions = usePodData(async (world) => {
    const {
      LENDER_STATEMENTS,
      PREQUALIFYING_LENDERS,
      STATEMENT_SOURCES,
      statementLabel,
      readQuote,
      quoteText,
    } = await prequalification();
    const { statusOf, podUrl } = await import("@mortgage/content/mortgage/world");
    const maya = world.fetchAs(SMALL_DOLLAR_HOLDER.id);
    const rows = [];
    for (const lender of PREQUALIFYING_LENDERS) {
      const statements = [];
      for (const statement of LENDER_STATEMENTS[lender]) {
        const source = STATEMENT_SOURCES[statement.field];
        const ready =
          source !== undefined &&
          (await statusOf(maya, podUrl(world, SMALL_DOLLAR_HOLDER.id, source.anchor))) === 200;
        statements.push({ issuer: source?.issuer, label: statementLabel(statement), ready });
      }
      const answer = await readQuote(world, lender);
      rows.push({ lender, statements, met: answer?.startsWith(quoteText(lender)) === true });
    }
    return { rows, permission: await (await journey()).alderCheckState(world) };
  });
  const [state, setState] = useState<"idle" | "proving" | "granting">("idle");
  const [error, setError] = useState<unknown>();
  const { rows, permission } = questions.data ?? {};
  const answered = rows?.every((row) => row.met);
  const ended = permission === "expired" || permission === "revoked";
  const done = answered && permission !== undefined;
  const ready = rows?.every((row) => row.statements.every((statement) => statement.ready)) === true;

  const prove = async () => {
    setError(undefined);
    try {
      // The proofs grant nothing, so they run outside the grant queue; A1 is a grant.
      if (!answered) {
        setState("proving");
        await runApart(async (world) => (await journey()).prequalifyWithBoth(world));
      }
      setState("granting");
      await run(async (world) => (await journey()).authoriseAlderCheck(world));
    } catch (caught) {
      setError(caught);
    } finally {
      setState("idle");
    }
  };

  return (
    <Screen title="Prove to two lenders" page="Prove to lenders" back={BACK}>
      <p className="lede">
        Cairn proves to Finchly and Alder Bank whether you meet their minimums. Each gets a yes or
        no and who vouched for it. Your figures stay on this device.
      </p>
      <p className="notice" id="alder-permission">
        {ended ? (
          <strong>
            Alder's permission to send its decision and Quillon's permission to read the
            authorization for this check have ended.
          </strong>
        ) : (
          <>
            <strong>
              {permission === "active"
                ? "You authorized Alder's credit check."
                : "This also authorizes a credit check."}
            </strong>{" "}
            You let Quillon read your permission for Alder's credit check and let Alder send its
            decision to your vault. These permissions end when Alder declines or after 30 days.
          </>
        )}
      </p>
      {questions.error !== undefined ? <Problem error={questions.error} /> : null}
      {questions.data === undefined && questions.error === undefined ? (
        <Loading what="your records" />
      ) : null}
      {rows?.map((row) => (
        <section key={row.lender} className="card" aria-labelledby={`sd-asks-${row.lender}`}>
          <h2 id={`sd-asks-${row.lender}`}>
            <OrgBadge slug={row.lender} /> {orgName(row.lender)} asks
          </h2>
          <ul className="sd-questions">
            {row.statements.map((statement) => (
              <li key={statement.label}>
                <span>{statement.label}?</span>
                <span className="muted small">
                  {statement.ready
                    ? `${row.met ? "Yes. " : ""}Vouched for by ${orgName(statement.issuer ?? "")}`
                    : "No record for this in your data vault yet"}
                </span>
              </li>
            ))}
          </ul>
          {row.met && done ? (
            <p className="sd-yes" data-testid={`sd-proved-${row.lender}`}>
              {row.lender === "fintech-lender"
                ? `Quote: ${usd(LOAN.amountFinancedUsd)} over ${LOAN.termMonths} months, ${usd(LOAN.paymentAmountUsd, true)} every two weeks, ${LOAN.annualPercentageRate}% APR.`
                : "You meet its income minimum. It decides after a credit check, so this is not a quote."}
            </p>
          ) : null}
        </section>
      ))}
      {error !== undefined ? <Problem error={error} /> : null}
      <button
        type="button"
        className="button primary wide"
        data-tour="wallet-lending-prove"
        aria-describedby="alder-permission"
        disabled={!ready || done || ended || state !== "idle" || questions.loading}
        onClick={prove}
      >
        {state === "proving"
          ? "Making proofs on this device…"
          : state === "granting"
            ? "Recording your credit check permission…"
            : done
              ? "✓ Both lenders answered"
              : "Prove to two lenders"}
      </button>
      <p className="small muted" role="status">
        {done
          ? "The proofs shared yes or no answers and identified your vault. They left out your exact income, scores and transactions."
          : "Making the proofs takes a few seconds."}
      </p>
    </Screen>
  );
}

type GrantRow = Awaited<ReturnType<Awaited<ReturnType<typeof journey>>["readGrants"]>>[number];

const STATE_WORDS: Readonly<Record<string, string>> = {
  active: "Has access",
  expired: "Ended",
  revoked: "Withdrawn",
  unopened: "Approval unfinished",
};

function stateOf(row: GrantRow): string {
  // A payout permission that ran out unread is "expired" too: only the "used" record says used.
  if (row.used) return "Used once, closed";
  if (row.code === "L2" && row.state === "expired") return "Ended, no use on record";
  if (row.state === "active" && !row.reads) return "Can add, not read";
  return STATE_WORDS[row.state] ?? row.state;
}

/** Where Maya stood when she applied, and where she stands now the loan is repaid. */
function Position() {
  const rows: [string, string, string][] = [
    ["Credit score*", String(CREDIT.creditScoreValue), String(CREDIT_AFTER.creditScoreValue)],
    [
      `Score-only lender (cut-off ${POLICY.bureauMinimumScore})`,
      "Declined",
      CREDIT_AFTER.creditScoreValue >= POLICY.bureauMinimumScore ? "Over the line" : "Declined",
    ],
    ["Accounts on her file", String(CREDIT.tradeLines), String(CREDIT_AFTER.tradeLines)],
    ["Length of history", `${CREDIT.historyMonths} months`, `${CREDIT_AFTER.historyMonths} months`],
    [
      "Payments she can prove herself",
      "None",
      `${LOAN.numberOfPayments} of ${LOAN.numberOfPayments} on time`,
    ],
  ];
  return (
    <section className="card sd-position" aria-labelledby="sd-position" data-testid="sd-position">
      <h2 id="sd-position">Maya, a year on</h2>
      <table>
        <thead>
          <tr>
            <td />
            <th scope="col">Applying</th>
            <th scope="col">Today</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, before, after]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{before}</td>
              <td>
                <strong className="sd-after">{after}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">
        *From Quillon's updated file. Illustrative: a real score can also dip when a loan opens or
        closes. She paid {usd(LOAN.financeChargeUsd, true)} for the loan.
      </p>
    </section>
  );
}

/** Has Finchly asked for the loan papers since the withdrawal, and been refused? */
function useFinchlyRefused(): boolean {
  const log = useLog();
  const withdrawal = log.findLastIndex(
    (entry) =>
      entry.source === "pod" &&
      entry.pod === SMALL_DOLLAR_HOLDER.id &&
      entry.kind === "write" &&
      entry.path === "/consents/l3-withdrawn",
  );
  return log.some(
    (entry, index) =>
      withdrawal >= 0 &&
      index > withdrawal &&
      entry.source === "pod" &&
      entry.pod === SMALL_DOLLAR_HOLDER.id &&
      entry.kind === "denied" &&
      entry.actor.viaAgent &&
      entry.actor.org === "fintech-lender" &&
      entry.path.endsWith(DOCUMENT_PATHS.disclosure),
  );
}

const isFinchly = (code: string): code is FinchlyGrant => code === "L1" || code === "L3";

/**
 * Steps 7 to 12 from Maya's side: every permission, and the withdrawal of Finchly's two: the one to
 * decide (30 days) and the one to look after the loan.
 */
export function LendingSharing() {
  const { run } = useWallet();
  const grants = usePodData(async (world) => (await journey()).readGrants(world));
  const refused = useFinchlyRefused();
  const [state, setState] = useState<{ running: boolean; error?: unknown }>({ running: false });
  const rows: GrantRow[] = grants.data ?? [];
  const servicing = rows.find((row) => row.code === "L3");
  const deciding = rows.find((row) => row.code === "L1");
  const withdrawn = servicing?.state === "revoked";
  // Quillon has no updated file to show before the loan is repaid, and asking it is refused.
  const updated = usePodData(
    async (world) => (withdrawn ? (await journey()).readUpdatedFile(world) : undefined),
    [withdrawn],
  );
  const early = usePodData(async (world) => (await journey()).endedBeforePayoff(world));
  const [tried, setTried] = useState<number | undefined>();
  const letFinchlyTry = () => {
    setState({ running: true });
    run(async (world) => (await journey()).finchlyReadsAgain(world)).then(
      (status) => {
        setTried(status);
        setState({ running: false });
      },
      (error: unknown) => setState({ error, running: false }),
    );
  };
  const readers = rows.filter((row) => row.reads && row.state === "active");
  const others = rows
    .filter((row) => !readers.includes(row))
    .sort((a, b) => Number(isFinchly(b.code)) - Number(isFinchly(a.code)));
  const withdraw = (code: FinchlyGrant) => {
    setState({ running: true });
    run(async (world) => (await journey()).withdrawFinchly(world, code)).then(
      () => setState({ running: false }),
      (error: unknown) => setState({ error, running: false }),
    );
  };
  const card = (row: GrantRow) => {
    const spec = isLendingGrantCode(row.code) ? LENDING_GRANTS[row.code] : undefined;
    const to = spec !== undefined && isOrgSlug(spec.to) ? spec.to : undefined;
    return (
      <li key={row.code} className="card" data-testid={`sd-grant-${row.code.toLowerCase()}`}>
        <div className="sd-grant-head">
          {to === undefined ? null : <OrgBadge slug={to} />}
          <strong>{to === undefined ? "Organization" : ORGS[to].organisation}</strong>
          <span className={`sd-state sd-state-${row.state}`}>{stateOf(row)}</span>
        </div>
        <p className="small">{spec?.description}.</p>
        <p className="small muted">
          {row.state === "unopened"
            ? "Swiftline cannot open the instruction."
            : row.state === "active"
              ? `${spec?.endLabel}.`
              : `Closed on ${row.since}.`}
        </p>
        {isFinchly(row.code) && row.state === "active" ? (
          <button
            type="button"
            className="button revoke"
            {...(row.code === "L3" ? { "data-tour": "wallet-lending-revoke-finchly" } : {})}
            disabled={state.running}
            onClick={() => isFinchly(row.code) && withdraw(row.code)}
          >
            {state.running
              ? "Withdrawing…"
              : row.code === "L3"
                ? "Withdraw Finchly's access"
                : "Stop Finchly reading these now"}
          </button>
        ) : null}
      </li>
    );
  };
  return (
    <Screen title="Who has access" page="Who has access" back={BACK}>
      {grants.error !== undefined ? <Problem error={grants.error} /> : null}
      {grants.data === undefined && grants.error === undefined ? (
        <Loading what="your permissions" />
      ) : null}
      {grants.data !== undefined && rows.length === 0 ? (
        <Empty>
          You have not shared anything yet.{" "}
          <a href={appUrl("wallet", "lending", { step: "vault", tour: DEMO })}>
            Start Maya's story from the beginning
          </a>
        </Empty>
      ) : null}
      {withdrawn ? (
        <div className="notice success" role="status" data-testid="sd-withdrawn">
          <strong>
            {deciding?.state === "active"
              ? "You withdrew one of Finchly's two permissions"
              : "Finchly's access has ended"}
          </strong>
          <p>
            {refused
              ? "Finchly's system has already asked for the loan papers again. Your data vault refused."
              : "Finchly can no longer open the loan papers in your data vault, and has been told."}{" "}
            {deciding === undefined
              ? null
              : deciding.state === "active"
                ? "It can still read the records it decides on, until that permission ends."
                : `Its permission to read your identity, income and bank records closed on ${deciding.since}.`}
          </p>
        </div>
      ) : null}
      {withdrawn && early.data === true ? (
        <section className="card" aria-labelledby="sd-early" data-testid="sd-ended-early">
          <h2 id="sd-early">Nothing left to withdraw</h2>
          <p>
            You ended Finchly's access on {servicing?.since}, before the loan was repaid. See that
            it still holds.
          </p>
          <button
            type="button"
            className="button"
            data-tour="wallet-lending-revoke-finchly"
            disabled={state.running}
            onClick={letFinchlyTry}
          >
            Let Finchly try the loan papers now
          </button>
          {tried === undefined ? null : (
            <p role="status" data-testid="sd-tried">
              {tried === 200 ? "Opened." : "Refused by your data vault. The access is still ended."}
            </p>
          )}
        </section>
      ) : null}
      {withdrawn && updated.data !== undefined ? <Position /> : null}
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      {rows.length > 0 ? (
        <>
          <h2 className="sd-group">Can open records now</h2>
          {readers.length === 0 ? <Empty>No organization.</Empty> : null}
          <ul className="sd-grants">{readers.map(card)}</ul>
          <h2 className="sd-group">Everyone else you dealt with</h2>
          <ul className="sd-grants">{others.map(card)}</ul>
        </>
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

function Totals({ totals }: { totals: LendingTotals }) {
  const items: [keyof LendingTotals, number, string][] = [
    ["issuers", totals.issuers, "issuers"],
    ["lenders", totals.lenders, "lenders"],
    ["paymentServices", totals.paymentServices, "payment service"],
    ["credentials", totals.credentials, "credentials"],
    ["reads", totals.reads, "reads by organizations"],
    ["denied", totals.denied, totals.denied === 1 ? "refused read" : "refused reads"],
  ];
  return (
    <ul className="sd-totals" aria-label="Totals counted from the log">
      {items.map(([key, value, label]) => (
        <li key={key} data-metric={`small-dollar-lending.${key}`} data-value={value}>
          <strong>{value}</strong> {label}
        </li>
      ))}
    </ul>
  );
}

/** The access log, with totals counted from the same log. */
export function LendingLedger() {
  const entries = useLog();
  const totals = lendingTotals(entries);
  const mount = useRef<HTMLDivElement>(null);
  const ledger = useRef<JourneyLedger | null>(null);
  const pushed = useRef(0);
  useEffect(() => {
    defineJourneyLedger();
    const element = document.createElement("journey-ledger") as JourneyLedger;
    const calendar = createDemoCalendar();
    element.configure(
      {
        ...smallDollarLens(),
        app: "wallet",
        calendar: { dayOf: (d) => calendar.dayOf(d), label: (d) => calendar.label(d) },
        holder: SMALL_DOLLAR_HOLDER,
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
        Counted from the log this demo keeps of every request to the vault: who added to your data
        vault, who read from it, and the permission that allowed each read.
      </p>
      <Totals totals={totals} />
      <div ref={mount} className="sd-ledger" data-tour="sd-journey-ledger" />
    </Screen>
  );
}
