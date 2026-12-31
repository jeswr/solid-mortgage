// AUTHORED-BY Claude Opus 5.5
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { DEED_REFERENCE, hasStrayUnit, streetLine } from "@mortgage/content/moving-house/facts";
import {
  type AddressFile,
  fromVault,
  readCopy,
  readFile,
} from "@mortgage/content/moving-house/holders";
import { issuedVersions, readIssuance } from "@mortgage/content/moving-house/issuer";
import { stamp, twoLines } from "@mortgage/content/moving-house/org-file";
import { movingHouseStart } from "@mortgage/content/moving-house/pages";
import { isSmallBusinessLoanPage } from "@mortgage/content/small-business-loan/mount";
import { HOLDERS } from "@mortgage/demo-kit/holders";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect, useRef } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useLocation } from "wouter";
import { org } from "./org.ts";
import { journey, stateRecords, stateWorld, useAction, usePodState } from "./runtime.ts";
import { sections } from "./sections/index.ts";

/** The router base: Vite's `base` without its trailing slash ("/state"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** The Department of Revenue's page for a business, in the small business loan. */
function useForBusiness(): boolean {
  const [location] = useLocation();
  return isSmallBusinessLoanPage(`/state${location}`, "state");
}

/** Driver Services is for a person, Alex; a business has the Department of Revenue. */
function Band() {
  const business = useForBusiness();
  return (
    <header className="band">
      <div className="band-inner">
        <p className="band-name">{org.organisation}</p>
        <p className="band-sub">
          {business ? "Department of Revenue" : "Driver Services · Department of Revenue"}
        </p>
      </div>
      <nav aria-label="State services" className="band-nav">
        {business ? (
          <Link href="/revenue">Business taxes</Link>
        ) : (
          <>
            <Link href="/">All services</Link>
            <Link href="/driver-services">Driver Services</Link>
          </>
        )}
      </nav>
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

function Home() {
  return (
    <Page title="Online services">
      <p className="lede">
        Signed in as {org.persona?.name}. When you allow it, we read your address from your data
        vault instead of asking you for a form.
      </p>
      <ul className="services">
        <li>
          <h2>
            <Link href="/driver-services">Driver Services</Link>
          </h2>
          <p>The address on your driver's license, and a new license when it changes.</p>
        </li>
        <li>
          <h2>Department of Revenue</h2>
          <p>
            State tax records use the same address as Driver Services, so there is no separate form.
          </p>
        </li>
      </ul>
      <p className="muted">
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

interface Licence {
  version: number;
  issued: string;
  /** The address the state had on file when it signed this version. */
  address: string;
}

interface DriverServicesView {
  file: AddressFile | undefined;
  /** The vault refused the state's request on opening this page. */
  refused: boolean;
  /** Is there a newer address than the one on the latest licence? */
  updatable: boolean;
  /** Every licence the state has signed for Alex, newest first; only the first is valid. */
  licences: Licence[];
}

async function loadDriverServices(entering: boolean): Promise<DriverServicesView> {
  const here = await stateRecords();
  let refused = false;
  const copy = await readCopy(here, "state");
  // A direct visit asks even without a file. A reset clearing the file is not another visit.
  if ((entering || copy !== undefined) && !fromVault(copy)) {
    try {
      await (await journey()).stateLooks(await stateWorld());
    } catch (error) {
      if (refusalOf(error) === undefined) throw error;
      refused = true;
    }
  }
  const file = await readFile(here, "state");
  const issued = await Promise.all(
    (await issuedVersions(here)).map(async (version) => ({
      at: (await readIssuance(here, version)).asOf,
      version,
    })),
  );
  const current = file?.current.generatedAt;
  const latest = issued.at(-1);
  return {
    file,
    licences: issued
      .map(({ at, version }) => {
        const known = file?.history.filter((change) => change.at.getTime() <= at.getTime()).at(-1);
        return {
          address: known === undefined ? "" : streetLine(known.address),
          issued: stamp(at),
          version,
        };
      })
      .reverse(),
    refused,
    updatable:
      current !== undefined && latest !== undefined && latest.at.getTime() < current.getTime(),
  };
}

function Refused() {
  return (
    <div role="alert" className="alert">
      <p>
        <strong>Your data vault refused our request.</strong> You can review Driver Services’ access
        in your wallet.
      </p>
    </div>
  );
}

function AddressStep({ file }: { file: AddressFile }) {
  const [line, town] = twoLines(file.current.address);
  const read = fromVault(file.current);
  const stale = file.current.invalidatedAt;
  return (
    <>
      {stale === undefined ? null : (
        <p role="alert" className="alert">
          Your vault refused our request on {stamp(stale)}. We treat this address as out of date.
        </p>
      )}
      <div className="change" data-testid="state-change">
        {file.previous === undefined ? null : (
          <p className="was">
            <span>Before</span>
            <s>{streetLine(file.previous)}</s>
          </p>
        )}
        <div>
          <span>{stale === undefined ? "Now" : "Still on file"}</span>
          <address data-testid="state-address">
            {line}
            <br />
            {town}
          </address>
        </div>
      </div>
      <p className="provenance">
        {read
          ? `Read from your data vault on ${stamp(file.current.generatedAt as Date)}, with your permission. The Department of Revenue uses the same record.`
          : "From your license application. We have not read your data vault."}
      </p>
    </>
  );
}

function LicenceList({ licences }: { licences: Licence[] }) {
  return (
    <ol className="licences" data-testid="state-licence">
      {licences.map((licence, index) => (
        <li key={licence.version} className={index === 0 ? "valid" : "withdrawn"}>
          <p className="licence-state">{index === 0 ? "Valid" : "Withdrawn"}</p>
          <p className="licence-name">Alex Rivera</p>
          <p>{licence.address}</p>
          <p className="provenance">Signed {licence.issued}</p>
        </li>
      ))}
    </ol>
  );
}

function DriverServices() {
  const entering = useRef(true);
  const { outcome, reload } = usePodState(async () => {
    const result = await loadDriverServices(entering.current);
    entering.current = false;
    return result;
  }, ["state"]);
  const update = useAction();
  const view = outcome.state === "ok" ? outcome.value : undefined;
  const file = view?.file;
  const read = fromVault(file?.current);
  const stale = file?.current.invalidatedAt !== undefined;
  const checked = [...(file?.current.derivedFrom ?? [])].some((iri) =>
    iri.endsWith("/recording-receipt"),
  );
  // A unit the recorded property does not have: the deed cannot vouch for it.
  const strayUnit =
    file !== undefined && hasStrayUnit(file.current.address)
      ? file.current.address.unit
      : undefined;
  const reissued = (view?.licences.length ?? 0) > 1 && !view?.updatable;
  return (
    <Page title="Driver Services">
      <p className="lede">Your address and your driver's license.</p>
      {outcome.state === "loading" ? (
        <p role="status">Opening your record…</p>
      ) : outcome.state === "error" ? (
        <p role="alert" className="alert">
          {outcome.message}
        </p>
      ) : outcome.state === "refused" || view?.refused ? (
        <Refused />
      ) : null}
      <ol className="steps">
        <li>
          <h2>Your address</h2>
          {view === undefined ? null : file === undefined ? (
            <p className="muted" data-testid="mh-not-started">
              No address on file. <a href={movingHouseStart()}>Start in Alex's wallet</a>
            </p>
          ) : (
            <AddressStep file={file} />
          )}
        </li>
        <li>
          <h2>Checked against the deed recording receipt</h2>
          {stale ? (
            <p>We have no new address to check.</p>
          ) : read && checked ? (
            <>
              {strayUnit === undefined ? (
                <p className="ok" data-testid="state-proof">
                  <strong>Matches the deed.</strong> The number, street and ZIP code are the same,
                  and there is no unit on either.
                </p>
              ) : (
                <p className="alert" data-testid="state-proof">
                  <strong>
                    Street matches the deed. The deed shows no unit: please check “{strayUnit}”.
                  </strong>{" "}
                  A deed may omit a unit. In this demo we use the address you provided. If you
                  correct it while we still have access, we replace the digital license.
                </p>
              )}
              <p className="provenance">
                Your vault holds Marlow County’s receipt for deed {DEED_REFERENCE}. It identifies
                the property. You told us you live there.
              </p>
            </>
          ) : read ? (
            <p className="alert">We could not confirm the address against the recording receipt.</p>
          ) : (
            <p className="muted">Checked when we read a new address.</p>
          )}
        </li>
        <li>
          <h2>Your license</h2>
          {stale ? (
            <p>The license on file has not been updated for this change.</p>
          ) : reissued ? (
            <p role="status" className="ok" data-testid="state-reissued">
              <strong>New license signed and sent to your data vault.</strong> The old one is
              withdrawn, so anyone who checks it will be told it is no longer valid.
            </p>
          ) : view === undefined || view.updatable ? (
            <>
              {view?.updatable ? <p>The address on your license is out of date.</p> : null}
              <button
                type="button"
                className="primary"
                data-tour="state-update-licence"
                disabled={view === undefined || update.outcome.state === "running"}
                onClick={() =>
                  void update.run(async () => {
                    const { stateUpdatesLicence } = await journey();
                    await stateUpdatesLicence(await stateWorld());
                    reload();
                  })
                }
              >
                {update.outcome.state === "running" ? "Signing…" : "Update license"}
              </button>
            </>
          ) : null}
          {update.outcome.state === "refused" ? (
            <Refused />
          ) : update.outcome.state === "error" ? (
            <p role="alert" className="alert">
              {update.outcome.message}
            </p>
          ) : null}
          {view === undefined ? null : view.licences.length === 0 ? (
            <p className="muted">No license on record.</p>
          ) : (
            <LicenceList licences={view.licences} />
          )}
        </li>
      </ol>
    </Page>
  );
}

/**
 * The Department of Revenue's business page belongs to the small business loan, whose customer is
 * Northwind (Jordan Blake signs in for it); every other page is Alex's.
 */
function StateTrustBanner() {
  if (!useForBusiness()) return <TrustBanner />;
  const { name, operator } = HOLDERS.northwind;
  return <TrustBanner signedInAs={{ name: operator ?? name, role: `for ${name}` }} />;
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Link href="/">Go to all services</Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <StateTrustBanner />
        <Band />
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/driver-services" component={DriverServices} />
          {sections.map((section) => (
            <Route key={section.path} path={`/${section.path}`} component={section.Component} />
          ))}
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
