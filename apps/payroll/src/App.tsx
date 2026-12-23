// AUTHORED-BY Claude Opus 5.5
import { EMPLOYMENT } from "@mortgage/content/small-dollar-lending/facts";
import {
  isSmallDollarPage,
  smallDollarPersona,
} from "@mortgage/content/small-dollar-lending/mount";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { useEffect } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useLocation } from "wouter";
import { Icon, type IconName } from "./components.tsx";
import { org } from "./org.ts";
import { usePods } from "./pods.tsx";
import { Dashboard } from "./screens/Dashboard.tsx";
import { Pay } from "./screens/Pay.tsx";
import { Share } from "./screens/Share.tsx";
import { Verifications } from "./screens/Verifications.tsx";
import { sections } from "./sections/index.ts";

/** The router base: Vite's `base` without its trailing slash ("/payroll"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface RailItem {
  href: string;
  icon: IconName;
  label: string;
}

const NAV: readonly RailItem[] = [
  { href: "/", icon: "home", label: "Dashboard" },
  { href: "/pay", icon: "pay", label: "Pay" },
  { href: "/share", icon: "share", label: "Share" },
  { href: "/verifications", icon: "shield", label: "Verifications" },
];

/** Alex's own screens are the mortgage's; another demo's page shows only that page. */
function useRail(): readonly RailItem[] {
  const [location] = useLocation();
  const section = sections.find(({ path }) => location === `/${path}`);
  if (section === undefined) return NAV;
  return [
    section.demo === "moving-house"
      ? { href: `/${section.path}`, icon: "home", label: "Address" }
      : { href: `/${section.path}`, icon: "shield", label: "Verify" },
  ];
}

function Rail() {
  const [location] = useLocation();
  const items = useRail();
  return (
    <nav className="rail" aria-label="Ledgerly">
      <span className="mark" aria-hidden="true">
        L
      </span>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="rail-link"
              aria-current={location === item.href ? "page" : undefined}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function NotFound() {
  useEffect(() => applyDocumentMeta(org, "Not found"), []);
  return (
    <div className="page">
      <h1>We could not find that page</h1>
      <p>
        <Link href="/">Back to your dashboard</Link>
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
  // On a lending page the consumer is Maya, not the mortgage's Alex.
  const lending = isSmallDollarPage(
    globalThis.location.pathname,
    "payroll",
    globalThis.location.search,
  );
  return (
    <DemoTrust org={org}>
      <TrustBanner
        {...(lending ? { signedInAs: smallDollarPersona("employee self-service") } : {})}
      />
      <Router {...(hook === undefined ? { base: ROUTER_BASE } : { hook })}>
        <div className="shell">
          <Rail />
          <div className="workspace">
            <header className="topbar">
              <span className="brand">
                Ledgerly <span className="brand-sub">Payroll</span>
              </span>
              <span className="employer">
                {lending ? EMPLOYMENT.employerName : "Northfield Engineering"}
              </span>
              <a className="all-apps" href={appUrl("welcome")}>
                All demo apps
              </a>
            </header>
            <main id="main">
              <Connecting />
              <Switch>
                <Route path="/" component={Dashboard} />
                <Route path="/pay" component={Pay} />
                <Route path="/share" component={Share} />
                <Route path="/verifications" component={Verifications} />
                {sections.map((section) => (
                  <Route
                    key={section.path}
                    path={`/${section.path}`}
                    component={section.Component}
                  />
                ))}
                <Route component={NotFound} />
              </Switch>
            </main>
          </div>
        </div>
      </Router>
    </DemoTrust>
  );
}
