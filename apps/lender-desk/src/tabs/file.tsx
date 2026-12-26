// AUTHORED-BY Claude Opus 5.5
/**
 * The loan file's reading tabs: Summary, 1003, AUS, Appraisal, Title, Insurance, Disclosures,
 * Closing. Each reads what it shows from a pod: Juniper's own records, what a partner shared
 * with Juniper in its own pod, or Alex's pod under grant G4. Once G4 is withdrawn the vault
 * refuses, and the tab shows the record Juniper filed: a lender has to keep its loan file.
 */
import { CREDENTIALS } from "@mortgage/content/mortgage/journey";
import {
  AppraisalCredential,
  AssetCredential,
  ClosingDisclosure,
  EmploymentIncomeCredential,
  EvidenceOfInsuranceCredential,
  InboxMessage,
  LoanEstimate,
  RecordedInstrument,
  TitleCommitmentCredential,
} from "@mortgage/data-model";
import { appUrl } from "@mortgage/demo-kit/urls";
import { podUrl } from "@mortgage/pod-runtime";
import { loanUrl, SHARED, useLoanFile, useRead } from "../file.tsx";
import { isOk, type Loaded, list, load, loadOrFiled, oks } from "../pod.ts";
import { Chip, day, Facts, Mono, NotLoaded, Panel, stateChip, TableScroll } from "../ui.tsx";
import { milestones, podPath, usd } from "../view.ts";
import { issuerName } from "./names.ts";

/** "MortgageLoanPurpose-RealPropertyPurchase" as a person would say it: "Real property purchase". */
const term = (iri: string | undefined) => {
  if (iri === undefined) return "—";
  const name = iri.split(/[#/]/).pop() ?? iri;
  const words = (name.split("-").pop() ?? name)
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Says that a panel shows Juniper's own record, after the borrower ended its access. */
export function FiledNote({ show }: { show: boolean | undefined }) {
  return show === true ? (
    <p className="dim" data-testid="filed-record">
      Alex ended Juniper's access to the data vault. This copy comes from the loan file Juniper must
      keep.
    </p>
  ) : null;
}

export function SummaryTab() {
  const file = useLoanFile();
  const application = file.application;
  const inbox = useRead(async () => {
    const members = await list(podUrl("lender", "inbox/"));
    if (!isOk(members)) return { members, messages: [] };
    const loaded = await Promise.all(
      members.value.filter((url) => !url.endsWith("/")).map((url) => load(url, InboxMessage)),
    );
    // Resource names describe message types. Only the publication time orders deliveries.
    const messages = oks(loaded)
      .sort((a, b) => b.value.published.getTime() - a.value.published.getTime())
      .slice(0, 12);
    return { members, messages };
  });
  return (
    <>
      <Panel title="Milestones">
        <ol className="milestones">
          {milestones(file.state).map((step) => (
            <li key={step.label} className={`ms ms-${step.stage}`}>
              <span className="ms-dot" aria-hidden="true" />
              {step.label}
              <span className="visually-hidden">
                {step.stage === "done" ? " (done)" : step.stage === "current" ? " (current)" : ""}
              </span>
            </li>
          ))}
        </ol>
      </Panel>
      <Panel title="Loan" aside={stateChip(application)}>
        <NotLoaded loaded={application} what="application" />
        {isOk(application) && (
          <Facts
            rows={[
              ["Loan number", <Mono key="n">JHL-1001</Mono>],
              ["Borrower", issuerName(application.value.submittedByIri)],
              [
                "Property",
                `${application.value.subjectProperty.address.streetAddress}, ${application.value.subjectProperty.address.addressLocality}`,
              ],
              ["Amount", `${usd(application.value.requestedAmount.amountValue)} (illustrative)`],
              [
                "Term",
                `${application.value.loanTermMonths} months, ${term(application.value.amortizationType).toLowerCase()}`,
              ],
              ["Application date", <Mono key="d">{day(application.value.created)}</Mono>],
            ]}
          />
        )}
      </Panel>
      <Panel title="Inbox (organisation to organisation)" aside={stateChip(inbox?.members)}>
        <NotLoaded loaded={inbox?.members} what="inbox" />
        {inbox !== undefined && inbox.messages.length > 0 && (
          <TableScroll label="Inbox messages">
            <table className="grid">
              <thead>
                <tr>
                  <th scope="col">Received</th>
                  <th scope="col">From</th>
                  <th scope="col">Kind</th>
                  <th scope="col">Summary</th>
                </tr>
              </thead>
              <tbody>
                {inbox.messages.map((message) => (
                  <tr key={message.url}>
                    <td data-label="Received">
                      <Mono>{day(message.value.published)}</Mono>
                    </td>
                    <td data-label="From">{issuerName(message.value.actorIri)}</td>
                    <td data-label="Kind">
                      <Mono>{term(message.value.messageKind)}</Mono>
                    </td>
                    <td data-label="Summary">{message.value.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
        {inbox !== undefined && isOk(inbox.members) && inbox.messages.length === 0 && (
          <p className="dim">Nothing received yet.</p>
        )}
      </Panel>
    </>
  );
}

export function UrlaTab() {
  const file = useLoanFile();
  const application = file.application;
  const filed = useRead(async () => {
    const [income, assets] = await Promise.all([
      load(
        loanUrl("records/employment-income"),
        EmploymentIncomeCredential,
        podUrl("alex", CREDENTIALS["employment-income"].path),
      ),
      load(loanUrl("records/assets"), AssetCredential, podUrl("alex", CREDENTIALS.assets.path)),
    ]);
    return { assets, income };
  });
  const income = filed !== undefined && isOk(filed.income) ? filed.income.value : undefined;
  const assets = filed !== undefined && isOk(filed.assets) ? filed.assets.value : undefined;
  const debts = isOk(file.creditReport) ? file.creditReport.value.totalMonthlyDebtUsd : undefined;
  return (
    <>
      <Panel title="Uniform Residential Loan Application (snapshot)" aside={stateChip(application)}>
        <NotLoaded loaded={application} what="application" />
        {isOk(application) && (
          <Facts
            rows={[
              ["Loan purpose", term(application.value.loanPurpose)],
              ["Occupancy", term(application.value.occupancy)],
              ["Amortization", term(application.value.amortizationType)],
              ["Requested amount", usd(application.value.requestedAmount.amountValue)],
              ["Term", `${application.value.loanTermMonths} months`],
              [
                "Subject property",
                `${application.value.subjectProperty.address.streetAddress}, ${application.value.subjectProperty.address.addressLocality}, ${application.value.subjectProperty.address.addressRegion} ${application.value.subjectProperty.address.postalCode}`,
              ],
              ["Submitted by", issuerName(application.value.submittedByIri)],
              ["Held at", <Mono key="h">{podPath(application.url)} (Juniper's data vault)</Mono>],
            ]}
          />
        )}
      </Panel>
      {isOk(application) && (
        <Panel title="Employment, income, assets and debts">
          <NotLoaded loaded={filed?.income} what="income record" />
          <Facts
            rows={[
              ...(income === undefined
                ? []
                : ([
                    ["Employer", income.credentialSubject.worksFor.organizationName],
                    ["Position", income.credentialSubject.jobTitle],
                    [
                      "Gross monthly income",
                      `${usd(income.credentialSubject.monthlyGrossIncomeUsd)}, signed by ${issuerName(income.issuer)}`,
                    ],
                  ] as [string, string][])),
              ...(assets === undefined
                ? []
                : [...assets.credentialSubject.accounts].map((account): [string, string] => [
                    `Account ending ${account.accountLast4}`,
                    `${usd(account.accountAmount.amountValue)}, signed by ${issuerName(assets.issuer)}`,
                  ])),
              [
                "Monthly debts",
                debts === undefined
                  ? "From the credit report, once it is pulled"
                  : `${usd(debts)}, from the three-bureau report`,
              ],
            ]}
          />
          <p className="dim">
            The pay and bank records came from Alex’s data vault. Juniper checks the signatures and
            files the versions used. Juniper obtains the credit report directly from Quillon. The
            Social Security number was completed in the portal. Only the last four digits are in
            Alex’s data vault.
          </p>
        </Panel>
      )}
    </>
  );
}

export function AusTab() {
  const file = useLoanFile();
  const findings = file.findings;
  return (
    <Panel title="Automated underwriting findings" aside={stateChip(findings)}>
      <NotLoaded loaded={findings} what="findings" />
      {isOk(findings) && (
        <>
          <Facts
            rows={[
              ["Casefile", <Mono key="c">{findings.value.identifier ?? "—"}</Mono>],
              ["From", issuerName(findings.value.creatorIri)],
              ["Returned", <Mono key="r">{day(findings.value.issued)}</Mono>],
              ["Held at", <Mono key="h">{podPath(findings.url)} (Juniper's file)</Mono>],
            ]}
          />
          <p>{findings.value.description}</p>
        </>
      )}
      <p>
        <a href={appUrl("aus", "casefiles/JHL-1001/source-checks")}>
          Open Castellan's source checks
        </a>
      </p>
    </Panel>
  );
}

export function AppraisalTab() {
  const file = useLoanFile();
  const read = useRead(() =>
    loadOrFiled(
      podUrl("alex", "mortgage/juniper/appraisal"),
      loanUrl("records/appraisal"),
      AppraisalCredential,
      { iri: podUrl("appraisal", "orders/PV-7731/appraisal") },
    ),
  );
  const copy = read?.loaded;
  const order = file.orders.appraisal;
  return (
    <Panel title="Appraisal" aside={stateChip(order)}>
      <p className="dim">
        Ordered through Plumbline, the appraisal management company. The appraiser is assigned from
        its panel by rotation; Juniper's sales staff take no part.
      </p>
      <NotLoaded loaded={copy} what="appraisal report" />
      <FiledNote show={read?.filed} />
      {isOk(copy) && (
        <Facts
          rows={[
            [
              "Appraised value",
              copy.value.credentialSubject.subjectProperty.appraisedValue === undefined
                ? "—"
                : usd(copy.value.credentialSubject.subjectProperty.appraisedValue.amountValue),
            ],
            ["Appraiser", copy.value.evidence.generatedBy.appraiserName],
            ["Licence", <Mono key="l">{copy.value.evidence.generatedBy.licenseId}</Mono>],
            ["Signed by", issuerName(copy.value.issuer)],
            [
              read?.filed === true ? "Held at" : "Borrower's copy",
              <Mono key="b">
                {podPath(copy.url)} ({read?.filed === true ? "Juniper's" : "Alex's"} data vault)
              </Mono>,
            ],
          ]}
        />
      )}
    </Panel>
  );
}

export function TitleTab() {
  const file = useLoanFile();
  const commitment = useRead(() =>
    load(
      podUrl("title", "files/STE-2026-0417/commitment"),
      TitleCommitmentCredential,
      podUrl("alex", "mortgage/closing/title-commitment"),
    ),
  );
  return (
    <Panel title="Title commitment" aside={stateChip(file.orders.title)}>
      <NotLoaded loaded={commitment} what="title commitment" />
      {isOk(commitment) && (
        <>
          <Facts
            rows={[
              [
                "Commitment",
                <Mono key="c">{commitment.value.credentialSubject.commitmentNumber}</Mono>,
              ],
              [
                "Searched through",
                <Mono key="s">{day(commitment.value.credentialSubject.searchedThrough)}</Mono>,
              ],
              ["Vested owner", commitment.value.credentialSubject.vestedOwner],
              ["Loan policy", usd(commitment.value.credentialSubject.loanPolicyAmountUsd)],
              ["Held at", <Mono key="h">{podPath(commitment.url)} (Sextant's file)</Mono>],
            ]}
          />
          <h4>Schedule B-I requirements</h4>
          <ul>
            {[...commitment.value.credentialSubject.requirements].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h4>Schedule B-II exceptions</h4>
          <ul>
            {[...commitment.value.credentialSubject.exceptions].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

export function InsuranceTab() {
  const read = useRead(() =>
    loadOrFiled(
      podUrl("alex", CREDENTIALS["evidence-of-insurance"].path),
      loanUrl("records/evidence-of-insurance"),
      EvidenceOfInsuranceCredential,
    ),
  );
  const evidence = read?.loaded;
  return (
    <Panel title="Evidence of insurance" aside={stateChip(evidence)}>
      <NotLoaded loaded={evidence} what="evidence of insurance" />
      <FiledNote show={read?.filed} />
      {read?.filed && (
        <p>
          This is the original evidence Juniper checked for closing. A later change of mortgagee
          does not replace the version filed here.
        </p>
      )}
      {isOk(evidence) && (
        <Facts
          rows={[
            ["Policy", <Mono key="p">{evidence.value.credentialSubject.policyNumber}</Mono>],
            ["Evidence issued", day(evidence.value.validFrom)],
            ["Insurer", issuerName(evidence.value.issuer)],
            ["Dwelling", usd(evidence.value.credentialSubject.dwellingCoverageUsd)],
            ["Mortgagee clause", evidence.value.credentialSubject.mortgageeClause],
            [
              "Period",
              `${day(evidence.value.credentialSubject.policyStart)} to ${day(evidence.value.credentialSubject.policyEnd)}`,
            ],
          ]}
        />
      )}
    </Panel>
  );
}

export function DisclosuresTab() {
  const disclosures = useRead(async () => {
    const filedEstimate = loanUrl("records/loan-estimate");
    const filedClosing = loanUrl("records/closing-disclosure");
    const [estimate, closing] = await Promise.all([
      loadOrFiled(podUrl("alex", "mortgage/juniper/loan-estimate"), filedEstimate, LoanEstimate, {
        filedIri: filedEstimate,
      }),
      loadOrFiled(
        podUrl("alex", "mortgage/juniper/closing-disclosure"),
        filedClosing,
        ClosingDisclosure,
        { filedIri: filedClosing },
      ),
    ]);
    return { closing, estimate };
  });
  const estimate = disclosures?.estimate.loaded;
  const closing = disclosures?.closing.loaded;
  return (
    <>
      <Panel title="Loan Estimate" aside={stateChip(estimate)}>
        <NotLoaded loaded={estimate} what="Loan Estimate" />
        <FiledNote show={disclosures?.estimate.filed} />
        {isOk(estimate) && (
          <Facts
            rows={[
              ["Delivered", <Mono key="d">{day(estimate.value.issued)}</Mono>],
              ["Application", <Mono key="a">{day(estimate.value.applicationDate)}</Mono>],
              [
                "Intent to proceed",
                estimate.value.intentToProceedDate === undefined ? (
                  <Chip key="i" tone="warn">
                    not yet
                  </Chip>
                ) : (
                  <Mono key="i">{day(estimate.value.intentToProceedDate)}</Mono>
                ),
              ],
              [
                "Rate / APR",
                `${estimate.value.interestRatePercent}% / ${estimate.value.aprPercent}%`,
              ],
              ["Closing costs", usd(estimate.value.closingCostsUsd)],
              ["Cash to close", `${usd(estimate.value.cashToCloseUsd)} (illustrative)`],
            ]}
          />
        )}
      </Panel>
      <Panel title="Closing Disclosure" aside={stateChip(closing)}>
        <NotLoaded loaded={closing} what="Closing Disclosure" />
        <FiledNote show={disclosures?.closing.filed} />
        {isOk(closing) && (
          <Facts
            rows={[
              ["Delivered", <Mono key="d">{day(closing.value.issued)}</Mono>],
              [
                "Received",
                closing.value.receivedDate === undefined ? (
                  <Chip key="r" tone="warn">
                    not yet
                  </Chip>
                ) : (
                  <Mono key="r">{day(closing.value.receivedDate)}</Mono>
                ),
              ],
              ["Closing", <Mono key="c">{day(closing.value.closingDate)}</Mono>],
              ["Closing costs", usd(closing.value.closingCostsUsd)],
              ["Cash to close", `${usd(closing.value.cashToCloseUsd)} (illustrative)`],
            ]}
          />
        )}
        {isOk(closing) && isOk(estimate) && (
          <p>
            Cash to close rose {usd(closing.value.cashToCloseUsd - estimate.value.cashToCloseUsd)}{" "}
            because the county recording fee increased. Compare the two amounts before funding.
          </p>
        )}
      </Panel>
    </>
  );
}

function RecordRow({
  label,
  record,
}: {
  label: string;
  record: Loaded<RecordedInstrument> | undefined;
}) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>
        {stateChip(record)}{" "}
        {isOk(record) && (
          <Mono>
            {record.value.recordingReference} · {day(record.value.recordedAt)}
          </Mono>
        )}
      </td>
    </tr>
  );
}

export function ClosingTab() {
  const file = useLoanFile();
  const deed = useRead(() => load(SHARED.deedRecord(), RecordedInstrument), []);
  return (
    <>
      <Panel title="Clear to close" aside={stateChip(file.decision)}>
        <p className="dim">
          Juniper checks approval and Alex’s receipt of the Closing Disclosure. At least three
          business days must pass after receipt before signing. In this demo Juniper sends
          instructions to Sextant on closing day for a simulated signing.
        </p>
        <p>
          <a href={appUrl("title", "files/STE-2026-0417/closing")}>Open Sextant's closing room</a>
        </p>
      </Panel>
      <Panel title="County record (public register)">
        <p className="dim">Land records are public by law: no grant is needed to read it.</p>
        <TableScroll label="County records">
          <table className="grid">
            <tbody>
              <RecordRow label="Warranty deed" record={deed} />
              <RecordRow label="Mortgage" record={file.mortgageRecord} />
            </tbody>
          </table>
        </TableScroll>
      </Panel>
    </>
  );
}
