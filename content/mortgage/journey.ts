// AUTHORED-BY Claude Fable 5.2
/**
 * The pod effects of the 24 tour steps (design.md section b.5), as plain functions over a
 * `World`. The apps call the same functions the headless journey test calls: an app supplies the
 * button and the screen, this file supplies what the button does to the pods.
 *
 * Each step is one or more beats. A beat happens on one simulated day and names who acts. Where
 * an organisation reacts to something in its inbox while the visitor is looking at another app,
 * the reaction is an agent function (`agents`), called here in order.
 *
 * Nothing here decides access. Every read and write goes through `world.fetchAs(owner)`, and the
 * pod server allows or refuses it from the ACL documents the wallet wrote.
 */

import {
  AccessRequest,
  AgentProfile,
  buildClosingDisclosure,
  buildClosingRecord,
  buildConsentReceipt,
  buildCredentialPointer,
  buildCreditReport,
  buildCreditScoreNotice,
  buildDeliveredDocument,
  buildEscrowAccountStatement,
  buildLoanApplication,
  buildLoanEstimate,
  buildLoanTransferNotice,
  buildPaymentMandate,
  buildRecordedInstrument,
  buildRecordingReceipt,
  buildServiceOrder,
  buildSettlementStatement,
  buildUnderwritingDecision,
  ClosingDisclosure,
  ConsentReceipt,
  ContactDetails,
  CredentialPointer,
  DPV,
  EmploymentIncomeCredential,
  FIBO,
  LoanApplication,
  LoanEstimate,
  MORT,
  type MortgageResourceKind,
  PurchaseAgreement,
  RESOURCE_TARGET_CLASSES,
  RecordedInstrument,
  SCHEMA,
  SubjectProperty,
} from "@mortgage/data-model";
import {
  addBusinessDays,
  businessDaysBetween,
  earliestConsummationAfterClosingDisclosure,
  isoDate,
  loanEstimateDeadline,
} from "@mortgage/demo-kit/calendar";
import type { OrgSlug } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import {
  ACCOUNTS,
  APPRAISAL,
  AUTOPAY,
  BORROWER,
  CONFIRMATIONS,
  CREDIT,
  DAY,
  EMPLOYMENT,
  ESCROW,
  ESCROW_OPENING_DEPOSIT_USD,
  INSURANCE,
  LOAN,
  LOAN_ESTIMATE,
  PROPERTY,
  RATIOS,
  SELLER_NAME,
  TITLE_FILE,
} from "./facts.js";
import {
  applyExpiries,
  approveRequest,
  type GrantCode,
  grantRecords,
  membersOf,
  policyUrl,
  requestAccess,
  revokeGrant,
  termEnded,
  whileSharing,
} from "./grants.js";
import { INSPECTION_HOLD, readInspection, resetInspection } from "./inspection.js";
import {
  checkAtSource,
  digestOf,
  type Issuer,
  issueToPod,
  recordIssuance,
  sign,
  statusListOf,
} from "./issuers.js";
import {
  answerOnce,
  answerOrAwait,
  answerOrAwaitReply,
  deliver,
  findMember,
  readMessage,
  shareInOwnPod,
} from "./messages.js";
import {
  openPrequalification,
  type PrequalifyingLender,
  presentThresholdProofs,
  verifyPresentation,
} from "./prequalification.js";
import {
  APPRAISAL_HOLD,
  EMPLOYMENT_HOLD,
  ORDER_HOLD,
  requireClosing,
  requireClosingAccess,
  requireProcessing,
  requireSettlement,
} from "./processing.js";
import { identityCredentialUrl } from "./seed.js";
import { vcKit } from "./vc.js";
import {
  at,
  createResource,
  dateOf,
  PodRequestError,
  podUrl,
  put,
  putResource,
  readDataset,
  readText,
  remove,
  statusOf,
  type World,
  webid,
} from "./world.js";

const alexUrl = (world: World, path: string) => podUrl(world, "alex", path);
const loanFile = (world: World, path: string) =>
  podUrl(world, "lender", `loans/${LOAN.loanNumber}/${path}`);
const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`;

/** The loan terms every disclosure repeats. */
const TERMS = {
  aprPercent: LOAN.aprPercent,
  cashToCloseUsd: LOAN.cashToCloseUsd,
  closingCostsUsd: LOAN.closingCostsUsd,
  estimatedTotalMonthlyPaymentUsd: LOAN.estimatedTotalMonthlyPaymentUsd,
  interestRatePercent: LOAN.interestRatePercent,
  loanTermMonths: LOAN.loanTermMonths,
  monthlyPrincipalAndInterestUsd: LOAN.monthlyPrincipalAndInterestUsd,
  principalUsd: LOAN.principalUsd,
  propertyAddress: PROPERTY.address,
} as const;

/** Where each credential in Alex's pod lives, who issues it and what shape it has. */
export const CREDENTIALS = Object.freeze({
  assets: { issuer: "bank", kind: "asset-credential", path: "credentials/assets" },
  "credit-summary": {
    issuer: "bureau",
    kind: "credit-score-credential",
    path: "credentials/credit-summary",
  },
  "employment-income": {
    issuer: "payroll",
    kind: "employment-income-credential",
    path: "credentials/employment-income",
  },
  "evidence-of-insurance": {
    issuer: "insurer",
    kind: "evidence-of-insurance-credential",
    path: "insurance/evidence-of-insurance",
  },
  identity: { issuer: "bank", kind: "identity-credential", path: "identity/identity-credential" },
  "title-commitment": {
    issuer: "title",
    kind: "title-commitment-credential",
    path: "mortgage/closing/title-commitment",
  },
} as const satisfies Record<string, { issuer: Issuer; kind: MortgageResourceKind; path: string }>);

export type CredentialName = keyof typeof CREDENTIALS;

/** What the underwriting service reads in the vault. Credit it takes from the lender's own report. */
export const UNDERWRITTEN = Object.freeze(["employment-income", "assets"] as const);

/** Keep a signed record, as received, in Juniper's own loan file. */
const fileRecord = (world: World, name: string, body: string): Promise<unknown> =>
  put(world.fetchAs("lender"), loanFile(world, `records/${name}`), body, "text/turtle");

/** Read a record another organisation holds, and keep a copy in Juniper's loan file. */
async function readAndFile(world: World, url: string, name: string): Promise<void> {
  await fileRecord(world, name, await readText(world.fetchAs("lender"), url));
}

/** A pointer the reader keeps in its own store after checking a credential at source. */
async function keepPointer(
  world: World,
  reader: OrgSlug,
  iri: string,
  name: CredentialName,
  time: string,
  record: string = name,
): Promise<void> {
  const entry = CREDENTIALS[name];
  const url = alexUrl(world, entry.path);
  const check = await checkAtSource(world, reader, url, entry.kind, [entry.issuer], time);
  if (!check.result.verified || check.result.credential === undefined) {
    throw new Error(
      `${name} failed its check at source: ${check.result.errors.map((error) => error.code).join(", ")}`,
    );
  }
  // The lender has to be able to show what it relied on, whatever happens to its access later:
  // it files the signed record itself. Everyone else keeps the pointer and the digest.
  const filed = reader === "lender";
  if (filed) await fileRecord(world, record, check.body);
  await putResource(
    world.fetchAs(reader),
    buildCredentialPointer({
      asOf: new Date(check.result.credential.validFrom ?? at(world, time)),
      checkedAt: at(world, time),
      credentialType: RESOURCE_TARGET_CLASSES[entry.kind],
      iri,
      issuer: webid(world, entry.issuer),
      loanNumber: LOAN.loanNumber,
      sha256: digestOf(check.body),
      signatureVerified: true,
      statusChecked: true,
      url,
    }),
  );
  world.note({
    kind: "verified",
    org: reader,
    refs: [url, iri],
    text: filed
      ? "Signature, issuer key and revocation status checked at source. The signed record is filed in the loan file, which the lender must keep."
      : "Signature, issuer key and revocation status checked at source. A pointer and a digest are kept, not a copy.",
  });
}

// --- Chapter 1: get ready ----------------------------------------------------------------------

/** Run the approval and its follow-through as one operation, including when a page
 * comes back from the wallet to finish a delivery. */
function sharing(codes: readonly GrantCode[], action: (world: World) => Promise<void>) {
  return (world: World) => whileSharing(world, codes, action);
}

/** A reload can fall between delivery and the issuer's filing. Alex checks the
 * actual copy in the vault. The issuer gets only the date, URL and digest for
 * its usual pointer, and still cannot read back from the write-only slot. */
async function finishFiling(
  world: World,
  issuer: Issuer,
  name: string,
  url: string,
  kind: MortgageResourceKind,
  receipt?: CredentialPointer,
): Promise<Date | undefined> {
  const response = await world.fetchAs("alex")(url, { method: "HEAD" });
  if (response.status === 404 && !receipt) return;
  if (!response.ok) throw new Error("Alex’s original copy could not be found.");
  const { body, result } = await checkAtSource(world, "alex", url, kind, [issuer], "09:15");
  const sha256 = digestOf(body);
  if (
    !result.verified ||
    result.credential?.id !== url ||
    !result.credential.validFrom ||
    (receipt && receipt.sha256 !== sha256)
  )
    throw new Error("Alex’s original copy could not be verified. It was left unchanged.");
  const asOf = new Date(result.credential.validFrom);
  if (!receipt) {
    await createResource(
      world.fetchAs(issuer),
      buildCredentialPointer({
        asOf,
        credentialType: RESOURCE_TARGET_CLASSES[kind],
        iri: podUrl(world, issuer, `issued/${name}`),
        issuer: webid(world, issuer),
        sha256,
        url,
      }),
    );
  }
  return asOf;
}

/** One issuer asks for its slot, Alex approves, and the signed credential is written to the pod. */
async function shareCredential(
  world: World,
  grant: GrantCode,
  name: "employment-income" | "assets" | "credit-summary",
  claims: Parameters<typeof sign>[1]["claims"],
  hiddenField?: string,
): Promise<void> {
  return whileSharing(world, [grant], async (held) => {
    const entry = CREDENTIALS[name];
    // A reload can leave one issuance on file. Keep the request and its original
    // deadline, even if another tab advanced the demo while the issuer was open.
    const previous = (await grantRecords(held)).find((record) => record.code === grant);
    // A first issuance is on the step's own day. A later one left over on the shared clock goes
    // back to it, so if this is cut off, only a day reached afterwards counts against the term.
    let world = held;
    if (previous) {
      if (held.currentDay) world = { ...held, day: await held.currentDay() };
    } else if (held.currentDay && (await held.currentDay()) > held.day)
      await held.setCurrentDay?.(held.day);
    let first: CredentialPointer | undefined;
    if (previous) {
      const issued = await membersOf(
        world.fetchAs(entry.issuer),
        podUrl(world, entry.issuer, "issued/"),
      );
      const record = podUrl(world, entry.issuer, `issued/${name}`);
      if (issued.includes(record)) {
        if (!hiddenField || issued.includes(`${record}-anchor`)) return;
        first = new CredentialPointer(
          record,
          await readDataset(world.fetchAs(entry.issuer), record),
          DataFactory,
        );
      }
      if (previous.state === "expired" || (await termEnded(world, previous.agreement))) {
        await applyExpiries(world);
        throw new Error("The original permission has expired. Sharing is off.");
      }
    }
    const request =
      previous?.agreement.sourceIri ??
      (await findRequest(world, grant)) ??
      (await requestAccess(world, grant, "09:10"));
    await approveRequest(world, request, "09:12");
    const issue = {
      claims,
      credentialId: alexUrl(world, entry.path),
      issuer: entry.issuer,
      kind: entry.kind,
      record: name,
      subject: webid(world, "alex"),
      time: "09:15",
      // Credit documents may be at most four months old on the note date.
      validDays: 120,
    };
    const anchorId = alexUrl(world, `${entry.path}-anchor`);
    const sent =
      previous &&
      (await finishFiling(world, entry.issuer, name, issue.credentialId, entry.kind, first));
    if (
      sent &&
      (!hiddenField ||
        (await finishFiling(world, entry.issuer, `${name}-anchor`, anchorId, "zk-operand-anchor")))
    )
      return;
    // To prepare a missing companion the issuer uses its original facts and
    // date locally. Only Alex's saved document is compared to the filed digest.
    const credential = sent
      ? await sign({ ...world, day: world.calendar.dayOf(sent) }, issue)
      : await issueToPod(world, issue);
    if (hiddenField === undefined) return;
    // The same issuer signs the encoding of the hidden value, so a later proof can be checked
    // against the issuer without showing the value.
    const { deriveStatusIndex, mintCapturedOperandAnchor, validityOn } = await vcKit();
    const anchor = await mintCapturedOperandAnchor({
      anchorId,
      credential,
      field: hiddenField,
      issuer: webid(world, entry.issuer),
      key: await world.keyFor(entry.issuer),
      status: (await statusListOf(world, entry.issuer)).entry(deriveStatusIndex(anchorId)),
      subject: webid(world, "alex"),
      validity: validityOn(world.calendar, world.day, { time: "09:15", validDays: 120 }),
    });
    await put(
      world.fetchAs(entry.issuer),
      anchorId,
      anchor.credential.body,
      anchor.credential.contentType,
    );
    await recordIssuance(world, entry.issuer, `${name}-anchor`, anchor.credential, "09:15");
  });
}

export const welcome = async (world: World): Promise<void> => {
  // The wallet's home screen: Alex lists the drawers of the pod.
  await readDataset(world.fetchAs("alex"), alexUrl(world, ""));
};

export const shareEmployment = (world: World): Promise<void> =>
  shareCredential(
    world,
    "G1",
    "employment-income",
    {
      employer: { name: EMPLOYMENT.employerName },
      jobTitle: EMPLOYMENT.jobTitle,
      kind: "employment-income-credential",
      monthlyGrossIncomeUsd: EMPLOYMENT.monthlyGrossIncomeUsd,
      startDate: EMPLOYMENT.startDate,
    },
    MORT.monthlyGrossIncomeUsd,
  );

export const shareAssets = (world: World): Promise<void> =>
  shareCredential(world, "G2", "assets", {
    accounts: ACCOUNTS.map((account) => ({
      accountLast4: account.accountLast4,
      amountUsd: account.balanceUsd,
      provider: { name: account.providerName },
    })),
    kind: "asset-credential",
  });

export const shareCreditSummary = (world: World): Promise<void> =>
  shareCredential(
    world,
    "G3",
    "credit-summary",
    {
      creditScoreValue: CREDIT.consumerSummaryScore,
      kind: "credit-score-credential",
      totalMonthlyDebtUsd: CREDIT.totalMonthlyDebtUsd,
    },
    MORT.creditScoreValue,
  );

// --- Chapter 2: shop ---------------------------------------------------------------------------

const PREQUALIFYING_LENDERS: readonly PrequalifyingLender[] = ["lender-b", "lender"];

/** Step 5. Both lenders have a challenge open; Alex proves to each; each lender's agent checks. */
export const proveToLenders = async (world: World): Promise<void> => {
  for (const lender of PREQUALIFYING_LENDERS) await openPrequalification(world, lender);
  for (const lender of PREQUALIFYING_LENDERS) {
    const presentation = await presentThresholdProofs(world, lender);
    const outcome = await verifyPresentation(world, lender, presentation);
    if (!outcome.qualified) throw new Error(`${lender}: ${outcome.errors.join("; ")}`);
  }
};

/** Step 6. Copperfield looks at what it holds: its inbox and its own result. Nothing of Alex's. */
export const lenderBReceived = async (world: World): Promise<void> => {
  const fetcher = world.fetchAs("lender-b");
  await readDataset(fetcher, podUrl(world, "lender-b", "inbox/"));
  await readDataset(fetcher, podUrl(world, "lender-b", "quotes/prequalification"));
};

// --- Chapter 3: apply --------------------------------------------------------------------------

export const CREDIT_AUTHORISATION = "consents/g4-credit-report-authorisation";

/** Throw unless grant `code` is active: a completion half runs only after Alex approved. */
async function requireActive(world: World, code: GrantCode, hold?: string): Promise<void> {
  const record = (await grantRecords(world)).find((candidate) => candidate.code === code);
  if (record?.state !== "active") {
    throw new Error(
      hold ?? `${code} is not active: Alex has to approve the request in the wallet first`,
    );
  }
}

/** Step 7, first half (Juniper's Start screen). Juniper asks for G4. Returns the request URL. */
export const requestApplicationAccess = (world: World): Promise<string> =>
  requestAccess(world, "G4", "10:00");

/**
 * Step 7, second half, after Alex approved G4 in the wallet: Alex's credit-report authorisation
 * is recorded. A repeat visit preserves the date of the original authorization.
 */
export const completeApplicationAccess = sharing(["G4"], async (world) => {
  await requireActive(world, "G4");
  // The authorisation is a record of its own: the lender has a permissible purpose because
  // Alex asked for credit. The grant makes this one record readable by the bureau.
  await createResource(
    world.fetchAs("alex"),
    buildConsentReceipt({
      consentStatus: DPV.ConsentGiven,
      dataController: webid(world, "lender"),
      dataSubject: webid(world, "alex"),
      iri: alexUrl(world, CREDIT_AUTHORISATION),
      issued: at(world, "10:02"),
      policy: policyUrl(world, "G4"),
      purpose: DPV.CreditChecking,
      target: webid(world, "bureau"),
    }),
  );
});

/** Step 7 in one call: Juniper asks; Alex approves the grant and signs the credit-report authorisation. */
export const approveApplicationAccess = sharing(["G4"], async (world) => {
  await approveRequest(world, await requestApplicationAccess(world), "10:02");
  await completeApplicationAccess(world);
});

/** The six pieces of information that make an application under Regulation Z. */
export const SIX_ITEMS = Object.freeze([
  { item: "Name", source: "profile/card" },
  { item: "Income", source: "credentials/employment-income" },
  {
    item: "Social Security number",
    source: "from Juniper's form. The data vault holds only the last four digits",
  },
  { item: "Property address", source: "property/subject-property" },
  { item: "Estimated value of the property", source: "property/purchase-agreement" },
  { item: "Loan amount sought", source: "demo default" },
] as const);

/** The lender's file is authoritative. Delivery to Alex can be interrupted separately. */
export async function applicationState(world: World): Promise<"missing" | "pending" | "submitted"> {
  const lender = world.fetchAs("lender");
  const loans = await membersOf(lender, podUrl(world, "lender", "loans/"));
  const folder = loanFile(world, "");
  if (
    !loans.includes(folder) ||
    !(await membersOf(lender, folder)).includes(loanFile(world, "application"))
  )
    return "missing";
  const copy = await world.fetchAs("alex")(alexUrl(world, "mortgage/juniper/application"), {
    method: "HEAD",
  });
  if (copy.status === 404) return "pending";
  if (!copy.ok) throw new PodRequestError("HEAD", copy.url, copy.status);
  return "submitted";
}

/** Juniper fills the form from the pod and checks each credential at source once. */
async function fileApplication(world: World): Promise<void> {
  const lender = world.fetchAs("lender");
  const profileUrl = alexUrl(world, "profile/card");
  const profile = new AgentProfile(profileUrl, await readDataset(lender, profileUrl), DataFactory);
  const contactUrl = alexUrl(world, "profile/contact");
  const contact = new ContactDetails(
    contactUrl,
    await readDataset(lender, contactUrl),
    DataFactory,
  );
  const propertyUrl = alexUrl(world, "property/subject-property");
  const property = new SubjectProperty(
    propertyUrl,
    await readDataset(lender, propertyUrl),
    DataFactory,
  );
  const agreementUrl = alexUrl(world, "property/purchase-agreement");
  const agreement = new PurchaseAgreement(
    agreementUrl,
    await readDataset(lender, agreementUrl),
    DataFactory,
  );
  if (profile.agent.name !== BORROWER.name || contact.emails.size === 0) {
    throw new Error("the profile does not identify the applicant");
  }
  for (const name of ["identity", "employment-income", "assets", "credit-summary"] as const) {
    await keepPointer(world, "lender", loanFile(world, `pointers/${name}`), name, "10:20");
  }
  await createResource(
    lender,
    buildLoanApplication({
      amortizationType: FIBO.AmortizationType_fixedRate,
      created: at(world, "10:30"),
      iri: loanFile(world, "application"),
      loanPurpose: FIBO.MortgageLoanPurpose_RealPropertyPurchase,
      loanTermMonths: LOAN.loanTermMonths,
      occupancy: FIBO.PropertyUsage_primaryResidence,
      property: { address: property.address },
      requestedAmountUsd: agreement.purchasePriceUsd - LOAN.downPaymentUsd,
      submittedBy: webid(world, "alex"),
    }),
  );
}

/** Step 8. On retry, send the original application without refiling or redating it. */
export const submitApplication = sharing(["G4"], async (world) => {
  await requireActive(world, "G4");
  const state = await applicationState(world);
  if (state === "submitted") return;
  if (state === "missing") await fileApplication(world);

  const lender = world.fetchAs("lender");
  const url = loanFile(world, "application");
  const filed = new LoanApplication(url, await readDataset(lender, url), DataFactory);
  const { amortizationType, loanPurpose, occupancy } = filed;
  if (!amortizationType || !loanPurpose || !occupancy)
    throw new Error("Juniper's application is incomplete.");
  await createResource(
    lender,
    buildLoanApplication({
      amortizationType,
      loanPurpose,
      occupancy,
      created: filed.created,
      iri: alexUrl(world, "mortgage/juniper/application"),
      loanTermMonths: filed.loanTermMonths,
      property: { address: filed.subjectProperty.address },
      requestedAmountUsd: filed.requestedAmount.amountValue,
      submittedBy: filed.submittedByIri,
    }),
  );
  const applied = isoDate(filed.created);
  world.note({
    kind: "clock",
    org: "lender",
    text: `All six items received on ${applied}: this is the application date. The Loan Estimate must be delivered or mailed by ${loanEstimateDeadline(applied)}, the third business day.`,
  });
});

/** What the agents do when a message lands in their inbox. Each acts only as its organisation. */
export const agents = {
  /** Quillon checks the borrower's authorisation in the pod, then releases the report to Juniper. */
  async bureauFulfilCreditOrder(world: World, messageUrl: string): Promise<string | undefined> {
    return answerOnce(world, "bureau", messageUrl, "11:01", async () => {
      const bureau = world.fetchAs("bureau");
      const message = await readMessage(world, "bureau", messageUrl);
      const authorisationUrl = alexUrl(world, CREDIT_AUTHORISATION);
      if (!message.objectIris.has(authorisationUrl)) {
        throw new Error("the order names no authorization from the consumer");
      }
      const authorisation = new ConsentReceipt(
        authorisationUrl,
        await readDataset(bureau, authorisationUrl),
        DataFactory,
      );
      if (
        authorisation.consentStatus !== DPV.ConsentGiven ||
        authorisation.dataControllerIri !== message.actorIri ||
        authorisation.purposeIri !== DPV.CreditChecking
      ) {
        throw new Error("the authorization does not cover a credit report for this lender");
      }
      const report = await putResource(
        bureau,
        buildCreditReport({
          authorisedBy: authorisationUrl,
          borrower: webid(world, "alex"),
          creator: webid(world, "bureau"),
          iri: podUrl(world, "bureau", `orders/${LOAN.loanNumber}/report`),
          issued: at(world, "11:05"),
          loanNumber: LOAN.loanNumber,
          permissiblePurpose:
            "Credit transaction initiated by the consumer (Fair Credit Reporting Act, section 604(a)(3)(A))",
          reportNumber: "QCB-TM-20417",
          scores: CREDIT.triMerge.map((entry) => ({
            created: at(world, "11:05"),
            score: entry.score,
            scoreModel: MORT.ScoreModel_ClassicFICO,
            source: entry.source,
          })),
          totalMonthlyDebtUsd: CREDIT.totalMonthlyDebtUsd,
        }),
      );
      // Released to the lender and to the underwriting service it names.
      await shareInOwnPod(world, "bureau", `orders/${LOAN.loanNumber}/`, ["lender", "aus"]);
      return deliver(world, {
        from: "bureau",
        inReplyTo: messageUrl,
        kind: MORT.MessageKind_CreditReportDelivery,
        objects: [report],
        summary: "Tri-merge credit report for loan JHL-1001, released to Juniper Home Loans",
        time: "11:06",
        to: "lender",
      });
    });
  },

  /**
   * Castellan reads income and assets at source, by reference, and Juniper's own credit report
   * from the bureau (a score the consumer holds is not accepted), and returns its findings.
   */
  async ausRunCasefile(world: World, messageUrl: string): Promise<string | undefined> {
    return answerOnce(world, "aus", messageUrl, "11:16", async () => {
      const aus = world.fetchAs("aus");
      const message = await readMessage(world, "aus", messageUrl);
      const casefile = `casefiles/${LOAN.loanNumber}/`;
      for (const name of UNDERWRITTEN) {
        if (!message.objectIris.has(alexUrl(world, CREDENTIALS[name].path))) {
          throw new Error(`the casefile does not reference ${name}`);
        }
        await keepPointer(
          world,
          "aus",
          podUrl(world, "aus", `${casefile}source-checks/${name}`),
          name,
          "11:20",
        );
      }
      const reportUrl = podUrl(world, "bureau", `orders/${LOAN.loanNumber}/report`);
      if (!message.objectIris.has(reportUrl)) {
        throw new Error("the casefile does not reference the credit report");
      }
      await readDataset(aus, reportUrl);
      const applicationUrl = loanFile(world, "application");
      await readDataset(aus, applicationUrl);
      const findings = await putResource(
        aus,
        buildDeliveredDocument({
          about: applicationUrl,
          creator: webid(world, "aus"),
          description: [
            "Recommendation: Approve/Eligible. This is a recommendation; the lender's underwriter decides.",
            "Income and assets were read at source and their signatures checked. Credit is from the lender's own three-bureau report.",
            `Loan to value ${RATIOS.loanToValuePercent}%. Debt to income ${RATIOS.debtToIncomePercent}%, counting the new payment.`,
            "Conditions: appraisal supporting the value; title commitment; evidence of homeowner's insurance;",
            "verification of employment no more than 10 business days before the note date.",
          ].join(" "),
          identifier: "CHF-2026-88104",
          iri: podUrl(world, "aus", `${casefile}findings`),
          issued: at(world, "11:25"),
          loanNumber: LOAN.loanNumber,
          name: "Underwriting findings",
        }),
      );
      await shareInOwnPod(world, "aus", casefile, ["lender"]);
      return deliver(world, {
        from: "aus",
        inReplyTo: messageUrl,
        kind: MORT.MessageKind_FindingsDelivery,
        objects: [findings],
        summary: "Underwriting findings for casefile JHL-1001: Approve/Eligible, with conditions",
        time: "11:26",
        to: "lender",
      });
    });
  },

  /** A service provider that needs part of Alex's data asks Alex for exactly that part. */
  async requestFromOrder(
    world: World,
    owner: "appraisal" | "title",
    messageUrl: string,
  ): Promise<string | undefined> {
    return answerOnce(world, owner, messageUrl, "09:35", async () => {
      await readMessage(world, owner, messageUrl);
      return requestAccess(world, owner === "appraisal" ? "G5" : "G6", "09:40");
    });
  },

  /** Juniper, as creditor, gives the applicant a copy of the appraisal. */
  async lenderReceiveAppraisal(world: World, messageUrl: string): Promise<void> {
    await answerOnce(world, "lender", messageUrl, "15:05", async () => {
      const lender = world.fetchAs("lender");
      const message = await readMessage(world, "lender", messageUrl);
      const [reportUrl] = [...message.objectIris];
      if (reportUrl === undefined) throw new Error("the delivery names no report");
      const check = await checkAtSource(
        world,
        "lender",
        reportUrl,
        "appraisal-credential",
        ["appraisal"],
        "15:10",
        // The report is delivered from the appraiser's pod, so name whose it must be.
        "alex",
      );
      if (!check.result.verified) throw new Error("the appraisal did not verify");
      world.note({
        kind: "verified",
        org: "lender-desk",
        refs: [reportUrl],
        text: "Appraisal report checked: signed by Plumbline Valuation, not revoked.",
      });
      await fileRecord(world, "appraisal", check.body);
      await put(lender, alexUrl(world, "mortgage/juniper/appraisal"), check.body, "text/turtle");
      await putResource(lender, serviceOrder(world, "appraisal", SCHEMA.OrderDelivered));
    });
  },

  /** Ledgerly answers a refresh request from its own payroll record: a new credential, the old one revoked. */
  async payrollRefresh(world: World, messageUrl: string): Promise<string | undefined> {
    return answerOnce(world, "payroll", messageUrl, "09:25", async () => {
      const message = await readMessage(world, "payroll", messageUrl);
      const entry = CREDENTIALS["employment-income"];
      const credentialId = alexUrl(world, entry.path);
      if (message.actorIri !== webid(world, "lender") || !message.objectIris.has(credentialId)) {
        throw new Error("only Juniper may ask for a refresh of this verification");
      }
      const list = await statusListOf(world, "payroll");
      const { deriveStatusIndex } = await vcKit();
      const newIndex = deriveStatusIndex(`${credentialId}#refresh-day-${world.day}`);
      const refreshed = await sign(world, {
        claims: {
          employer: { name: EMPLOYMENT.employerName },
          jobTitle: EMPLOYMENT.jobTitle,
          kind: "employment-income-credential",
          monthlyGrossIncomeUsd: EMPLOYMENT.monthlyGrossIncomeUsd,
          startDate: EMPLOYMENT.startDate,
        },
        credentialId,
        issuer: "payroll",
        kind: entry.kind,
        statusIndex: newIndex,
        subject: webid(world, "alex"),
        time: "09:30",
        validDays: 120,
      });
      await put(world.fetchAs("payroll"), credentialId, refreshed.body, refreshed.contentType);
      await list.revoke(deriveStatusIndex(credentialId), { now: at(world, "09:31") });
      await recordIssuance(
        world,
        "payroll",
        `employment-income-refresh-day-${world.day}`,
        refreshed,
        "09:30",
      );
      return deliver(world, {
        from: "payroll",
        inReplyTo: messageUrl,
        kind: MORT.MessageKind_RefreshDelivery,
        objects: [credentialId],
        summary:
          "Employment re-verified today from the payroll record. The earlier verification is revoked",
        time: "09:32",
        to: "lender",
      });
    });
  },

  /** The county records the two instruments. The register is public: no pod of Alex's is involved. */
  async countyRecord(world: World, messageUrl: string): Promise<string | undefined> {
    return answerOnce(world, "county", messageUrl, "15:35", async () => {
      const county = world.fetchAs("county");
      await readMessage(world, "county", messageUrl);
      const instruments = [
        {
          grantees: [BORROWER.name],
          grantors: [SELLER_NAME],
          name: "Warranty deed",
          reference: "2026-0048113",
        },
        {
          grantees: ["Juniper Home Loans"],
          grantors: [BORROWER.name],
          name: "Mortgage",
          reference: "2026-0048114",
        },
      ];
      const recorded: string[] = [];
      for (const instrument of instruments) {
        recorded.push(
          await putResource(
            county,
            buildRecordedInstrument({
              creator: webid(world, "county"),
              grantees: instrument.grantees,
              grantors: instrument.grantors,
              iri: podUrl(world, "county", `records/${instrument.reference}`),
              name: instrument.name,
              parcelNumber: PROPERTY.parcelNumber,
              recordedAt: at(world, "15:40"),
              recordingReference: instrument.reference,
            }),
          ),
        );
      }
      return deliver(world, {
        from: "county",
        inReplyTo: messageUrl,
        kind: MORT.MessageKind_RecordingConfirmation,
        objects: recorded,
        summary: "Recorded: warranty deed 2026-0048113 and mortgage 2026-0048114",
        time: "15:41",
        to: "title",
      });
    });
  },

  /** Castellan accepts delivery of the closed loan and confirms the purchase. */
  async ausPurchaseLoan(world: World, messageUrl: string): Promise<string | undefined> {
    return answerOnce(world, "aus", messageUrl, "13:55", async () => {
      const aus = world.fetchAs("aus");
      const message = await readMessage(world, "aus", messageUrl);
      for (const object of message.objectIris) await readDataset(aus, object);
      const confirmation = await putResource(
        aus,
        buildDeliveredDocument({
          creator: webid(world, "aus"),
          description: `Castellan Housing Finance purchased loan ${LOAN.loanNumber} (${usd(LOAN.principalUsd)}) from Juniper Home Loans. Juniper continues to service it until further notice.`,
          identifier: "CHF-PUR-2026-31177",
          iri: podUrl(world, "aus", `deliveries/${LOAN.loanNumber}`),
          issued: at(world, "14:00"),
          loanNumber: LOAN.loanNumber,
          name: "Purchase confirmation",
        }),
      );
      await shareInOwnPod(world, "aus", `deliveries/${LOAN.loanNumber}`, ["lender"]);
      return deliver(world, {
        from: "aus",
        inReplyTo: messageUrl,
        kind: MORT.MessageKind_PurchaseConfirmation,
        objects: [confirmation],
        summary: "Castellan purchased loan JHL-1001",
        time: "14:01",
        to: "lender",
      });
    });
  },

  /** The wallet applies expiry: grants whose end has been reached lose their ACL entries. */
  walletApplyExpiries: (world: World): Promise<string[]> => applyExpiries(world),
} as const;

/**
 * The access request `code` in Alex's inbox, if it has landed. Looked for when the asking
 * organisation's agent found the order already claimed: whoever claimed it posts the request.
 */
function findRequest(world: World, code: GrantCode): Promise<string | undefined> {
  const alex = world.fetchAs("alex");
  return findMember(alex, alexUrl(world, "inbox/"), async (url) =>
    new AccessRequest(url, await readDataset(alex, url), DataFactory).grantCode === code
      ? url
      : undefined,
  );
}

/** `true` once a document Alex holds exists: what another caller is writing has landed. */
async function alexHolds(world: World, url: string): Promise<true | undefined> {
  return (await world.fetchAs("alex")(url, { method: "HEAD" })).ok ? true : undefined;
}

function serviceOrder(
  world: World,
  service: "appraisal" | "title" | "credit-report",
  status: string,
) {
  const detail = {
    appraisal: {
      kind: MORT.ServiceKind_Appraisal,
      number: APPRAISAL.orderNumber,
      seller: "appraisal",
    },
    "credit-report": {
      kind: MORT.ServiceKind_CreditReport,
      number: "JHL-1001-CR",
      seller: "bureau",
    },
    title: { kind: MORT.ServiceKind_Title, number: TITLE_FILE.commitmentNumber, seller: "title" },
  } as const;
  const entry = detail[service];
  return buildServiceOrder({
    customer: webid(world, "lender"),
    iri: loanFile(world, `orders/${service}`),
    loanNumber: LOAN.loanNumber,
    orderDate: dateOf(world, service === "credit-report" ? DAY.application : DAY.orders),
    orderNumber: entry.number,
    orderStatus: status,
    seller: webid(world, entry.seller),
    serviceKind: entry.kind,
    ...(service === "credit-report" ? { authorisedBy: alexUrl(world, CREDIT_AUTHORISATION) } : {}),
  });
}

/** Juniper orders a credit report on the consumer's authorisation, and reads it. Returns its URL. */
export const orderCreditReport = async (world: World): Promise<string> => {
  const lender = world.fetchAs("lender");
  // Credit: an order between two organisations. The report never passes through the pod.
  const order = await putResource(
    lender,
    serviceOrder(world, "credit-report", SCHEMA.OrderProcessing),
  );
  await shareInOwnPod(world, "lender", `loans/${LOAN.loanNumber}/orders/credit-report`, ["bureau"]);
  const orderMessage = await deliver(world, {
    from: "lender",
    kind: MORT.MessageKind_CreditReportOrder,
    objects: [order, alexUrl(world, CREDIT_AUTHORISATION)],
    summary: "Order for a tri-merge credit report, with the consumer's authorization",
    time: "11:00",
    to: "bureau",
  });
  const delivery = await answerOrAwaitReply(world, "lender", "bureau", orderMessage, () =>
    agents.bureauFulfilCreditOrder(world, orderMessage),
  );
  const [reportUrl] = [...(await readMessage(world, "lender", delivery)).objectIris];
  if (reportUrl === undefined) throw new Error("the bureau delivered no report");
  await readAndFile(world, reportUrl, "credit-report");
  await putResource(lender, serviceOrder(world, "credit-report", SCHEMA.OrderDelivered));
  return reportUrl;
};

/** Step 9. The loan officer pulls credit and runs automated underwriting. */
export const pullCreditAndRunAus = async (world: World): Promise<void> => {
  const reportUrl = await orderCreditReport(world);
  // The scores the lender used, disclosed to the applicant: this does land in the pod.
  await disclose(world, "score-notice", (iri) =>
    buildCreditScoreNotice({
      borrower: webid(world, "alex"),
      creator: webid(world, "lender"),
      description:
        "Notice to the Home Loan Applicant. Juniper Home Loans obtained these credit scores in connection with your application. The lender uses the middle of the three.",
      iri,
      issued: at(world, "11:10"),
      loanNumber: LOAN.loanNumber,
      name: "Credit score disclosure",
      scores: CREDIT.triMerge.map((entry) => ({
        created: at(world, "11:05"),
        keyFactors: [
          "Length of time accounts have been established",
          "Proportion of balances to credit limits on revolving accounts",
        ],
        score: entry.score,
        scoreModel: MORT.ScoreModel_ClassicFICO,
        source: entry.source,
      })),
    }),
  );
  // Underwriting: the lender submits; the service reads the two credentials and the report itself.
  await shareInOwnPod(world, "lender", `loans/${LOAN.loanNumber}/application`, ["aus"]);
  const casefile = await deliver(world, {
    from: "lender",
    kind: MORT.MessageKind_CasefileSubmission,
    objects: [
      loanFile(world, "application"),
      ...UNDERWRITTEN.map((name) => alexUrl(world, CREDENTIALS[name].path)),
      reportUrl,
    ],
    summary:
      "Casefile JHL-1001 submitted for automated underwriting, with income, assets and the credit report by reference",
    time: "11:15",
    to: "aus",
  });
  const findings = await answerOrAwaitReply(world, "lender", "aus", casefile, () =>
    agents.ausRunCasefile(world, casefile),
  );
  for (const object of (await readMessage(world, "lender", findings)).objectIris) {
    await readAndFile(world, object, "underwriting-findings");
  }
};

/** Step 10. Castellan's console shows its own casefile: the source checks and the findings. */
export const ausSourceChecks = async (world: World): Promise<void> => {
  const aus = world.fetchAs("aus");
  const casefile = podUrl(world, "aus", `casefiles/${LOAN.loanNumber}/`);
  await readDataset(aus, `${casefile}source-checks/`);
  await readDataset(aus, `${casefile}findings`);
};

/** One copy to the borrower's vault, one in Juniper's own file: it must be able to show what it sent. */
async function disclose(
  world: World,
  name:
    | "closing-disclosure"
    | "initial-escrow-statement"
    | "loan-estimate"
    | "sale-notice"
    | "score-notice"
    | "servicing-transfer-notice",
  build: (iri: string) => Parameters<typeof putResource>[1],
): Promise<void> {
  const lender = world.fetchAs("lender");
  // Delivery can race a confirmation in a second tab. Only the pod can
  // atomically check absence at the moment each copy arrives.
  await createResource(lender, build(loanFile(world, `records/${name}`)));
  await createResource(lender, build(alexUrl(world, `mortgage/juniper/${name}`)));
}

/** Record the answer on the documents actually delivered. A retry finishes only
 * the missing work, retaining the original answer date even across demo days.
 * File a distinct receipt last so a repeated delivery can never enable Next. */
async function confirmDisclosure(world: World, name: keyof typeof CONFIRMATIONS): Promise<Date> {
  await requireActive(world, "G4");
  const lender = world.fetchAs("lender");
  const file = loanFile(world, `records/${name}`);
  const copy = alexUrl(world, `mortgage/juniper/${name}`);
  const Document = name === "loan-estimate" ? LoanEstimate : ClosingDisclosure;
  const records = await Promise.all(
    [file, copy].map(async (url, index) => {
      const dataset = await readDataset(index === 0 ? lender : world.fetchAs("alex"), url);
      return new Document(url, dataset, DataFactory);
    }),
  );
  const answer = (record: LoanEstimate | ClosingDisclosure) =>
    record instanceof LoanEstimate ? record.intentToProceedDate : record.receivedDate;
  const dates = records.map(answer);
  const date = dates[0] ?? dates[1] ?? dateOf(world, world.day);
  if (dates.some((value) => value && value.getTime() !== date.getTime()))
    throw new Error("The two copies show different dates. Check the loan file before continuing.");
  const intent = name === "loan-estimate";
  if (
    !intent &&
    world.calendar.date(DAY.closing) < earliestConsummationAfterClosingDisclosure(isoDate(date))
  )
    throw new Error("The closing date is too early for this receipt date.");
  for (const record of records) {
    if (answer(record)) continue;
    if (record instanceof LoanEstimate) record.intentToProceedDate = date;
    else record.receivedDate = date;
    await putResource(lender, record);
  }
  const receipt = podUrl(world, "lender", CONFIRMATIONS[name]);
  if (!dates.every(Boolean) || (await statusOf(lender, receipt)) !== 200)
    await createResource(
      lender,
      buildDeliveredDocument({
        about: file,
        creator: webid(world, "lender"),
        iri: receipt,
        name: intent ? "Intent to proceed" : "Closing Disclosure receipt",
        description: intent
          ? "Alex confirmed the intent to proceed after receiving the Loan Estimate."
          : "Alex confirmed receipt of the Closing Disclosure.",
        loanNumber: LOAN.loanNumber,
        issued: world.calendar.clock(world.calendar.dayOf(date), "10:00"),
      }),
    );
  return date;
}

function loanEstimate(world: World, iri: string) {
  const issued = world.calendar.date(DAY.loanEstimate);
  return buildLoanEstimate({
    applicationDate: dateOf(world, DAY.application),
    borrower: webid(world, "alex"),
    creator: webid(world, "lender"),
    // If Alex does not say they intend to proceed within 10 business days, the estimate lapses.
    expires: new Date(`${addBusinessDays(issued, 10, "general")}T00:00:00Z`),
    iri,
    issued: world.calendar.clock(DAY.loanEstimate, "09:30"),
    loanNumber: LOAN.loanNumber,
    name: "Loan Estimate",
    ...TERMS,
    ...LOAN_ESTIMATE,
  });
}

/** Step 11, first beat. Juniper delivers the Loan Estimate to the pod. */
export const deliverLoanEstimate = async (world: World): Promise<void> => {
  await disclose(world, "loan-estimate", (iri) => loanEstimate(world, iri));
  const applied = world.calendar.date(DAY.application);
  const delivered = world.calendar.date(world.day);
  world.note({
    kind: "clock",
    org: "lender",
    text: `Loan Estimate delivered on business day ${businessDaysBetween(applied, delivered, "general")} of 3 after the application.`,
  });
};

/** Step 11, second beat. Alex says "I intend to proceed" in Juniper's portal; Juniper records it. */
export const intendToProceed = sharing(["G4"], async (world) => {
  await confirmDisclosure(world, "loan-estimate");
});

// --- Chapter 4: processing ---------------------------------------------------------------------

/** Step 12. Four orders. Two providers need part of Alex's data and ask Alex for that part. */
export const orderServices = sharing(["G5", "G6"], async (world) => {
  await requireProcessing(world, "order");
  await requireActive(world, "G4", ORDER_HOLD);
  const lender = world.fetchAs("lender");
  const requests: string[] = [];
  for (const service of ["appraisal", "title"] as const) {
    const request = serviceOrder(world, service, SCHEMA.OrderProcessing);
    const order = request.value;
    const created = await createResource(lender, request);
    if (created && service === "appraisal") resetInspection();
    await shareInOwnPod(world, "lender", `loans/${LOAN.loanNumber}/orders/${service}`, [service]);
    const message = await deliver(world, {
      from: "lender",
      kind: MORT.MessageKind_ServiceOrder,
      objects: [order],
      summary:
        service === "appraisal"
          ? "Appraisal ordered for 14 Larch Lane. The appraiser is assigned from the panel; Juniper's sales staff take no part"
          : "Title search, commitment and settlement ordered for 14 Larch Lane",
      time: "09:30",
      to: service,
    });
    requests.push(
      await answerOrAwait(world, {
        answer: () => agents.requestFromOrder(world, service, message),
        claimant: service,
        look: () => findRequest(world, service === "appraisal" ? "G5" : "G6"),
        messageUrl: message,
      }),
    );
  }
  world.note({
    kind: "no-solid",
    org: "lender-desk",
    text: "Juniper sent the address to a flood zone service. The service needs no access to the data vault.",
  });
  world.note({
    kind: "no-solid",
    org: "lender-desk",
    text: "Alex signed Form 4506-C. The IRS sends tax transcripts directly to Juniper without opening the data vault.",
  });
  // Alex approves both requests in the wallet.
  for (const [index, request] of requests.entries()) {
    await approveRequest(world, request, index === 0 ? "12:00" : "12:01");
  }
});

const appraisalReport = (world: World) =>
  podUrl(world, "appraisal", `orders/${APPRAISAL.orderNumber}/appraisal`);

/** Step 13. The appraiser reads the property and the contract, reports, and the copy reaches Alex. */
export const submitAppraisal = async (world: World): Promise<void> => {
  // Juniper must be able to deliver the applicant's copy, even if the order is already out.
  await requireActive(world, "G4", APPRAISAL_HOLD);
  // G2 and G3 ran for seven days; the wallet has removed them by now.
  await agents.walletApplyExpiries(world);
  const appraiser = world.fetchAs("appraisal");
  const propertyUrl = alexUrl(world, "property/subject-property");
  const property = new SubjectProperty(
    propertyUrl,
    await readDataset(appraiser, propertyUrl),
    DataFactory,
  );
  await readDataset(appraiser, alexUrl(world, "property/purchase-agreement"));
  if (!readInspection().every(Boolean)) throw new Error(INSPECTION_HOLD);
  await issueToPod(world, {
    claims: {
      appraiser: { licenseId: APPRAISAL.appraiserLicenseId, name: APPRAISAL.appraiserName },
      kind: "appraisal-credential",
      property: { address: property.address, appraisedValueUsd: APPRAISAL.appraisedValueUsd },
      reportIssued: world.calendar.date(world.day),
    },
    credentialId: appraisalReport(world),
    issuer: "appraisal",
    kind: "appraisal-credential",
    record: "appraisal",
    subject: webid(world, "alex"),
    time: "15:00",
    validDays: 120,
  });
  await deliverAppraisal(world);
};

/** Also used when the signed report survived a reload but delivery did not. */
export async function deliverAppraisal(world: World): Promise<void> {
  // Alex can withdraw between signing and a retry of the delivery.
  await requireActive(world, "G4", APPRAISAL_HOLD);
  await shareInOwnPod(world, "appraisal", `orders/${APPRAISAL.orderNumber}/`, ["lender"]);
  const delivery = await deliver(world, {
    from: "appraisal",
    kind: MORT.MessageKind_AppraisalDelivery,
    objects: [appraisalReport(world)],
    summary: `Appraisal report for 14 Larch Lane delivered: ${usd(APPRAISAL.appraisedValueUsd)}`,
    time: "15:05",
    to: "lender",
  });
  // When Juniper's own agent took the delivery in hand first, wait for the copy it writes.
  const copy = alexUrl(world, "mortgage/juniper/appraisal");
  await answerOrAwait(world, {
    answer: async () => {
      await agents.lenderReceiveAppraisal(world, delivery);
      return alexHolds(world, copy);
    },
    claimant: "lender",
    look: () => alexHolds(world, copy),
    messageUrl: delivery,
  });
  // The report is delivered, so Plumbline's access ends.
  await agents.walletApplyExpiries(world);
}

const titleDirectory = `files/${TITLE_FILE.commitmentNumber}/`;
export const titleCommitmentPath = `${titleDirectory}commitment`;

/** Step 14. The title agent reads the name and the contract, and issues the commitment. */
export const issueTitleCommitment = async (world: World): Promise<void> => {
  const title = world.fetchAs("title");
  const profileUrl = alexUrl(world, "profile/card");
  const profile = new AgentProfile(profileUrl, await readDataset(title, profileUrl), DataFactory);
  const agreementUrl = alexUrl(world, "property/purchase-agreement");
  const agreement = new PurchaseAgreement(
    agreementUrl,
    await readDataset(title, agreementUrl),
    DataFactory,
  );
  const commitment = await issueToPod(world, {
    claims: {
      commitmentNumber: TITLE_FILE.commitmentNumber,
      exceptions: TITLE_FILE.exceptions,
      kind: "title-commitment-credential",
      loanPolicyAmountUsd: LOAN.principalUsd,
      ownerPolicyAmountUsd: agreement.purchasePriceUsd,
      propertyAddress: agreement.subjectProperty.address,
      proposedInsured: [
        profile.agent.titleVesting ?? profile.agent.name,
        "Juniper Home Loans, its successors and/or assigns",
      ],
      requirements: TITLE_FILE.requirements,
      searchedThrough: world.calendar.date(world.day - 2),
      vestedOwner: agreement.sellerName,
    },
    credentialId: alexUrl(world, CREDENTIALS["title-commitment"].path),
    issuer: "title",
    kind: "title-commitment-credential",
    record: "title-commitment",
    subject: webid(world, "alex"),
    time: "14:00",
    validDays: 180,
  });
  // The lender is a proposed insured too: it gets the same signed commitment from Sextant's file.
  await put(
    title,
    podUrl(world, "title", titleCommitmentPath),
    commitment.body,
    commitment.contentType,
  );
  await deliverCommitment(world);
};

export async function deliverCommitment(world: World): Promise<void> {
  await shareInOwnPod(world, "title", titleDirectory, ["lender"]);
  const delivery = await deliver(world, {
    from: "title",
    kind: MORT.MessageKind_CommitmentDelivery,
    objects: [podUrl(world, "title", titleCommitmentPath)],
    summary: "Title commitment STE-2026-0417 issued: three requirements, two exceptions",
    time: "14:05",
    to: "lender",
  });
  const lender = world.fetchAs("lender");
  for (const object of (await readMessage(world, "lender", delivery)).objectIris) {
    await readAndFile(world, object, "title-commitment");
  }
  await putResource(lender, serviceOrder(world, "title", SCHEMA.OrderDelivered));
}

/** Wrenfield signs the evidence of insurance, naming who holds the mortgage now. */
async function issueEvidenceOfInsurance(world: World, mortgageeClause: string, time: string) {
  await issueToPod(world, {
    claims: {
      annualPremiumUsd: INSURANCE.annualPremiumUsd,
      deductibleUsd: INSURANCE.deductibleUsd,
      dwellingCoverageUsd: INSURANCE.dwellingCoverageUsd,
      kind: "evidence-of-insurance-credential",
      loanNumber: LOAN.loanNumber,
      mortgageeClause,
      policyEnd: world.calendar.date(DAY.closing + 365),
      policyNumber: INSURANCE.policyNumber,
      policyStart: world.calendar.date(DAY.closing),
      propertyAddress: PROPERTY.address,
    },
    credentialId: alexUrl(world, CREDENTIALS["evidence-of-insurance"].path),
    issuer: "insurer",
    kind: "evidence-of-insurance-credential",
    record: "evidence-of-insurance",
    subject: webid(world, "alex"),
    time,
    validDays: 365 + (DAY.closing - world.day),
  });
}

/** Step 15. Alex buys insurance from pod data; the lender reads the evidence where it lies. */
export const bindInsurance = sharing(["G7"], async (world) => {
  const request = await requestAccess(world, "G7", "10:00");
  await approveRequest(world, request, "10:01");
  const insurer = world.fetchAs("insurer");
  const propertyUrl = alexUrl(world, "property/subject-property");
  await readDataset(insurer, propertyUrl);
  await readText(insurer, alexUrl(world, "mortgage/juniper/appraisal"));
  await issueEvidenceOfInsurance(world, INSURANCE.mortgageeClause, "10:20");
  await checkBoundPolicy(world);
});

export async function checkBoundPolicy(world: World): Promise<void> {
  // Written once. The lender does not ask Alex or the insurer for it: it reads the vault.
  await keepPointer(
    world,
    "lender",
    loanFile(world, "pointers/evidence-of-insurance"),
    "evidence-of-insurance",
    "11:00",
  );
}

/** Step 16. Employment is re-verified by re-issue, and the underwriter clears the loan to close. */
export const refreshEmploymentAndClear = async (world: World): Promise<void> => {
  await requireProcessing(world, "decide");
  // The payroll provider needs permission to publish the replacement, independently
  // of Juniper's right to read the existing record.
  await requireActive(world, "G1", EMPLOYMENT_HOLD);
  const url = alexUrl(world, CREDENTIALS["employment-income"].path);
  // A stale tab can still show an open condition after the applicant ends access.
  const access = await world.fetchAs("lender")(url, { method: "HEAD" });
  if (!access.ok) throw new Error(EMPLOYMENT_HOLD);
  const request = await deliver(world, {
    from: "lender",
    kind: MORT.MessageKind_RefreshRequest,
    objects: [alexUrl(world, CREDENTIALS["employment-income"].path)],
    summary: "Please re-verify employment for loan JHL-1001 before closing",
    time: "09:00",
    to: "payroll",
  });
  const delivery = await answerOrAwaitReply(world, "lender", "payroll", request, () =>
    agents.payrollRefresh(world, request),
  );
  await readMessage(world, "lender", delivery);
  await keepPointer(
    world,
    "lender",
    loanFile(world, "pointers/employment-income"),
    "employment-income",
    "09:45",
    // Beside the first statement, not over it: underwriting relied on that one.
    "employment-income-reverified",
  );
  const refreshed = new EmploymentIncomeCredential(
    url,
    await readDataset(world.fetchAs("lender"), url),
    DataFactory,
  );
  const asOf = world.calendar.date(world.calendar.dayOf(refreshed.validFrom));
  const noteDate = world.calendar.date(DAY.closing);
  const gap = businessDaysBetween(asOf, noteDate, "general");
  if (gap < 0 || gap > 10)
    throw new Error(`employment as of ${asOf} is outside the 10-business-day window`);
  world.note({
    kind: "clock",
    org: "lender-desk",
    text: `Employment verified as of ${asOf}: ${gap} business days before the note date ${noteDate}. The limit is 10.`,
  });
  await putResource(
    world.fetchAs("lender"),
    buildUnderwritingDecision({
      approvedAmountUsd: LOAN.principalUsd,
      ausRecommendation: FIBO.UnderwritingDecision_Approve,
      creator: webid(world, "lender"),
      decisionStatus: MORT.DecisionStatus_Approved,
      evaluates: loanFile(world, "application"),
      iri: loanFile(world, "decision"),
      issued: at(world, "11:00"),
    }),
  );
};

// --- Chapter 5: closing ------------------------------------------------------------------------

function closingDisclosure(world: World, iri: string) {
  return buildClosingDisclosure({
    borrower: webid(world, "alex"),
    closingDate: dateOf(world, DAY.closing),
    creator: webid(world, "lender"),
    disbursementDate: dateOf(world, DAY.closing),
    iri,
    issued: world.calendar.clock(DAY.closingDisclosure, "09:00"),
    loanNumber: LOAN.loanNumber,
    name: "Closing Disclosure",
    ...TERMS,
  });
}

/** Step 17, first beat. Juniper delivers the Closing Disclosure to the pod. */
export const deliverClosingDisclosure = async (world: World): Promise<void> => {
  await disclose(world, "closing-disclosure", (iri) => closingDisclosure(world, iri));
};

/** Step 17, second beat. Alex confirms receipt in Juniper's portal; the waiting period is counted from it. */
export const acknowledgeClosingDisclosure = sharing(["G4"], async (world) => {
  const received = isoDate(await confirmDisclosure(world, "closing-disclosure"));
  const earliest = earliestConsummationAfterClosingDisclosure(received);
  const closing = world.calendar.date(DAY.closing);
  world.note({
    kind: "clock",
    org: "lender",
    text: `Closing Disclosure received on ${received}. Three business days must pass: the earliest closing date is ${earliest}. Closing is set for ${closing}.`,
  });
});

/** Step 18. The settlement agent runs the signing and puts Alex's copies in the pod. */
export const signAtClosing = sharing(["G4", "G6"], async (world) => {
  await requireClosing(world);
  const title = world.fetchAs("title");
  await shareInOwnPod(world, "lender", `loans/${LOAN.loanNumber}/decision`, ["title"]);
  const instructions = await deliver(world, {
    from: "lender",
    kind: MORT.MessageKind_ClosingInstructions,
    objects: [loanFile(world, "decision")],
    summary: "Closing instructions for loan JHL-1001. Funds are wired to Sextant's escrow account",
    time: "09:00",
    to: "title",
  });
  await readMessage(world, "title", instructions);
  const closing = "mortgage/closing/";
  const signed = [
    {
      description: `Promissory note for ${usd(LOAN.principalUsd)} at ${LOAN.interestRatePercent}% for ${LOAN.loanTermMonths} months, signed electronically by Alex Rivera. Borrower's copy; the one authoritative original is registered and held for the lender. Simulated signing: not a notarial act.`,
      name: "Promissory note (borrower's copy)",
      path: "signed/promissory-note",
    },
    {
      description:
        "Mortgage securing the note against 14 Larch Lane, signed by Alex Rivera. Borrower's copy; the original goes to the county for recording. Simulated signing: not a notarial act.",
      name: "Mortgage (borrower's copy)",
      path: "signed/mortgage",
    },
    {
      description: `Warranty deed from ${SELLER_NAME} to ${BORROWER.titleVesting}. Borrower's copy; the original goes to the county for recording. Simulated signing: not a notarial act.`,
      name: "Warranty deed (borrower's copy)",
      path: "signed/warranty-deed",
    },
  ];
  for (const document of signed) {
    const iri = alexUrl(world, `${closing}${document.path}`);
    if (await alexHolds(world, iri)) continue;
    await createResource(
      title,
      buildDeliveredDocument({
        creator: webid(world, "title"),
        description: document.description,
        identifier: TITLE_FILE.commitmentNumber,
        iri,
        issued: at(world, "14:30"),
        loanNumber: LOAN.loanNumber,
        name: document.name,
        propertyAddress: PROPERTY.address,
      }),
    );
  }
  // Settlement is the bank's payment signal. Recheck immediately before it,
  // and never issue a second one when resuming the escrow delivery.
  await requireClosingAccess(world);
  const settlement = alexUrl(world, `${closing}settlement-statement`);
  if (
    !(await alexHolds(world, settlement)) &&
    (await createResource(
      title,
      buildSettlementStatement({
        borrower: webid(world, "alex"),
        cashToCloseUsd: LOAN.cashToCloseUsd,
        closingDate: dateOf(world, world.day),
        creator: webid(world, "title"),
        disbursementDate: dateOf(world, world.day),
        fileNumber: TITLE_FILE.commitmentNumber,
        iri: settlement,
        issued: at(world, "15:00"),
        lineItems: [
          { amountUsd: LOAN.purchasePriceUsd, name: "Contract sales price" },
          { amountUsd: LOAN.closingCostsUsd, name: "Closing costs" },
          { amountUsd: -LOAN.principalUsd, name: "Loan amount" },
          { amountUsd: -LOAN.earnestMoneyDepositUsd, name: "Earnest money deposit" },
        ],
        loanNumber: LOAN.loanNumber,
        name: "Settlement statement",
        principalUsd: LOAN.principalUsd,
        propertyAddress: PROPERTY.address,
        purchasePriceUsd: LOAN.purchasePriceUsd,
      }),
    ))
  )
    world.note({
      kind: "no-solid",
      org: "title",
      text: "Juniper wires the loan funds to Sextant. Sextant pays the seller’s mortgage and fees, then sends the rest to the seller. These transfers happen outside the data vault.",
    });
  const confirmation = await deliver(world, {
    from: "title",
    inReplyTo: instructions,
    kind: MORT.MessageKind_ClosingConfirmation,
    summary: "Loan JHL-1001 closed and disbursed. A purchase loan has no right of rescission",
    time: "15:05",
    to: "lender",
  });
  await readMessage(world, "lender", confirmation);
  // The initial escrow account statement is given at settlement.
  await disclose(world, "initial-escrow-statement", (iri) =>
    buildEscrowAccountStatement({
      borrower: webid(world, "alex"),
      creator: webid(world, "lender"),
      iri,
      issued: at(world, "15:10"),
      lineItems: [
        { amountUsd: ESCROW.annualPropertyTaxUsd, name: "Property taxes, per year" },
        { amountUsd: ESCROW.annualInsuranceUsd, name: "Homeowner's insurance, per year" },
        { amountUsd: ESCROW_OPENING_DEPOSIT_USD, name: "Opening deposit at closing (two months)" },
      ],
      loanNumber: LOAN.loanNumber,
      monthlyEscrowPaymentUsd: LOAN.monthlyEscrowPaymentUsd,
      name: "Initial escrow account statement",
    }),
  );
  // Closing has happened, so Ledgerly's permission to re-issue ends.
  await agents.walletApplyExpiries(world);
});

/** Step 19. The settlement agent records the instruments; the receipt links the public record. */
export const recordWithCounty = async (world: World): Promise<void> => {
  await requireSettlement(world);
  const title = world.fetchAs("title");
  const submission = await deliver(world, {
    from: "title",
    kind: MORT.MessageKind_RecordingSubmission,
    summary: "eRecording submission: warranty deed and mortgage for parcel 010-204417-00",
    time: "15:30",
    to: "county",
  });
  const confirmation = await answerOrAwaitReply(world, "title", "county", submission, () =>
    agents.countyRecord(world, submission),
  );
  const recorded = [...(await readMessage(world, "title", confirmation)).objectIris].sort();
  const references: string[] = [];
  for (const url of recorded) {
    references.push(
      new RecordedInstrument(url, await readDataset(title, url), DataFactory).recordingReference,
    );
  }
  await putResource(
    title,
    buildRecordingReceipt({
      creator: webid(world, "title"),
      iri: alexUrl(world, "mortgage/closing/recording-receipt"),
      issued: at(world, "15:50"),
      name: "Recording receipt",
      propertyAddress: PROPERTY.address,
      recordedInstruments: recorded,
      recordingReferences: references,
    }),
  );
  await deliver(world, {
    from: "title",
    kind: MORT.MessageKind_RecordingConfirmation,
    objects: recorded,
    summary: "Deed and mortgage for loan JHL-1001 are recorded",
    time: "15:55",
    to: "lender",
  });
};

// --- Chapter 6: after closing ------------------------------------------------------------------

/** Step 20, first beat. Juniper delivers the closed loan to Castellan, and Alex is told of the sale. */
export const deliverLoan = async (world: World): Promise<void> => {
  const lender = world.fetchAs("lender");
  const mortgageRecord = podUrl(world, "county", "records/2026-0048114");
  const recorded = new RecordedInstrument(
    mortgageRecord,
    await readDataset(lender, mortgageRecord),
    DataFactory,
  );
  const record = await putResource(
    lender,
    buildClosingRecord({
      borrower: webid(world, "alex"),
      closingCostsUsd: LOAN.closingCostsUsd,
      closingDate: dateOf(world, DAY.closing),
      eNoteReference: "MIN 1009999-0000100142-7 (fictional registry number)",
      interestRatePercent: LOAN.interestRatePercent,
      iri: loanFile(world, "closing-record"),
      loanTermMonths: LOAN.loanTermMonths,
      principalUsd: LOAN.principalUsd,
      property: { address: PROPERTY.address },
      recordingReference: recorded.recordingReference,
      servicerName: "Juniper Home Loans",
    }),
  );
  await shareInOwnPod(world, "lender", `loans/${LOAN.loanNumber}/closing-record`, ["aus"]);
  const delivery = await deliver(world, {
    from: "lender",
    kind: MORT.MessageKind_LoanDelivery,
    objects: [record],
    summary: "Closed loan JHL-1001 delivered for purchase",
    time: "13:00",
    to: "aus",
  });
  const purchase = await answerOrAwaitReply(world, "lender", "aus", delivery, () =>
    agents.ausPurchaseLoan(world, delivery),
  );
  for (const object of (await readMessage(world, "lender", purchase)).objectIris) {
    await readAndFile(world, object, "purchase-confirmation");
  }
  // The new owner must tell the borrower within 30 days. Juniper still services the loan and
  // has the drawer, so the owner's notice reaches Alex through it.
  await disclose(world, "sale-notice", (iri) =>
    buildLoanTransferNotice({
      borrower: webid(world, "alex"),
      creator: webid(world, "aus"),
      description:
        "Castellan Housing Finance now owns your loan. Nothing about your payments changes: Juniper Home Loans still services the loan. This notice is required within 30 days of the sale.",
      iri,
      issued: at(world, "14:30"),
      loanNumber: LOAN.loanNumber,
      name: "Notice of sale of your mortgage loan",
      noticeKind: MORT.NoticeKind_OwnershipTransfer,
      telephone: "+1-202-555-0177",
      transfereeName: "Castellan Housing Finance",
      transferEffectiveDate: dateOf(world, world.day),
      transferorName: "Juniper Home Loans",
    }),
  );
  // Sextant issues the owner's policy once recording is confirmed, which ends its access.
  await putResource(
    world.fetchAs("title"),
    buildDeliveredDocument({
      creator: webid(world, "title"),
      description: `Owner's policy of title insurance for ${usd(LOAN.purchasePriceUsd)}, insuring ${BORROWER.titleVesting}, subject to the exceptions in Schedule B.`,
      identifier: `${TITLE_FILE.commitmentNumber}-OP`,
      iri: alexUrl(world, "mortgage/closing/owners-policy"),
      issued: at(world, "16:00"),
      name: "Owner's title insurance policy",
      propertyAddress: PROPERTY.address,
    }),
  );
  await agents.walletApplyExpiries(world);
};

// 12 CFR 1024.33(c)(1) starts with the effective date itself. Both notices store
// the last protected day, not the first day without that protection.
const LAST_PROTECTED_DAY = DAY.servicingTransfer + 59;
const PAYMENT_PROTECTION =
  "For 60 days starting on the transfer date, payments Juniper receives by the due date, including any grace period in the loan terms, cannot be treated as late.";

/** Step 20, second beat (day 52). Juniper tells Alex that servicing will move, at least 15 days ahead. */
export const announceServicingTransfer = async (world: World): Promise<void> => {
  const effective = world.calendar.date(DAY.servicingTransfer);
  if (DAY.servicingTransfer - world.day < 15) {
    throw new Error("the transferor's notice must be sent at least 15 days before the transfer");
  }
  await disclose(world, "servicing-transfer-notice", (iri) =>
    buildLoanTransferNotice({
      borrower: webid(world, "alex"),
      creator: webid(world, "lender"),
      description: `Send payments to Marigold Loan Servicing starting ${effective}. Juniper Home Loans stops collecting them on that date. ${PAYMENT_PROTECTION}`,
      iri,
      issued: at(world, "09:00"),
      loanNumber: LOAN.loanNumber,
      name: "Notice of servicing transfer",
      noticeKind: MORT.NoticeKind_ServicingTransferFromTransferor,
      paymentProtectionEnds: dateOf(world, LAST_PROTECTED_DAY),
      telephone: "+1-614-555-0190",
      transfereeName: "Marigold Loan Servicing",
      transferEffectiveDate: dateOf(world, DAY.servicingTransfer),
      transferorName: "Juniper Home Loans",
    }),
  );
  // The policy has to name the new owner, in care of the new servicer. Wrenfield still has its
  // slot (its grant runs while the policy is in force), so nobody sends Alex a form.
  await deliver(world, {
    from: "lender",
    kind: MORT.MessageKind_RefreshRequest,
    objects: [alexUrl(world, CREDENTIALS["evidence-of-insurance"].path)],
    summary: `Change of mortgagee for policy ${INSURANCE.policyNumber}: ${INSURANCE.mortgageeClauseAfterSale}`,
    time: "09:10",
    to: "insurer",
  });
  await issueEvidenceOfInsurance(world, INSURANCE.mortgageeClauseAfterSale, "09:30");
};

/**
 * Step 21, first half (Marigold's Connect screen). Juniper tells Marigold the loan is boarding,
 * and Marigold asks Alex for G8. Returns the request URL.
 */
export const requestServicerAccess = async (world: World): Promise<string> => {
  await deliver(world, {
    from: "lender",
    kind: MORT.MessageKind_ServicingBoarding,
    summary:
      "Servicing of loan JHL-1001 transferred to Marigold Loan Servicing. The borrower's consent is not needed for this",
    time: "08:00",
    to: "servicer",
  });
  return requestAccess(world, "G8", "10:00");
};

/** Only the wallet's separate autopay button can issue this instruction. No journey beat does. */
export const turnOnAutopay = async (world: World): Promise<void> => {
  await requireActive(world, "G8");
  await putResource(
    world.fetchAs("alex"),
    buildPaymentMandate({
      accountLast4: AUTOPAY.account.accountLast4,
      amountUsd: LOAN.estimatedTotalMonthlyPaymentUsd,
      bankName: AUTOPAY.account.providerName,
      creator: webid(world, "alex"),
      debitDayOfMonth: AUTOPAY.debitDayOfMonth,
      iri: alexUrl(world, AUTOPAY.path),
      issued: at(world, "10:15"),
      loanNumber: LOAN.loanNumber,
      payee: webid(world, "servicer"),
    }),
  );
};

/** The instruction belongs to Alex. It can be removed even after sharing has ended. */
export const cancelAutopay = (world: World): Promise<void> =>
  remove(world.fetchAs("alex"), alexUrl(world, AUTOPAY.path));

/** After Alex approves sharing, deliver the notices. Retrying never changes autopay. */
export const completeServicerConnection = sharing(["G8"], async (world: World): Promise<void> => {
  await requireActive(world, "G8");
  const servicer = world.fetchAs("servicer");
  await readDataset(servicer, alexUrl(world, "profile/contact"));
  await readText(servicer, alexUrl(world, CREDENTIALS["evidence-of-insurance"].path));
  await createResource(
    servicer,
    buildLoanTransferNotice({
      borrower: webid(world, "alex"),
      creator: webid(world, "servicer"),
      description: `Marigold Loan Servicing now collects your payments. Your due date stays the same. ${PAYMENT_PROTECTION}`,
      iri: alexUrl(world, "mortgage/servicing/transfer-notice"),
      issued: at(world, "10:10"),
      loanNumber: LOAN.loanNumber,
      name: "Welcome: notice of servicing transfer",
      noticeKind: MORT.NoticeKind_ServicingTransferFromTransferee,
      paymentProtectionEnds: dateOf(world, LAST_PROTECTED_DAY),
      telephone: "+1-614-555-0123",
      transfereeName: "Marigold Loan Servicing",
      transferEffectiveDate: dateOf(world, DAY.servicingTransfer),
      transferorName: "Juniper Home Loans",
    }),
  );
  await createResource(
    servicer,
    buildEscrowAccountStatement({
      borrower: webid(world, "alex"),
      creator: webid(world, "servicer"),
      iri: alexUrl(world, "mortgage/servicing/escrow-statement"),
      issued: at(world, "10:12"),
      lineItems: [
        { amountUsd: ESCROW.annualPropertyTaxUsd, name: "Property taxes, per year" },
        { amountUsd: ESCROW.annualInsuranceUsd, name: "Homeowner's insurance, per year" },
        { amountUsd: ESCROW_OPENING_DEPOSIT_USD, name: "Balance transferred from Juniper" },
      ],
      loanNumber: LOAN.loanNumber,
      monthlyEscrowPaymentUsd: LOAN.monthlyEscrowPaymentUsd,
      name: "Escrow account as transferred",
    }),
  );
});

/** The short tour runs the connection, never a payment authorization. */
export const connectServicer = sharing(["G8"], async (world) => {
  await approveRequest(world, await requestServicerAccess(world), "10:02");
  await completeServicerConnection(world);
});

/** Step 22. Alex withdraws Juniper's grant. */
export const revokeJuniper = async (world: World): Promise<void> => {
  await revokeGrant(world, "G4", "09:00");
};

/** What step 23 found, for the screen and for the test. */
export interface DeniedRead {
  /** The status of reading Alex's asset credential again. */
  readonly assets: number;
  /** The status of reading Juniper's own loan file. */
  readonly ownFile: number;
}

/** Step 23. Juniper sends the same read as in step 8. The pod refuses; Juniper's own file is intact. */
export const readBankDataAgain = async (world: World): Promise<DeniedRead> => {
  const lender = world.fetchAs("lender");
  const assets = await statusOf(lender, alexUrl(world, CREDENTIALS.assets.path));
  const ownFile = await statusOf(lender, loanFile(world, "application"));
  if (assets !== 403)
    throw new PodRequestError("GET", alexUrl(world, CREDENTIALS.assets.path), assets);
  return { assets, ownFile };
};

/** Step 24. The journey ledger reads the grants on record, with their final states. */
export const readLedger = async (world: World): Promise<{ code: string; state: string }[]> =>
  (await grantRecords(world)).map((record) => ({ code: record.code, state: record.state }));

/** The seeded identity credential's URL, re-exported for the apps. */
export { identityCredentialUrl };

export interface Beat {
  /** The tour step this beat belongs to (`TourStep.id`). */
  readonly step: string;
  readonly day: number;
  /** A short name, unique in the journey. */
  readonly name: string;
  readonly run: (world: World) => Promise<unknown>;
}

/** The whole journey in order. `tour.ts` holds the copy; this holds what happens. */
export const JOURNEY: readonly Beat[] = Object.freeze([
  { day: DAY.credentials, name: "welcome", run: welcome, step: "welcome" },
  { day: DAY.credentials, name: "share-employment", run: shareEmployment, step: "payroll-share" },
  { day: DAY.credentials, name: "share-assets", run: shareAssets, step: "bank-share" },
  {
    day: DAY.credentials,
    name: "share-credit-summary",
    run: shareCreditSummary,
    step: "bureau-share",
  },
  { day: DAY.credentials, name: "prove-to-lenders", run: proveToLenders, step: "wallet-prove" },
  {
    day: DAY.credentials,
    name: "lender-b-received",
    run: lenderBReceived,
    step: "lender-b-received",
  },
  {
    day: DAY.application,
    name: "approve-application-access",
    run: approveApplicationAccess,
    step: "apply-consent",
  },
  {
    day: DAY.application,
    name: "submit-application",
    run: submitApplication,
    step: "apply-submit",
  },
  {
    day: DAY.application,
    name: "pull-credit-and-run-aus",
    run: pullCreditAndRunAus,
    step: "desk-credit-aus",
  },
  {
    day: DAY.application,
    name: "aus-source-checks",
    run: ausSourceChecks,
    step: "aus-source-checks",
  },
  {
    day: DAY.loanEstimate,
    name: "deliver-loan-estimate",
    run: deliverLoanEstimate,
    step: "intent-to-proceed",
  },
  {
    day: DAY.loanEstimate,
    name: "intend-to-proceed",
    run: intendToProceed,
    step: "intent-to-proceed",
  },
  { day: DAY.orders, name: "order-services", run: orderServices, step: "order-services" },
  { day: DAY.appraisal, name: "submit-appraisal", run: submitAppraisal, step: "appraisal-report" },
  {
    day: DAY.titleCommitment,
    name: "issue-title-commitment",
    run: issueTitleCommitment,
    step: "title-commitment",
  },
  { day: DAY.insurance, name: "bind-insurance", run: bindInsurance, step: "insurance-bind" },
  {
    day: DAY.clearToClose,
    name: "refresh-employment-and-clear",
    run: refreshEmploymentAndClear,
    step: "refresh-clear",
  },
  {
    day: DAY.closingDisclosure,
    name: "deliver-closing-disclosure",
    run: deliverClosingDisclosure,
    step: "cd-received",
  },
  {
    day: DAY.closingDisclosure,
    name: "acknowledge-closing-disclosure",
    run: acknowledgeClosingDisclosure,
    step: "cd-received",
  },
  { day: DAY.closing, name: "sign-at-closing", run: signAtClosing, step: "closing-sign" },
  { day: DAY.closing, name: "record-with-county", run: recordWithCounty, step: "county-record" },
  { day: DAY.sale, name: "deliver-loan", run: deliverLoan, step: "deliver-loan" },
  {
    day: DAY.transferNotice,
    name: "announce-servicing-transfer",
    run: announceServicingTransfer,
    step: "deliver-loan",
  },
  {
    day: DAY.servicingTransfer,
    name: "connect-servicer",
    run: connectServicer,
    step: "servicer-connect",
  },
  { day: DAY.revoke, name: "revoke-juniper", run: revokeJuniper, step: "revoke-juniper" },
  { day: DAY.revoke, name: "read-bank-data-again", run: readBankDataAgain, step: "denied-read" },
  { day: DAY.revoke, name: "read-ledger", run: readLedger, step: "ledger" },
]);
