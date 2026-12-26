// AUTHORED-BY Claude Opus 5.5
import { DAY, INSURANCE } from "@mortgage/content/mortgage/facts";
import { statusOf } from "@mortgage/content/mortgage/world";
import { CredentialPointer } from "@mortgage/data-model";
import { createDemoCalendar, type DemoCalendar } from "@mortgage/demo-kit/calendar";
import { onEvent, podFetch, ready } from "@mortgage/pod-runtime";
import type { DatasetCore } from "@rdfjs/types";
import { DataFactory } from "n3";
import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";
import { hasWritten, usePodLog } from "../log.ts";
import { podUrl } from "../pods.ts";
import { usePodResource } from "../read.ts";
import { bindState, EVIDENCE_PATH, ISSUED_PATH } from "../view.ts";
import { Refusal, Shell } from "./Shell.tsx";

const asPointer = (url: string, dataset: DatasetCore) =>
  new CredentialPointer(url, dataset, DataFactory);

/** Try to read the evidence back, as Wrenfield. G7 lets it write there, not read. */
function ReadBack() {
  const [status, setStatus] = useState<number | "reading" | undefined>();
  const tryRead = useCallback(() => {
    setStatus("reading");
    statusOf(podFetch, podUrl("alex", EVIDENCE_PATH)).then(setStatus, () => setStatus(0));
  }, []);
  return (
    <section className="card" aria-labelledby="readback-heading">
      <h2 id="readback-heading">Can Wrenfield read it back?</h2>
      <p>
        Wrenfield may put the evidence in your insurance drawer. It may not read the drawer. Try it.
      </p>
      <button type="button" className="secondary" onClick={tryRead} disabled={status === "reading"}>
        Read the evidence as Wrenfield
      </button>
      {typeof status === "number" ? (
        status === 401 || status === 403 ? (
          <Refusal status={status}>
            Wrenfield wrote the evidence but cannot read it back. Your lender and your servicer read
            it under their own grants.
          </Refusal>
        ) : (
          <p className="muted">The data vault answered {status}.</p>
        )
      ) : null}
    </section>
  );
}

export function Evidence() {
  const log = usePodLog();
  const bound = bindState(log) === "bound";
  const issued = hasWritten(log, "insurer", `/${ISSUED_PATH}`);
  const [calendar, setCalendar] = useState<DemoCalendar>();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    // The app initializes the runtime. An empty file needs no dates.
    if (!issued) return;
    void ready().then(({ dayOne }) => setCalendar(createDemoCalendar(dayOne)));
  }, [issued]);
  useEffect(() => {
    // A second tab can replace the evidence. Only refresh Wrenfield's own record.
    return onEvent((event) => {
      if (
        event.source === "pod" &&
        event.pod === "insurer" &&
        event.kind === "write" &&
        event.path === `/${ISSUED_PATH}`
      ) {
        setRevision((value) => value + 1);
      }
    });
  }, []);
  const pointer = usePodResource(
    podUrl("insurer", ISSUED_PATH),
    bound && issued,
    asPointer,
    revision,
  );
  // In this scenario Wrenfield updates the clause on the transfer notice date.
  const revised =
    pointer.phase === "ok" && calendar?.dayOf(pointer.value.asOf) === DAY.transferNotice;
  return (
    <Shell stage={3} page="Evidence of insurance">
      <p className="eyebrow">{bound ? "Coverage bound" : "Before binding"}</p>
      <h1>Evidence of insurance</h1>
      {!bound ? (
        <p className="lede">
          No policy yet. <Link href="/quote">Go to your quote</Link>
        </p>
      ) : (
        <>
          <p className="lede">
            Policy {INSURANCE.policyNumber}.{" "}
            {revised
              ? "Wrenfield updated the mortgagee after the sale. The policy and coverage dates stayed the same."
              : "Wrenfield signed the evidence and sent it to your vault. Coverage starts at closing."}
          </p>
          <dl className="terms">
            {calendar && (
              <>
                <div>
                  <dt>Coverage starts</dt>
                  <dd>{calendar.date(DAY.closing)}</dd>
                </div>
                <div>
                  <dt>Coverage ends</dt>
                  <dd>{calendar.date(DAY.closing + 365)}</dd>
                </div>
              </>
            )}
            <div>
              <dt>Mortgagee clause at closing</dt>
              <dd>{INSURANCE.mortgageeClause}</dd>
            </div>
            {revised && (
              <div>
                <dt>Mortgagee clause after sale</dt>
                <dd>{INSURANCE.mortgageeClauseAfterSale}</dd>
              </div>
            )}
            {pointer.phase === "ok" ? (
              <>
                <div>
                  <dt>Written to</dt>
                  <dd className="mono">{pointer.value.url}</dd>
                </div>
                <div>
                  <dt>{revised ? "Updated evidence issued" : "Evidence issued"}</dt>
                  <dd>{pointer.value.asOf.toISOString().slice(0, 10)}</dd>
                </div>
                <div>
                  <dt>Fingerprint (SHA-256)</dt>
                  <dd className="mono">{pointer.value.sha256.slice(0, 16)}…</dd>
                </div>
              </>
            ) : null}
          </dl>
          <p className="muted">
            Wrenfield records the issue date, destination and fingerprint. Anyone with permission
            can check the latest evidence at the same address.
          </p>
          <ReadBack />
        </>
      )}
    </Shell>
  );
}
