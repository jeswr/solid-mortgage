// AUTHORED-BY Claude Opus 5.5

import { BANK_ANALYST } from "@mortgage/content/business-kyb/facts";
import { isBusinessKybPage } from "@mortgage/content/business-kyb/pages";
import { BORROWER } from "@mortgage/content/mortgage/facts";
import { isSmallBusinessLoanPage } from "@mortgage/content/small-business-loan/pages";
import {
  isSmallDollarPage,
  smallDollarPersona,
} from "@mortgage/content/small-dollar-lending/pages";
import { HOLDERS } from "@mortgage/demo-kit/holders";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { useEffect } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useLocation } from "wouter";
import { org } from "./org.ts";
import { usePods } from "./pods.tsx";
import { AccountDetail } from "./screens/AccountDetail.tsx";
import { Accounts } from "./screens/Accounts.tsx";
import { Connected } from "./screens/Connected.tsx";
import { Share } from "./screens/Share.tsx";
import { sections } from "./sections/index.ts";

/** The router base: Vite's `base` without its trailing slash ("/bank"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface NavItem {
  href: string;
  label: string;
  match: (path: string) => boolean;
}

const NAV: readonly NavItem[] = [
  {
    href: "/",
    label: "Accounts",
    match: (path: string) => path === "/" || path.startsWith("/accounts"),
  },
  { href: "/share", label: "Share", match: (path: string) => path === "/share" },
  {
    href: "/connected",
    label: "Connected services",
    match: (path: string) => path === "/connected",
  },
];

/** The two pages Maya has at Alder Bank in the lending demo. */
const LENDING_NAV: readonly NavItem[] = sections
  .filter((section) => section.demo === "small-dollar-lending")
  .map(({ path, title }) => ({
    href: `/${path}`,
    label: title,
    match: (at) => at === `/${path}`,
  }));

/**
 * The links in the header, and where the wordmark goes. Accounts, sharing and connected services
 * are Alex's, in the mortgage; a page of another demo shows only that demo's own pages.
 */
function useNav(): { home: string; items: readonly NavItem[] } {
  const [location] = useLocation();
  const search = globalThis.location?.search ?? "";
  const demo = isSmallDollarPage(`/bank${location}`, "bank", search)
    ? "small-dollar-lending"
    : sections.find((section) => `/${section.path}` === location)?.demo;
  if (demo === undefined) return { home: "/", items: NAV };
  const first = sections.find((section) => section.demo === demo);
  return {
    home: `/${first?.path ?? ""}`,
    items: demo === "small-dollar-lending" ? LENDING_NAV : [],
  };
}

/**
 * Who the bank shows as signed in on this page: on the due diligence pages (business KYB under
 * `kyb/`) the bank's own analyst; on business banking (the small business loan, `business/`)
 * Northwind, whose pod Jordan Blake operates; on the
 * small-dollar lending pages (`lending/`) Maya; elsewhere Alex, the registry's persona. Returns
 * `undefined` for Alex, so the banner keeps the registry's own line.
 */
function usePagePersona(): { name: string; role?: string; staff?: true } | undefined {
  const [location] = useLocation();
  const path = `/bank${location}`;
  if (isBusinessKybPage(path, "bank")) return { ...BANK_ANALYST, staff: true };
  if (isSmallBusinessLoanPage(path, "bank")) {
    const { name, operator } = HOLDERS.northwind;
    return { name: operator ?? name, role: `for ${name}` };
  }
  // The lending demo also claims a page whose query names its tour.
  if (isSmallDollarPage(path, "bank", globalThis.location?.search ?? "")) {
    return smallDollarPersona("online banking");
  }
  return undefined;
}

function BankTrustBanner() {
  const business = usePagePersona();
  if (business === undefined) return <TrustBanner />;
  const { name, role } = business;
  return <TrustBanner signedInAs={role === undefined ? { name } : { name, role }} />;
}

function TopNav() {
  const [location] = useLocation();
  const business = usePagePersona();
  const { home, items } = useNav();
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <Link
          href={home}
          className="wordmark"
          aria-label={home === "/" ? "Alder Bank, accounts" : "Alder Bank"}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path
              d="M12 3c-3 3-4.5 6-4.5 9a4.5 4.5 0 0 0 9 0c0-3-1.5-6-4.5-9zM12 8v13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          Alder Bank
        </Link>
        {items.length === 0 ? null : (
          <nav aria-label="Online banking">
            <ul>
              {items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} aria-current={item.match(location) ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <p className="signed-in">
          <span className="sr-only">Signed in as </span>
          {business === undefined ? (
            BORROWER.name
          ) : (
            <>
              {business.name}
              {business.role === undefined ? null : business.staff === true ? (
                `, ${business.role}`
              ) : (
                <span className="sr-only"> {business.role}</span>
              )}
            </>
          )}
        </p>
      </div>
    </header>
  );
}

function NotFound() {
  useEffect(() => applyDocumentMeta(org, "Page not found"), []);
  return (
    <div className="page">
      <h1>We could not find that page</h1>
      <p>
        <Link href="/">Go to your accounts</Link>
      </p>
    </div>
  );
}

function Connecting() {
  const pods = usePods();
  if (pods !== null) return null;
  return (
    <p className="connecting" role="status">
      Connecting to the data vaults in this browser…
    </p>
  );
}

/** `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`). */
export function App({ hook }: { hook?: BaseLocationHook }) {
  return (
    <DemoTrust org={org}>
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <BankTrustBanner />
        <TopNav />
        <main id="main">
          <Connecting />
          <Switch>
            <Route path="/" component={Accounts} />
            <Route path="/accounts/:last4">
              {(params) => <AccountDetail last4={params.last4} />}
            </Route>
            <Route path="/share" component={Share} />
            <Route path="/connected" component={Connected} />
            {sections.map((section) => (
              <Route key={section.path} path={`/${section.path}`} component={section.Component} />
            ))}
            <Route component={NotFound} />
          </Switch>
        </main>
        <footer className="footer">
          <p>Alder Bank is fictional. Accounts, balances and transactions are simulated.</p>
          <a href={appUrl("welcome")}>All demo apps</a>
        </footer>
      </Router>
    </DemoTrust>
  );
}
