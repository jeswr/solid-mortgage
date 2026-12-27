// AUTHORED-BY Claude Opus 5.5
/** Status from Juniper's file and Alex's settlement and transfer documents. */
import { DAY } from "@mortgage/content/mortgage/facts";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { useEffect } from "react";
import { Link } from "wouter";
import { Failure, Loading } from "../components.tsx";
import { org } from "../org.ts";
import { loadLoanFile } from "../pod.ts";
import { calendar, worldOn } from "../runtime.ts";
import { usePod } from "../usePod.ts";
import { demoDate, milestones } from "../view.ts";

const YOUR_MOVE_LINK: Record<string, string> = {
  "Apply with your data vault": "/",
  "Confirm you received the Closing Disclosure": "/disclosures",
  "Tell us you intend to proceed": "/disclosures",
};

export function StatusPage() {
  useEffect(() => applyDocumentMeta(org, "Status"), []);
  const [state] = usePod(() => loadLoanFile(worldOn(DAY.application)));
  const list = state.status === "ready" ? milestones(state.value) : [];
  const outstanding = list.filter((milestone) => milestone.yourMove !== undefined);
  return (
    <>
      <section className="intro">
        <p className="eyebrow">Loan JHL-1001</p>
        <h1>Where your loan stands</h1>
      </section>
      {state.status === "loading" ? <Loading label="Reading your loan file…" /> : null}
      {state.status === "error" ? <Failure error={state.error} /> : null}
      {state.status === "ready" ? (
        <div className="status">
          <section className="panel" aria-labelledby="milestones-heading">
            <h2 id="milestones-heading">Milestones</h2>
            <ol className="milestones">
              {list.map((milestone) => (
                <li key={milestone.label} className={milestone.done ? "is-done" : undefined}>
                  <span className="milestone-mark" aria-hidden="true">
                    {milestone.done ? "✓" : ""}
                  </span>
                  <span>
                    {milestone.label}
                    <span className="sr-only">{milestone.done ? ": done" : ": not yet"}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
          <section className="panel" aria-labelledby="outstanding-heading">
            <h2 id="outstanding-heading">Waiting on you</h2>
            {state.value.sale ? (
              <p>
                Nothing. Your loan has closed. Juniper sold it to {state.value.sale.owner} on{" "}
                {demoDate(calendar(), state.value.sale.date)}.
                {state.value.servicing ? (
                  <>
                    {" "}
                    {state.value.servicing.name}{" "}
                    {state.value.servicing.confirmed ? "collects" : "will collect"} your payments
                    from {demoDate(calendar(), state.value.servicing.date)}.
                  </>
                ) : (
                  " Juniper handles payments."
                )}
              </p>
            ) : state.value.closed ? (
              <p>
                Nothing. Your loan has closed. You can find your signed copies in your data vault.
              </p>
            ) : outstanding.length === 0 ? (
              <p>Nothing right now. Juniper's team is working on the next step.</p>
            ) : (
              <ul className="todo">
                {outstanding.map((milestone) => (
                  <li key={milestone.label}>
                    <Link href={YOUR_MOVE_LINK[milestone.yourMove ?? ""] ?? "/"}>
                      {milestone.yourMove}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="fine">
              This page checks Juniper’s file and the documents in your data vault. Only a servicing
              transfer changes where you send payments.
            </p>
          </section>
        </div>
      ) : null}
    </>
  );
}
