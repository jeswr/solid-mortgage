// AUTHORED-BY Claude Opus 5.5
/**
 * Halyard LEI Services, a fictional business register (business KYB demo, flows.md section 3,
 * steps 2, 3, 4 and 9). Search-first: the home page is a search of the register; an entity's
 * record is three tabs of definition lists (entity, officers, ownership), each with the credential
 * the register signs into the entity's own pod. Identifiers are set in monospace.
 */
import {
  ENTITY,
  OFFICERS,
  OWNERS_AFTER,
  OWNERS_BEFORE,
  type Owner,
  percent,
  THRESHOLD_BPS,
} from "@mortgage/content/business-kyb/facts";
import type { RegisterCredential } from "@mortgage/content/business-kyb/register";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect, useState } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useLocation } from "wouter";
import { org } from "./org.ts";
import {
  journey,
  type Outcome,
  register,
  registryWorld,
  useAction,
  usePodState,
} from "./runtime.ts";

/** The router base: Vite's `base` without its trailing slash ("/registry"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const LEGAL_FORM_WORDS: Record<string, string> = {
  Corp: "Corporation",
  LLC: "Limited liability company",
  LLP: "Limited liability partnership",
};

function Mast() {
  return (
    <header className="mast">
      <div className="mast-inner">
        <p className="mast-name">
          <Link href="/">{org.organisation}</Link>
        </p>
        <p className="mast-sub">Business register · Legal entity identifiers</p>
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

// --- Search ------------------------------------------------------------------------------------

const ENTRIES = [
  {
    city: `${ENTITY.address.addressLocality}, ${ENTITY.address.addressRegion}`,
    form: LEGAL_FORM_WORDS[ENTITY.legalForm] ?? ENTITY.legalForm,
    lei: ENTITY.lei,
    name: ENTITY.legalName,
  },
];

function Search() {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const found = ENTRIES.filter(
    (entry) =>
      words === "" ||
      entry.name.toLowerCase().includes(words) ||
      entry.lei.toLowerCase().includes(words),
  );
  return (
    <Page title="Search the register">
      <p className="lede">
        Signed in as {org.persona?.name}, {org.persona?.role}. Find an entity by legal name or by
        LEI. Every LEI on this register is illustrative: it starts 9999, a prefix no issuer uses.
      </p>
      <search>
        <form className="search" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="register-search">Legal name or LEI</label>
          <input
            id="register-search"
            type="search"
            value={query}
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>
      </search>
      <ul className="results" aria-label="Results">
        {found.map((entry) => (
          <li key={entry.lei}>
            <Link href="/entity">{entry.name}</Link>
            <p>
              <span className="mono">{entry.lei}</span> · {entry.form} · {entry.city}
            </p>
          </li>
        ))}
        {found.length === 0 ? <li className="muted">No entity matches “{query}”.</li> : null}
      </ul>
      <p className="muted small">
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

// --- The record --------------------------------------------------------------------------------

const TABS: [string, string][] = [
  ["/entity", "Entity"],
  ["/officers", "Officers"],
  ["/ownership", "Ownership"],
];

function Tabs() {
  const [location] = useLocation();
  return (
    <nav aria-label="Record" className="tabs">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={location === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

function Problem({ outcome }: { outcome: Outcome<unknown> }) {
  if (outcome.state === "refused") {
    return (
      <p role="alert" className="alert">
        <strong>Refused by the vault.</strong> Northwind's vault did not take the record.
      </p>
    );
  }
  if (outcome.state === "error") {
    return (
      <p role="alert" className="alert">
        {outcome.message}
      </p>
    );
  }
  return null;
}

async function versionsOf(name: RegisterCredential): Promise<number[]> {
  const world = await registryWorld();
  return (await register()).issuedVersions(world, name);
}

function useVersions(name: RegisterCredential) {
  return usePodState(() => versionsOf(name), ["registry"]);
}

function Issued({ versions, label }: { versions: number[]; label: string }) {
  const latest = versions.at(-1);
  if (latest === undefined) {
    return <p className="muted">Not signed yet. Northwind has nothing to show a bank.</p>;
  }
  return (
    <p role="status" data-testid={`registry-issued-${label}`}>
      {latest > 1
        ? "The new record is in Northwind's vault. The old record is withdrawn: anyone who checks it with us is told so."
        : `The signed record is in Northwind's vault. ${org.short} cannot read it back; Northwind decides who can.`}
    </p>
  );
}

function IssueButton({
  target,
  label,
  done,
  disabled,
  run,
}: {
  target: string;
  label: string;
  /** What the button says once its work is done. */
  done?: string;
  disabled: boolean;
  run: () => Promise<unknown>;
}) {
  const action = useAction();
  return (
    <>
      <div className="actions">
        <button
          type="button"
          className={done === undefined ? "primary" : "primary done"}
          data-tour={target}
          disabled={disabled || done !== undefined || action.outcome.state === "running"}
          onClick={() => void action.run(run)}
        >
          {action.outcome.state === "running" ? "Signing…" : (done ?? label)}
        </button>
      </div>
      <Problem outcome={action.outcome as Outcome<unknown>} />
    </>
  );
}

function Entity() {
  const { outcome, reload } = useVersions("org-identity");
  const versions = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <Page title={ENTITY.legalName}>
      <Tabs />
      <section className="panel" aria-labelledby="entity-heading">
        <h2 id="entity-heading">Entity</h2>
        <dl className="record">
          <dt>Legal name</dt>
          <dd>{ENTITY.legalName}</dd>
          <dt>Legal form</dt>
          <dd>{LEGAL_FORM_WORDS[ENTITY.legalForm]}</dd>
          <dt>Formed</dt>
          <dd>{ENTITY.formed}</dd>
          <dt>Registered address</dt>
          <dd>
            {ENTITY.address.streetAddress}, {ENTITY.address.addressLocality},{" "}
            {ENTITY.address.addressRegion} {ENTITY.address.postalCode}
          </dd>
          <dt>LEI</dt>
          <dd>
            <span className="mono" data-testid="registry-lei">
              {ENTITY.lei}
            </span>{" "}
            <span className="muted small">Illustrative: not a real identifier</span>
          </dd>
          <dt>Status</dt>
          <dd>Active</dd>
        </dl>
        <div className="issue">
          <h2>Signed identity record</h2>
          <p className="muted small">
            Name, legal form, address and LEI, signed so that a bank can check it with us.
          </p>
          {outcome.state === "loading" ? <p role="status">Reading the register…</p> : null}
          <Problem outcome={outcome} />
          {versions !== undefined ? <Issued versions={versions} label="org-identity" /> : null}
          <IssueButton
            target="registry-issue-identity"
            label="Issue identity record"
            {...((versions?.length ?? 0) > 0 ? { done: "Identity record issued" } : {})}
            disabled={versions === undefined}
            run={async () => {
              await (await journey()).issueIdentity(await registryWorld());
              reload();
            }}
          />
        </div>
      </section>
    </Page>
  );
}

function Officers() {
  const { outcome, reload } = useVersions("officer-authorisation");
  const versions = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <Page title={ENTITY.legalName}>
      <Tabs />
      <section className="panel" aria-labelledby="officers-heading">
        <h2 id="officers-heading">Officers</h2>
        {OFFICERS.map((officer) => (
          <dl className="record" key={officer.name}>
            <dt>Name</dt>
            <dd>{officer.name}</dd>
            <dt>Role</dt>
            <dd>{officer.jobTitle}</dd>
            <dt>May act for the entity</dt>
            <dd>Yes: signatory</dd>
          </dl>
        ))}
        <div className="issue">
          <h2>Signing authority record</h2>
          <p className="muted small">
            Says who may act for the company, so a bank knows whose approval counts.
          </p>
          {outcome.state === "loading" ? <p role="status">Reading the register…</p> : null}
          <Problem outcome={outcome} />
          {versions !== undefined ? (
            <Issued versions={versions} label="officer-authorisation" />
          ) : null}
          <IssueButton
            target="registry-issue-officers"
            label="Issue signing authority"
            {...((versions?.length ?? 0) > 0 ? { done: "Signing authority issued" } : {})}
            disabled={versions === undefined}
            run={async () => {
              await (await journey()).issueOfficers(await registryWorld());
              reload();
            }}
          />
        </div>
      </section>
    </Page>
  );
}

function OwnersTable({ owners, caption }: { owners: readonly Owner[]; caption: string }) {
  return (
    <table className="table" data-testid="registry-owners">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Owner</th>
          <th scope="col">Share</th>
          <th scope="col">25% or more</th>
        </tr>
      </thead>
      <tbody>
        {owners.map((owner) => (
          <tr key={owner.name}>
            <th scope="row">{owner.name}</th>
            <td>{percent(owner.bps)}</td>
            <td>{owner.bps >= THRESHOLD_BPS ? "Yes" : "No"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Ownership() {
  const { outcome, reload } = useVersions("beneficial-ownership");
  const versions = outcome.state === "ok" ? outcome.value : undefined;
  const latest = versions?.at(-1) ?? 0;
  const owners = latest >= 2 ? OWNERS_AFTER : OWNERS_BEFORE;
  // The sale is filed three weeks later: the tour's first visit to this page does not show it.
  const beforeSale =
    new URLSearchParams(globalThis.location?.search ?? "").get("step") === "ownership";
  return (
    <Page title={ENTITY.legalName}>
      <Tabs />
      <section className="panel" aria-labelledby="ownership-heading">
        <h2 id="ownership-heading">Ownership</h2>
        <OwnersTable
          owners={owners}
          caption={latest >= 2 ? "Direct owners, after the recorded transfer" : "Direct owners"}
        />
        <div className="issue">
          <h2>Signed ownership record</h2>
          <p className="muted small">
            The whole table, signed once. Northwind can show it to a bank, or use it to answer a
            question such as "does anyone else own 25%?" without showing it.
          </p>
          {outcome.state === "loading" ? <p role="status">Reading the register…</p> : null}
          <Problem outcome={outcome} />
          {versions !== undefined ? (
            <Issued versions={versions} label="beneficial-ownership" />
          ) : null}
          <IssueButton
            target="registry-issue-ownership"
            label="Issue ownership record"
            {...(latest > 0 ? { done: "Ownership record issued" } : {})}
            disabled={versions === undefined}
            run={async () => {
              await (await journey()).issueOwnership(await registryWorld());
              reload();
            }}
          />
        </div>
      </section>
      {latest >= 1 && !beforeSale ? (
        <section className="panel" aria-labelledby="transfer-heading">
          <h2 id="transfer-heading">
            {latest > 1 ? "Sale recorded" : "Sale waiting to be recorded"}
          </h2>
          <p>Marcus Webb sold his whole share to Jordan Blake.</p>
          <table className="table" data-testid="registry-sale">
            <thead>
              <tr>
                <th scope="col">Owner</th>
                <th scope="col">Before</th>
                <th scope="col">After</th>
              </tr>
            </thead>
            <tbody>
              {OWNERS_BEFORE.map((owner) => {
                const after = OWNERS_AFTER.find((other) => other.name === owner.name)?.bps ?? 0;
                return (
                  <tr key={owner.name} className={after === owner.bps ? undefined : "changed"}>
                    <th scope="row">{owner.name}</th>
                    <td>{percent(owner.bps)}</td>
                    <td>{after === 0 ? "None" : percent(after)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="issue">
            {latest > 1 ? (
              <p role="status" data-testid="registry-sale-recorded">
                The new record is in Northwind's vault and the old one is withdrawn. A bank that may
                read the record now gets the new one.
              </p>
            ) : (
              <p className="muted small">
                Recording the sale signs a new ownership record into Northwind's vault and withdraws
                the old one.
              </p>
            )}
            <IssueButton
              target="registry-record-sale"
              label="Record the sale"
              {...(latest > 1 ? { done: "Sale recorded" } : {})}
              disabled={latest !== 1}
              run={async () => {
                await (await journey()).recordSale(await registryWorld());
                reload();
              }}
            />
          </div>
        </section>
      ) : null}
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Link href="/">Search the register</Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <Mast />
        <Switch>
          <Route path="/" component={Search} />
          <Route path="/entity" component={Entity} />
          <Route path="/officers" component={Officers} />
          <Route path="/ownership" component={Ownership} />
          <Route component={NotFound} />
        </Switch>
        <footer className="foot">
          <p>
            {org.organisation} is fictional. Every entity, person and identifier on this register is
            simulated.
          </p>
        </footer>
      </Router>
    </DemoTrust>
  );
}
