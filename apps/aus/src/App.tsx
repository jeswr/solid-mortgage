// AUTHORED-BY Claude Opus 5.5
/**
 * Castellan Housing Finance: an automated underwriting console. Split view: the casefile list
 * on the left, the selected casefile's report on the right (findings, source checks, delivery).
 * Everything shown is read from Castellan's pod, or from Alex's pod at source under G4's
 * onward clause.
 */
import { DAY } from "@mortgage/content/mortgage/facts";
import {
  type AlteredCheck,
  checkAlteredIncome,
  checkAtSource,
  digestOf,
  type SourceCheck,
} from "@mortgage/content/mortgage/issuers";
import { ausSourceChecks, CREDENTIALS } from "@mortgage/content/mortgage/journey";
import { PodRequestError } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { ClosingRecord, CredentialPointer, DeliveredDocument } from "@mortgage/data-model";
import { isOrgSlug } from "@mortgage/demo-kit/registry";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { onEvent, podUrl } from "@mortgage/pod-runtime";
import { type ReactNode, useEffect, useState } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useParams } from "wouter";
import { CatchUp } from "./catch-up.ts";
import { worldOn } from "./demo.ts";
import { org } from "./org.ts";
import { isOk, type Loaded, list, load } from "./pod.ts";
import {
  CASEFILE,
  type CheckColumns,
  checkColumns,
  findingMessages,
  isoDay,
  lastSegment,
  podPath,
  recommendationOf,
} from "./view.ts";

/** The router base: Vite's `base` without its trailing slash ("/aus"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const casefileUrl = (id: string, path = "") => podUrl("aus", `casefiles/${id}/${path}`);

/** Kinds of pod event that change what a screen would read. */
const CHANGES = new Set(["write", "delete", "grant", "revoke"]);

/** Re-run `read` on mount, when `deps` change, and when the pods change. */
function useRead<T>(read: () => Promise<T>, deps: readonly unknown[]): T | undefined {
  const [value, setValue] = useState<T>();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = onEvent((entry) => {
      if (entry.source !== "pod" || !CHANGES.has(entry.kind)) return;
      clearTimeout(timer);
      timer = setTimeout(() => setVersion((current) => current + 1), 250);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: reload on version and caller deps
  useEffect(() => {
    let live = true;
    read()
      .then((result) => {
        if (live) setValue(result);
      })
      .catch((error: unknown) => console.error("aus: read failed", error));
    return () => {
      live = false;
    };
  }, [version, ...deps]);
  return value;
}

function Mark({ pass, children }: { pass: boolean; children: ReactNode }) {
  return (
    <span className={pass ? "mark mark-pass" : "mark mark-fail"}>
      <span aria-hidden="true">{pass ? "■" : "✕"}</span> {children}
    </span>
  );
}

function Missing({ loaded, what }: { loaded: Loaded<unknown> | undefined; what: string }) {
  if (loaded === undefined) return <p className="sys">READING {what.toUpperCase()}…</p>;
  if (loaded.state === "ok") return null;
  if (loaded.state === "missing") return <p className="sys">NO {what.toUpperCase()} ON FILE.</p>;
  if (loaded.state === "refused")
    return (
      <p className="sys sys-fail" role="status">
        REFUSED {loaded.status} · The data vault would not show {what} to Castellan (
        {podPath(loaded.url)}
        ).
      </p>
    );
  return (
    <p className="sys sys-fail" role="status">
      ERROR reading {what}: {loaded.message}
    </p>
  );
}

function CasefileList({ current }: { current?: string }) {
  const casefiles = useRead(() => list(podUrl("aus", "casefiles/")), []);
  const ids = isOk(casefiles)
    ? casefiles.value.filter((url) => url.endsWith("/")).map(lastSegment)
    : [];
  return (
    <nav className="list" aria-label="Casefiles">
      <div>
        <h2 className="list-head">Casefiles</h2>
        <Missing loaded={casefiles} what="casefiles" />
        {isOk(casefiles) && ids.length === 0 && (
          <p className="sys">QUEUE EMPTY. Awaiting submission.</p>
        )}
        <ul>
          {ids.map((id) => (
            <li key={id}>
              <Link
                href={`/casefiles/${id}`}
                className={id === current ? "case case-on" : "case"}
                aria-current={id === current ? "page" : undefined}
              >
                <span className="mono">{id}</span>
                <span className="case-sub">Juniper Home Loans · purchase</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="list-head">Deliveries</h2>
        <ul>
          <li>
            <Link href={`/deliveries/${CASEFILE}`} className="case">
              <span className="mono">{CASEFILE}</span>
              <span className="case-sub">Loan delivery and purchase</span>
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}

function ReportTabs({ id, on }: { id: string; on: "findings" | "source-checks" }) {
  return (
    <nav className="report-tabs" aria-label="Casefile report">
      <Link
        href={`/casefiles/${id}`}
        className={on === "findings" ? "rt rt-on" : "rt"}
        aria-current={on === "findings" ? "page" : undefined}
      >
        Findings report
      </Link>
      <Link
        href={`/casefiles/${id}/source-checks`}
        className={on === "source-checks" ? "rt rt-on" : "rt"}
        aria-current={on === "source-checks" ? "page" : undefined}
      >
        Source checks
      </Link>
    </nav>
  );
}

function Findings() {
  const { id } = useParams<{ id: string }>();
  useEffect(() => applyDocumentMeta(org, `Casefile ${id}`), [id]);
  const findings = useRead(() => load(casefileUrl(id, "findings"), DeliveredDocument), [id]);
  const messages = isOk(findings) ? findingMessages(findings.value.description) : [];
  const recommendation = isOk(findings) ? recommendationOf(findings.value.description) : undefined;
  return (
    <section className="report" aria-labelledby="report-title">
      <header className="report-head">
        <h1 id="report-title">
          Casefile <span className="mono">{id}</span>
        </h1>
        <ReportTabs id={id} on="findings" />
      </header>
      <Missing loaded={findings} what="findings" />
      <CatchUp
        needed={id === CASEFILE && findings?.state === "missing"}
        step="aus-source-checks"
        label="Juniper submits the casefile after Alex applies."
      />
      {isOk(findings) && (
        <>
          <dl className="kv">
            <dt>Recommendation</dt>
            <dd className="rec">{recommendation ?? "—"}</dd>
            <dt>Findings id</dt>
            <dd className="mono">{findings.value.identifier ?? "—"}</dd>
            <dt>Returned</dt>
            <dd className="mono">{isoDay(findings.value.issued)}</dd>
            <dt>Submitted by</dt>
            <dd>Juniper Home Loans (the lender, not the borrower)</dd>
          </dl>
          <ol className="messages">
            {messages.map((message) => (
              <li key={message.number} className={`msg msg-${message.kind}`}>
                <span className="msg-no mono">{message.number}</span>
                <span className="msg-kind mono">{message.kind.toUpperCase()}</span>
                <span className="msg-text">{message.text}</span>
              </li>
            ))}
          </ol>
          <p className="sys">
            The findings are a recommendation. The lender's underwriter makes the credit decision.
          </p>
        </>
      )}
    </section>
  );
}

const KINDS = Object.fromEntries(
  Object.values(CREDENTIALS).map((entry) => [`/${entry.path}`, entry]),
);

interface Row {
  pointer: Loaded<CredentialPointer>;
  live?:
    | { state: "checked"; check: SourceCheck; columns: CheckColumns; validFrom?: string }
    | { state: "refused"; status: number }
    | { state: "error"; message: string };
}

/** Step 10. Each credential named in the casefile, checked again where it lives. */
function SourceChecks({ day }: { day: number }) {
  const { id } = useParams<{ id: string }>();
  useEffect(() => applyDocumentMeta(org, `Source checks ${id}`), [id]);
  const rows = useRead(async (): Promise<Loaded<Row[]>> => {
    const members = await list(casefileUrl(id, "source-checks/"));
    if (!isOk(members)) return members;
    const world = worldOn(day);
    const result: Row[] = [];
    for (const url of members.value) {
      const pointer = await load(url, CredentialPointer);
      if (!isOk(pointer)) {
        result.push({ pointer });
        continue;
      }
      const kind = KINDS[podPath(pointer.value.url)];
      if (kind === undefined) {
        result.push({ live: { message: "unknown credential kind", state: "error" }, pointer });
        continue;
      }
      try {
        const check = await checkAtSource(world, "aus", pointer.value.url, kind.kind, [
          kind.issuer,
        ]);
        result.push({
          live: {
            check,
            columns: checkColumns(check.result),
            state: "checked",
            ...(check.result.credential?.validFrom === undefined
              ? {}
              : { validFrom: check.result.credential.validFrom }),
          },
          pointer,
        });
      } catch (error) {
        result.push({
          live:
            error instanceof PodRequestError && (error.status === 401 || error.status === 403)
              ? { state: "refused", status: error.status }
              : { message: error instanceof Error ? error.message : String(error), state: "error" },
          pointer,
        });
      }
    }
    // The findings read completes this step. Let both live checks finish before Next
    // can take the visitor away and leave a read attributed to the following step.
    if (id === CASEFILE) await ausSourceChecks(worldOn(DAY.application)).catch(() => undefined);
    return { state: "ok", url: members.url, value: result };
  }, [id, day]);
  return (
    <section className="report" aria-labelledby="checks-title">
      <header className="report-head">
        <h1 id="checks-title">
          Casefile <span className="mono">{id}</span>: source checks
        </h1>
        <ReportTabs id={id} on="source-checks" />
      </header>
      <p className="sys">
        Castellan checks the signatures, status and dates on pay and bank records in Alex’s data
        vault. The saved fingerprint shows whether each version matches the one used for the
        findings.
      </p>
      <Missing loaded={rows} what="source checks" />
      <CatchUp
        needed={id === CASEFILE && rows?.state === "missing"}
        step="aus-source-checks"
        label="Castellan checks the records once Juniper submits the casefile, after Alex applies."
      />
      {isOk(rows) && (
        <div className="table-wrap">
          {/* Focusable so a keyboard visitor can reach the tour's "Look" step (it has no button). */}
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the tour completes this step on focus */}
          <table className="checks sources" data-tour="aus-source-checks" tabIndex={0}>
            <caption className="visually-hidden">Credentials checked at source</caption>
            <thead>
              <tr>
                <th scope="col">Record and issuer</th>
                <th scope="col">Latest read</th>
                <th scope="col">At submission</th>
              </tr>
            </thead>
            <tbody>
              {rows.value.map((row) => (
                <CheckRow key={row.pointer.url} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {isOk(rows) && <AlteredRecord rows={rows.value} day={day} />}
      {isOk(rows) && rows.value.length === 0 && <p className="sys">NO CREDENTIALS CHECKED YET.</p>}
    </section>
  );
}

/** The result opens under the button: mid-screen, clear of the tour panel on a phone. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: "center" });

const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`;

/**
 * "What if someone changed the number?" The income record as it was just read, one figure edited
 * in this page's own copy, and the same check run on that copy. No vault is written to.
 */
function AlteredRecord({ rows, day }: { rows: readonly Row[]; day: number }) {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<AlteredCheck | { message: string }>();
  const income = rows
    .map((row) => (row.live?.state === "checked" ? row.live.check : undefined))
    .find((check) => check?.kind === "employment-income-credential" && check.result.verified);
  if (income === undefined) return null;
  const run = async () => {
    setBusy(true);
    try {
      setOutcome(await checkAlteredIncome(worldOn(day), "aus", income));
    } catch (error) {
      setOutcome({ message: error instanceof Error ? error.message : String(error) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="altered" aria-labelledby="altered-title">
      <h2 id="altered-title">What if someone changed the number?</h2>
      <p>
        Try raising the pay on a copy of the income record, then check it again. Alex's data vault
        stays unchanged.
      </p>
      <button
        type="button"
        className="probe"
        data-demo="aus-try-altered"
        onClick={() => void run()}
        disabled={busy}
      >
        {busy ? "Checking…" : "Try an altered record"}
      </button>
      {outcome !== undefined && "message" in outcome ? (
        <p className="sys sys-fail" role="alert">
          The test could not run: {outcome.message}
        </p>
      ) : null}
      {outcome !== undefined && "result" in outcome ? (
        <div role="status" data-testid="altered-result" ref={intoView}>
          <dl className="kv altered-result">
            <dt>Signed</dt>
            <dd>
              {usd(outcome.signedUsd)} a month <Mark pass>signature valid</Mark>
            </dd>
            <dt>Altered</dt>
            <dd>
              {usd(outcome.alteredUsd)} a month{" "}
              <Mark pass={outcome.result.verified}>
                {outcome.result.verified
                  ? "signature valid"
                  : outcome.result.errors.some((error) => error.code === "INVALID_SIGNATURE")
                    ? "signature does not match"
                    : checkColumns(outcome.result).codes.join(", ")}
              </Mark>
            </dd>
            <dt>Result</dt>
            <dd>
              {outcome.result.verified
                ? "Accepted."
                : "Rejected. Ledgerly Payroll did not sign this version of the record."}
            </dd>
          </dl>
        </div>
      ) : null}
    </section>
  );
}

function issuerLabel(webid: string): string {
  const owner = /\/pods\/([^/]+)\/profile\/card#me$/.exec(webid)?.[1];
  return owner !== undefined && isOrgSlug(owner) ? ORGS[owner].organisation : webid;
}

function CheckRow({ row }: { row: Row }) {
  if (!isOk(row.pointer))
    return (
      <tr>
        <td colSpan={3}>
          <Missing loaded={row.pointer} what={lastSegment(row.pointer.url)} />
        </td>
      </tr>
    );
  const pointer = row.pointer.value;
  const live = row.live;
  return (
    <tr>
      <th scope="row">
        <strong>{issuerLabel(pointer.issuerIri)}</strong>
        <span className="mono path">{podPath(pointer.url)}</span>
      </th>
      {live?.state === "checked" ? (
        <td>
          <strong>
            {digestOf(live.check.body) === pointer.sha256 ? "Same version" : "Different version"}
          </strong>
          <div>
            As of <span className="mono">{isoDay(live.validFrom)}</span>
          </div>
          {live.columns.overall === "pass" ? (
            <>
              <Mark pass>{live.columns.signature.text}</Mark>
              <Mark pass>{live.columns.status.text}</Mark>
              <Mark pass>{live.columns.validity.text}</Mark>
            </>
          ) : (
            <Mark pass={false}>
              Hold for review.{" "}
              {[live.columns.signature, live.columns.status, live.columns.validity]
                .filter((item) => item.outcome === "fail")
                .map((item) => item.text)
                .join(", ") || "Verification failed."}
            </Mark>
          )}
        </td>
      ) : live?.state === "refused" ? (
        <td>
          <Mark pass={false}>
            REFUSED {live.status} · The data vault no longer lets Castellan read this credential at
            source
          </Mark>
        </td>
      ) : (
        <td>
          <Mark pass={false}>{live?.state === "error" ? live.message : "not checked"}</Mark>
        </td>
      )}
      <td>
        <div>
          Checked on <span className="mono">{isoDay(pointer.checkedAt)}</span>
        </div>
        <div>
          As of <span className="mono">{isoDay(pointer.asOf)}</span>
        </div>
        <div>
          Fingerprint <span className="mono">{pointer.sha256.slice(0, 10)}…</span>
        </div>
      </td>
    </tr>
  );
}

function Delivery() {
  const { id } = useParams<{ id: string }>();
  useEffect(() => applyDocumentMeta(org, `Delivery ${id}`), [id]);
  const purchase = useRead(() => load(podUrl("aus", `deliveries/${id}`), DeliveredDocument), [id]);
  const record = useRead(
    async () =>
      isOk(purchase)
        ? load(podUrl("lender", `loans/${id}/closing-record`), ClosingRecord)
        : undefined,
    [id, purchase?.state],
  );
  return (
    <section className="report" aria-labelledby="delivery-title">
      <header className="report-head">
        <h1 id="delivery-title">
          Loan delivery <span className="mono">{id}</span>
        </h1>
      </header>
      <p className="sys">
        The closed loan comes from Juniper, organization to organization. Nothing here is read from
        the borrower's data vault.
      </p>
      <Missing loaded={purchase} what="purchase confirmation" />
      <CatchUp
        needed={id === CASEFILE && purchase?.state === "missing"}
        step="servicer-connect"
        label="Juniper delivers the loan a week after closing."
      />
      {isOk(purchase) && (
        <dl className="kv">
          <dt>Purchase</dt>
          <dd className="mono">{purchase.value.identifier ?? "—"}</dd>
          <dt>Confirmed</dt>
          <dd className="mono">{isoDay(purchase.value.issued)}</dd>
          <dt>Detail</dt>
          <dd>{purchase.value.description}</dd>
        </dl>
      )}
      {record !== undefined && <Missing loaded={record} what="closing record" />}
      {isOk(record) && (
        <table className="checks">
          <caption>Post-closing dataset (Juniper's closing record, shared with Castellan)</caption>
          <tbody>
            <tr>
              <th scope="row">Principal</th>
              <td className="mono">
                ${record.value.principalAmount.amountValue.toLocaleString("en-US")}
              </td>
            </tr>
            <tr>
              <th scope="row">Rate / term</th>
              <td className="mono">
                {record.value.interestRatePercent}% / {record.value.loanTermMonths} months
              </td>
            </tr>
            <tr>
              <th scope="row">Closed</th>
              <td className="mono">{isoDay(record.value.closingDate)}</td>
            </tr>
            <tr>
              <th scope="row">Recording</th>
              <td className="mono">{record.value.recordingReference}</td>
            </tr>
            <tr>
              <th scope="row">eNote reference</th>
              <td className="mono">{record.value.eNoteReference}</td>
            </tr>
          </tbody>
        </table>
      )}
      {isOk(record) && (
        <p className="sys">
          The registry number identifies the electronic note. Transfer of control requires a
          separate registry transaction outside this demo.
        </p>
      )}
    </section>
  );
}

function Home() {
  const casefiles = useRead(() => list(podUrl("aus", "casefiles/")), []);
  useEffect(() => applyDocumentMeta(org), []);
  return (
    <section className="report" aria-labelledby="home-title">
      <h1 id="home-title">Automated underwriting</h1>
      <p className="sys">
        Select a casefile. Lenders submit casefiles; Castellan returns findings and, after closing,
        buys the loan.
      </p>
      <CatchUp
        needed={casefiles?.state === "missing" || (isOk(casefiles) && casefiles.value.length === 0)}
        step="aus-source-checks"
        label="No lender has submitted a casefile yet. Juniper submits one after Alex applies."
      />
    </section>
  );
}

function NotFound() {
  useEffect(() => applyDocumentMeta(org, "Not found"), []);
  return (
    <section className="report" aria-labelledby="nf-title">
      <h1 id="nf-title">Page not found</h1>
      <p>
        <Link href="/">Back to the casefiles</Link>
      </p>
    </section>
  );
}

function CurrentList() {
  const params = useParams<{ id?: string }>();
  return <CasefileList {...(params.id === undefined ? {} : { current: params.id })} />;
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook, day = DAY.application }: { hook?: BaseLocationHook; day?: number }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner />
      <div className="console">
        <header className="bar">
          <span className="bar-name">Castellan Housing Finance</span>
          <span className="bar-sys mono">AUS / CONSOLE · service account</span>
          <a className="bar-link" href={appUrl("welcome")}>
            All demo apps
          </a>
        </header>
        <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
          <div className="split">
            <Switch>
              <Route path="/casefiles/:id/:rest*" component={CurrentList} />
              <Route path="/casefiles/:id" component={CurrentList} />
              <Route component={CurrentList} />
            </Switch>
            <main id="main" className="pane">
              <Switch>
                <Route path="/" component={Home} />
                <Route path="/casefiles/:id" component={Findings} />
                <Route path="/casefiles/:id/source-checks">
                  <SourceChecks day={day} />
                </Route>
                <Route path="/deliveries/:id" component={Delivery} />
                <Route component={NotFound} />
              </Switch>
            </main>
          </div>
        </Router>
      </div>
    </DemoTrust>
  );
}
