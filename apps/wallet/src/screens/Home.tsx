// AUTHORED-BY Claude Opus 5.5
import { MORTGAGE_HOLDER } from "@mortgage/content/mortgage/mount";
import { HOLDERS } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { Link } from "wouter";
import { Screen } from "../App.tsx";
import { HolderSwitcher } from "../components/HolderSwitcher.tsx";
import { Icon } from "../components/Icon.tsx";
import { Loading, Problem } from "../components/ui.tsx";
import { longDate } from "../explain.ts";
import { type DrawerItem, readDrawers, readGrants, readRequests } from "../pod-data.ts";
import { usePodData, useWallet } from "../runtime.tsx";

/**
 * The vault's own bookkeeping: these drawers open on the screen that explains them. Those screens
 * read the mortgage only, so another holder's drawers list what is in them.
 */
const EXPLAINED: Readonly<Record<string, readonly [href: string, label: string]>> = {
  "consents/": ["/activity", "See your consent history"],
  "inbox/": ["/requests", "See who has asked"],
  "policies/": ["/sharing", "See who you share with"],
};

/** What a drawer holds: a link where the wallet has a page for it. */
function Contents({ items }: { items: readonly DrawerItem[] }) {
  return items.map((item) => (
    <li key={item.path}>
      {item.href === undefined ? item.label : <Link href={item.href}>{item.label}</Link>}
    </li>
  ));
}

/** Home: the pod's drawers and how much each holds, read from the pod's own listing. */
export function Home() {
  const { day, holder, world } = useWallet();
  const shown = HOLDERS[holder];
  const drawers = usePodData(readDrawers);
  const summary = usePodData(async (w) => {
    const [requests, grants] = await Promise.all([readRequests(w), readGrants(w)]);
    return {
      active: grants.filter((grant) => grant.record.state === "active").length,
      waiting: requests.filter((item) => !item.answered).length,
    };
  });
  const calendar = world().calendar;
  const inMortgage = holder === MORTGAGE_HOLDER.id;
  const explained = (path: string) => (inMortgage ? EXPLAINED[path] : undefined);
  return (
    <Screen title="Your data vault" page={null}>
      <p className="lede">
        {shown.kind === "business"
          ? `Everything ${shown.name} keeps is in one data vault it controls, operated by ${shown.operator ?? "its owner"}.`
          : `${shown.short}, everything below is in one data vault you control.`}{" "}
        Today is {longDate(new Date(`${calendar.date(day)}T00:00:00Z`))}.
      </p>
      <HolderSwitcher />
      {/* Both counts are of the mortgage's requests and agreements, so nobody else is shown them. */}
      {!inMortgage ? null : (
        <div className="tiles">
          <Link href="/requests" className="tile">
            <span className="tile-n">{summary.data?.waiting ?? "–"}</span>
            <span className="tile-l">waiting for you</span>
          </Link>
          <Link href="/sharing" className="tile">
            <span className="tile-n">{summary.data?.active ?? "–"}</span>
            <span className="tile-l">sharing now</span>
          </Link>
        </div>
      )}
      <section className="card" aria-labelledby="drawers-heading">
        <h2 id="drawers-heading">Drawers</h2>
        {drawers.error !== undefined ? <Problem error={drawers.error} /> : null}
        {drawers.data === undefined && drawers.error === undefined ? (
          <Loading what="your drawers" />
        ) : null}
        {drawers.data !== undefined ? (
          <ul className="drawers">
            {drawers.data.map((drawer) => (
              <li key={drawer.path}>
                <details>
                  <summary>
                    <span className="drawer-label">{drawer.label}</span>
                    <span className="drawer-count">
                      {drawer.count} {drawer.count === 1 ? "item" : "items"}
                    </span>
                  </summary>
                  <ul className="drawer-items">
                    {explained(drawer.path) === undefined ? (
                      <Contents items={drawer.items} />
                    ) : (
                      <li>
                        <Link href={explained(drawer.path)?.[0] ?? "/"}>
                          {explained(drawer.path)?.[1]}
                        </Link>
                      </li>
                    )}
                    {drawer.subfolders.map((folder) => (
                      <li key={folder.path}>
                        <span className="folder">{folder.label}</span>
                        <ul>
                          <Contents items={folder.items} />
                        </ul>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      {!inMortgage ? null : (
        <section className="card prove-card" aria-labelledby="prove-heading">
          <h2 id="prove-heading">Prove without sharing records</h2>
          <p>
            Compare lenders without showing your exact figures. If you apply, Juniper asks for
            permission to see the records.
          </p>
          {/* A full navigation: /prove is the one route served cross-origin isolated. */}
          <a className="button primary" href={appUrl("wallet", "prove")}>
            Open Prove <Icon name="chevron-right" />
          </a>
        </section>
      )}
      <p className="more-links">
        <Link href="/activity">Consent history</Link>
      </p>
    </Screen>
  );
}
