// AUTHORED-BY Claude Opus 5.5
/** Sextant's document room: one paper-like page per section of the file. */
import {
  BORROWER,
  closingCostsOn,
  DAY,
  FIGURE_TAG,
  LOAN,
  SETTLEMENT_LEDGER,
  TITLE_FILE,
} from "@mortgage/content/mortgage/facts";
import { CLOSING_HOLD } from "@mortgage/content/mortgage/processing";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type ReactNode, useState } from "react";
import { Link } from "wouter";
import { CatchUp, OutcomeNote, Refusal, TableScroll } from "./components.tsx";
import {
  type CommitmentView,
  FILE_NUMBER,
  type FileState,
  probeSettlement,
  readParties,
  readRecorded,
  urls,
} from "./data.ts";
import { org } from "./org.ts";
import {
  journey,
  resumeCommitment,
  resumeSigning,
  useAction,
  useCatchUp,
  useClosingDocuments,
  usePodState,
  worldOn,
} from "./runtime.ts";
import { canCommit, canSign, type FileFlags, longDate, usd } from "./view.ts";

export const FILE_PATH = `/files/${FILE_NUMBER}`;

export function flagsOf(file: FileState): FileFlags {
  return {
    closed: file.closed,
    committed: file.commitment !== undefined && file.order?.delivered === true,
    ordered: file.order !== undefined,
    recorded: file.recorded,
  };
}

function Paper({
  title,
  kicker,
  children,
}: {
  title: string;
  kicker?: string;
  children: ReactNode;
}) {
  return (
    <article className="paper">
      {kicker === undefined ? null : <p className="kicker">{kicker}</p>}
      <h1>{title}</h1>
      {children}
    </article>
  );
}

function NotOrdered({ step, needed }: { step: string; needed: boolean }) {
  return (
    <CatchUp
      needed={needed}
      step={step}
      label="Juniper Home Loans has not opened this file yet. It orders the title search when it orders services."
    />
  );
}

export function Overview({ file }: { file: FileState }) {
  return (
    <Paper title={`File ${FILE_NUMBER}`} kicker="File overview">
      <NotOrdered needed={file.order === undefined} step="title-commitment" />
      {file.order === undefined ? null : (
        <>
          <p>
            Title search, commitment and settlement for the purchase financed by{" "}
            {file.order.customer}, loan {file.order.loanNumber}. Opened{" "}
            {longDate(file.order.ordered)}.
          </p>
          <h2>Correspondence</h2>
          <TableScroll label="Correspondence">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">From</th>
                  <th scope="col">Subject</th>
                </tr>
              </thead>
              <tbody>
                {file.messages.map((message) => (
                  <tr key={message.url}>
                    <td data-label="Date">{longDate(message.published)}</td>
                    <td data-label="From">{message.from}</td>
                    <td data-label="Subject">{message.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          <p>
            <Link href={`${FILE_PATH}/commitment`}>Go to the commitment</Link>
          </p>
        </>
      )}
    </Paper>
  );
}

export function TitleSearch({ file }: { file: FileState }) {
  return (
    <Paper title="Title search" kicker={`File ${FILE_NUMBER}`}>
      <NotOrdered needed={file.order === undefined} step="title-commitment" />
      {file.order === undefined ? null : (
        <>
          <p>
            Sextant searched the Marlow County land records for the parcel. The county index is
            public; this search used no data from the buyer's data vault.
          </p>
          <h2>Chain of title</h2>
          <p>
            Vested owner of record:{" "}
            <strong>
              {file.commitment?.vestedOwner ?? "the seller named in the purchase agreement"}
            </strong>
            .
          </p>
          <h2>Liens and matters found</h2>
          <ul className="findings">
            {TITLE_FILE.requirements.slice(0, 1).map((item) => (
              <li key={item}>
                <span className="tag lien">Lien</span> {item.replace(/^Pay off and release /, "")}
              </li>
            ))}
            {TITLE_FILE.exceptions.map((item) => (
              <li key={item}>
                <span className="tag">Matter</span> {item}
              </li>
            ))}
          </ul>
          <p className="muted">Sextant's search of the public index (simulated).</p>
        </>
      )}
    </Paper>
  );
}

function Schedules({
  commitment,
}: {
  commitment: Pick<
    CommitmentView,
    | "vestedOwner"
    | "proposedInsured"
    | "ownerPolicyUsd"
    | "loanPolicyUsd"
    | "requirements"
    | "exceptions"
    | "address"
  >;
}) {
  return (
    <>
      <section aria-labelledby="schedule-a">
        <h2 id="schedule-a">Schedule A</h2>
        <dl className="schedule">
          <dt>Land</dt>
          <dd>{commitment.address}</dd>
          <dt>Vested in</dt>
          <dd>{commitment.vestedOwner}</dd>
          <dt>Proposed insured</dt>
          <dd>{commitment.proposedInsured.join("; ")}</dd>
          <dt>Owner's policy</dt>
          <dd>
            {usd(commitment.ownerPolicyUsd)} <span className="muted">({FIGURE_TAG})</span>
          </dd>
          <dt>Loan policy</dt>
          <dd>{usd(commitment.loanPolicyUsd)}</dd>
        </dl>
      </section>
      <section aria-labelledby="schedule-b1">
        <h2 id="schedule-b1">Schedule B, Part I: Requirements</h2>
        <ol>
          {commitment.requirements.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="schedule-b2">
        <h2 id="schedule-b2">Schedule B, Part II: Exceptions</h2>
        <ol>
          {commitment.exceptions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </section>
    </>
  );
}

/** Before issue: the draft, filled from the two resources G6 lets Sextant read. */
function Draft() {
  const parties = usePodState(readParties, ["alex"]);
  if (parties.outcome.state !== "ok") {
    return (
      <OutcomeNote outcome={parties.outcome} why="Sextant's grant does not cover this read now." />
    );
  }
  const value = parties.outcome.value;
  return (
    <>
      <p className="draft-mark">Draft. Not issued.</p>
      <p className="muted">
        Buyer's name and the contract were read from Alex's data vault under Alex's grant: nothing
        else.
      </p>
      <Schedules
        commitment={{
          address: value.address,
          exceptions: [...TITLE_FILE.exceptions],
          loanPolicyUsd: LOAN.principalUsd,
          ownerPolicyUsd: value.priceUsd,
          proposedInsured: [value.buyer, "Juniper Home Loans, its successors and/or assigns"],
          requirements: [...TITLE_FILE.requirements],
          vestedOwner: value.seller,
        }}
      />
    </>
  );
}

export function Commitment({ file }: { file: FileState }) {
  const action = useAction();
  const catchingUp = useCatchUp().running;
  const flags = flagsOf(file);
  const pending = file.commitment !== undefined && !flags.committed;
  return (
    <Paper title="Commitment for title insurance" kicker={`Commitment ${FILE_NUMBER}`}>
      <NotOrdered needed={file.order === undefined} step="title-commitment" />
      {file.commitment !== undefined ? (
        <>
          <p className="issued-mark">
            Issued {longDate(file.commitment.issued)}, signed by Sextant Title &amp; Escrow. Search
            effective {longDate(file.commitment.searchedThrough)}.
          </p>
          <Schedules commitment={file.commitment} />
          <p className="muted">
            {pending
              ? "Alex’s copy is signed. Waiting for Juniper to confirm delivery."
              : "Alex’s copy is in the data vault. Juniper confirmed receipt of the same signed commitment."}
          </p>
        </>
      ) : file.order !== undefined ? (
        <Draft />
      ) : null}
      <div className="actions">
        <button
          type="button"
          className="seal-button"
          data-tour="title-issue-commitment"
          disabled={!canCommit(flags) || catchingUp || action.outcome.state === "running"}
          onClick={() =>
            action.run(async () => {
              if (pending && resumeCommitment) return resumeCommitment();
              await (await journey()).issueTitleCommitment(await worldOn(DAY.titleCommitment));
            })
          }
        >
          {action.outcome.state === "running"
            ? "Issuing…"
            : pending
              ? "Resume delivery"
              : "Issue commitment"}
        </button>
        <OutcomeNote outcome={action.outcome} />
      </div>
    </Paper>
  );
}

const CLOSING_DOCUMENTS = [
  { path: "signed/promissory-note", name: "Promissory note", signer: "Borrower" },
  { path: "signed/mortgage", name: "Mortgage (security instrument)", signer: "Borrower" },
  { path: "signed/warranty-deed", name: "Warranty deed", signer: "Seller" },
  { path: "settlement-statement", name: "Settlement statement", signer: "Borrower and seller" },
] as const;

export function ClosingRoom({ file }: { file: FileState }) {
  const action = useAction();
  const catchingUp = useCatchUp().running;
  const flags = flagsOf(file);
  const { escrow, funded, signed } = useClosingDocuments();
  const borrower = file.commitment?.proposedInsured[0] ?? "the borrower";
  return (
    <Paper title="Closing room" kicker={`Settlement ${FILE_NUMBER}`}>
      <p className="simulated" role="note">
        Simulated signing: not a notarial act. You sign only as {BORROWER.name}, the buyer. The
        seller signs the deed separately. {org.persona?.name} handles closing for Sextant. No
        signature or identity check here has legal effect.
      </p>
      <CatchUp
        needed={file.commitment === undefined || file.waiting}
        step="closing-sign"
        label="Closing follows the title commitment, final approval and Closing Disclosure."
      />
      <h2>Identity</h2>
      <p>
        {borrower}: identity checked at the table against a government photo ID{" "}
        <span className="muted">(simulated)</span>.
      </p>
      <h2>Documents</h2>
      <TableScroll label="Documents">
        <table className="ledger">
          <thead>
            <tr>
              <th scope="col">Document</th>
              <th scope="col">Signs</th>
              <th scope="col">Signature</th>
            </tr>
          </thead>
          <tbody>
            {CLOSING_DOCUMENTS.map((document) => (
              <tr key={document.name}>
                <td data-label="Document">{document.name}</td>
                <td data-label="Signs">{document.signer}</td>
                <td data-label="Signature">
                  <span className={`sig-field ${signed(document.path) ? "signed" : ""}`}>
                    {signed(document.path) ? "Signed (simulated)" : "Awaiting signature"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="muted">
        Sextant sends copies to your data vault. Juniper keeps the original note. The deed and
        mortgage go to the county.
      </p>
      {file.waiting && (
        <p id="signing-hold">
          Wait for Juniper to clear the loan and Alex to confirm receipt of the Closing Disclosure.
        </p>
      )}
      {file.accessOnHold && (
        <p id="signing-hold">
          {CLOSING_HOLD} <a href={appUrl("wallet", "/sharing")}>Open Sharing</a>
        </p>
      )}
      {file.instructions &&
        !file.closed &&
        !file.accessOnHold &&
        action.outcome.state !== "running" && (
          <p>
            {funded
              ? escrow
                ? "Funds were sent and Alex has the escrow statement. Finish closing to end payroll access."
                : "Funds were sent. Finish delivering the escrow statement to Alex."
              : "Juniper sent instructions. Continue the signing to finish settlement."}
          </p>
        )}
      <section className="actions signing" aria-labelledby="signing-title">
        <h2 id="signing-title">{funded ? "Settlement terms" : "Review before signing"}</h2>
        <dl id="signing-terms">
          <div>
            <dt>Loan amount</dt>
            <dd>{usd(LOAN.principalUsd)}</dd>
          </div>
          <div>
            <dt>Estimated monthly payment including taxes and insurance</dt>
            <dd>{usd(LOAN.estimatedTotalMonthlyPaymentUsd)}</dd>
          </div>
          <div>
            <dt>Cash to close</dt>
            <dd>{usd(LOAN.cashToCloseUsd)}</dd>
          </div>
        </dl>
        <p className="muted">{FIGURE_TAG}</p>
        <p id="cancellation">
          <strong>This home purchase loan has no three-day right to cancel.</strong>
        </p>
        <button
          type="button"
          className="seal-button"
          data-tour="title-sign"
          aria-describedby={
            file.waiting || file.accessOnHold
              ? "signing-terms cancellation signing-hold"
              : "signing-terms cancellation"
          }
          disabled={
            file.waiting ||
            file.accessOnHold ||
            !canSign(flags) ||
            catchingUp ||
            action.outcome.state === "running"
          }
          onClick={() =>
            action.run(async () => {
              if (file.instructions && resumeSigning) return resumeSigning();
              await (await journey()).signAtClosing(await worldOn(DAY.closing));
            })
          }
        >
          {file.closed
            ? "Signed"
            : action.outcome.state === "running"
              ? funded
                ? "Finishing…"
                : "Signing…"
              : funded
                ? escrow
                  ? "Finish closing"
                  : "Finish escrow delivery"
                : "Sign as Alex (simulated)"}
        </button>
        <OutcomeNote outcome={action.outcome} />
      </section>
      {file.closed ? (
        <>
          <p>
            <strong>Closed. 14 Larch Lane now belongs to {borrower}.</strong>
          </p>
          <ReadBack />
        </>
      ) : null}
    </Paper>
  );
}

/** G6 lets Sextant write the closing documents into Alex's pod, not read them back. */
function ReadBack() {
  const probe = useAction();
  const [status, setStatus] = useState<number>();
  return (
    <section aria-labelledby="read-back">
      <h2 id="read-back">Alex's copies</h2>
      <p>
        Sextant delivered the settlement statement and the signed copies into Alex's data vault. Its
        grant lets it put documents there, not open them again.
      </p>
      <button
        type="button"
        className="secondary"
        disabled={probe.outcome.state === "running"}
        onClick={() =>
          probe.run(async () => {
            setStatus(await probeSettlement());
          })
        }
      >
        Try to open Alex's settlement statement
      </button>
      {status === undefined ? null : status === 401 || status === 403 ? (
        <Refusal
          status={status}
          method="GET"
          url={urls.settlement()}
          why="Alex's grant lets Sextant write closing documents, not read them."
        />
      ) : (
        <p role="status">The data vault answered {status}.</p>
      )}
    </section>
  );
}

/** The settlement lines, as Sextant writes them into the settlement statement. They sum to the cash to close. */
const LEDGER = [
  { amountUsd: LOAN.purchasePriceUsd, name: "Contract sales price" },
  { amountUsd: LOAN.closingCostsUsd, name: "Closing costs" },
  { amountUsd: -LOAN.principalUsd, name: "Loan amount (wired by the lender)" },
  { amountUsd: -LOAN.earnestMoneyDepositUsd, name: "Earnest money deposit (held in escrow)" },
] as const;

function MoneyTable({
  caption,
  lines,
  total,
}: {
  caption: string;
  lines: readonly { readonly name: string; readonly amountUsd: number }[];
  total: string;
}) {
  return (
    <TableScroll label={caption}>
      <table className="ledger">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Line</th>
            <th scope="col" className="num">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.name}>
              <td>{line.name}</td>
              <td className="num">{usd(line.amountUsd)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{total}</th>
            <td className="num">{usd(lines.reduce((sum, line) => sum + line.amountUsd, 0))}</td>
          </tr>
        </tfoot>
      </table>
    </TableScroll>
  );
}

export function Ledger({ file }: { file: FileState }) {
  const { funded } = useClosingDocuments();
  return (
    <Paper title="Disbursement ledger" kicker={`Escrow ${FILE_NUMBER}`}>
      <p>
        Sextant's escrow ledger for the file. Money moves between bank accounts: no data vault is
        involved.
      </p>
      <MoneyTable caption="Money in" lines={SETTLEMENT_LEDGER.receipts} total="Total receipts" />
      <MoneyTable
        caption="Money out"
        lines={SETTLEMENT_LEDGER.disbursements}
        total="Total disbursements"
      />
      <MoneyTable
        caption="How Alex's cash to close was worked out"
        lines={LEDGER}
        total="Cash to close from the borrower"
      />
      <MoneyTable
        caption="What the closing costs are"
        lines={closingCostsOn(file.closingDate)}
        total="Closing costs"
      />
      <p className="muted">
        {FIGURE_TAG}. Simplified: no property tax adjustment between seller and buyer. Status:{" "}
        {funded ? "disbursed at closing" : "not yet funded"}.
      </p>
    </Paper>
  );
}

export function Recording({ file }: { file: FileState }) {
  const recorded = usePodState(
    () => readRecorded(file.messages),
    ["county", "title"],
    [file.messages],
  );
  return (
    <Paper title="Recording" kicker={`File ${FILE_NUMBER}`}>
      <p>
        After the closing Sextant submits the deed and the mortgage to the Marlow County Recorder by
        eRecording. The county returns an instrument number for each.
      </p>
      {file.recorded ? null : (
        <p>
          <a href={appUrl("county", "intake")}>Open the county's eRecording intake</a>
        </p>
      )}
      <OutcomeNote outcome={recorded.outcome} />
      {recorded.outcome.state === "ok" && recorded.outcome.value.length > 0 ? (
        <TableScroll label="Recorded documents">
          <table className="ledger">
            <thead>
              <tr>
                <th scope="col">Instrument</th>
                <th scope="col">Number</th>
                <th scope="col">Recorded</th>
              </tr>
            </thead>
            <tbody>
              {recorded.outcome.value.map((instrument) => (
                <tr key={instrument.reference}>
                  <td data-label="Instrument">{instrument.name}</td>
                  <td data-label="Number">
                    <a href={appUrl("county", `records/${instrument.reference}`)}>
                      {instrument.reference}
                    </a>
                  </td>
                  <td data-label="Recorded">{longDate(instrument.recordedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      ) : (
        <p className="muted">Nothing recorded for this file yet.</p>
      )}
      {file.recorded ? (
        <p className="muted">
          A recording receipt linking to the public record went into Alex's data vault.
        </p>
      ) : null}
    </Paper>
  );
}

export function Policy({ file }: { file: FileState }) {
  return (
    <Paper title="Policies" kicker={`File ${FILE_NUMBER}`}>
      {file.commitment === undefined ? (
        <p>No commitment has been issued, so no policy can follow yet.</p>
      ) : (
        <>
          <p>
            Once recording is confirmed, Sextant issues the policies the commitment promised,
            subject to the Schedule B exceptions.
          </p>
          <dl className="schedule">
            <dt>Owner's policy</dt>
            <dd>
              {usd(file.commitment.ownerPolicyUsd)}, insuring {file.commitment.proposedInsured[0]}
            </dd>
            <dt>Loan policy</dt>
            <dd>
              {usd(file.commitment.loanPolicyUsd)}, insuring {file.commitment.proposedInsured[1]}
            </dd>
          </dl>
          <p className="muted">
            Sextant sends the owner's policy to Alex's data vault after recording. This ends
            Sextant's access. Sextant may write that drawer but never read it, so it does not read
            the policy back.
          </p>
        </>
      )}
    </Paper>
  );
}
