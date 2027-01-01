// AUTHORED-BY Claude Opus 5.5
/**
 * The tabs that carry tour actions: Credit (step 9), Verifications (steps 12 and 23),
 * Conditions (step 16) and Post-closing (step 20). Each button calls the journey function the
 * content README names; each panel shows what the pods returned.
 */
import { DAY, FLOOD, TRANSCRIPTS } from "@mortgage/content/mortgage/facts";
import { latestDecision } from "@mortgage/content/mortgage/history";
import { type DeniedRead, readBankDataAgain } from "@mortgage/content/mortgage/journey";
import { EMPLOYMENT_HOLD, ORDER_HOLD } from "@mortgage/content/mortgage/processing";
import { mortgageProgress } from "@mortgage/content/mortgage/progress";
import { beatsOf, playBeat } from "@mortgage/content/mortgage/steps";
import { TOUR } from "@mortgage/content/mortgage/tour";
import { PodRequestError } from "@mortgage/content/mortgage/world";
import { CreditScoreNotice, LoanTransferNotice, SCHEMA } from "@mortgage/data-model";
import { createUsePodLog } from "@mortgage/demo-kit/react";
import { onEvent, onReset, podUrl } from "@mortgage/pod-runtime";
import { completesStep } from "@mortgage/tour";
import { useEffect, useState } from "react";
import { runOn, worldOn } from "../demo.ts";
import { useDesk, whoLabel } from "../desk.tsx";
import { loanUrl, useLoanFile, useRead } from "../file.tsx";
import { type FiledOrLive, isOk, list, loadOrFiled } from "../pod.ts";
import {
  ActionBar,
  Chip,
  day,
  Facts,
  Mono,
  NotLoaded,
  Panel,
  stateChip,
  TableScroll,
} from "../ui.tsx";
import {
  canDeliverLoan,
  canOrderServices,
  canPullCredit,
  canReadAgain,
  canRefreshAndClear,
  conceptName,
  employmentFreshness,
  lastSegment,
  podPath,
  shortDigest,
  usd,
} from "../view.ts";
import { FiledNote } from "./file.tsx";
import { issuerName } from "./names.ts";

// The demo can explain an interrupted handoff from its log without giving the
// desk read access to Alex's private consent history.
const usePodLog = createUsePodLog({ onEvent, onReset });

/** The desk can have both orders or both notices before the last participating
 * office has finished. Follow the same acknowledgment as the guide on reload. */
function useHandoff(id: "order-services" | "deliver-loan"): boolean {
  const [complete, setComplete] = useState(false);
  useEffect(() => {
    const step = TOUR.find((item) => item.id === id);
    if (!step) return;
    let progress = mortgageProgress();
    const stop = onEvent(
      (event) => {
        if (id === "order-services" ? progress(event)?.[id] : completesStep(step, event))
          setComplete(true);
      },
      { replay: true },
    );
    const reset = onReset(() => {
      progress = mortgageProgress();
      setComplete(false);
    });
    return () => {
      stop();
      reset();
    };
  }, [id]);
  return complete;
}

/** On a retry, finish the interrupted step without sending a second order or repeating a sale. */
async function runStep(step: string) {
  for (const beat of beatsOf(step)) await runOn(beat.day, (world) => playBeat(beat, world));
}

/** A notice Juniper wrote to Alex's vault, or its own file copy once the vault refuses. */
const noticeOrFiled = <T,>(name: string, ctor: Parameters<typeof loadOrFiled<T>>[2]) =>
  loadOrFiled(podUrl("alex", `mortgage/juniper/${name}`), loanUrl(`records/${name}`), ctor, {
    filedIri: loanUrl(`records/${name}`),
  });

/** Step 9. Juniper's own tri-merge pull, and the casefile submission to Castellan. */
export function CreditTab() {
  const file = useLoanFile();
  const { role } = useDesk();
  const read = useRead(() => noticeOrFiled("score-notice", CreditScoreNotice));
  const notice = read?.loaded;
  const report = file.creditReport;
  const median = isOk(report)
    ? report.value.scores.map(({ score }) => score).sort((a, b) => a - b)[1]
    : undefined;
  return (
    <>
      {/* Keep the action above its results. Wrapped headings and notices can push a
          trailing button behind the guide on a phone. */}
      <ActionBar
        tour="desk-credit-aus"
        label="Pull credit and run underwriting"
        who={whoLabel(role)}
        gate={canPullCredit(file.state)}
        step="desk-credit-aus"
        run={async () => {
          await runStep("desk-credit-aus");
          return "Report received from Quillon, score notice written to Alex's data vault, findings received from Castellan.";
        }}
        onDone={file.reload}
      />
      <Panel
        title="Tri-merge credit report"
        aside={<Chip tone="info">Direct from Quillon to Juniper</Chip>}
      >
        <NotLoaded loaded={report} what="credit report" />
        {isOk(report) && (
          <>
            <Facts
              rows={[
                ["Report", <Mono key="r">{report.value.reportNumber}</Mono>],
                ["Held at", <Mono key="u">{podPath(report.url)} (Quillon's data vault)</Mono>],
                ["Permissible purpose", report.value.permissiblePurpose],
                [
                  "Consumer's authorization",
                  <Mono key="a">{podPath(report.value.authorisedByIri)} (Alex's data vault)</Mono>,
                ],
                [
                  "Monthly debt",
                  report.value.totalMonthlyDebtUsd === undefined
                    ? "—"
                    : usd(report.value.totalMonthlyDebtUsd),
                ],
              ]}
            />
            <TableScroll label="Credit scores">
              <table className="grid">
                <caption>
                  Scores from three repositories · Juniper uses the median score of {median}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Repository</th>
                    <th scope="col" className="wide-only">
                      Model
                    </th>
                    <th scope="col" className="num">
                      Score
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.value.scores.map((score) => (
                    <tr key={score.source}>
                      <td>{score.source}</td>
                      <td className="wide-only">{conceptName(score.scoreModel)}</td>
                      <td className="num">
                        <Mono>{score.score}</Mono>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </>
        )}
      </Panel>
      <Panel title="Score disclosure to Alex" aside={stateChip(notice)}>
        <NotLoaded loaded={notice} what="score notice" />
        <FiledNote show={read?.filed} />
        {isOk(notice) && (
          <p>
            <Mono>{podPath(notice.url)}</Mono> · {notice.value.name} · written{" "}
            {day(notice.value.issued)}. The FCRA notice and the scores Juniper used.
          </p>
        )}
      </Panel>
    </>
  );
}

const ORDER_LABEL = {
  appraisal: "Appraisal (through Plumbline, the AMC)",
  "credit-report": "Tri-merge credit report",
  title: "Title search, commitment and settlement",
} as const;

/** What Juniper noted for each check: where the record is, its digest, issuer and as-of date. */
function Pointers() {
  const file = useLoanFile();
  const { calendar } = useDesk();
  const noteDate = calendar.date(DAY.closing);
  return (
    <Panel title="Records checked at source" aside={stateChip(file.pointerList)}>
      <NotLoaded loaded={file.pointerList} what="pointers" />
      {file.pointers.length > 0 && (
        <p className="dim">
          Juniper recorded the signature and revocation status at the time of the check. Open the
          record again for its current status.
        </p>
      )}
      {file.pointers.length > 0 && (
        <TableScroll label="Records checked at source">
          <table className="grid">
            <thead>
              <tr>
                <th scope="col">Credential</th>
                <th scope="col">Issuer</th>
                <th scope="col">As of</th>
                <th scope="col">Checked</th>
                <th scope="col">SHA-256</th>
                <th scope="col">Signature · status</th>
              </tr>
            </thead>
            <tbody>
              {file.pointers.map((pointer) =>
                isOk(pointer) ? (
                  <tr key={pointer.url}>
                    <td data-label="Credential">
                      <Mono>{podPath(pointer.value.url)}</Mono>
                    </td>
                    <td data-label="Issuer">{issuerName(pointer.value.issuerIri)}</td>
                    <td data-label="As of">
                      <Mono>{day(pointer.value.asOf)}</Mono>
                      {lastSegment(pointer.url) === "employment-income" && (
                        <div className="dim">
                          {
                            employmentFreshness(
                              pointer.value.asOf.toISOString().slice(0, 10),
                              noteDate,
                            ).text
                          }
                        </div>
                      )}
                    </td>
                    <td data-label="Checked">
                      <Mono>{day(pointer.value.checkedAt)}</Mono>
                    </td>
                    <td data-label="SHA-256">
                      <Mono>{shortDigest(pointer.value.sha256)}</Mono>
                    </td>
                    <td data-label="Signature · status">
                      <Chip tone={pointer.value.signatureVerified ? "ok" : "warn"}>
                        {pointer.value.signatureVerified ? "verified" : "unchecked"}
                      </Chip>{" "}
                      <Chip tone={pointer.value.statusChecked ? "ok" : "warn"}>
                        {pointer.value.statusChecked ? "not revoked" : "status unchecked"}
                      </Chip>
                    </td>
                  </tr>
                ) : (
                  <tr key={pointer.url}>
                    <td colSpan={6}>
                      <NotLoaded loaded={pointer} what={lastSegment(pointer.url)} />
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </TableScroll>
      )}
    </Panel>
  );
}

const OUTSIDE_THE_VAULT = [
  { ...FLOOD, label: "Flood zone determination", needs: "Address only, outside the data vault" },
  {
    ...TRANSCRIPTS,
    label: "IRS tax transcripts (Form 4506-C)",
    needs: "IRS replies directly to Juniper",
  },
] as const;

function Orders() {
  const file = useLoanFile();
  return (
    <Panel title="Orders">
      <TableScroll label="Orders">
        <table className="grid">
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Order</th>
              <th scope="col">Ordered</th>
              <th scope="col">Status</th>
              <th scope="col">Borrower data</th>
            </tr>
          </thead>
          <tbody>
            {(["credit-report", "appraisal", "title"] as const).map((service) => {
              const order = file.orders[service];
              return (
                <tr key={service}>
                  <td data-label="Service">{ORDER_LABEL[service]}</td>
                  <td data-label="Order">
                    <Mono>{isOk(order) ? order.value.orderNumber : "—"}</Mono>
                  </td>
                  <td data-label="Ordered">
                    <Mono>{isOk(order) ? day(order.value.orderDate) : "—"}</Mono>
                  </td>
                  <td data-label="Status">
                    {isOk(order) ? (
                      order.value.orderStatus === SCHEMA.OrderDelivered ? (
                        <Chip tone="ok">delivered</Chip>
                      ) : (
                        <Chip tone="warn">processing</Chip>
                      )
                    ) : (
                      <Chip tone="idle">not ordered</Chip>
                    )}
                  </td>
                  <td data-label="Borrower data" className="dim">
                    {service === "credit-report"
                      ? "Alex's authorization only"
                      : service === "appraisal"
                        ? "Asks Alex: property, contract"
                        : "Asks Alex: name, contract"}
                  </td>
                </tr>
              );
            })}
            {OUTSIDE_THE_VAULT.map((service) => {
              // Placed with the appraisal and back before it: neither needs anything from Alex.
              const placed = isOk(file.orders.appraisal) ? file.orders.appraisal.value : undefined;
              const back = file.state.appraisalOrder === "delivered";
              return (
                <tr key={service.orderNumber}>
                  <td data-label="Service">{service.label}</td>
                  <td data-label="Order">
                    <Mono>{placed === undefined ? "—" : service.orderNumber}</Mono>
                  </td>
                  <td data-label="Ordered">
                    <Mono>{placed === undefined ? "—" : day(placed.orderDate)}</Mono>
                  </td>
                  <td data-label="Status">
                    {placed === undefined ? (
                      <Chip tone="idle">not ordered</Chip>
                    ) : back ? (
                      <Chip tone="ok">delivered</Chip>
                    ) : (
                      <Chip tone="warn">processing</Chip>
                    )}
                    {back && <div className="dim">{service.result}</div>}
                  </td>
                  <td data-label="Borrower data" className="dim">
                    {service.needs}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableScroll>
    </Panel>
  );
}

/** Record-keeping rules make a lender keep its file: said apart from the refusal, not under it. */
const KEPT =
  "Juniper keeps the loan file from closing day under its retention rules. Alex has stopped fresh reads of the bank record through this permission.";

type Outcome =
  | { kind: "denied"; read: DeniedRead; records: readonly string[] }
  | { kind: "allowed"; status: number };

/** The refusal is what the step is about: centred, so a phone's step sheet does not cover it. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: "center" });

/** Step 23. The same read as on application day, now against a withdrawn grant. */
function ReadAgain() {
  const file = useLoanFile();
  const { role } = useDesk();
  const [outcome, setOutcome] = useState<Outcome>();
  const assetsPath = "/credentials/assets";
  return (
    <Panel
      title="Read bank data again"
      aside={<Chip tone="info">GET {assetsPath} on Alex's data vault</Chip>}
    >
      <p className="dim">
        Sends Juniper's read of Alex's asset credential at source, the read the application used.
      </p>
      <ActionBar
        tour="desk-read-again"
        label="Read bank data again"
        who={whoLabel(role)}
        gate={canReadAgain(file.state)}
        run={async () => {
          setOutcome(undefined);
          try {
            // A read only: it does not move the demo clock.
            const read = await readBankDataAgain(worldOn(DAY.revoke));
            const records = await list(loanUrl("records/"));
            setOutcome({ kind: "denied", read, records: isOk(records) ? records.value : [] });
            return "The data vault refused the read.";
          } catch (error) {
            if (error instanceof PodRequestError && error.status < 400) {
              setOutcome({ kind: "allowed", status: error.status });
              return `Alex's permission is still active, so the data vault allowed the read (${error.status}).`;
            }
            throw error;
          }
        }}
      />
      {outcome?.kind === "denied" && (
        <div className="denied" data-testid="denied-result" ref={intoView}>
          <p className="denied-line">
            <Chip tone="bad">{outcome.read.assets} Forbidden</Chip> <Mono>GET {assetsPath}</Mono>
          </p>
          <p className="caveat">
            Alex withdrew this permission. The data vault blocked Juniper's request.
          </p>
        </div>
      )}
      {outcome?.kind === "denied" && (
        <div className="kept" data-testid="kept-records">
          <p>
            {file.state.mortgageRecorded === "ok"
              ? KEPT
              : "Juniper keeps the application and the records already on file. Ask Alex for fresh permission or agree on another way to verify any outstanding items."}
          </p>
          <TableScroll label="Records Juniper keeps">
            <table className="grid">
              <caption>Records Juniper keeps in its own data vault (read just now)</caption>
              <thead>
                <tr>
                  <th scope="col">Record</th>
                  <th scope="col">Where</th>
                  <th scope="col">Read</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td data-label="Record">Loan application (snapshot)</td>
                  <td data-label="Where">
                    <Mono>/loans/JHL-1001/application</Mono>
                  </td>
                  <td data-label="Read">
                    <Chip tone={outcome.read.ownFile === 200 ? "ok" : "bad"}>
                      {outcome.read.ownFile}
                    </Chip>
                  </td>
                </tr>
                {outcome.records.map((url) => (
                  <tr key={url}>
                    <td data-label="Record">
                      Filed record: {lastSegment(url).replaceAll("-", " ")}
                    </td>
                    <td data-label="Where">
                      <Mono>{podPath(url)}</Mono>
                    </td>
                    <td data-label="Read">
                      <Chip tone="ok">kept</Chip>
                    </td>
                  </tr>
                ))}
                {isOk(file.decision) && (
                  <tr>
                    <td data-label="Record">Underwriting decision</td>
                    <td data-label="Where">
                      <Mono>{podPath(file.decision.url)}</Mono>
                    </td>
                    <td data-label="Read">
                      <Chip tone="ok">kept</Chip>
                    </td>
                  </tr>
                )}
                {isOk(file.closingRecord) && (
                  <tr>
                    <td data-label="Record">Closing record</td>
                    <td data-label="Where">
                      <Mono>{podPath(file.closingRecord.url)}</Mono>
                    </td>
                    <td data-label="Read">
                      <Chip tone="ok">kept</Chip>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableScroll>
        </div>
      )}
      {outcome?.kind === "allowed" && (
        <p className="action-ok" role="status">
          <Chip tone="ok">{outcome.status}</Chip> Allowed by Alex's grant. Withdraw it in Alex's
          wallet to see the refusal.
        </p>
      )}
    </Panel>
  );
}

/** Steps 12 and 23. */
export function VerificationsTab() {
  const file = useLoanFile();
  const { role } = useDesk();
  const held = latestDecision(usePodLog(), "G4") !== "active";
  const approved = useHandoff("order-services");
  const pending = !approved && file.state.appraisalOrder === "processing";
  const gate = canOrderServices(file.state, pending);
  return (
    <>
      <Pointers />
      <Orders />
      <section
        aria-label="Permission for the appraiser and title agent"
        data-tour-request=""
        tabIndex={-1}
      >
        {gate.allowed && !held ? (
          <p>
            Plumbline can read the property details and contract until it delivers the appraisal.
            Sextant can read Alex’s name and contract and add or replace closing papers until it
            issues the owner’s title policy. Order services allows both. Decline to turn both off.
          </p>
        ) : null}
        <ActionBar
          tour="desk-order-services"
          label={pending ? "Resume service requests" : "Order services"}
          who={whoLabel(role)}
          gate={gate.allowed && held ? { allowed: false, reason: ORDER_HOLD } : gate}
          step="order-services"
          run={async () => {
            await runStep("order-services");
            return "The demo approved access for Plumbline and Sextant. Juniper ordered the flood check and tax transcripts outside the data vault.";
          }}
          onDone={file.reload}
        />
      </section>
      <ReadAgain />
    </>
  );
}

/** Step 16. */
export function ConditionsTab() {
  const file = useLoanFile();
  const { role, calendar } = useDesk();
  const log = usePodLog();
  const held = latestDecision(log, "G1") !== "active" || latestDecision(log, "G4") !== "active";
  const gate = canRefreshAndClear(file.state);
  const employment = file.pointers.find(
    (pointer) => isOk(pointer) && lastSegment(pointer.url) === "employment-income",
  );
  const noteDate = calendar.date(DAY.closing);
  const freshness = isOk(employment)
    ? employmentFreshness(employment.value.asOf.toISOString().slice(0, 10), noteDate)
    : undefined;
  const decision = file.loading && file.decision?.state === "missing" ? undefined : file.decision;
  const conditions = [
    {
      done: file.state.appraisalOrder === "delivered",
      label: "Appraisal supports the value",
    },
    {
      done: file.state.appraisalOrder === "delivered",
      label: "Flood and tax checks complete (assumed in this example)",
    },
    { done: file.state.titleOrder === "delivered", label: "Title commitment received" },
    {
      done: file.state.insuranceChecked,
      label: "Evidence of homeowner's insurance, Juniper as mortgagee",
    },
    {
      done: freshness?.withinLimit ?? false,
      label: "Employment verified no more than 10 business days before the note date",
    },
  ];
  return (
    <>
      <Panel title="Conditions from the findings">
        <ol className="conditions">
          {conditions.map((condition) => (
            <li key={condition.label}>
              <Chip tone={condition.done ? "ok" : "warn"}>
                {condition.done ? "cleared" : "open"}
              </Chip>{" "}
              {condition.label}
            </li>
          ))}
        </ol>
        <p className="dim">
          Note date (closing): <Mono>{noteDate}</Mono>.{" "}
          {freshness === undefined
            ? "No employment pointer on file."
            : `Employment as of ${employment && isOk(employment) ? day(employment.value.asOf) : "—"}: ${freshness.text}.`}
        </p>
      </Panel>
      <Panel title="Underwriting decision" aside={stateChip(decision)}>
        <NotLoaded loaded={decision} what="decision" />
        {isOk(decision) && (
          <Facts
            rows={[
              [
                "Status",
                <Chip key="s" tone="ok">
                  {conceptName(decision.value.decisionStatus)}
                </Chip>,
              ],
              [
                "Approved amount",
                decision.value.approvedAmount === undefined
                  ? "—"
                  : usd(decision.value.approvedAmount.amountValue),
              ],
              ["Decided", <Mono key="d">{day(decision.value.issued)}</Mono>],
              [
                "AUS recommendation",
                "Approve/Eligible (a recommendation; the underwriter decides)",
              ],
            ]}
          />
        )}
      </Panel>
      <ActionBar
        tour="desk-refresh-clear"
        label="Refresh employment and clear to close"
        who={whoLabel(role)}
        gate={gate.allowed && held ? { allowed: false, reason: EMPLOYMENT_HOLD } : gate}
        step="refresh-clear"
        run={async () => {
          await runStep("refresh-clear");
          return "Ledgerly re-issued the employment credential and revoked the old one. Cleared to close.";
        }}
        onDone={file.reload}
      />
    </>
  );
}

function NoticeRow({
  label,
  notice,
}: {
  label: string;
  notice: FiledOrLive<LoanTransferNotice> | undefined;
}) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>
        {stateChip(notice?.loaded)}{" "}
        {notice !== undefined &&
          isOk(notice.loaded) &&
          `issued ${day(notice.loaded.value.issued)} · effective ${day(notice.loaded.value.transferEffectiveDate)}`}
      </td>
    </tr>
  );
}

/** Step 20. */
export function PostClosingTab() {
  const file = useLoanFile();
  const { role } = useDesk();
  const updated = useHandoff("deliver-loan");
  const pending = file.state.purchase === "ok" && !updated;
  const saleNotice = useRead(() => noticeOrFiled("sale-notice", LoanTransferNotice));
  const transferNotice = useRead(() =>
    noticeOrFiled("servicing-transfer-notice", LoanTransferNotice),
  );
  const record = file.closingRecord;
  return (
    <>
      <Panel title="Closing record for Castellan" aside={stateChip(record)}>
        <NotLoaded loaded={record} what="closing record" />
        {isOk(record) && (
          <Facts
            rows={[
              ["Principal", usd(record.value.principalAmount.amountValue)],
              ["Rate", `${record.value.interestRatePercent}%`],
              ["Term", `${record.value.loanTermMonths} months`],
              ["Closed", <Mono key="c">{day(record.value.closingDate)}</Mono>],
              ["Recorded as", <Mono key="r">{record.value.recordingReference}</Mono>],
              ["eNote reference", <Mono key="e">{record.value.eNoteReference}</Mono>],
            ]}
          />
        )}
      </Panel>
      <Panel title="Purchase confirmation" aside={stateChip(file.purchase)}>
        <NotLoaded loaded={file.purchase} what="purchase confirmation" />
        {isOk(file.purchase) && (
          <p>
            <Mono>{file.purchase.value.identifier}</Mono> · {file.purchase.value.description}
          </p>
        )}
      </Panel>
      <Panel title="Notices to Alex">
        <TableScroll label="Notices to Alex">
          <table className="grid">
            <tbody>
              <NoticeRow
                label="Notice of sale (from Castellan, via Juniper's drawer)"
                notice={saleNotice}
              />
              <NoticeRow label="Notice of servicing transfer" notice={transferNotice} />
            </tbody>
          </table>
        </TableScroll>
        <FiledNote show={saleNotice?.filed} />
        <p className="dim">
          Juniper sends Castellan the closing record. Transfer of control of the electronic note
          requires a separate registry transaction outside this demo. The sale gives Castellan no
          new access to Alex’s vault.
        </p>
      </Panel>
      <ActionBar
        tour="desk-deliver-loan"
        label={pending ? "Resume transfer follow-up" : "Deliver the loan"}
        who={whoLabel(role)}
        gate={canDeliverLoan(file.state, pending)}
        step="deliver-loan"
        run={async () => {
          await runStep("deliver-loan");
          return "Castellan purchased the loan. The notice of sale and the servicing transfer notice are in Alex's data vault.";
        }}
        onDone={file.reload}
      />
    </>
  );
}
