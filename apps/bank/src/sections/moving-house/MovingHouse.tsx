// AUTHORED-BY Claude Opus 5.6
/**
 * Alex's address in Alder's online banking (moving-house demo): updated when Alex shared the
 * record, and out of date once Alex has withdrawn access and changed it again.
 */
import "./moving-house.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { type OrgFile, openFile } from "@mortgage/content/moving-house/org-file";
import { movingHouseStart } from "@mortgage/content/moving-house/pages";
import { ORGS } from "@mortgage/content/orgs";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect } from "react";

const HOLDER = "bank" as const;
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
            You changed your address on {file.staleSince}. We asked your data vault for the new one
            and it refused, because you withdrew our access. We keep this record, marked out of
            date, and will not post anything to it.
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
          Read from your data vault on {file.since}, with your permission at the time. No form, no
          branch visit.
        </p>
      ) : (
        <p className="mh-held-how">
          On file since {file.since}, from: {file.how.toLowerCase()}.
        </p>
      )}
      <table className="mh-held-rows">
        <thead>
          <tr>
            <th scope="col">What we use it for</th>
            <th scope="col">Before</th>
            <th scope="col">Now</th>
          </tr>
        </thead>
        <tbody>
          {file.rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td data-label="Before">{row.was}</td>
              <td data-label="Now">
                <strong>{row.now}</strong>
                {row.was !== undefined && row.was === row.now ? (
                  <span className="mh-held-same"> No change</span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Address history</h2>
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

export function MovingAddressOnFile() {
  useEffect(() => applyDocumentMeta(ORGS[HOLDER], "Address on file"), []);
  const { outcome } = usePodState(load, [HOLDER]);
  const opened = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <div className="mh-held">
      <h1>Address on file</h1>
      <p>Alex Rivera, customer since 2019.</p>
      {outcome.state === "loading" ? <p role="status">Opening the record…</p> : null}
      {outcome.state === "error" ? <p role="alert">{outcome.message}</p> : null}
      {opened?.file !== undefined && opened.refused ? (
        <p role="alert" className="mh-held-alert">
          <strong>Your data vault refused our request.</strong> You have not given Alder permission
          to read the new address.
        </p>
      ) : null}
      {opened !== undefined && opened.file === undefined ? (
        <p data-testid="mh-not-started">
          Nothing on file for Alex yet. <a href={movingHouseStart()}>Start in Alex's wallet</a>
        </p>
      ) : null}
      {opened?.file === undefined ? null : <File file={opened.file} />}
    </div>
  );
}
