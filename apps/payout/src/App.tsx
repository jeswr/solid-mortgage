// AUTHORED-BY Claude Opus 5.5
/**
 * Swiftline Payouts: a payment rail's status page (flows.md section 4, step 10). One timeline, one
 * receipt. Maya authorises the payout in her wallet with a one-time grant (L2); Swiftline reads the
 * payout instruction once, pushes the money to her card, keeps a receipt and confirms to Finchly.
 * A second read is refused by the pod: the grant closed after the first. The page is the one Maya
 * opens from Finchly's link, so she is the one signed in.
 */
import type { World } from "@mortgage/content/mortgage/world";
import { podUrl, statusOf } from "@mortgage/content/mortgage/world";
import { DAY, LOAN, PAYOUT, usd } from "@mortgage/content/small-dollar-lending/facts";
import { smallDollarPersona } from "@mortgage/content/small-dollar-lending/pages";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect, useState } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch } from "wouter";
import { org } from "./org.ts";
import { appWorld, journey, useAction, usePodState } from "./runtime.ts";

/** The router base: Vite's `base` without its trailing slash ("/payout"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** The timeline's stages, in order. */
export const STAGES = [
  "You approve in your wallet",
  "Swiftline opens the instruction, once",
  "Money sent to your card",
  "Finchly told it is paid",
] as const;

function Top() {
  return (
    <header className="top">
      <Link href="/" className="brand">
        {org.organisation}
      </Link>
      <span className="rail">Push to card · {LOAN.loanNumber}</span>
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

function Home() {
  return (
    <Page title="Payouts">
      <p className="lede">
        We move a lender's funds to the borrower's debit card. We open the one instruction the
        borrower approves, once, and nothing else.
      </p>
      <p>
        <Link href="/status" className="link-strong">
          Payout status for loan {LOAN.loanNumber}
        </Link>
      </p>
      <p className="small">
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

interface Receipt {
  description: string;
  issued: Date | undefined;
}

interface StatusView {
  receipt: Receipt | undefined;
}

async function loadStatus(): Promise<StatusView> {
  const world = await appWorld();
  const { readPayoutReceipt } = await journey();
  const record = await readPayoutReceipt(world);
  return {
    receipt:
      record === undefined ? undefined : { description: record.description, issued: record.issued },
  };
}

const instructionUrl = (world: World) => podUrl(world, "maya", "banking/payout-instruction");

const when = (date: Date | undefined) =>
  date === undefined
    ? "–"
    : `${date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}, ${date.toLocaleTimeString("en-US", { timeStyle: "short", timeZone: "UTC" })}`;

function Status() {
  const { outcome, reload } = usePodState(loadStatus, ["payout", "maya"]);
  const authorise = useAction();
  const again = useAction();
  const [secondRead, setSecondRead] = useState<number>();
  const receipt = outcome.state === "ok" ? outcome.value.receipt : undefined;
  const paid = receipt !== undefined;
  const reached = paid ? STAGES.length : authorise.outcome.state === "running" ? 1 : 0;
  return (
    <Page title={paid ? "Your money is on its way" : "Get your money"}>
      <p className="amount">
        <span className="num">{usd(LOAN.amountFinancedUsd, true)}</span> to your {PAYOUT.cardIssuer}{" "}
        card ending <span className="num">{PAYOUT.accountLast4}</span>
      </p>
      {outcome.state === "loading" ? <p role="status">Connecting to the data vaults…</p> : null}
      {outcome.state === "error" ? (
        <p role="alert" className="alert">
          {outcome.message}
        </p>
      ) : null}
      <section className="asks" aria-labelledby="asks-heading">
        <h2 id="asks-heading">{paid ? "What Swiftline saw" : "What Swiftline asks to see"}</h2>
        <dl>
          <div>
            <dt>One record</dt>
            <dd>Your payout instruction: loan number, amount, card issuer, last four digits</dd>
          </div>
          <div>
            <dt>How often</dt>
            <dd>
              {paid ? "Once. The permission has closed." : "Once, then the permission closes"}
            </dd>
          </div>
          <div>
            <dt>Not shown to it</dt>
            <dd>Your identity record, income, bank summary, credit file or loan papers</dd>
          </div>
        </dl>
      </section>
      <ol className="timeline" aria-label="Payout timeline">
        {STAGES.map((stage, index) => (
          <li key={stage} className={index < reached ? "stage stage-done" : "stage"}>
            <span className="dot" aria-hidden="true" />
            <span>{stage}</span>
            <span className="stage-state">{index < reached ? "done" : "waiting"}</span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="primary"
        data-tour="payout-authorise"
        disabled={paid || authorise.outcome.state === "running"}
        onClick={() =>
          void authorise.run(async () => {
            const { authorisePayout } = await journey();
            await authorisePayout(await appWorld(DAY.apply));
            reload();
          })
        }
      >
        {authorise.outcome.state === "running"
          ? "Waiting for your wallet…"
          : paid
            ? "✓ Approved and paid"
            : "Approve in my wallet"}
      </button>
      {authorise.outcome.state === "refused" ? (
        <p role="alert" className="alert">
          <strong>Refused.</strong> Swiftline could not open the instruction.
        </p>
      ) : null}
      {authorise.outcome.state === "error" ? (
        <p role="alert" className="alert">
          {authorise.outcome.message}
        </p>
      ) : null}
      {receipt !== undefined ? (
        <section className="receipt" aria-labelledby="receipt-heading" data-testid="payout-receipt">
          <h2 id="receipt-heading">Receipt</h2>
          <dl>
            <div>
              <dt>Loan</dt>
              <dd className="num">{LOAN.loanNumber}</dd>
            </div>
            <div>
              <dt>Amount</dt>
              <dd className="num">{usd(LOAN.amountFinancedUsd, true)}</dd>
            </div>
            <div>
              <dt>Card</dt>
              <dd className="num">•••• {PAYOUT.accountLast4}</dd>
            </div>
            <div>
              <dt>Paid</dt>
              <dd className="num">{when(receipt.issued)}</dd>
            </div>
          </dl>
          <p className="small">{receipt.description} The garage can be paid today.</p>
        </section>
      ) : null}
      <section className="probe" aria-labelledby="probe-heading">
        <h2 id="probe-heading">Can Swiftline look again?</h2>
        <p className="small">
          {paid
            ? "Try it: this sends Swiftline's request to your data vault a second time."
            : "You have not approved anything yet. Try it: your data vault answers for itself."}
        </p>
        <button
          type="button"
          className="secondary"
          disabled={again.outcome.state === "running"}
          onClick={() =>
            void again.run(async () => {
              const world = await appWorld();
              setSecondRead(await statusOf(world.fetchAs("payout"), instructionUrl(world)));
            })
          }
        >
          Try to open it again
        </button>
        {secondRead === undefined ? null : secondRead === 200 ? (
          <p role="status" data-testid="payout-second-read">
            The instruction could be opened.
          </p>
        ) : (
          <p role="alert" className="alert" data-testid="payout-second-read">
            <strong>Refused by your data vault.</strong>{" "}
            {paid
              ? "The permission closed after one use."
              : "You have not approved a payout, so there is nothing Swiftline may open."}
          </p>
        )}
      </section>
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Link href="/">Back to payouts</Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner signedInAs={smallDollarPersona("from Finchly's payout link")} />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <Top />
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/status" component={Status} />
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
