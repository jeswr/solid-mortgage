// AUTHORED-BY Claude Opus 5.6
/**
 * The county treasurer's record of a parcel's owner (moving-house demo, step 5): where the next
 * tax bill goes, before and now, and the check against the parcel record that catches "Apt 3".
 */
import "./moving-house.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { type OrgFile, openFile } from "@mortgage/content/moving-house/org-file";
import { movingHouseStart } from "@mortgage/content/moving-house/pages";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect } from "react";
import { treasurer } from "../../org.ts";

const HOLDER = "county" as const;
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
            Alex changed it on {file.staleSince}. We asked for the new address and Alex's data vault
            refused, because Alex withdrew our access.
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
          Updated {file.since}, read from Alex's data vault with Alex's permission. No form.
        </p>
      ) : (
        <p className="mh-held-how">
          On file since {file.since}, from: {file.how.toLowerCase()}.
        </p>
      )}
      {file.check === undefined ? null : (
        <div
          className={file.check.ok ? "mh-held-check ok" : "mh-held-check"}
          data-testid="mh-held-check"
        >
          <strong>{file.check.title}</strong>
          <p>{file.check.text}</p>
        </div>
      )}
      <h2>What this changes</h2>
      <table className="mh-held-rows">
        <thead>
          <tr>
            <th scope="col">Treasurer's system</th>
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
      <p className="mh-held-note">
        Illustrative amount. The mortgage servicer pays this bill from escrow, and the owner is sent
        a copy.
      </p>
      <h2>Addresses on file</h2>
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

export function MovingTreasurer() {
  useEffect(() => applyDocumentMeta(treasurer, "Tax bill address"), []);
  const { outcome } = usePodState(load, [HOLDER]);
  const opened = outcome.state === "ok" ? outcome.value : undefined;
  return (
    <div className="mh-held">
      <h1>Tax bill address</h1>
      <p>Parcel 010-204417-00. Owner: Alex Rivera.</p>
      {outcome.state === "loading" ? <p role="status">Opening the record…</p> : null}
      {outcome.state === "error" ? <p role="alert">{outcome.message}</p> : null}
      {opened?.file !== undefined && opened.refused ? (
        <p role="alert" className="mh-held-alert">
          <strong>Alex's data vault refused our request.</strong> Alex has not given the treasurer
          permission to read the new address, so the record below is unchanged.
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
