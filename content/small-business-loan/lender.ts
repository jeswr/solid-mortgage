// AUTHORED-BY Claude Opus 5.5
/**
 * What Brackenridge Bank does with Northwind's data (flows.md section 6, steps 4, 5, 7 and 8).
 * Every read goes to Northwind's pod under Northwind's grant; every credential is checked at
 * source (signature against the issuer's own WebID profile, shape, validity window on the demo
 * calendar, the issuer's status list). The cash flow record is checked the same way each time it is
 * read, at the assessment and at the covenant test: Northwind controls the vault it sits in, so it
 * is Alder Bank's signature that shows the figures are Alder's.
 *
 * - Step 4: the assessment, kept in Brackenridge's own credit file.
 * - Step 5: the decision, the loan terms with their covenants, and the notice of action taken
 *   (Regulation B, 12 CFR 1002.9) written into Northwind's `loans/brackenridge/`.
 * - Step 7: the quarterly covenant test, a read under S3, kept in Brackenridge's file.
 * - Step 8: the read after S3 is withdrawn, which the pod refuses.
 */

import { parseRdf } from "@jeswr/fetch-rdf";
import {
  BeneficialOwnershipCredential,
  BusinessLoanTerms,
  buildBusinessLoanTerms,
  buildCashFlowAssessment,
  buildDeliveredDocument,
  buildUnderwritingDecision,
  CashFlowAssessment,
  DeliveredDocument,
  MORT,
  type MonthlyCashFlowInit,
  type MortgageResourceKind,
  OrganisationalIdentityCredential,
  TaxComplianceCredential,
  UnderwritingDecision,
} from "@mortgage/data-model";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { ENTITY, THRESHOLD_BPS } from "../business-kyb/facts.js";
import { checkAtSource, type SourceCheck } from "../mortgage/issuers.js";
import {
  at,
  PodRequestError,
  podUrl,
  put,
  putResource,
  readDataset,
  remove,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import {
  cashFlowUrl,
  checkCashFlow,
  firstPaymentMonth,
  inBand,
  isEmptyRecord,
  type Measures,
  measure,
  readCashFlow,
  testCovenants,
} from "./cash-flow.js";
import { COVENANTS, DAY, HOLDER, LENDER_PATHS, LOAN, LOAN_PAYMENT, PATHS, usd } from "./facts.js";

const LENDER = "business-lender" as const;

export const lenderUrl = (world: Pick<World, "podOrigin">, path = "") =>
  podUrl(world, LENDER, path);
export const holderUrl = (world: Pick<World, "podOrigin">, path = "") =>
  podUrl(world, HOLDER, path);

/** The credentials Brackenridge checks besides the cash flow record, the issuer it trusts for each, and the kind. */
export const CHECKED: readonly {
  readonly path: string;
  readonly label: string;
  readonly kind: MortgageResourceKind;
  readonly issuer: PodOwner;
}[] = Object.freeze([
  {
    issuer: "registry",
    kind: "organisational-identity-credential",
    label: "Identity",
    path: PATHS.identity,
  },
  {
    issuer: "registry",
    kind: "beneficial-ownership-credential",
    label: "Ownership",
    path: PATHS.ownership,
  },
  { issuer: "state", kind: "tax-compliance-credential", label: "Tax compliance", path: PATHS.tax },
]);

export interface CheckedSource {
  readonly path: string;
  readonly label: string;
  readonly url: string;
  readonly verified: boolean;
  readonly errors: readonly string[];
  readonly check: SourceCheck;
}

export interface Assessment {
  readonly checks: readonly CheckedSource[];
  readonly legalName: string;
  readonly lei: string;
  readonly beneficialOwners: readonly string[];
  readonly turnoverBand?: string;
  readonly filingsCurrentThrough?: Date;
  /** Twelve months of deposits fall in the turnover band the state signed. */
  readonly bandAgrees: boolean;
  readonly cashFlow: Measures;
  readonly covenants: ReturnType<typeof testCovenants>;
  readonly approve: boolean;
  /** Brackenridge's own record. */
  readonly record: string;
}

const parse = (check: SourceCheck) => parseRdf(check.body, "text/turtle", { baseIRI: check.url });

async function ensureContainers(world: World, paths: readonly string[]): Promise<void> {
  const lender = world.fetchAs(LENDER);
  for (const path of paths) {
    const url = lenderUrl(world, path);
    if ((await statusOf(lender, url)) !== 200) await put(lender, url, "", "text/turtle");
  }
}

/**
 * Step 4. Read the four resources under S2: each credential checked at source, the cash flow
 * record read, its writer checked and twelve months measured with the new loan's payment added.
 * The assessment goes into Brackenridge's own credit file.
 */
export async function assess(world: World, time = "11:00"): Promise<Assessment> {
  const checks: CheckedSource[] = [];
  for (const item of CHECKED) {
    const url = holderUrl(world, item.path);
    const check = await checkAtSource(world, LENDER, url, item.kind, [item.issuer], time);
    checks.push({
      check,
      errors: check.result.errors.map((error) => `${error.code}: ${error.message}`),
      label: item.label,
      path: item.path,
      url,
      verified: check.result.verified,
    });
  }
  const byPath = (path: string) => {
    const found = checks.find((check) => check.path === path);
    if (found === undefined) throw new Error(`${path} was not checked`);
    return found.check;
  };
  const identity = new OrganisationalIdentityCredential(
    byPath(PATHS.identity).url,
    await parse(byPath(PATHS.identity)),
    DataFactory,
  ).credentialSubject;
  const owners = new BeneficialOwnershipCredential(
    byPath(PATHS.ownership).url,
    await parse(byPath(PATHS.ownership)),
    DataFactory,
  ).credentialSubject.ownerships;
  const tax = new TaxComplianceCredential(
    byPath(PATHS.tax).url,
    await parse(byPath(PATHS.tax)),
    DataFactory,
  ).credentialSubject;
  const flow = await checkCashFlow(world, LENDER, time);
  const { record } = flow;
  if (isEmptyRecord(record)) throw new Error("Northwind's cash flow record is still empty");
  checks.push({
    check: flow.check,
    errors: flow.errors,
    label: "Cash flow",
    path: PATHS.cashFlow,
    url: cashFlowUrl(world),
    verified: flow.verified,
  });
  const measures = measure(record, 12, LOAN_PAYMENT);
  const covenants = testCovenants(measures);
  const allVerified = checks.every((check) => check.verified);
  const bandAgrees = inBand(measures.annualisedInflowUsd, tax.turnoverBand);
  const approve =
    allVerified && tax.status === "compliant" && bandAgrees && covenants.every((c) => c.met);

  await ensureContainers(world, [LENDER_PATHS.credit, LENDER_PATHS.file]);
  const saved = await putResource(
    world.fetchAs(LENDER),
    buildCashFlowAssessment({
      averageBalanceUsd: measures.averageBalanceUsd,
      borrower: webid(world, HOLDER),
      checkedAt: at(world, time),
      covenantsMet: covenants.every((c) => c.met),
      debtServiceCoverageRatio: measures.dscr,
      iri: lenderUrl(world, LENDER_PATHS.assessment),
      lender: webid(world, LENDER),
      name: `Origination assessment: ${ENTITY.legalName}`,
      sources: checks.map((check) => check.url),
    }),
  );
  world.note({
    kind: "verified",
    org: LENDER,
    refs: [saved, ...checks.map((check) => check.url)],
    text: allVerified
      ? `Four signatures checked with their issuers (the register twice, the Department of Revenue and Alder Bank once each). Twelve months of cash flow: coverage ${measures.dscr.toFixed(2)}x with the new payment, average balance ${usd(measures.averageBalanceUsd)}.`
      : "A signed record did not pass its check with its issuer; the application cannot proceed.",
  });
  return {
    approve,
    bandAgrees,
    beneficialOwners: owners
      .filter((ownership) => ownership.bps >= THRESHOLD_BPS)
      .map((ownership) => ownership.owner.personName),
    cashFlow: measures,
    checks,
    covenants,
    legalName: identity.legalName,
    lei: identity.lei.text,
    record: saved,
    ...(tax.turnoverBand === undefined ? {} : { turnoverBand: tax.turnoverBand }),
    filingsCurrentThrough: tax.filingsCurrentThrough,
  };
}

/** Brackenridge's own origination assessment, if it has made one. */
export async function readAssessment(world: World): Promise<CashFlowAssessment | undefined> {
  return readOwn(world, LENDER_PATHS.assessment);
}

async function readOwn(world: World, path: string): Promise<CashFlowAssessment | undefined> {
  const fetcher = world.fetchAs(LENDER);
  const url = lenderUrl(world, path);
  if ((await statusOf(fetcher, url)) !== 200) return undefined;
  return new CashFlowAssessment(url, await readDataset(fetcher, url), DataFactory);
}

export interface Decision {
  readonly decision: string;
  readonly terms: string;
  readonly notice: string;
}

/**
 * Step 5. Approve with conditions (the covenants), and write three documents into Northwind's
 * `loans/brackenridge/` under S2: the decision, the loan terms, and the notice of action taken.
 * Brackenridge keeps a copy of each in its own credit file (12 CFR 1002.12(b)): its access to
 * Northwind's pod ends with S2. The notice's copy goes in last, once everything was delivered.
 */
export async function decide(world: World, time = "15:00"): Promise<Decision> {
  const assessment = await readAssessment(world);
  if (assessment === undefined) throw new Error("Brackenridge decides only after its assessment");
  const lender = world.fetchAs(LENDER);
  const issued = at(world, time);
  const file = {
    decision: lenderUrl(world, LENDER_PATHS.decision),
    notice: lenderUrl(world, LENDER_PATHS.notice),
    terms: lenderUrl(world, LENDER_PATHS.terms),
  };
  const decisionAt = (iri: string) =>
    buildUnderwritingDecision({
      approvedAmountUsd: LOAN.principalUsd,
      conditions: COVENANTS.map((covenant) => `Covenant, tested quarterly: ${covenant.name}`),
      creator: webid(world, LENDER),
      decisionStatus: MORT.DecisionStatus_ApprovedWithConditions,
      evaluates: assessment.value,
      iri,
      issued,
    });
  const termsAt = (iri: string) =>
    buildBusinessLoanTerms({
      borrower: webid(world, HOLDER),
      covenants: COVENANTS,
      interestRate: LOAN.interestRate,
      iri,
      issued,
      lender: webid(world, LENDER),
      loanNumber: LOAN.loanNumber,
      monthlyPaymentUsd: LOAN_PAYMENT,
      name: `${LOAN.name}: ${LOAN.purpose}`,
      principalUsd: LOAN.principalUsd,
      termMonths: LOAN.termMonths,
    });
  const noticeAt = (iri: string, about: string) =>
    buildDeliveredDocument({
      about,
      creator: webid(world, LENDER),
      description: `Brackenridge Bank approved your application for a ${usd(LOAN.principalUsd)} ${LOAN.name.toLowerCase()} on the terms delivered with this notice, subject to two financial covenants tested quarterly. Reasons: identity, ownership and tax compliance were checked with the organisations that signed them, and twelve months of cash flow signed by your bank show debt service coverage of ${assessment.debtServiceCoverageRatio.toFixed(2)}x with the new payment.`,
      identifier: "Notice of action taken (12 CFR 1002.9)",
      iri,
      issued,
      loanNumber: LOAN.loanNumber,
      name: "Notice of action taken: approved",
    });
  const decision = await putResource(lender, decisionAt(holderUrl(world, PATHS.decision)));
  const terms = await putResource(lender, termsAt(holderUrl(world, PATHS.terms)));
  await putResource(lender, decisionAt(file.decision));
  await putResource(lender, termsAt(file.terms));
  const notice = await putResource(lender, noticeAt(holderUrl(world, PATHS.notice), decision));
  await putResource(lender, noticeAt(file.notice, file.decision));
  world.note({
    kind: "org-to-org",
    org: LENDER,
    refs: [decision, terms, notice],
    text: "Brackenridge wrote its decision, the loan terms and the notice of action taken into Northwind's vault. Northwind keeps them.",
  });
  return { decision, notice, terms };
}

export interface Delivered {
  readonly decision?: UnderwritingDecision;
  readonly terms?: BusinessLoanTerms;
  readonly notice?: DeliveredDocument;
}

/** What Brackenridge delivered into Northwind's pod, read as `reader` (default Northwind). */
export async function readDelivered(world: World, reader: PodOwner = HOLDER): Promise<Delivered> {
  return readDocuments(world, reader, {
    decision: holderUrl(world, PATHS.decision),
    notice: holderUrl(world, PATHS.notice),
    terms: holderUrl(world, PATHS.terms),
  });
}

/** Brackenridge's own copies of what it delivered, whatever access it still has. */
export async function readKeptCopies(world: World): Promise<Delivered> {
  return readDocuments(world, LENDER, {
    decision: lenderUrl(world, LENDER_PATHS.decision),
    notice: lenderUrl(world, LENDER_PATHS.notice),
    terms: lenderUrl(world, LENDER_PATHS.terms),
  });
}

async function readDocuments(
  world: World,
  reader: PodOwner,
  urls: Readonly<Record<keyof Delivered, string>>,
): Promise<Delivered> {
  const fetcher = world.fetchAs(reader);
  const load = async (url: string) => {
    if ((await statusOf(fetcher, url)) !== 200) return undefined;
    const dataset = await readDataset(fetcher, url);
    return dataset.size === 0 ? undefined : { dataset, url };
  };
  const [decision, terms, notice] = await Promise.all([
    load(urls.decision),
    load(urls.terms),
    load(urls.notice),
  ]);
  return {
    ...(decision === undefined
      ? {}
      : { decision: new UnderwritingDecision(decision.url, decision.dataset, DataFactory) }),
    ...(terms === undefined
      ? {}
      : { terms: new BusinessLoanTerms(terms.url, terms.dataset, DataFactory) }),
    ...(notice === undefined
      ? {}
      : { notice: new DeliveredDocument(notice.url, notice.dataset, DataFactory) }),
  };
}

export interface CovenantTest {
  readonly quarter: number;
  readonly measures: Measures;
  /** The months tested, as read. */
  readonly months: readonly MonthlyCashFlowInit[];
  readonly covenants: ReturnType<typeof testCovenants>;
  readonly record: string;
}

/**
 * Step 7. The quarterly covenant test: read the cash flow under S3, measure the last three months
 * and keep the result in Brackenridge's file. The loan's payment counts in all three: a month
 * before the first payment, which the record shows without it, has it added.
 * A refused read throws `PodRequestError`, and a record whose signature fails is not tested.
 */
export async function testQuarter(
  world: World,
  quarter = 1,
  time = "09:30",
): Promise<CovenantTest> {
  const { errors, record, verified } = await checkCashFlow(world, LENDER, time);
  if (!verified) {
    throw new Error(
      `Not tested: Alder Bank's signature on the cash flow record did not check out (${errors.join("; ")})`,
    );
  }
  const firstPayment = firstPaymentMonth(world, DAY.decision);
  const measures = measure(record, 3, LOAN_PAYMENT, firstPayment);
  const covenants = testCovenants(measures);
  await ensureContainers(world, [LENDER_PATHS.credit, LENDER_PATHS.file]);
  const saved = await putResource(
    world.fetchAs(LENDER),
    buildCashFlowAssessment({
      averageBalanceUsd: measures.averageBalanceUsd,
      borrower: webid(world, HOLDER),
      checkedAt: at(world, time),
      covenantsMet: covenants.every((c) => c.met),
      debtServiceCoverageRatio: measures.dscr,
      iri: lenderUrl(world, LENDER_PATHS.covenantTest(quarter)),
      lender: webid(world, LENDER),
      name: `Covenant test, quarter ${quarter}: ${ENTITY.legalName}`,
      sources: [cashFlowUrl(world)],
    }),
  );
  world.note({
    kind: "verified",
    org: LENDER,
    refs: [saved, cashFlowUrl(world)],
    text: `Quarter ${quarter} covenant test, on a record Alder Bank signed: coverage ${measures.dscr.toFixed(2)}x, average balance ${usd(measures.averageBalanceUsd)}. ${covenants.every((c) => c.met) ? "Both covenants met." : "A covenant was missed."}`,
  });
  const months = record.months.slice(-3).map((month) => ({
    closingBalanceUsd: month.closingBalanceUsd,
    debtServiceUsd: month.debtServiceUsd,
    inflowUsd: month.inflowUsd,
    outflowUsd: month.outflowUsd,
    periodStart: month.periodStart,
  }));
  return { covenants, measures, months, quarter, record: saved };
}

/** Brackenridge's record of a quarter's covenant test, if it made one. */
export function readCovenantTest(world: World, quarter = 1) {
  return readOwn(world, LENDER_PATHS.covenantTest(quarter));
}

/** Step 8. Brackenridge reads the cash flow again; after the withdrawal the pod answers 403. */
export async function readAgain(world: World): Promise<{ status: number }> {
  try {
    await readCashFlow(world, LENDER);
    return { status: 200 };
  } catch (error) {
    if (error instanceof PodRequestError) return { status: error.status };
    throw error;
  }
}

/** Brackenridge's note that Northwind withdrew the quarterly read while the loan was open. */
export async function noteAccessEnded(world: World, time = "16:05"): Promise<void> {
  await ensureContainers(world, [LENDER_PATHS.credit, LENDER_PATHS.file]);
  await putResource(
    world.fetchAs(LENDER),
    buildDeliveredDocument({
      about: lenderUrl(world, LENDER_PATHS.assessment),
      creator: webid(world, LENDER),
      description:
        "Northwind withdrew our quarterly read of its cash flow while the loan is open. It must now send a signed compliance certificate each quarter.",
      iri: lenderUrl(world, LENDER_PATHS.accessEnded),
      issued: at(world, time),
      name: "Quarterly read withdrawn",
    }),
  );
}

/** When Northwind withdrew the quarterly read with the loan still open, if it has. */
export async function accessEndedOn(world: World): Promise<Date | undefined> {
  const lender = world.fetchAs(LENDER);
  const url = lenderUrl(world, LENDER_PATHS.accessEnded);
  if ((await statusOf(lender, url)) !== 200) return undefined;
  return new DeliveredDocument(url, await readDataset(lender, url), DataFactory).issued;
}

/** Northwind allowed the quarterly read again: the note no longer holds. */
export async function clearAccessEnded(world: World): Promise<void> {
  const lender = world.fetchAs(LENDER);
  const url = lenderUrl(world, LENDER_PATHS.accessEnded);
  if ((await statusOf(lender, url)) === 200) await remove(lender, url);
}
