// AUTHORED-BY Claude Opus 5.5
/**
 * `/welcome/journey`: the access log page, "journey ledger" in the code (design.md §c.5, the tour's last step and the Lens's
 * ledger link). The ledger itself is the `<journey-ledger>` element from @mortgage/lens, fed from
 * the pods' request log in this browser; this page owns only the frame around it and the calls to
 * action. `/welcome/ledger` redirects here.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ExternalIcon } from "../components/icons.tsx";
import { homeSection } from "../components/Layout.tsx";
import { DEMOS } from "../demos.ts";
import { startTourFresh, tourUrl } from "../demos-links.ts";
import type { GrantOnRecord } from "../guided-tour.ts";
import { LenderQuestions } from "../mortgage/LenderQuestions.tsx";
import { applyMeta, LINKS, MEETING_HINT } from "../site.ts";

const STATE_WORDS: Readonly<Record<GrantOnRecord["state"], string>> = {
  active: "Active",
  expired: "Expired",
  revoked: "Withdrawn",
};

const AND = new Intl.ListFormat("en-US");

export function Ledger() {
  useEffect(() => applyMeta("Access log"), []);
  const flagship = DEMOS.find((demo) => demo.tour !== undefined);
  const ledgerRef = useRef<HTMLDivElement>(null);
  const [hasEntries, setHasEntries] = useState(false);
  const [grants, setGrants] = useState<readonly GrantOnRecord[]>([]);
  useEffect(() => {
    const mount = ledgerRef.current;
    if (mount === null) return;
    let live = true;
    let stop: (() => void) | undefined;
    const pods = import("../guided-tour.ts");
    const refreshPermissions = () => {
      if (!live) return;
      pods
        .then((loaded) => loaded.readGrantsOnRecord())
        .then((records) => live && setGrants(records))
        .catch((error: unknown) =>
          console.error("welcome: the grants on record did not load", error),
        );
    };
    refreshPermissions();
    pods
      .then((loaded) =>
        loaded.mountJourneyLedger(
          mount,
          (has) => {
            if (!live) return;
            setHasEntries(has);
            if (!has) setGrants([]);
          },
          refreshPermissions,
        ),
      )
      .then((unmount) => {
        if (live) stop = unmount;
        else unmount();
      })
      .catch((error: unknown) => console.error("welcome: the journey ledger did not load", error));
    return () => {
      live = false;
      stop?.();
    };
  }, []);
  // The new servicer is only ever connected after the closing and the sale.
  const closed = grants.some((grant) => grant.code === "G8");
  const open = grants.filter((grant) => grant.state === "active");
  return (
    <div className="page">
      <div className="page__inner">
        <p className="breadcrumb">
          <Link href="/">All demos</Link>
        </p>
        <header className="page__header">
          <p className="eyebrow">End of the journey</p>
          <h1>Access log</h1>
          <p className="page__lead">
            {!closed
              ? "The mortgage demo ends here."
              : "Alex has the house and a record of who read what."}{" "}
            The examiner view shows logged events. A reviewer still needs to check the contents,
            timing and delivery of each notice.
          </p>
          <a href="#lender-questions">Questions a lender asks</a>
        </header>

        {/* The journey ledger renders into the inner element; the tour's last step points here. */}
        <div
          id="journey-ledger"
          className="ledger-mount"
          data-journey-ledger-mount=""
          data-tour="journey-ledger"
        >
          {hasEntries ? null : (
            <div className="ledger-mount__placeholder">
              <p className="ledger-mount__title">
                The log appears here after you run the mortgage demo.
              </p>
              <p>
                Take the guided tour in this browser, and this page will show who read what, under
                which grant, and what never left the vault.
              </p>
            </div>
          )}
          <div ref={ledgerRef} />
        </div>

        {grants.length === 0 ? null : (
          <section className="grants-on-record" aria-labelledby="grants-on-record">
            <h2 id="grants-on-record">Grants on record in Alex's vault</h2>
            <p>
              <strong>
                Alex gave {grants.length} {grants.length === 1 ? "permission" : "permissions"}.{" "}
                {open.length} still {open.length === 1 ? "stands" : "stand"}
                {open.length === 0 ? "" : `: ${AND.format(open.map((grant) => grant.to))}`}.
              </strong>
            </p>
            <p>
              The table lists the main recipient of each permission. “Last recorded” is the date of
              the latest consent record. For an expired permission, it shows when the wallet marked
              the permission as expired.
            </p>
            {grants.some(({ code }) => code === "G4") && (
              <p>
                Juniper’s permission also names Castellan for income and assets and Quillon for the
                credit authorization. Quillon already has a separate permission for the credit
                summary. That adds one more organization to the count.
              </p>
            )}
            <table>
              <thead>
                <tr>
                  <th scope="col">Given to</th>
                  <th scope="col">For</th>
                  <th scope="col">State</th>
                  <th scope="col">Last recorded</th>
                </tr>
              </thead>
              <tbody>
                {grants.map((grant) => (
                  <tr key={grant.code} data-grant={grant.code} data-state={grant.state}>
                    <th scope="row">{grant.to}</th>
                    <td>{grant.name}</td>
                    <td>{STATE_WORDS[grant.state]}</td>
                    <td>{grant.when}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <LenderQuestions />

        <section className="cta-row" aria-labelledby="ledger-next">
          <h2 id="ledger-next" className="visually-hidden">
            What next
          </h2>
          <ul>
            {flagship?.tour === undefined ? null : (
              <li>
                <a
                  href={tourUrl(flagship.tour)}
                  onClick={startTourFresh}
                  onAuxClick={startTourFresh}
                  className="button button--primary"
                >
                  Start the mortgage demo again
                </a>
              </li>
            )}
            <li>
              <a href={homeSection("demos")} className="button button--secondary">
                See the other demos
              </a>
            </li>
            <li>
              <a
                href={LINKS.meeting}
                aria-describedby="meeting-date"
                className="button button--secondary"
                rel="noopener"
              >
                Register for the weekly meeting <ExternalIcon />
              </a>
            </li>
            <li>
              <a href={LINKS.forum} className="button button--secondary" rel="noopener">
                Join the forum <ExternalIcon />
              </a>
            </li>
          </ul>
          <p id="meeting-date">{MEETING_HINT}</p>
        </section>
      </div>
    </div>
  );
}
