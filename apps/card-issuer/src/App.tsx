// AUTHORED-BY Claude Opus 5.5
/**
 * Pennant Card (flows.md section 8, steps 2 to 5): the offer page and one application page
 * (`Apply.tsx`), with Pennant's own identity file under it (`IdentityFile.tsx`).
 */
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useEffect } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch } from "wouter";
import { Apply, CARD_NAME } from "./Apply.tsx";
import { org } from "./org.ts";

/** The router base: Vite's `base` without its trailing slash ("/card-issuer"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function Bar() {
  return (
    <header className="bar">
      <div className="bar-inner">
        <Link href="/" className="wordmark">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="mark">
            <path d="M5 3v18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M6.5 4 18 8.5 6.5 13Z" fill="currentColor" />
          </svg>
          {org.short}
        </Link>
        <nav aria-label="Pennant">
          <Link href="/apply">Apply</Link>
        </nav>
      </div>
    </header>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => applyDocumentMeta(org, title), [title]);
  return <main>{children}</main>;
}

function Home() {
  return (
    <Page title={CARD_NAME}>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="card-art" aria-hidden="true">
          <span className="card-art-name">{org.short}</span>
          <span className="card-art-chip" />
          <span className="card-art-number">•••• 0000</span>
        </div>
        <h1 id="hero-heading">The {CARD_NAME}</h1>
        <p className="lede">
          One card, no annual fee. Apply in a few minutes. If your bank has already checked who you
          are, you can use that instead of uploading documents.
        </p>
        <Link href="/apply" className="button primary">
          Apply now
        </Link>
      </section>
      <p className="muted small">
        <a href={appUrl("welcome")}>All demo apps</a>
      </p>
    </Page>
  );
}

function ApplyPage() {
  return (
    <Page title="Apply">
      <Apply />
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <h1>Page not found</h1>
      <Link href="/">Go to the {CARD_NAME}</Link>
    </Page>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <TrustBanner />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <Bar />
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/apply" component={ApplyPage} />
          <Route component={NotFound} />
        </Switch>
      </Router>
    </DemoTrust>
  );
}
