// AUTHORED-BY Claude Opus 5.6
/**
 * The papers in Alex's vault, as pages a person can read: what each says, field by field, read from
 * the vault through the `@mortgage/data-model` wrappers. A paper this file has no reader for is
 * listed without a link, never shown half read.
 */
import { APPRAISAL } from "@mortgage/content/mortgage/facts";
import { MORTGAGE_HOLDER } from "@mortgage/content/mortgage/mount";
import { podUrl, readDataset } from "@mortgage/content/mortgage/world";
import {
  AppraisalCredential,
  ClosingDisclosure,
  CreditScoreNotice,
  DeliveredDocument,
  EscrowAccountStatement,
  LoanApplication,
  type LoanDisclosure,
  LoanEstimate,
  LoanTransferNotice,
  PaymentMandate,
  PurchaseAgreement,
  RecordingReceipt,
  SettlementStatement,
  SubjectProperty,
  TitleCommitmentCredential,
} from "@mortgage/data-model";
import type { DatasetCore } from "@rdfjs/types";
import { DataFactory } from "n3";
import { labelOfPath, longDate, nameOfWebid, usd } from "./explain.ts";
import type { WalletWorld as World } from "./runtime.tsx";

export type Row = readonly [label: string, value: string];

export interface Paper {
  readonly title: string;
  /** Who wrote it into the vault, as a WebID. */
  readonly from: string | undefined;
  readonly issued: Date | undefined;
  /** What it is and why Alex has it, in the sender's words where the paper has them. */
  readonly note: string | undefined;
  readonly rows: readonly Row[];
}

type Written = Omit<Paper, "title"> & { readonly title?: string };
type Reader = (url: string, dataset: DatasetCore, world: World) => Written;

interface Address {
  readonly streetAddress: string;
  readonly addressLocality: string;
  readonly addressRegion: string;
  readonly postalCode: string;
}
const addressLine = (address: Address) =>
  `${address.streetAddress}, ${address.addressLocality}, ${address.addressRegion} ${address.postalCode}`;

/** Rows whose value is there; an optional field that is not set has no row. */
const rows = (...all: readonly (readonly [string, string | undefined])[]): Row[] =>
  all.filter((row): row is Row => row[1] !== undefined);

const dated = (date: Date | undefined) => (date === undefined ? undefined : longDate(date));

const terms = (paper: LoanDisclosure): Row[] => [
  ["Loan amount", usd(paper.principalUsd)],
  ["Interest rate", `${paper.interestRatePercent}%`],
  ["Annual percentage rate (APR)", `${paper.aprPercent}%`],
  ["Loan term", `${paper.loanTermMonths / 12} years`],
  ["Principal and interest, a month", usd(paper.monthlyPrincipalAndInterestUsd)],
  ["Total payment, a month", usd(paper.estimatedTotalMonthlyPaymentUsd)],
  ["Closing costs", usd(paper.closingCostsUsd)],
  ["Cash to close", usd(paper.cashToCloseUsd)],
];

const delivered: Reader = (url, dataset) => {
  const paper = new DeliveredDocument(url, dataset, DataFactory);
  return {
    from: paper.creatorIri,
    issued: paper.issued,
    note: paper.description,
    rows: rows(["Reference", paper.identifier], ["Loan", paper.loanNumber]),
    title: paper.name,
  };
};

const transfer: Reader = (url, dataset) => {
  const paper = new LoanTransferNotice(url, dataset, DataFactory);
  return {
    from: paper.creatorIri,
    issued: paper.issued,
    note: paper.description,
    rows: rows(
      ["From", paper.transferorName],
      ["To", paper.transfereeName],
      ["Takes effect", dated(paper.transferEffectiveDate)],
      ["Protection for misdirected payments ends", dated(paper.paymentProtectionEnds)],
      ["Questions", paper.telephone],
    ),
    title: paper.name,
  };
};

const escrow: Reader = (url, dataset) => {
  const paper = new EscrowAccountStatement(url, dataset, DataFactory);
  return {
    from: paper.creatorIri,
    issued: paper.issued,
    note: "Escrow is the account your taxes and insurance are paid from. Part of each monthly payment goes into it. This is a summary: a full statement also gives each payment date and the balance month by month.",
    rows: [
      ["Paid in, a month", usd(paper.monthlyEscrowPaymentUsd)],
      ...paper.lineItems.map((item): Row => [item.name, usd(item.amountUsd)]),
    ],
    title: paper.name,
  };
};

const READERS: Readonly<Record<string, Reader>> = {
  "banking/payment-mandate": (url, dataset) => {
    const paper = new PaymentMandate(url, dataset, DataFactory);
    return {
      from: paper.creatorIri,
      issued: paper.issued,
      note: "Your instruction to pay your mortgage from your bank account each month.",
      rows: rows(
        ["Amount", paper.amountUsd === undefined ? undefined : usd(paper.amountUsd)],
        ["From", `${paper.bankName} ··${paper.accountLast4}`],
        ["To", nameOfWebid(paper.payeeIri)],
        ["Day of the month", String(paper.debitDayOfMonth)],
      ),
    };
  },
  "mortgage/closing/owners-policy": delivered,
  "mortgage/closing/recording-receipt": (url, dataset) => {
    const paper = new RecordingReceipt(url, dataset, DataFactory);
    return {
      from: paper.creatorIri,
      issued: paper.issued,
      note: "The county has recorded the deed that makes you the owner, and the mortgage. Both are public records.",
      rows: rows(
        [
          "Property",
          paper.subjectProperty === undefined
            ? undefined
            : addressLine(paper.subjectProperty.address),
        ],
        ["Record numbers", [...paper.recordingReferences].sort().join(", ")],
      ),
      title: paper.name,
    };
  },
  "mortgage/closing/settlement-statement": (url, dataset) => {
    const paper = new SettlementStatement(url, dataset, DataFactory);
    return {
      from: paper.creatorIri,
      issued: paper.issued,
      note: "What you paid at closing, and how it was worked out. A minus is money that counts towards the price.",
      rows: [
        ...paper.lineItems.map((item): Row => [item.name, usd(item.amountUsd)]),
        ["Cash you brought to closing", usd(paper.cashToCloseUsd)],
      ],
      title: paper.name,
    };
  },
  "mortgage/closing/signed/mortgage": delivered,
  "mortgage/closing/signed/promissory-note": delivered,
  "mortgage/closing/signed/warranty-deed": delivered,
  "mortgage/closing/title-commitment": (url, dataset) => {
    const paper = new TitleCommitmentCredential(url, dataset, DataFactory);
    const subject = paper.credentialSubject;
    return {
      from: paper.issuer,
      issued: paper.validFrom,
      note: "A promise to insure your ownership of the house once these requirements are met.",
      rows: [
        ["Commitment", subject.commitmentNumber],
        ...[...subject.requirements].map((text): Row => ["Must happen first", text]),
        ...[...subject.exceptions].map((text): Row => ["Not covered", text]),
      ],
    };
  },
  "mortgage/juniper/application": (url, dataset) => {
    const paper = new LoanApplication(url, dataset, DataFactory);
    return {
      from: undefined,
      issued: paper.created,
      note: "Your copy of the application you sent to Juniper Home Loans.",
      rows: [
        ["Property", addressLine(paper.subjectProperty.address)],
        ["Loan amount asked for", usd(paper.requestedAmount.amountValue)],
        ["Loan term", `${paper.loanTermMonths / 12} years`],
      ],
      title: "Loan application",
    };
  },
  "mortgage/juniper/appraisal": (_url, dataset, world) => {
    // A copy of the appraiser's signed report: it keeps the IRI it has in the appraiser's vault.
    const paper = new AppraisalCredential(
      podUrl(world, "appraisal", `orders/${APPRAISAL.orderNumber}/appraisal`),
      dataset,
      DataFactory,
    );
    const property = paper.credentialSubject.subjectProperty;
    return {
      from: paper.issuer,
      issued: paper.validFrom,
      note: "An independent opinion of what the house is worth. The lender relies on it, and must give you a copy.",
      rows: rows(
        ["Property", addressLine(property.address)],
        [
          "Appraised value",
          property.appraisedValue === undefined
            ? undefined
            : usd(property.appraisedValue.amountValue),
        ],
      ),
    };
  },
  "mortgage/juniper/closing-disclosure": (url, dataset) => {
    const paper = new ClosingDisclosure(url, dataset, DataFactory);
    return {
      from: paper.creatorIri,
      issued: paper.issued,
      note: "The final terms and costs of your loan. You must have it three business days before closing.",
      rows: [
        ...terms(paper),
        ...rows(
          ["Closing date", dated(paper.closingDate)],
          ["You received it", dated(paper.receivedDate)],
        ),
      ],
      title: paper.name,
    };
  },
  "mortgage/juniper/initial-escrow-statement": escrow,
  "mortgage/juniper/loan-estimate": (url, dataset) => {
    const paper = new LoanEstimate(url, dataset, DataFactory);
    return {
      from: paper.creatorIri,
      issued: paper.issued,
      note: "What the loan is expected to cost, so that you can compare it with another lender's.",
      rows: [
        ...terms(paper),
        ...rows(["You said you intend to proceed", dated(paper.intentToProceedDate)]),
      ],
      title: paper.name,
    };
  },
  "mortgage/juniper/sale-notice": transfer,
  "mortgage/juniper/score-notice": (url, dataset) => {
    const paper = new CreditScoreNotice(url, dataset, DataFactory);
    return {
      from: paper.creatorIri,
      issued: paper.issued,
      note: paper.description,
      rows: [
        ...paper.scores.map((entry): Row => [entry.source, String(entry.score)]),
        [
          "What affected the scores most",
          [...new Set(paper.scores.flatMap((entry) => [...entry.keyFactors]))].sort().join(". "),
        ],
      ],
      title: paper.name,
    };
  },
  "mortgage/juniper/servicing-transfer-notice": transfer,
  "mortgage/servicing/escrow-statement": escrow,
  "mortgage/servicing/transfer-notice": transfer,
  "property/purchase-agreement": (url, dataset) => {
    const paper = new PurchaseAgreement(url, dataset, DataFactory);
    return {
      from: undefined,
      issued: paper.issued,
      note: "Your signed contract to buy the house.",
      rows: [
        ["Property", addressLine(paper.subjectProperty.address)],
        ["Price", usd(paper.purchasePriceUsd)],
        ["Seller", paper.sellerName],
        ["Closing date", longDate(paper.closingDate)],
      ],
    };
  },
  "property/subject-property": (url, dataset) => {
    const paper = new SubjectProperty(url, dataset, DataFactory);
    return {
      from: undefined,
      issued: undefined,
      note: "The facts about the house that the appraiser and the insurer need.",
      rows: rows(
        ["Address", addressLine(paper.address)],
        ["Built", String(paper.yearBuilt)],
        ["Floor area", `${paper.floorSizeSqFt.toLocaleString("en-US")} sq ft`],
        ["Bedrooms", paper.bedrooms?.toString()],
        ["Bathrooms", paper.bathrooms?.toString()],
        ["Construction", `${paper.constructionType}, ${paper.roofType.toLowerCase()} roof`],
        ["Parcel number", paper.parcelNumber],
      ),
    };
  },
};

/** Whether the wallet has a page for the resource at `path`. */
export const isPaper = (path: string): boolean => Object.hasOwn(READERS, path);

export async function readPaper(world: World, path: string): Promise<Paper> {
  const read = Object.hasOwn(READERS, path) ? READERS[path] : undefined;
  if (read === undefined || world.holder !== MORTGAGE_HOLDER.id)
    throw new Error("There is no page for that document.");
  const url = podUrl(world, world.holder, path);
  const written = read(url, await readDataset(world.fetchAs(world.holder), url), world);
  return { ...written, title: written.title ?? labelOfPath(path) };
}
