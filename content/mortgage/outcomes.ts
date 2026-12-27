// AUTHORED-BY Claude Opus 5.6
/**
 * What the journey ledger says to the people who would run this for real, after the log itself:
 * what changes for each seat at the table and what does not, where copies usually end up today
 * (illustrative), and the obligations the log evidences. Nothing here is a claim about the log:
 * the ledger counts that itself, and shows an obligation as not evidenced when no entry matches.
 */
import { CONFIRMATIONS } from "./facts.js";
import { MORTGAGE_LABELS } from "./labels.js";

/**
 * The sources of design.md section a that a tour step cites, as links a visitor can open. The
 * labels describe an investor's guide without naming the investor: the demo's copy names no real
 * organisation (tools/check-insignia.mjs).
 */
export const SOURCE_LINKS: Readonly<Record<string, { label: string; href: string }>> =
  Object.freeze({
    C1: {
      href: "https://www.law.cornell.edu/cfr/text/12/1026.2",
      label: "Regulation Z, 1026.2",
    },
    C2: {
      href: "https://www.law.cornell.edu/cfr/text/12/1026.19",
      label: "Regulation Z, 1026.19",
    },
    C4: {
      href: "https://selling-guide.fanniemae.com/sel/b3-3.1-04/verbal-verification-employment",
      label: "Investor selling guide, B3-3.1-04",
    },
    C6: {
      href: "https://selling-guide.fanniemae.com/sel/b1-1-03/allowable-age-credit-documents-and-federal-income-tax-returns",
      label: "Investor selling guide, B1-1-03",
    },
    C7: {
      href: "https://sf.freddiemac.com/general/credit-score-models",
      label: "Investor guide, credit score models",
    },
    C8: {
      href: "https://www.govinfo.gov/link/uscode/15/1681g",
      label: "15 U.S.C. 1681g",
    },
    C9: {
      href: "https://singlefamily.fanniemae.com/applications-technology/du-validation-service",
      label: "Investor guide, validation service",
    },
    C11: {
      href: "https://singlefamily.fanniemae.com/property-valuation/appraiser-independence-requirements",
      label: "Investor guide, appraiser independence",
    },
    C13: {
      href: "https://www.law.cornell.edu/cfr/text/12/1002.14",
      label: "Regulation B, 1002.14",
    },
    C14: {
      href: "https://www.alta.org/policies-and-standards/policy-forms/",
      label: "ALTA policy forms",
    },
    C16: {
      href: "https://www.consumerfinance.gov/ask-cfpb/what-is-homeowners-insurance-why-is-homeowners-insurance-required-en-162/",
      label: "CFPB, homeowner's insurance",
    },
    C18: {
      href: "https://www.law.cornell.edu/cfr/text/12/1026.23",
      label: "Regulation Z, 1026.23",
    },
    C19: {
      href: "https://www.law.cornell.edu/cfr/text/12/1026.39",
      label: "Regulation Z, 1026.39",
    },
    C20: {
      href: "https://www.law.cornell.edu/cfr/text/12/1024.33",
      label: "Regulation X, 1024.33",
    },
    C23: {
      href: "https://www.consumerfinance.gov/ask-cfpb/whats-the-difference-between-a-prequalification-letter-and-a-preapproval-letter-en-127/",
      label: "CFPB, prequalification and preapproval",
    },
    C24: {
      href: "https://singlefamily.fanniemae.com/job-aid/new-desktop-underwriter/topic/associating_a_credit_report.htm",
      label: "Investor guide, ordering or reissuing a credit report",
    },
  });

/** One seat at the table: what this journey changed for it, and what stayed as it is. */
export interface SeatOutcome {
  readonly seat: string;
  readonly changes: string;
  readonly stays: string;
}

export const SEATS: readonly SeatOutcome[] = Object.freeze([
  {
    changes:
      "Juniper and Castellan check the same signed pay and asset records. Juniper files the versions it relied on. One request gets a fresh employment statement before closing.",
    seat: "Lender",
    stays:
      "Obtain an acceptable credit report, review the figures and exceptions, make the decision and retain the file.",
  },
  {
    changes:
      "With permission, you read contact details and proof of insurance from the borrower's data vault. Autopay needs a separate choice.",
    seat: "Servicer",
    stays:
      "Loan balance, terms and history still come from the prior servicer. The notices, their deadlines and the 60-day payment protection are the same.",
  },
  {
    changes:
      "Castellan checks the income and asset records directly and can detect a changed figure. It receives a separate closing record at sale.",
    seat: "Investor",
    stays:
      "The investor still sets eligibility and evidence requirements. A real purchase also needs a note transfer.",
  },
  {
    changes:
      "The appraiser gets the contract and property details. Title gets the name and contract. The insurer can read the appraisal. None needs Alex’s pay statement.",
    seat: "Title, appraisal and insurance",
    stays: "The search, the inspection, the policy and the county recording are unchanged.",
  },
  {
    changes:
      "A participating source can answer once for several authorized readers. A later check can require a new statement. Juniper orders credit separately.",
    seat: "Payroll, bank and credit bureau",
    stays: "The underlying record stays with you, and you can withdraw a credential you signed.",
  },
  {
    changes:
      "Nothing to upload or send twice, one list of who can see what, and one button to end it.",
    seat: "Borrower",
    stays:
      "Read the disclosures and meet the deadlines. Ending access leaves the lender’s existing file in place.",
  },
]);

const label = (path: string): string => {
  const known = MORTGAGE_LABELS[path];
  if (known === undefined) throw new Error(`no label for ${path}`);
  return known;
};

/** Who usually ends up holding a copy (illustrative: shown under that word in the ledger). */
export const COPIES_TODAY: ReadonlyArray<{ resource: string; holders: string[] }> = Object.freeze([
  {
    holders: ["Each lender applied to", "Verification vendor", "Investor"],
    resource: label("/credentials/employment-income"),
  },
  {
    holders: ["Each lender applied to", "Document portal", "Investor"],
    resource: label("/credentials/assets"),
  },
  {
    holders: ["Each lender applied to", "Document portal", "Title agent"],
    resource: label("/identity/identity-credential"),
  },
  {
    holders: ["Lender", "Title agent", "Appraisal company", "Insurer"],
    resource: label("/property/purchase-agreement"),
  },
  {
    holders: ["Lender", "Title agent", "Servicer"],
    resource: label("/insurance/evidence-of-insurance"),
  },
]);

export const COPIES_TODAY_SOURCE =
  "an example of possible recipients on a US purchase loan. The actual documents retained depend on the lender, investor and service agreements.";

/** An obligation the examiner view checks against the log (see `../business-kyb/mount.ts`). */
export interface MortgageComplianceItem {
  id: string;
  obligation: string;
  rule: string;
  source?: string;
  evidence: Record<string, unknown>[];
  /** Separate evidence of what the visitor confirmed. */
  receipt?: Record<string, unknown>;
}

const delivered = (path: string) => ({ kind: "write", path, pod: "alex" });
/** Written over an earlier version: the vault answers 204, where a new resource gets 201. */
const replaced = (path: string) => ({ ...delivered(path), status: 204 });

export const MORTGAGE_COMPLIANCE: readonly MortgageComplianceItem[] = Object.freeze([
  {
    evidence: [delivered("/consents/g4-credit-report-authorisation")],
    id: "permissible-purpose",
    obligation: "Have a permissible purpose before obtaining a credit report",
    rule: "15 U.S.C. 1681b (Fair Credit Reporting Act, section 604)",
    source: "https://www.govinfo.gov/link/uscode/15/1681b",
  },
  {
    evidence: [delivered("/mortgage/juniper/score-notice")],
    id: "score-notice",
    obligation: "Give the applicant the credit score used and the home loan applicant notice",
    rule: "15 U.S.C. 1681g(g)",
    source: SOURCE_LINKS.C8?.href,
  },
  {
    evidence: [{ ...delivered("/mortgage/juniper/loan-estimate"), status: 201 }],
    id: "loan-estimate",
    obligation: "Deliver the Loan Estimate within three business days of the application",
    rule: "12 CFR 1026.19(e)(1)(iii)",
    source: SOURCE_LINKS.C2?.href,
  },
  {
    evidence: [delivered("/mortgage/juniper/appraisal")],
    id: "appraisal-copy",
    obligation: "Give the applicant a copy of the appraisal",
    rule: "12 CFR 1002.14(a)(1)",
    source: SOURCE_LINKS.C13?.href,
  },
  {
    evidence: [
      // The employer's second statement replaces the first (204, not the 201 of step 2).
      { actor: { org: "payroll" }, ...replaced("/credentials/employment-income") },
    ],
    id: "employment",
    obligation: "Verify employment again shortly before the note date",
    rule: "Investor selling guide, B3-3.1-04",
    source: SOURCE_LINKS.C4?.href,
  },
  {
    // Written once when it is delivered, and again with the date Alex received it.
    evidence: [replaced("/mortgage/juniper/closing-disclosure")],
    receipt: {
      kind: "write",
      pod: "lender",
      path: `/${CONFIRMATIONS["closing-disclosure"]}`,
      status: 201,
    },
    id: "closing-disclosure",
    obligation:
      "Ensure the consumer receives the Closing Disclosure at least three business days before closing",
    rule: "12 CFR 1026.19(f)(1)(ii)",
    source: SOURCE_LINKS.C2?.href,
  },
  {
    evidence: [delivered("/mortgage/juniper/sale-notice")],
    id: "sale-notice",
    obligation: "Tell the borrower who owns the loan within 30 days of its transfer",
    rule: "12 CFR 1026.39(b)",
    source: SOURCE_LINKS.C19?.href,
  },
  {
    evidence: [
      delivered("/mortgage/juniper/servicing-transfer-notice"),
      delivered("/mortgage/servicing/transfer-notice"),
    ],
    id: "servicing-notices",
    obligation: "Both servicers give notice of the servicing transfer",
    rule: "12 CFR 1024.33(b)",
    source: SOURCE_LINKS.C20?.href,
  },
  {
    evidence: [
      delivered("/consents/g4-withdrawn"),
      { actor: { org: "lender" }, kind: "denied", path: "/credentials/assets", pod: "alex" },
    ],
    id: "access-ends",
    obligation: "Stop access once the borrower withdraws it",
    rule: "The grant's own terms",
  },
]);

/** The options the mortgage's journey ledger is drawn with, besides the log. */
export function mortgageLedger() {
  return {
    compliance: MORTGAGE_COMPLIANCE.map(({ receipt, ...item }) =>
      receipt ? { ...item, evidence: [...item.evidence, receipt] } : item,
    ),
    seats: SEATS.map((seat) => ({ ...seat })),
    today: COPIES_TODAY.map((row) => ({ ...row })),
    todaySource: COPIES_TODAY_SOURCE,
  };
}
