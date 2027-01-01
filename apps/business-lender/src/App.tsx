// AUTHORED-BY Claude Opus 5.5
/**
 * Brackenridge Bank Commercial Credit, a fictional bank's credit desk (business KYB demo,
 * flows.md section 3, steps 7, 8 and 10). A pipeline of deals and a two-pane deal view: the
 * borrower (read from Northwind's pod under grant K2, checked at Halyard) beside the facility and
 * its covenant table. Before K2, the desk holds only the ownership pre-decision it reached from
 * Northwind's zero-knowledge proofs, and the pod refuses its read.
 */
import type { DealDesk, KeptDeal, KeptOwnership } from "@mortgage/content/business-kyb/banks";
import {
  ENTITY,
  HOLDER,
  PATHS,
  percent,
  THRESHOLD_BPS,
} from "@mortgage/content/business-kyb/facts";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { podUrl } from "@mortgage/content/mortgage/world";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useLocation } from "wouter";
import { org } from "./org.ts";
import { banks, journey, lenderWorld, proof, usePodState } from "./runtime.ts";
import { sections } from "./sections/index.ts";

/** The router base: Vite's `base` without its trailing slash ("/business-lender"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** The credit line and the term loan are two demos, so each deal's page keeps to its own. */
function Masthead() {
  const [location] = useLocation();
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <p className="masthead-name">
          <Link href={location.startsWith("/loan") ? "/loan" : "/"}>{org.organisation}</Link>
        </p>
        <p className="masthead-desk">Commercial Credit</p>
      </div>
    </header>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  return (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  );
}

function Pipeline() {
  return (
    <Page title="Credit pipeline">
      <p className="lede">
        Signed in as {org.persona?.name}, {org.persona?.role}. Deals in front of the committee.
      </p>
      <ul className="pipeline" aria-label="Deals">
        <li>
          <Link href="/deal">{ENTITY.legalName}</Link>
          <p>Revolving credit line · $100,000 · 3 years · refrigerated freight</p>
        </li>
        <li>
          {/* Another demo: a full page load, so its own guide opens with it. */}
          <a href={appUrl("business-lender", "/loan")}>{ENTITY.legalName}: equipment term loan</a>
          <p>Term loan · $150,000 · 5 years · two refrigerated box trucks</p>
        </li>
      </ul>
      <p className="muted small">
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

interface DealView {
  pre?: { description: string; issued: Date };
  desk?: DealDesk;
  refused?: number;
  /** What we keep from before our access ended. */
  kept?: KeptDeal;
}

async function loadDeal(): Promise<DealView> {
  const world = await lenderWorld();
  const pre = await (await proof()).readPreDecision(world);
  try {
    const desk = await (await journey()).dealPage(world);
    return { desk, ...(pre === undefined ? {} : { pre }) };
  } catch (error) {
    // Only a refused read of Northwind's records can end access in the bank's file.
    const refusal = refusalOf(error);
    if (
      refusal?.method === "GET" &&
      [PATHS.identity, PATHS.officers, PATHS.ownership].some(
        (path) => refusal.url === podUrl(world, HOLDER, path),
      )
    ) {
      const kept = await (await banks()).keptDeal(world);
      return {
        refused: refusal.status,
        ...(kept === undefined ? {} : { kept }),
        ...(pre === undefined ? {} : { pre }),
      };
    }
    throw error;
  }
}

const dateOnly = (date: Date | undefined) =>
  date === undefined
    ? "–"
    : date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
      });

type Status = "met" | "pending";

function Badge({ status, children }: { status: Status; children: ReactNode }) {
  return <span className={`status status-${status}`}>{children}</span>;
}

/** The names at 25 percent or more. */
const over = (owners: KeptOwnership["owners"]) =>
  owners.filter((owner) => owner.bps >= THRESHOLD_BPS).map((owner) => owner.name);

function Covenants({ view }: { view: DealView }) {
  const proved = view.pre?.description.startsWith("Pre-decision: proceed") === true;
  const sheet = view.desk?.sheet;
  const checked = sheet?.verified === true;
  /** A row that rests on the records: waiting for access, failed its checks, or met. */
  const fromRecords = (words: string): { status: Status; words: string } => ({
    status: checked ? "met" : "pending",
    words:
      sheet !== undefined
        ? checked
          ? words
          : "Did not check out"
        : view.kept !== undefined
          ? "Our access has ended"
          : "Awaiting access",
  });
  const changed = view.desk?.before !== undefined;
  const known = new Set(over(view.desk?.before?.owners ?? []));
  /** We never had the answer, but we have the record itself, which names every owner. */
  const unanswered = view.pre === undefined && (sheet !== undefined || view.kept !== undefined);
  const added = changed ? over(sheet?.ownership.owners ?? []).filter((n) => !known.has(n)) : [];
  const rows: { covenant: string; basis: string; status: Status; words: string }[] = [
    {
      basis: unanswered
        ? "Ownership record, which names every owner"
        : "Northwind's answer, checked against the register's signature before we saw the table",
      covenant: "No unnamed owner at 25% or more",
      ...(unanswered
        ? fromRecords("Met by the record itself")
        : changed
          ? { status: "met", words: "Answered, now replaced by the new record" }
          : proved
            ? { status: "met", words: "Met" }
            : { status: "pending", words: "Awaiting answer" }),
    },
    {
      basis: "Ownership record, checked with the register",
      covenant: "Owners at 25% or more named",
      ...fromRecords(`Met: ${sheet?.ownership.beneficialOwners.join(", ")}`),
    },
    {
      basis: "Signing authority, checked with the register",
      covenant: "Someone with authority to sign",
      ...fromRecords(`Met: ${sheet?.officers.map((officer) => officer.name).join(", ")}`),
    },
    {
      basis: "The register is asked at every read",
      covenant: "Ownership record up to date",
      ...fromRecords(
        changed ? "Met: replaced by the register, new one read" : "Met: not withdrawn",
      ),
    },
    {
      basis: "Northwind's certification and our identity checks (neither shown here)",
      covenant: "Each of those owners identified and verified",
      status: "pending",
      words: added.length === 0 ? "Before we lend" : `Before we lend, now with ${added.join(", ")}`,
    },
  ];
  return (
    <div className="table-wrap">
      <table className="table" data-testid="lender-covenants">
        <caption>Company and ownership checks only; credit analysis is separate</caption>
        <thead>
          <tr>
            <th scope="col">Condition</th>
            <th scope="col">Evidence</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.covenant}>
              <th scope="row">{row.covenant}</th>
              <td>{row.basis}</td>
              <td>
                <Badge status={row.status}>{row.words}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const shareOf = (owners: readonly { name: string; bps: number }[], name: string) =>
  owners.find((owner) => owner.name === name)?.bps ?? 0;

/**
 * Step 10: the same change at the other bank. This is a note for the demo's visitor, set apart from
 * Brackenridge's screen: neither bank can see the other's file.
 */
function MeanwhileAtAlder({ review }: { review: NonNullable<DealDesk["alderReview"]> }) {
  return (
    <aside className="meanwhile" aria-labelledby="meanwhile-heading" data-testid="alder-review">
      <p className="meanwhile-tag">Demo note: not on Brackenridge's screen</p>
      <h2 id="meanwhile-heading">Meanwhile, at Alder Bank</h2>
      <p>
        <strong>
          {review.name}, {dateOnly(review.issued)}.
        </strong>{" "}
        {review.description}
      </p>
      <p className="small">
        Alder Bank's monitoring read the same new record, with its own permission, and wrote this in
        its own file. The two banks share nothing with each other.
      </p>
    </aside>
  );
}

function Borrower({ view }: { view: DealView }) {
  const sheet = view.desk?.sheet;
  const kept = view.kept;
  const before = view.desk?.before ?? kept?.before;
  /** The ownership we rely on: read just now, or kept from before our access ended. */
  const owned: KeptOwnership | undefined =
    sheet === undefined ? kept?.held : { owners: sheet.ownership.owners, signed: sheet.signed };
  const names = [
    ...new Set([...(owned?.owners ?? []), ...(before?.owners ?? [])].map((owner) => owner.name)),
  ];
  return (
    <section className="pane" aria-labelledby="borrower-heading">
      <h2 id="borrower-heading">The borrower</h2>
      {kept !== undefined ? (
        <p role="alert" className="alert" data-testid="lender-ended">
          <strong>
            {kept.expired
              ? `Our access ended on ${dateOnly(kept.ended.issued)}, as agreed.`
              : `Northwind withdrew our access on ${dateOnly(kept.ended.issued)}.`}
          </strong>{" "}
          We keep the signed ownership details we relied on. We cannot refresh them, so they may be
          out of date. The application goes no further unless Northwind lets us read again.
        </p>
      ) : view.refused !== undefined ? (
        <p role="alert" className="alert" data-testid="lender-refused">
          <strong>Refused by the vault.</strong> Northwind has not let Brackenridge read its
          records.{" "}
          {view.pre === undefined
            ? "We hold nothing about its owners yet."
            : "We hold only its answer to our ownership question."}
        </p>
      ) : null}
      {view.desk?.review !== undefined ? (
        <div className="note" data-testid="lender-review">
          <p>
            <strong>{view.desk.review.name}.</strong> {view.desk.review.description}
          </p>
        </div>
      ) : null}
      {owned !== undefined ? (
        <>
          <h3>{kept === undefined ? "Ownership" : "Ownership, as we last read it"}</h3>
          <div className="table-wrap" data-tour="kyb-owners">
            <table className="table" data-testid="lender-owners">
              <caption>
                Signed by Halyard {dateOnly(owned.signed)}
                {before === undefined
                  ? ""
                  : `, replacing the record of ${dateOnly(before.signed)} we first relied on`}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Owner</th>
                  {before === undefined ? null : <th scope="col">Before</th>}
                  <th scope="col">{before === undefined ? "Share" : "Now"}</th>
                  <th scope="col">25% or more</th>
                </tr>
              </thead>
              <tbody>
                {names.map((name) => {
                  const now = shareOf(owned.owners, name);
                  const was = before === undefined ? now : shareOf(before.owners, name);
                  return (
                    <tr key={name} className={was === now ? undefined : "changed"}>
                      <th scope="row">{name}</th>
                      {before === undefined ? null : (
                        <td className="num">{was === 0 ? "None" : percent(was)}</td>
                      )}
                      <td className="num">{now === 0 ? "None" : percent(now)}</td>
                      <td>{now >= THRESHOLD_BPS ? "Yes" : "No"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      {sheet !== undefined ? (
        <>
          <h3>The company</h3>
          <dl className="terms">
            <dt>Legal name</dt>
            <dd data-testid="lender-legal-name">{sheet.legalName}</dd>
            <dt>LEI</dt>
            <dd>
              <span className="mono">{sheet.lei}</span> (illustrative)
            </dd>
            <dt>Checked</dt>
            <dd>
              {sheet.verified
                ? "Signatures, dates and status checked with the register"
                : "Did not check out with the register"}
            </dd>
            <dt>May sign</dt>
            <dd data-testid="lender-signatory">
              {sheet.officers
                .map((officer) => `${officer.name}, ${officer.jobTitle.toLowerCase()}`)
                .join("; ")}
            </dd>
          </dl>
        </>
      ) : null}
    </section>
  );
}

function Deal() {
  const { outcome } = usePodState(loadDeal, ["northwind"]);
  const view = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <Page title={ENTITY.legalName}>
      <p className="lede">Deal sheet: revolving credit line, $100,000, three years.</p>
      {outcome.state === "loading" ? <p role="status">Reading the deal file…</p> : null}
      {outcome.state === "error" ? (
        <p role="alert" className="alert">
          {outcome.message}
        </p>
      ) : null}
      {outcome.state === "refused" ? (
        <p role="alert" className="alert">
          <strong>Refused by the vault.</strong>
        </p>
      ) : null}
      {view !== undefined ? (
        <div className="deal">
          <Borrower view={view} />
          <div>
            {/* Beside the owners, so both banks' files are in view at once. */}
            {view.desk?.alderReview !== undefined ? (
              <MeanwhileAtAlder review={view.desk.alderReview} />
            ) : null}
            <section className="pane" aria-labelledby="facility-heading">
              <h2 id="facility-heading">The facility</h2>
              <dl className="terms">
                <dt>Product</dt>
                <dd>Revolving credit line</dd>
                <dt>Limit</dt>
                <dd>$100,000</dd>
                <dt>Term</dt>
                <dd>3 years</dd>
                <dt>Our access</dt>
                <dd>
                  {view.kept === undefined
                    ? "90 days from Northwind's approval, to decide. If the line opens, we ask again at each yearly review."
                    : "Ended"}
                </dd>
              </dl>
              <h3>First answer, before we saw the ownership</h3>
              {view.pre === undefined ? (
                <p className="muted">
                  {view.desk !== undefined || view.kept !== undefined
                    ? "Northwind did not answer our question about unnamed owners. It let us read the signed ownership record itself instead."
                    : "We have asked Northwind whether anyone it has not named owns 25% or more. No answer yet."}
                </p>
              ) : (
                <p className="note" data-testid="lender-pre-decision">
                  {view.pre.description}{" "}
                  <span className="muted small">({dateOnly(view.pre.issued)})</span>
                </p>
              )}
              <h3>Conditions before we lend</h3>
              <Covenants view={view} />
            </section>
          </div>
        </div>
      ) : null}
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Link href="/">Go to the credit pipeline</Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <Masthead />
        <Switch>
          <Route path="/" component={Pipeline} />
          <Route path="/deal" component={Deal} />
          {sections.map((section) => (
            <Route key={section.path} path={`/${section.path}`} component={section.Component} />
          ))}
          <Route component={NotFound} />
        </Switch>
        <footer className="foot">
          <p>{org.organisation} is fictional. Deals, figures and covenants are simulated.</p>
        </footer>
      </Router>
    </DemoTrust>
  );
}
