// AUTHORED-BY Claude Opus 5.5
/**
 * Trueline Identity: a phone-first identity funnel (flows.md section 4, step 2). Three camera-frame
 * steps and a progress ring; one check, then a signed identity credential written into Maya's pod
 * under the write-only slot she approves. The page shows what the record says. Trueline keeps a note
 * that it issued it, and once it has, checks that the pod refuses it any read of what it wrote.
 */
import { podUrl, statusOf } from "@mortgage/content/mortgage/world";
import { DAY, longDate, PERSON, VALID_DAYS } from "@mortgage/content/small-dollar-lending/facts";
import { CREDENTIAL_PATHS } from "@mortgage/content/small-dollar-lending/grants";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch } from "wouter";
import { org } from "./org.ts";
import { appWorld, journey, useAction, usePodState } from "./runtime.ts";

/** The router base: Vite's `base` without its trailing slash ("/idv"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** The funnel's three frames, in order. */
export const FRAMES = [
  { label: "Photo ID", note: "Front of a state driver's licence, read on this device" },
  { label: "Selfie", note: "Matched to the photo on the licence" },
  { label: "Liveness", note: "A short turn of the head, so a photo of a photo fails" },
] as const;

function Top() {
  return (
    <header className="top">
      <Link href="/" className="mark">
        <span aria-hidden="true" className="mark-dot" />
        {org.organisation}
      </Link>
      <span className="top-note">Verify once. Reuse everywhere.</span>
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
    <Page title="Identity, checked once">
      <p className="lede">
        A one-time identity check. The result is a credential in your own data vault, signed by{" "}
        {org.organisation}, that any lender can check against our published key. We keep a record
        that we issued it, not your documents.
      </p>
      <Link href="/check" className="go">
        Start the check
      </Link>
      <p className="small">
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

interface CheckView {
  /** Has Trueline recorded an issuance to Maya? */
  issued: boolean;
  /** The pod's answer when Trueline tries to read the credential it wrote (asked once issued). */
  readBack: number | undefined;
}

/** The one try at reading the record back, shown on the page: asking again proves nothing more. */
let readBackOnce: Promise<number> | undefined;

async function loadCheck(): Promise<CheckView> {
  const world = await appWorld();
  const fetcher = world.fetchAs("idv");
  const issued = (await statusOf(fetcher, podUrl(world, "idv", "issued/maya-identity"))) === 200;
  if (!issued) return { issued, readBack: undefined };
  readBackOnce ??= statusOf(fetcher, podUrl(world, "maya", CREDENTIAL_PATHS.identity));
  return { issued, readBack: await readBackOnce };
}

/** The progress ring: how many of the three frames are done. */
function Ring({ done }: { done: number }) {
  const r = 26;
  const length = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 64 64" role="img" aria-label={`${done} of 3 steps done`}>
      <circle cx="32" cy="32" r={r} className="ring-track" />
      <circle
        cx="32"
        cy="32"
        r={r}
        className="ring-fill"
        strokeDasharray={`${(length * done) / 3} ${length}`}
        transform="rotate(-90 32 32)"
      />
      <text x="32" y="37" textAnchor="middle" className="ring-text">
        {done}/3
      </text>
    </svg>
  );
}

const BORN = new Date(`${PERSON.birthDate}T00:00:00Z`).toLocaleDateString("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** What the identity record says, as a lender will read it. */
function Record() {
  const { address } = PERSON;
  const rows: [string, string][] = [
    ["Name", PERSON.name],
    ["Date of birth", BORN],
    [
      "Address",
      `${address.streetAddress}, ${address.addressLocality}, ${address.addressRegion} ${address.postalCode}`,
    ],
    ["Tax ID", `ending ${PERSON.taxIdLast4}`],
    ["Checked", longDate(DAY.apply)],
    ["Good until", longDate(DAY.apply + VALID_DAYS.identity)],
  ];
  return (
    <dl className="record">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Check() {
  const { outcome, reload } = usePodState(loadCheck, ["idv", "maya"]);
  const verify = useAction();
  const view = outcome.state === "ok" ? outcome.value : undefined;
  const issued = view?.issued === true;
  const done = issued ? 3 : verify.outcome.state === "running" ? 2 : 0;
  return (
    <Page title="Identity check">
      <div className="funnel-head">
        <Ring done={done} />
        <p>
          <strong>{PERSON.name}</strong>, three checks, about a minute. Simulated here: no camera is
          used.
        </p>
      </div>
      {outcome.state === "loading" ? <p role="status">Connecting to the data vaults…</p> : null}
      {outcome.state === "error" ? (
        <p role="alert" className="alert">
          {outcome.message}
        </p>
      ) : null}
      <ol className="frames">
        {FRAMES.map((frame, index) => (
          <li key={frame.label} className={index < done ? "frame frame-done" : "frame"}>
            <span className="frame-corner" aria-hidden="true" />
            <h2>{frame.label}</h2>
            <p>{frame.note}</p>
            <span className="frame-state">{index < done ? "Matched" : "Waiting"}</span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="go"
        data-tour="idv-verify"
        disabled={issued || verify.outcome.state === "running"}
        onClick={() =>
          void verify.run(async () => {
            const { verifyIdentity } = await journey();
            await verifyIdentity(await appWorld(DAY.apply));
            reload();
          })
        }
      >
        {verify.outcome.state === "running"
          ? "Checking…"
          : issued
            ? "✓ Verified"
            : "Verify identity"}
      </button>
      {verify.outcome.state === "refused" ? (
        <p role="alert" className="alert">
          <strong>Your data vault refused the record.</strong> It needs your permission first.
        </p>
      ) : null}
      {verify.outcome.state === "error" ? (
        <p role="alert" className="alert">
          {verify.outcome.message}
        </p>
      ) : null}
      <section className="result" aria-labelledby="result-heading">
        {issued ? (
          <>
            <h2 id="result-heading">Your identity record</h2>
            <Record />
            <p role="status" data-testid="idv-issued">
              Signed by {org.organisation} and saved in your data vault. Show it to any lender you
              choose; it can check that we signed it and that it still holds.
            </p>
            <p className="small">
              We keep a note that we issued it, and when. Your photo ID and selfie are not kept.
            </p>
          </>
        ) : (
          <>
            <h2 id="result-heading">What you get</h2>
            <p>
              One signed record of who you are, in your own data vault. You let us add that record
              and nothing more.
            </p>
          </>
        )}
        {view?.readBack !== undefined ? (
          <p className="small" data-testid="idv-read-back">
            {view.readBack === 200
              ? "We can open your record."
              : "We just tried to open your vault to read it back: refused. We can add, not look."}
          </p>
        ) : null}
      </section>
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Link href="/">Back to the start</Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <Top />
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/check" component={Check} />
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
