// AUTHORED-BY Claude Fable 5.2
/**
 * The mortgage scenario's fixed facts (design.md section a). Everything here is fictional:
 * the people, the organisations, the address and every figure.
 */

export const DEMO_ID = "mortgage";

/** Shown beside every money figure in the apps. */
export const FIGURE_TAG = "illustrative figure, not an offer";

export const BORROWER = {
  birthDate: "1991-04-12",
  emails: ["alex.rivera@example.org"],
  name: "Alex Rivera",
  /** The identity credential carries the last four digits only. */
  taxIdLast4: "4417",
  telephone: "+1-614-555-0142",
  /** How Alex will hold title, read by the title agent. */
  titleVesting: "Alex Rivera, an unmarried person",
} as const;

/** Where Alex lives now (the contact address until closing). */
export const CURRENT_ADDRESS = {
  addressLocality: "Marlow",
  addressRegion: "OH",
  postalCode: "43004",
  streetAddress: "208 Fenwick Street, Apt 3",
} as const;

export const PROPERTY = {
  address: {
    addressLocality: "Marlow",
    addressRegion: "OH",
    postalCode: "43004",
    streetAddress: "14 Larch Lane",
  },
  bathrooms: 2,
  bedrooms: 3,
  constructionType: "Wood frame",
  floorSizeSqFt: 1850,
  legalDescription: "Lot 22, Larch Meadow Subdivision, Plat Book 41, Page 17, Marlow County, Ohio",
  parcelNumber: "010-204417-00",
  roofType: "Asphalt shingle",
  yearBuilt: 1998,
} as const;

export const SELLER_NAME = "Jordan Whitfield";

export const EMPLOYMENT = {
  employerName: "Northfield Engineering",
  jobTitle: "Structural engineer",
  /** Whole US dollars a month. One of the two hidden values in the proof. */
  monthlyGrossIncomeUsd: 8500,
  startDate: "2019-06-03",
} as const;

export const ACCOUNTS = [
  { accountLast4: "2291", balanceUsd: 18_400, providerName: "Alder Bank" },
  { accountLast4: "7730", balanceUsd: 96_250, providerName: "Alder Bank" },
] as const;

/** The buyer wires cash to close from savings. The signed application snapshot stays as issued. */
export const CLOSING_ACCOUNT = ACCOUNTS[1];

/** Illustrative amounts for Alder's private statement before the application. */
export const BANK_ACTIVITY = {
  autoLoanUsd: 415,
  cardPaymentUsd: 280,
  groceriesUsd: 126.4,
  interestUsd: 141.6,
  netPayUsd: 6214.32,
  rentUsd: 1650,
  savingsTransferUsd: 2000,
  utilitiesUsd: 142.18,
} as const;

/** Proposed terms only. The instruction exists only after Alex chooses autopay. */
export const AUTOPAY = {
  account: ACCOUNTS[0],
  debitDayOfMonth: 1,
  path: "banking/payment-mandate",
} as const;

export const CREDIT = {
  /** The score in the consumer's own credit summary. The other hidden value in the proof. */
  consumerSummaryScore: 742,
  /** The three scores on the lender's tri-merge report. The lender uses the middle one. */
  triMerge: [
    { score: 742, source: "Quillon Credit Bureau" },
    { score: 748, source: "Repository B (fictional)" },
    { score: 735, source: "Repository C (fictional)" },
  ],
  totalMonthlyDebtUsd: 1180,
} as const;

/** The thresholds both lenders publish for pre-qualification. */
export const PREQUALIFICATION = {
  minimumCreditScore: 620,
  minimumMonthlyIncomeUsd: 7000,
} as const;

export const LOAN = {
  aprPercent: 6.62,
  cashToCloseUsd: 86_350,
  closingCostsUsd: 9850,
  downPaymentUsd: 85_000,
  earnestMoneyDepositUsd: 8500,
  /** Principal and interest plus escrow for taxes and insurance. */
  estimatedTotalMonthlyPaymentUsd: 2659.03,
  interestRatePercent: 6.5,
  loanNumber: "JHL-1001",
  loanTermMonths: 360,
  monthlyEscrowPaymentUsd: 510,
  monthlyPrincipalAndInterestUsd: 2149.03,
  principalUsd: 340_000,
  purchasePriceUsd: 425_000,
} as const;

/** Juniper files these receipts after both copies show the same answer date. */
export const CONFIRMATIONS = {
  "loan-estimate": `loans/${LOAN.loanNumber}/records/loan-estimate-intent`,
  "closing-disclosure": `loans/${LOAN.loanNumber}/records/closing-disclosure-receipt`,
} as const;

/** The opening escrow deposit collected at closing, which moves to the new servicer. */
export const ESCROW_OPENING_DEPOSIT_USD = 1020;
export const ORIGINATION_AND_INTEREST_USD = 4066;
const TITLE_SERVICES_USD = 2285;
const RECORDING_USD = 134;

const OTHER_COSTS = [
  { amountUsd: 725, name: "Appraisal, credit report and flood determination" },
  { amountUsd: TITLE_SERVICES_USD, name: "Title insurance for the lender and settlement" },
  { amountUsd: RECORDING_USD, name: "Recording fees" },
  { amountUsd: 1620, name: "First year of homeowner's insurance" },
] as const;
const OPENING_ESCROW = {
  amountUsd: ESCROW_OPENING_DEPOSIT_USD,
  name: "Opening deposit in the escrow account (two months)",
} as const;

/** Fixed budget for an illustration. See closingCostsOn for the split on the file's date. */
export const CLOSING_COSTS = [
  { amountUsd: ORIGINATION_AND_INTEREST_USD, name: "Origination and prepaid interest" },
  ...OTHER_COSTS,
  OPENING_ESCROW,
] as const;

/**
 * The example is priced at setup for the scheduled closing. Origination plus odd days'
 * interest is fixed across examples so the same cash, escrow and settlement totals work
 * on every calendar. Neither line is repriced between estimate and closing.
 */
export function closingCostsOn(closing: Date | string) {
  const date = new Date(closing);
  const monthEnd = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
  const days = monthEnd.getUTCDate() - date.getUTCDate() + 1;
  // Annual percentage on principal, actual/365. Round the total, not the daily rate.
  const interestCents = Math.round((LOAN.principalUsd * LOAN.interestRatePercent * days) / 365);
  return [
    {
      name: "Juniper’s origination charges",
      amountUsd: (ORIGINATION_AND_INTEREST_USD * 100 - interestCents) / 100,
    },
    ...OTHER_COSTS,
    {
      name: `Prepaid interest (${days} ${days === 1 ? "day" : "days"} through month end, actual/365)`,
      amountUsd: interestCents / 100,
    },
    OPENING_ESCROW,
  ];
}

/**
 * The Loan Estimate, four weeks before closing. Recording fees came out $40 higher than estimated:
 * inside the 10% tolerance the disclosure rule allows for that group of charges.
 */
const RECORDING_FEE_INCREASE_USD = 40;
/** Assumes the required, shoppable title services came from a listed independent firm. */
export const RECORDING_GROUP = {
  estimatedRecording: RECORDING_USD - RECORDING_FEE_INCREASE_USD,
  finalRecording: RECORDING_USD,
  estimatedTotal: TITLE_SERVICES_USD + RECORDING_USD - RECORDING_FEE_INCREASE_USD,
  finalTotal: TITLE_SERVICES_USD + RECORDING_USD,
} as const;
export const LOAN_ESTIMATE = {
  cashToCloseUsd: LOAN.cashToCloseUsd - RECORDING_FEE_INCREASE_USD,
  closingCostsUsd: LOAN.closingCostsUsd - RECORDING_FEE_INCREASE_USD,
} as const;

/** The settlement agent's escrow ledger: what came in and what went out, which must agree. */
export const SETTLEMENT_LEDGER = {
  disbursements: [
    { amountUsd: 212_400, name: "Harbourline Savings: payoff of the seller's mortgage" },
    { amountUsd: 23_800, name: "Seller's costs: commission, transfer tax and fees" },
    { amountUsd: 188_800, name: "Jordan Whitfield: the seller's proceeds" },
    { amountUsd: LOAN.closingCostsUsd, name: "Alex's closing costs, paid to each provider" },
  ],
  receipts: [
    { amountUsd: LOAN.principalUsd, name: "Juniper Home Loans: loan funds, by wire" },
    { amountUsd: LOAN.earnestMoneyDepositUsd, name: "Earnest money deposit, already held" },
    { amountUsd: LOAN.cashToCloseUsd, name: "Alex Rivera: cash to close, by wire" },
  ],
} as const;

const percent = (part: number, whole: number) => Math.round((part / whole) * 100);

/** The two ratios an underwriter looks for first, from the figures above. */
export const RATIOS = {
  debtToIncomePercent: percent(
    LOAN.estimatedTotalMonthlyPaymentUsd + CREDIT.totalMonthlyDebtUsd,
    EMPLOYMENT.monthlyGrossIncomeUsd,
  ),
  loanToValuePercent: percent(LOAN.principalUsd, LOAN.purchasePriceUsd),
} as const;

/** Two services that need nothing from the vault, and what came back (fictional). */
export const FLOOD = {
  orderNumber: "FZ-20931",
  result: "Zone X: outside the special flood hazard area, no flood insurance required",
} as const;
export const TRANSCRIPTS = {
  orderNumber: "TT-4506-118",
  result: "Match the income on the application",
} as const;

/** The other lender's example quote, on the same loan, so the two can be compared. */
export const COPPERFIELD_QUOTE = {
  monthlyPrincipalAndInterestUsd: 2205.23,
  months: 360,
  ratePercent: 6.75,
} as const;

export const APPRAISAL = {
  appraisedValueUsd: 428_000,
  appraiserLicenseId: "OH-CR-2019004417",
  appraiserName: "Sam Reyes",
  orderNumber: "PV-7731",
} as const;

/** Comparable sales on the appraiser's worksheet. Not stored in any pod. */
export const COMPARABLES = [
  { address: "9 Larch Lane", area: 1790, priceUsd: 419_500, sold: "4 months ago" },
  { address: "31 Meadow Court", area: 1920, priceUsd: 436_000, sold: "2 months ago" },
  { address: "112 Fenwick Street", area: 1880, priceUsd: 427_250, sold: "5 weeks ago" },
] as const;

export const TITLE_FILE = {
  commitmentNumber: "STE-2026-0417",
  exceptions: [
    "Utility easement along the rear ten feet of the lot, Plat Book 41, Page 17",
    "Taxes and assessments for the current year, not yet due and payable",
  ],
  requirements: [
    "Pay off and release the existing mortgage from Jordan Whitfield to Harbourline Savings",
    "Record a warranty deed from Jordan Whitfield to Alex Rivera",
    "Record the mortgage from Alex Rivera to Juniper Home Loans",
  ],
} as const;

export const INSURANCE = {
  annualPremiumUsd: 1620,
  deductibleUsd: 1000,
  dwellingCoverageUsd: 410_000,
  mortgageeClause: "Juniper Home Loans, its successors and/or assigns",
  /** From the servicing transfer: the investor that bought the loan, in care of its servicer. */
  mortgageeClauseAfterSale:
    "Castellan Housing Finance, its successors and/or assigns, c/o Marigold Loan Servicing",
  policyNumber: "WM-HO-558120",
} as const;

export const ESCROW = {
  annualInsuranceUsd: 1620,
  annualPropertyTaxUsd: 4500,
} as const;

/** The simulated calendar days of design.md section d.7. */
export const DAY = {
  application: 3,
  appraisal: 12,
  clearToClose: 31,
  closing: 38,
  closingDisclosure: 32,
  credentials: 1,
  insurance: 16,
  loanEstimate: 4,
  orders: 5,
  revoke: 72,
  sale: 45,
  servicingTransfer: 71,
  titleCommitment: 15,
  transferNotice: 52,
} as const;

/** How long each issuer's signed status list stays valid: the whole story and a margin. */
export const STATUS_LIST_LIFETIME_DAYS = 400;
