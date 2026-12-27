// AUTHORED-BY Claude Opus 5.5
/**
 * The mortgage demo told before it is shown (`/welcome/story/mortgage`): what happens, in six
 * stages, then the same journey through each party's eyes. The steps follow
 * content/mortgage/tour.ts and the organisation names come from content/orgs.ts.
 */

export interface StoryStage {
  title: string;
  text: string;
}

export interface Perspective {
  /** Who: a person or an organisation from content/orgs.ts. */
  name: string;
  /** Their part in the journey, in industry terms. */
  role: string;
  did: string;
  saw: string;
  neverSaw: string;
}

export const MORTGAGE_STAGES: readonly StoryStage[] = [
  {
    title: "Getting ready",
    text: "At Alex’s request, a participating bank signs an account summary. Payroll and a credit bureau also send signed records to Alex’s data vault, a Solid pod that Alex controls.",
  },
  {
    title: "Shopping",
    text: "Two lenders pre-qualify Alex from a proof that answers yes or no, without seeing the figures.",
  },
  {
    title: "Applying",
    text: "Alex grants Juniper Home Loans access. Juniper fills most of the application from the vault, orders its own credit report and sends the Loan Estimate.",
  },
  {
    title: "Processing",
    text: "The appraiser, title company and insurer each read only what their job needs, and write their results back to the vault.",
  },
  {
    title: "Closing",
    text: "The Closing Disclosure and the signed documents go to the vault. The county records the deed and mortgage in its public land records.",
  },
  {
    title: "After closing",
    text: "After the sale, Alex shares contact details and proof of insurance with Marigold, the new servicer. Autopay stays off unless Alex turns it on separately. Alex then ends Juniper’s access.",
  },
];

export const MORTGAGE_PERSPECTIVES: readonly Perspective[] = [
  {
    name: "Alex Rivera",
    role: "Borrower, using the Cairn wallet",
    did: "Approved access for Juniper and Marigold. The demo handles some other approvals for Alex. Withdrew Juniper’s access at the end.",
    saw: "Every read, write and grant on their own data, as it happened.",
    neverSaw: "A document to upload. The records Alex was asked for were already in the vault.",
  },
  {
    name: "Juniper Home Loans",
    role: "Lender: loan officer, processor, underwriter and closer",
    did: "Took the application, ordered the appraisal and title work, and issued the Loan Estimate and Closing Disclosure.",
    saw: "The records Alex granted, for this loan, until Alex ended its access. It checked each credential's signature.",
    neverSaw:
      "Fresh bank data through the withdrawn permission. Juniper keeps the evidence behind its decision.",
  },
  {
    name: "Copperfield Mortgage",
    role: "Competing lender, pre-qualification only",
    did: "Asked two questions: is income at least $7,000 a month, and is the credit score at least 620?",
    saw: "Two yes-or-no answers, and who vouches for them.",
    neverSaw: "Alex's income, credit score or any document.",
  },
  {
    name: "Castellan Housing Finance",
    role: "Investor: automated underwriting and loan purchase",
    did: "Ran automated underwriting, then bought the loan.",
    saw: "The application, signed income and assets, the lender’s credit report and later the closing record.",
    neverSaw: "Alex’s full bank transactions or payment instructions.",
  },
  {
    name: "Plumbline Valuation",
    role: "Appraisal management company and appraiser",
    did: "Valued the property, assigned independently of the lender's sales staff.",
    saw: "The property record and the purchase contract.",
    neverSaw: "Alex's income, savings or credit.",
  },
  {
    name: "Sextant Title & Escrow",
    role: "Title and settlement agent",
    did: "Wrote the title commitment to the vault and ran the signing.",
    saw: "Alex’s name, the purchase contract, settlement figures and recording references.",
    neverSaw: "Alex’s pay or credit report.",
  },
  {
    name: "Wrenfield Mutual",
    role: "Homeowner's insurer",
    did: "Issued the insurance evidence and updated the mortgagee after the loan was sold.",
    saw: "The property record and the appraisal, already in the vault.",
    neverSaw: "Alex's income or credit.",
  },
  {
    name: "Marigold Loan Servicing",
    role: "Servicer after the sale",
    did: "Sent a transfer notice and an escrow statement to Alex’s vault. Autopay requires separate approval.",
    saw: "Alex’s contact details and proof of insurance.",
    neverSaw: "The underwriting file through this new permission.",
  },
];
