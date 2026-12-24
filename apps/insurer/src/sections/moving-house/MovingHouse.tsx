// AUTHORED-BY Claude Opus 5.6
/**
 * Alex's car policy at Wrenfield (moving-house demo, step 6): where the car is kept, before and
 * now, and what that does to the rating area and the (illustrative) premium.
 */
import "./moving-house.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { type OrgFile, openFile } from "@mortgage/content/moving-house/org-file";
import { movingHouseStart } from "@mortgage/content/moving-house/pages";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { Shell } from "../../screens/Shell.tsx";

const HOLDER = "insurer" as const;
const { usePodState } = createPodHooks({ events: { onEvent, onReset }, refusalOf });
const load = () => openFile({ note, podFetch, ready, setDay }, HOLDER);

function File({ file }: { file: OrgFile }) {
  return (
    <>
      {file.staleSince === undefined ? null : (
        <div role="alert" className="mh-held-alert" data-testid="mh-held-stale">
          <p>
            <strong>This address is out of date.</strong>
          </p>
          <p>
            You changed it on {file.staleSince}. We asked your data vault for the new address and it
            refused, because you withdrew our access. Tell us where the car is kept so your cover
            stays right.
          </p>
        </div>
      )}
      <div className="mh-held-change" data-testid="mh-held-change">
        {file.was === undefined ? null : (
          <>
            <p className="mh-held-was">
              <span>Before</span>
              <s>{file.was[0]}</s>
            </p>
            <span aria-hidden="true" className="mh-held-arrow">
              →
            </span>
          </>
        )}
        <div className="mh-held-now">
          <span>{file.staleSince === undefined ? "Now" : "Still on file"}</span>
          <address data-testid="mh-held-address">
            {file.now[0]}
            <br />
            {file.now[1]}
          </address>
        </div>
      </div>
      {file.read ? (
        <p className="mh-held-how">
          Updated {file.since}, read from your data vault with your permission. No form, no call.
        </p>
      ) : (
        <p className="mh-held-how">
          On file since {file.since}, from: {file.how.toLowerCase()}.
        </p>
      )}
      <h2>What this does to your policy</h2>
      <ul className="mh-held-tiles">
        {file.rows.map((row) => (
          <li key={row.label}>
            <span>{row.label}</span>
            {row.was !== undefined && row.was !== row.now ? <s>{row.was}</s> : null}
            <strong>{row.now}</strong>
            {row.was !== undefined && row.was === row.now ? <em>No change</em> : null}
          </li>
        ))}
      </ul>
      <p className="mh-held-note">
        Illustrative premium, not a quote. We rate a car by the ZIP code where it is kept.
      </p>
      <h2>Addresses on this policy</h2>
      <ol className="mh-held-history" data-testid="mh-held-history">
        {file.history.map((line) => (
          <li key={line.at}>
            <strong>{line.line}</strong>
            <span>{line.at}</span>
            <span>{line.how}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

export function MovingPolicies() {
  const { outcome } = usePodState(load, [HOLDER]);
  const opened = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <Shell stage={undefined} page="Car policy: where the car is kept">
      <div className="mh-held">
        <h1>Your car policy</h1>
        <p>Larkspur Tern, blue. We rate the car by where it is kept overnight.</p>
        {outcome.state === "loading" ? <p role="status">Opening the record…</p> : null}
        {outcome.state === "error" ? <p role="alert">{outcome.message}</p> : null}
        {opened?.file !== undefined && opened.refused ? (
          <p role="alert" className="mh-held-alert">
            <strong>Your data vault refused our request.</strong> You have not given Wrenfield
            permission to read the new address, so your policy below is unchanged.
          </p>
        ) : null}
        {opened !== undefined && opened.file === undefined ? (
          <p data-testid="mh-not-started">
            Nothing on file for Alex yet. <a href={movingHouseStart()}>Start in Alex's wallet</a>
          </p>
        ) : null}
        {opened?.file === undefined ? null : <File file={opened.file} />}
      </div>
    </Shell>
  );
}
