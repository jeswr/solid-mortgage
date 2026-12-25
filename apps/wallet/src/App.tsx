// AUTHORED-BY Claude Opus 5.5
import { DEFAULT_HOLDER, HOLDERS, type HolderId } from "@mortgage/demo-kit/registry";
import { applyDocumentMeta, DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, type RefObject, Suspense, useEffect, useRef } from "react";
import { type BaseLocationHook, Link, Route, Router, Switch, useLocation } from "wouter";
import { Icon } from "./components/Icon.tsx";
import { DidNotOpen, ScreenBoundary } from "./components/Trouble.tsx";
import { recordHolder } from "./holder.ts";
import { org } from "./org.ts";
import { useDemoLocation } from "./page-demo.ts";
import { useWallet, WalletProvider } from "./runtime.tsx";
import { Activity } from "./screens/Activity.tsx";
import { DocumentDetail, Documents } from "./screens/Documents.tsx";
import { Home } from "./screens/Home.tsx";
import { Inbox } from "./screens/Inbox.tsx";
import { PaperPage } from "./screens/PaperPage.tsx";
import { Prove } from "./screens/Prove.tsx";
import { Requests } from "./screens/Requests.tsx";
import { Sharing } from "./screens/Sharing.tsx";
import { currentTab, sections, tabsFor } from "./sections/index.ts";

/** The router base: Vite's `base` without its trailing slash ("/wallet"). */
export const ROUTER_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** The bottom menu: the screens of the demo the page belongs to (sections/index.ts). */
function TabBar() {
  const [location] = useLocation();
  const { holder } = useWallet();
  const tabs = tabsFor(location, holder);
  if (tabs.length === 0) return null;
  const current = currentTab(tabs, location);
  return (
    <nav className="tabbar" aria-label="Wallet" data-tour-footer="">
      {tabs.map((tab) => {
        const inside = (
          <>
            <Icon name={tab.icon} />
            <span>{tab.label}</span>
          </>
        );
        const here = tab === current ? "page" : undefined;
        return tab.load ? (
          <a
            key={tab.href}
            href={appUrl("wallet", tab.href.slice(1))}
            className="tab"
            aria-current={here}
          >
            {inside}
          </a>
        ) : (
          <Link key={tab.href} href={tab.href} className="tab" aria-current={here}>
            {inside}
          </Link>
        );
      })}
    </nav>
  );
}

/** A new screen starts at its top: the device (the page, on a phone) keeps its scroll otherwise. */
function ScrollToTop({ device }: { device: RefObject<HTMLDivElement | null> }) {
  const [location] = useLocation();
  const shown = useRef(location);
  useEffect(() => {
    if (shown.current === location) return;
    shown.current = location;
    if (device.current !== null) device.current.scrollTop = 0;
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }, [device, location]);
  return null;
}

/**
 * The part of the device that scrolls. Without a menu (the carer's page) it can hold nothing to
 * tab to, so it takes focus itself: the keyboard could not scroll it otherwise.
 */
function DeviceScreen({ children }: { children: ReactNode }) {
  const device = useRef<HTMLDivElement>(null);
  const [location] = useLocation();
  const { holder } = useWallet();
  const menu = tabsFor(location, holder).length > 0;
  return (
    <div className="device-screen" ref={device} {...(menu ? {} : { tabIndex: 0 })}>
      <ScrollToTop device={device} />
      {children}
      <TabBar />
    </div>
  );
}

/** A screen inside the device: its title bar, content and the tab bar. */
export function Screen({
  title,
  page,
  children,
  back,
}: {
  title: string;
  /** The document title's page part; defaults to `title`, `null` for the app's own title. */
  page?: string | null;
  children: ReactNode;
  back?: { href: string; label: string };
}) {
  useEffect(
    () => (page === null ? applyDocumentMeta(org) : applyDocumentMeta(org, page ?? title)),
    [page, title],
  );
  return (
    <>
      <header className="titlebar">
        {back === undefined ? (
          <span className="brand" aria-hidden="true">
            <Icon name="cairn" /> Cairn
          </span>
        ) : (
          <Link href={back.href} className="back">
            <Icon name="chevron-left" /> {back.label}
          </Link>
        )}
        <h1>{title}</h1>
      </header>
      <main className="content" id="main">
        {children}
      </main>
    </>
  );
}

function NotFound() {
  const [location] = useLocation();
  const { holder } = useWallet();
  const start = tabsFor(location, holder)[0]?.href ?? "/";
  return (
    <Screen title="Nothing here" page="Not found">
      <section className="card">
        <p>This screen is not part of Cairn.</p>
        <Link href={start} className="button primary">
          Go to your data vault
        </Link>
      </section>
    </Screen>
  );
}

/**
 * The simulated sign-in line: the registry's persona (Alex) while the wallet shows Alex's pod,
 * else the holder it shows ("Jordan Blake, for Northwind Logistics LLC").
 */
function HolderTrustBanner() {
  return <BannerFor holder={useWallet().holder} />;
}

function BannerFor({ holder }: { holder: HolderId }) {
  if (holder === org.actsAs) return <TrustBanner />;
  const shown = HOLDERS[holder];
  return (
    <TrustBanner
      signedInAs={
        shown.operator === undefined
          ? { name: shown.name }
          : { name: shown.operator, role: `for ${shown.name}` }
      }
    />
  );
}

/** The page when the wallet itself could not start: still under the banner, with a way to retry. */
export function StartFailed({ holder }: { holder: HolderId }) {
  useEffect(() => applyDocumentMeta(org), []);
  return (
    <DemoTrust org={org}>
      <BannerFor holder={holder} />
      <div className="device">
        <div className="device-screen">
          <DidNotOpen />
        </div>
      </div>
    </DemoTrust>
  );
}

/** The screens' own boundary: the banner and the menu stay when a screen fails to open. */
function Screens({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return (
    <ScreenBoundary at={location}>
      <Suspense fallback={null}>{children}</Suspense>
    </ScreenBoundary>
  );
}

/** Keeps the shown holder in the address bar as the visitor moves between screens. */
function HolderInUrl({ demoHolder }: { demoHolder: HolderId }) {
  const { holder } = useWallet();
  const [location] = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-record after each route change.
  useEffect(() => recordHolder(holder, demoHolder), [holder, demoHolder, location]);
  return null;
}

/**
 * `hook` swaps the browser location for another (tests pass wouter's `memoryLocation`).
 * `holder` is the holder shown first and `demoHolder` the current demo's (src/holder.ts).
 */
export function App({
  hook,
  started,
  settled,
  holder = DEFAULT_HOLDER,
  demoHolder = DEFAULT_HOLDER,
}: {
  hook?: BaseLocationHook;
  started: Promise<unknown>;
  settled?: Promise<unknown>;
  holder?: HolderId;
  demoHolder?: HolderId;
}) {
  return (
    <DemoTrust org={org}>
      <WalletProvider
        started={started}
        holder={holder}
        {...(settled === undefined ? {} : { settled })}
      >
        <HolderTrustBanner />
        <Router {...(hook === undefined ? { base: ROUTER_BASE, hook: useDemoLocation } : { hook })}>
          {hook === undefined ? <HolderInUrl demoHolder={demoHolder} /> : null}
          <div className="device">
            <DeviceScreen>
              <Screens>
                <Switch>
                  <Route path="/" component={Home} />
                  <Route path="/documents" component={Documents} />
                  <Route path="/documents/:name">
                    {(params) => <DocumentDetail name={params.name} />}
                  </Route>
                  <Route path="/papers/*">
                    {(params) => <PaperPage path={params["*"] ?? ""} />}
                  </Route>
                  <Route path="/requests" component={Requests} />
                  <Route path="/sharing" component={Sharing} />
                  <Route path="/activity" component={Activity} />
                  <Route path="/inbox" component={Inbox} />
                  <Route path="/prove" component={Prove} />
                  {sections.map((section) => (
                    <Route
                      key={section.path}
                      path={`/${section.path}`}
                      component={section.Component}
                    />
                  ))}
                  <Route component={NotFound} />
                </Switch>
              </Screens>
            </DeviceScreen>
          </div>
        </Router>
      </WalletProvider>
    </DemoTrust>
  );
}
