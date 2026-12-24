// AUTHORED-BY Claude Opus 5.5
/**
 * Every demo the welcome page lists (flows.md §1 and §9). `SINGLE_ORDER` and `JOURNEY_ORDER` below
 * give the page order, `ROLES` in roles.ts the order for each kind of visitor. This file is the only
 * place a demo is described: the cards, the watch pages, the chapter lists and the transcripts
 * all read it, so adding a demo or switching one to `live` is a data edit here.
 *
 * Chapters and transcripts are the narration in docs/rebuild/video-scripts.md (one chapter per
 * `## Title {#id}` scene). Only live demos carry their transcript; a coming demo lists its
 * chapter titles so its card can say what it will cover.
 *
 * Media lives at the site root under `/video/<id>/`, assembled from video/dist by
 * tools/build-site.mjs. Until a recording exists the player shows "Video coming soon".
 */
import type { AppSlug } from "@mortgage/demo-kit/registry";

export type Sector = "Finance" | "Insurance" | "Government" | "Healthcare";

/** `live`: the tour can be run and the video is (or will be) published. `coming`: announced only. */
export type DemoStatus = "live" | "coming";

export interface DemoChapter {
  /** The scene id from video-scripts.md; also the chapters.vtt cue id and the transcript anchor. */
  id: string;
  title: string;
  /**
   * Start time in seconds. Optional: when absent, the player reads the start from the
   * chapters.vtt cue with the same id (or the same position).
   */
  start?: number;
  /** Narration, one paragraph per clip. Empty for a demo that is not live yet. */
  transcript: readonly string[];
}

export interface DemoMedia {
  /** H.264 MP4 with narration. */
  video: string;
  /** WebVTT captions (English). */
  captions: string;
  /** WebVTT chapter cues, one per chapter, cue ids equal to chapter ids. */
  chapters: string;
  /** Poster frame shown before playback. */
  poster: string;
}

/**
 * Where "Try it yourself" starts the guided tour: `appUrl(app, path, { tour: demo, step })`, the
 * app and route of the tour's first step.
 */
export interface DemoTour {
  demo: string;
  app: AppSlug;
  path: string;
  step: string;
}

/**
 * How much of a process a demo shows. `single`: one interaction a newcomer can follow in a minute
 * or two. `journey`: a whole process with many organisations, best seen after a single one.
 */
export type DemoScale = "single" | "journey";

/** A short note on a demo's watch page, below the video. */
export interface DemoFraming {
  label: string;
  /** Show the label on the demo's card too: a visitor should know it before choosing the demo. */
  onCard?: true;
  text: string;
}

export interface Demo {
  /** URL segment (`/welcome/watch/<id>`) and video folder (`/video/<id>/`). */
  id: string;
  /** Card title. */
  title: string;
  /** The video's own title (video-scripts.md front matter). */
  videoTitle: string;
  /** The problem as it stands today, in one plain sentence. */
  today: string;
  /** What the demo does differently, in one plain sentence: only what its tour really shows. */
  here: string;
  /** Whose side the visitor takes in the tour: "You act as <youAre>". */
  youAre: string;
  /** Steps in the guided tour (content/<id>/tour.ts; a unit test compares them). */
  steps: number;
  /** Steps in the short version, when there is one (`SHORT_TOUR` in the demo's content). */
  shortSteps?: number;
  sectors: readonly Sector[];
  scale: DemoScale;
  /** The parties that take part, as tags: the data vault holder first, then each kind of organisation. */
  parties: readonly string[];
  framing?: DemoFraming;
  /** A page that tells the story before the demo shows it (welcome route), when there is one. */
  story?: string;
  /** Video length in seconds: the recording in video/published/<id>/ (video/test checks it). */
  durationSeconds: number;
  status: DemoStatus;
  media: DemoMedia;
  tour?: DemoTour;
  chapters: readonly DemoChapter[];
}

/** The four files a demo's recording publishes under `/video/<id>/`. */
export function mediaFor(id: string): DemoMedia {
  const base = `/video/${id}/`;
  return {
    video: `${base}video.mp4`,
    captions: `${base}captions.vtt`,
    chapters: `${base}chapters.vtt`,
    poster: `${base}poster.jpg`,
  };
}

export const DEMOS: readonly Demo[] = [
  {
    id: "mortgage",
    title: "Buying a home",
    videoTitle: "A mortgage on Solid: thirteen applications, one data vault",
    today:
      "Lenders, insurers, title agents and servicers each collect their own copies of the borrower's pay stubs, statements and forms.",
    here: "Each one asks the borrower's data vault for the part it needs. Nobody uploads a document, and the borrower can end a lender's access.",
    youAre: "the borrower, the loan officer, the processor, the appraiser and the title agent",
    steps: 24,
    shortSteps: 10,
    sectors: ["Finance", "Insurance"],
    scale: "journey",
    story: "/story/mortgage",
    parties: [
      "Borrower",
      "Lenders",
      "Payroll provider",
      "Bank",
      "Credit bureau",
      "Investor",
      "Appraiser",
      "Title and escrow",
      "Insurer",
      "County recorder",
      "Servicer",
    ],
    durationSeconds: 250,
    status: "live",
    media: mediaFor("mortgage"),
    // Step 1 of content/mortgage/tour.ts: the Start button on this page (`tour-start`).
    tour: { demo: "mortgage", app: "welcome", path: "", step: "welcome" },
    chapters: [
      {
        id: "intro",
        title: "Thirteen applications, one data vault",
        transcript: [
          "This is a mortgage, from the first enquiry to the first payment, rebuilt on Solid. Twelve organisations take part. All of them are fictional, and each has its own application.",
          "Today, each of those organisations collects its own copy of the borrower's documents.",
          "Here the borrower, Alex, keeps the data in a data vault: a Solid pod that Alex controls, acting as a vault. Each organisation asks for the part it needs.",
          "Before we start, look at the panel on the right. This is the Solid Lens. It shows every read, every write and every permission on Alex's vault, as it happens.",
          "In the middle is Alex's vault, drawn as a cabinet with a drawer for each kind of record. Organisations appear around it as they take part, and each line to the vault is a grant.",
        ],
      },
      {
        id: "ready",
        title: "Getting ready",
        transcript: [
          "Alex starts with the payroll provider their employer uses.",
          "It signs a statement of employment and income, and writes it to the vault as a verifiable credential.",
          "The bank does the same for savings.",
          "And the credit bureau, for a credit summary.",
          "Three issuers, one place. Each record can be checked later without calling the issuer.",
        ],
      },
      {
        id: "shop",
        title: "Shopping without handing over data",
        transcript: [
          "Now Alex shops around.",
          "Two lenders ask the same thing: is income at least seven thousand dollars a month, and is the credit score at least six hundred and twenty?",
          "The wallet answers with a proof. Each lender learns yes or no, and nothing else.",
          "This is everything the second lender holds: an answer, and who vouches for it.",
        ],
      },
      {
        id: "apply",
        title: "Applying",
        transcript: [
          "Alex's offer on a house is accepted, so it is time to apply.",
          "The lender asks for access, and the wallet shows what is being asked: which records, for what purpose, until when, and who else will see them.",
          "Approving creates a grant. You can see it appear in the Lens.",
          "The application fills itself in from the vault. Every field shows where it came from.",
          "Once the lender has six key items, US rules give it three business days to send a Loan Estimate.",
          "On the lender's side, the loan officer pulls a credit report and runs automated underwriting.",
          "The lender's own credit report does not come from the vault, and the Lens says so.",
          "The underwriting service reads three credentials at source, and checks each signature.",
          "The Loan Estimate arrives in the vault the next day, and Alex confirms they want to go ahead.",
        ],
      },
      {
        id: "processing",
        title: "Processing",
        transcript: [
          "The processor orders an appraisal, a title search, a flood check and tax transcripts.",
          "The appraiser is assigned independently of the lender's sales staff. They read the property record and the purchase contract.",
          "They never see Alex's income, savings or credit.",
          "The title company reads a name and a contract, and writes its commitment to the vault.",
          "The insurer quotes from property facts already in the vault. It writes evidence of insurance once, for the lender to read.",
          "A month on, the lender must check employment again, within ten business days of closing.",
          "That is a fresh credential from the payroll provider, not a phone call.",
          "The loan is clear to close.",
        ],
      },
      {
        id: "closing",
        title: "Closing",
        transcript: [
          "The Closing Disclosure lands in the vault. Three business days must pass before signing.",
          "At the title company, Alex signs. Signed copies go to the vault.",
          "The deed is recorded with the county. Solid plays no part here, because land records are public. The Lens says that too.",
        ],
      },
      {
        id: "after",
        title: "After closing",
        transcript: [
          "The lender sells the loan. That is between organisations, but the notice to Alex arrives in the vault.",
          "A new company will collect the payments. It asks for three things: contact details, the insurance policy, and a payment account.",
          "The original lender no longer needs Alex's live data.",
          "So Alex withdraws its access.",
          "When the lender tries to read the bank data again, the vault refuses.",
          "The lender keeps the loan file the law requires it to keep. What has ended is its access to Alex's data at source.",
        ],
      },
      {
        id: "ledger",
        title: "The whole journey",
        transcript: [
          "This is the whole journey on one page: every organisation, every record, every grant, and what each one never saw.",
          "Thirteen applications. Nine grants. No documents uploaded.",
          "Everything you saw ran in a browser, on open standards. Try it yourself from the welcome page, or join the EDMA Solid Community of Practice. We meet every week.",
        ],
      },
    ],
  },
  {
    id: "moving-house",
    title: "Moving house",
    videoTitle: "Moving house: tell everyone once",
    today:
      "A move means a change-of-address form for every organisation, and each keeps its own copy.",
    here: "One address, changed once. Six organisations read it, five pick up a later correction, and the one that lost access is refused.",
    youAre: "the homeowner, with visits to the state, the county and the insurer",
    steps: 10,
    sectors: ["Government"],
    scale: "single",
    parties: [
      "Homeowner",
      "State agency",
      "County",
      "Bank",
      "Insurer",
      "Payroll provider",
      "Servicer",
    ],
    durationSeconds: 110,
    status: "live",
    media: mediaFor("moving-house"),
    // Step 1 of content/moving-house/tour.ts: the address record in Alex's wallet.
    tour: { demo: "moving-house", app: "wallet", path: "moving", step: "address" },
    chapters: [
      {
        id: "intro",
        title: "One address",
        transcript: [
          "Alex has just bought a house. Now six organisations need the new address: the state, the county, the bank, the insurer, the employer's payroll, and the mortgage servicer.",
          "Usually that is six forms, and six copies of an address that slowly drift apart.",
          "In Alex's data vault, a Solid pod that Alex controls, acting as a vault, there is one address. It is described the way a data team would describe a data product: one owner, a stated purpose, and a list of consumers.",
        ],
      },
      {
        id: "change",
        title: "Change it once",
        transcript: [
          "Alex changes it once. The proof of address is already in the vault: the deed recorded at closing.",
          "Then Alex chooses who should know.",
          "Six standing grants, all to the same record, each for one purpose: keeping the address current.",
        ],
      },
      {
        id: "read",
        title: "Everyone reads the same record",
        transcript: [
          "The state's driver services reads the address and its evidence.",
          "It issues a new licence credential, and withdraws the old one.",
          "The county treasurer reads it, so tax bills go to the right house.",
          "The insurer reads it, and the car policy follows Alex to the new address.",
          "The bank, the payroll provider and the servicer read the same record. Six readers, one copy, no forms.",
        ],
      },
      {
        id: "revoke",
        title: "Taking one away",
        transcript: [
          "Alex is closing the old bank account, so the bank no longer needs to know.",
          "Its grant is withdrawn.",
          "A week later Alex corrects the unit number. Five organisations pick up the correction. The bank asks, and the vault refuses.",
          "The bank's copy is now out of date, and it knows it is. That is the difference between holding a copy and reading the source.",
        ],
      },
      {
        id: "ledger",
        title: "One record, six organisations",
        transcript: [
          "One record. Six organisations. Eleven reads. Every one of them is listed here with the grant that allowed it.",
          "This is the same data vault that carried Alex's mortgage. To build the next sector with us, join the EDMA Solid Community of Practice.",
        ],
      },
    ],
  },
  {
    id: "medication-handover",
    title: "Medication handover",
    videoTitle: "One medication list, from ward to pharmacy to practice",
    today:
      "Medicine changes made in hospital travel by letter, and are typed again at the pharmacy and the practice.",
    here: "Hospital, pharmacy and family doctor work from one list the patient holds, and a duplicate medicine is caught and stopped.",
    youAre:
      "the patient, the ward pharmacist, the community pharmacist, the family doctor and the patient's son",
    steps: 10,
    sectors: ["Healthcare"],
    scale: "single",
    parties: ["Patient", "Hospital", "Pharmacy", "Family doctor", "Family carer"],
    framing: {
      label: "An idealised future flow",
      onCard: true,
      text: "No single organisation could run this today: it needs hospitals, pharmacies and practices to agree to read and write one record the patient holds, and the rules to allow it. It shows where Solid could lead, not a near-term project.",
    },
    durationSeconds: 115,
    status: "live",
    media: mediaFor("medication-handover"),
    // Step 1 of content/medication-handover/tour.ts: Rosa's Health screen in her wallet.
    tour: { demo: "medication-handover", app: "wallet", path: "health", step: "health" },
    chapters: [
      {
        id: "intro",
        title: "Leaving hospital",
        transcript: [
          "This is an idealised future. No single organisation could run it today.",
          "Rosa is going home from hospital. Her medicines have changed: one stopped, one dose raised, one new.",
          "Usually that news travels by letter, and is typed again at the pharmacy and at her doctor's practice. Mistakes happen at each retyping.",
          "Rosa's medication list is in her data vault: a Solid pod she controls, acting as a vault.",
        ],
      },
      {
        id: "discharge",
        title: "Written once",
        transcript: [
          "On the ward, the pharmacist records the three changes, with a reason for each. The list is written once, in a standard health format, where everyone else will read it.",
        ],
      },
      {
        id: "grants",
        title: "Three grants, three scopes",
        transcript: [
          "Rosa decides who can see it.",
          "Rosa lets her pharmacy read her medicines and allergies. She lets her doctor's practice read and update her health record. And she lets her son, Alex, read the list, because he helps with her care.",
        ],
      },
      {
        id: "pharmacy",
        title: "The pharmacy",
        transcript: [
          "The pharmacist opens the list and sees what changed since the last supply.",
          "They dispense, and record it in the vault.",
          "The pharmacy saw medicines and allergies. It did not see the discharge summary.",
        ],
      },
      {
        id: "practice",
        title: "The practice",
        transcript: [
          "A week later, Rosa's doctor opens the same list.",
          "They stop a duplicate. That change is written to the same record, with the doctor's name against it.",
          "The pharmacy sees it on its next read. The practice and the pharmacy never exchanged a message.",
          "And Alex sees the current list in his own wallet, read-only.",
        ],
      },
      {
        id: "revoke",
        title: "Changing pharmacy",
        transcript: [
          "Rosa moves to a pharmacy nearer home, and withdraws the old one's access.",
          "Its next read is refused. It keeps its own dispensing records, as it must. It no longer sees the live list.",
        ],
      },
      {
        id: "ledger",
        title: "One list",
        transcript: [
          "One list, three organisations writing to it, every change signed with a name and a reason.",
          "If your organisation works with health data, help us shape this one. Join the EDMA Solid Community of Practice.",
        ],
      },
    ],
  },
  {
    id: "motor-claim",
    title: "Motor claim",
    videoTitle: "A motor claim where everyone sees only their part",
    today: "The first report comes by phone or web form, and photos and estimates follow by email.",
    here: "The driver holds the claim file. The insurer and the body shop each read only their part, and the body shop's access ends with the job.",
    youAre: "the driver, the insurer's claims handler and the body shop's manager",
    steps: 10,
    sectors: ["Insurance"],
    scale: "single",
    parties: ["Policyholder", "Insurer", "Repair shop"],
    durationSeconds: 93,
    status: "live",
    media: mediaFor("motor-claim"),
    // Step 1 of content/motor-claim/tour.ts: the claim file in Alex's wallet.
    tour: { demo: "motor-claim", app: "wallet", path: "claim", step: "new-claim" },
    chapters: [
      {
        id: "intro",
        title: "A bump in a car park",
        transcript: [
          "Someone has reversed into Alex's car. A claim involves a driver, an insurer and a repairer, and usually a lot of forwarded email.",
          "Alex keeps a data vault: a Solid pod that Alex controls, acting as a vault. Alex starts the claim there: what happened, photos, and the other driver's details.",
        ],
      },
      {
        id: "insurer",
        title: "The insurer",
        transcript: [
          "Alex reports it to the insurer and grants access to three things: the driving licence, the policy, and this claim.",
          "The claims handler checks the licence and the cover. Both are signed credentials, so there is nobody to ring. Then they write a damage report into the claim.",
        ],
      },
      {
        id: "repairer",
        title: "The repairer",
        transcript: [
          "The car needs a body shop.",
          "Alex gives the repairer the damage report and the photos, and nothing more, until the job is done.",
          "The workshop opens the job, reads those two things, and writes its estimate back.",
          "The repairer did not see the licence, the policy, or the other driver's details. It had no reason to.",
          "The insurer reads the estimate where the repairer wrote it, and approves it.",
        ],
      },
      {
        id: "revoke",
        title: "When the job ends, so does the access",
        transcript: [
          "The repair is finished and the invoice is filed. The repairer's grant was for this job, so it ends here.",
          "If the workshop opens the photos again, the vault refuses.",
          "Alex closes the claim and withdraws the insurer's access to it. The insurer still reads the policy. It no longer reads the claim.",
          "Three parties, two grants, each scoped to one job.",
          "We are looking for insurers to help shape this model. Join the EDMA Solid Community of Practice.",
        ],
      },
    ],
  },
  {
    id: "business-kyb",
    title: "Business KYB with an LEI",
    videoTitle: "Know your business, once",
    today:
      "Each bank collects the same formation papers, ownership form and owner IDs, and an ownership change often surfaces only at the next review.",
    here: "The business register signs the facts once. Two banks check them in the company's data vault, both see the change, and each keeps the file it must.",
    youAre:
      "the company's signatory, the register's analyst, one bank's analyst and another's credit officer",
    steps: 12,
    sectors: ["Finance"],
    scale: "journey",
    parties: ["Business", "Business register (LEI issuer)", "Banks"],
    framing: {
      label: "Background",
      text: "Know your business (KYB) is the check a bank runs before it serves a company: who the company is, who may act for it, and who owns 25% or more. Here the register signs those facts once, into the company's own data vault (a Solid pod acting as a vault). Each bank reads them there, checks the signatures, does its own due diligence, and keeps the signed records it relied on, as it must. The vault belongs to the company. Its signatory, Jordan Blake, manages it through a data vault provider, as a finance team would manage a bank account.",
    },
    durationSeconds: 134,
    status: "live",
    media: mediaFor("business-kyb"),
    // Step 1 of content/business-kyb/tour.ts: Northwind's credentials drawer in the wallet.
    tour: { demo: "business-kyb", app: "wallet", path: "kyb", step: "vault" },
    chapters: [
      {
        id: "intro",
        title: "A business has a data vault too",
        transcript: [
          "Northwind Logistics is a small freight company. It wants a bank account and a credit line. Both banks must know who the business is, and who owns it.",
          "Today that means sending the same formation documents and ownership chart to each bank, and sending them again when anything changes.",
          "Here, Northwind has a data vault: a Solid pod the company controls, acting as a vault. It starts empty.",
        ],
      },
      {
        id: "issue",
        title: "Issued once",
        transcript: [
          "A registry issues the company's identity, with its legal entity identifier. The identifier in this demo is illustrative, and is not a real one.",
          "It states who may act for the company.",
          "And it records the four owners and their shares. The full ownership table now sits in Northwind's vault, and nowhere else.",
        ],
      },
      {
        id: "onboard",
        title: "Onboarding from the vault",
        transcript: [
          "The first bank asks to read the identity and the ownership record, for customer due diligence. Northwind's managing member approves.",
          "The bank runs the check the rule requires: every owner with a quarter or more, and the person in control. It reads signed data, checks each signature, and opens the account.",
        ],
      },
      {
        id: "prove",
        title: "Proving without disclosing",
        transcript: [
          "The second bank is only quoting for a credit line. It does not need the ownership table yet. It needs one answer: is there any owner above a quarter that we have not been told about?",
          "Northwind answers with a proof. The bank learns the answer, and not the shares.",
          "Once the bank decides to lend, the rule needs the real values. So the proof gives way to a grant.",
        ],
      },
      {
        id: "fresh",
        title: "Nothing goes stale",
        transcript: [
          "One owner sells his stake. The registry issues a new ownership record and withdraws the old one.",
          "Both banks read the new record through the grants they already have. Nobody starts onboarding again.",
        ],
      },
      {
        id: "control",
        title: "Control and audit",
        transcript: [
          "Northwind closes its account at the first bank and withdraws the grant. The bank's next read is refused. It keeps the due diligence record it must keep. It can no longer refresh it.",
          "For a supervisor, the ledger lists each due diligence obligation beside the grant and the reads that met it.",
          "One set of credentials, two banks, no document packs. If your organisation issues or relies on business identity, we would like you in the Community of Practice.",
        ],
      },
    ],
  },
  {
    id: "small-dollar-lending",
    title: "Small-dollar lending",
    videoTitle: "A small loan, the same afternoon",
    today:
      "A short credit file can mean a low score and a decline, however well someone manages their money.",
    here: "The borrower shares signed income and bank records with the lender she picks, for the life of the loan, and is approved. She can end that access.",
    youAre: "the borrower, with a look at how two lenders decide",
    steps: 12,
    sectors: ["Finance"],
    scale: "journey",
    parties: [
      "Borrower",
      "Identity verifier",
      "Payroll provider",
      "Bank",
      "Credit bureau",
      "Lenders",
      "Payment service",
    ],
    durationSeconds: 120,
    status: "live",
    media: mediaFor("small-dollar-lending"),
    // Step 1 of content/small-dollar-lending/tour.ts: Maya's empty pod, in her wallet.
    tour: { demo: "small-dollar-lending", app: "wallet", path: "lending", step: "vault" },
    chapters: [
      {
        id: "intro",
        title: "Two thousand dollars, this week",
        transcript: [
          "Maya's car has broken down, and she needs two thousand dollars to fix it. Her credit file is thin. Her income and her bank account tell a better story.",
          "Maya has a data vault: a Solid pod she controls, acting as a vault. It is empty.",
        ],
      },
      {
        id: "fill",
        title: "Filling it",
        transcript: [
          "An identity service checks who she is, once, and gives her a credential.",
          "Her employer's payroll provider states her income. This is the same application you saw in the mortgage demo, issuing to a different person.",
          "Her bank summarises her account: regular deposits, and no returned payments in ninety days.",
          "And the credit bureau adds its view: a score of six hundred and twelve, from a short history.",
        ],
      },
      {
        id: "shop",
        title: "Two quotes, nothing handed over",
        transcript: [
          "Maya asks two lenders for a quote. Each receives a proof that she clears its thresholds. Neither receives her name, her income or her transactions.",
        ],
      },
      {
        id: "decide",
        title: "One decision, two models",
        transcript: [
          "She picks one and applies. The lender is granted her identity, income and cash-flow records for thirty days, and the consent is recorded before the first read.",
          "The lender shows both ways of deciding. On the credit score alone, she is declined. With cash flow as well, she is approved.",
          "The loan disclosure is written to her vault. It is hers to keep.",
          "The bank that looked only at the score sends its decline, with reasons, to the same place.",
        ],
      },
      {
        id: "payout",
        title: "Paid out",
        transcript: [
          "A payment service sends the money to her card. It is granted one record, once: where to pay. It sees nothing else.",
        ],
      },
      {
        id: "repay",
        title: "Repaying, and leaving",
        transcript: [
          "Each payment made on time is added to a repayment credential in her vault, and reported to the bureau. The thin file gets thicker.",
          "When the loan is paid off, Maya withdraws the lender's access.",
          "The lender asks for her bank data again, and the vault refuses.",
          "Five issuers, two lenders, one payment service. The next time Maya applies for anything, the vault is already full.",
          "Try it from the welcome page, or join us at the EDMA Solid Community of Practice.",
        ],
      },
    ],
  },
  {
    id: "small-business-loan",
    title: "Small business loan",
    videoTitle: "A business loan from live data",
    today:
      "The lender asks for a year of bank statements, then a compliance certificate from the borrower every quarter.",
    here: "The bank keeps the company's cash flow up to date in its data vault. The lender decides from it, then checks it each quarter until the loan is repaid.",
    youAre: "the company's signatory and the lender's credit officer",
    steps: 9,
    sectors: ["Finance"],
    scale: "journey",
    parties: ["Business", "Bank", "Tax authority", "Business lender"],
    framing: {
      label: "Background",
      text: "This picks up Northwind Logistics after the business register has signed its identity and ownership records into its data vault (a Solid pod acting as a vault). The vault belongs to the company, not to an employee: its signatory manages it through a data vault provider, and could hand that role to a finance team, an accountant or the company's own server. Its bank keeps twelve months of cash flow up to date there. A lender may read it for 30 days to decide on a loan, then each quarter until the loan is repaid.",
    },
    durationSeconds: 99,
    status: "live",
    media: mediaFor("small-business-loan"),
    // Step 1 of content/small-business-loan/tour.ts: Alder Bank's business banking page.
    tour: { demo: "small-business-loan", app: "bank", path: "business", step: "publish-cash-flow" },
    chapters: [
      {
        id: "intro",
        title: "Borrowing to grow",
        transcript: [
          "Northwind Logistics wants a loan for new equipment. A lender will ask for a year of bank statements, tax records, and the company's ownership.",
          "Northwind keeps its data in a data vault: a Solid pod the company controls, acting as a vault. It already proved who it is and who owns it, when it opened its bank account. That work does not need doing twice.",
        ],
      },
      {
        id: "source",
        title: "Data from the source",
        transcript: [
          "Northwind asks its bank to keep a record of its cash flow up to date in the company's data vault. The bank publishes the business's own data to the business.",
          "The state revenue department confirms that Northwind's tax filings are up to date.",
        ],
      },
      {
        id: "apply",
        title: "The application",
        transcript: [
          "The lender asks for four things: identity, ownership, tax status and cash flow. Northwind approves, for thirty days, for one purpose: a credit decision.",
          "The lender reads twelve months of cash flow at source. No statements are exported, and nothing is retyped. Each signature is checked.",
          "The decision, and the reasons for it, are written back to Northwind's vault.",
        ],
      },
      {
        id: "monitor",
        title: "A standing grant",
        transcript: [
          "Loans like this come with conditions, checked every quarter.",
          "Northwind grants the lender a quarterly read of its cash flow, for as long as the loan is open. The frequency and the end date are part of the grant.",
          "Three months on, the check is a read. Nobody prepares a certificate.",
        ],
      },
      {
        id: "revoke",
        title: "Repaid",
        transcript: [
          "When the loan is repaid, Northwind withdraws the grant, and the lender's next read is refused.",
          "Two issuers, one lender, one decision written back, and a monitoring arrangement the borrower could read and end.",
          "If you lend to small businesses, or supply data to those who do, join the EDMA Solid Community of Practice.",
        ],
      },
    ],
  },
  {
    id: "reusable-kyc",
    title: "Reusable KYC",
    videoTitle: "Verified once, accepted twice",
    today:
      "A card issuer asks for the same identity documents the customer's bank has already checked.",
    here: "The bank signs a statement of what it checked. The card issuer reads it once, under a reliance agreement, and hears if the bank withdraws it.",
    youAre: "the customer, at the bank and then at the card issuer",
    steps: 7,
    sectors: ["Finance"],
    scale: "single",
    parties: ["Customer", "Bank", "Card issuer"],
    durationSeconds: 103,
    status: "live",
    media: mediaFor("reusable-kyc"),
    // Step 1 of content/reusable-kyc/tour.ts: Alder Bank's "Your identity" page.
    tour: { demo: "reusable-kyc", app: "bank", path: "kyc", step: "attestation" },
    chapters: [
      {
        id: "intro",
        title: "The same checks, again",
        transcript: [
          "When Alex opened a bank account, the bank checked who they were. Now Alex wants a credit card from another company, which must run its own checks.",
          "Usually that means the same passport, the same proof of address, and another copy of both. Here, Alex keeps personal data in a data vault: a Solid pod that Alex controls, acting as a vault.",
        ],
      },
      {
        id: "attest",
        title: "What the bank can say",
        transcript: [
          "Alex asks the bank for a statement of what it verified: which checks, by what method, and when. The statement is signed, and holds no images of documents. It goes into Alex's vault.",
        ],
      },
      {
        id: "apply",
        title: "One read",
        transcript: [
          "The card company offers a choice: fill in the form, or use a verified identity.",
          "Alex grants it one record, to be read once, within the hour. It is the narrowest grant in these demos.",
          "The card company reads the statement and checks three things: the signature, that the statement has not been withdrawn, and that the bank is on its list of issuers it has an agreement with.",
          "That agreement matters. One institution may rely on another's checks only under conditions, and the list stands for those conditions.",
          "The card company did not see the identity document, the bank account, or anything else in the vault.",
        ],
      },
      {
        id: "revoke",
        title: "Used once",
        transcript: [
          "If it asks again, the vault refuses. A one-time grant is used up.",
          "Later, Alex loses the identity document.",
          "The bank withdraws its statement and issues a new one. Anyone checking the old statement will see that it no longer stands.",
        ],
      },
      {
        id: "ledger",
        title: "Two kinds of withdrawal",
        transcript: [
          "One set of checks, two institutions, one read. And two ways to take something back: the owner withdraws access, and the issuer withdraws its word.",
          "To work on reusable identity with other EDMA members, join the Solid Community of Practice.",
        ],
      },
    ],
  },
];

/** The welcome page's two groups, in page order: single interactions first, then whole journeys. */
export const SINGLE_ORDER = [
  "moving-house",
  "motor-claim",
  "reusable-kyc",
  "medication-handover",
] as const;
export const JOURNEY_ORDER = [
  "small-dollar-lending",
  "business-kyb",
  "small-business-loan",
] as const;

/** The demo the list opens with, on its own: the one that shows every piece working together. */
export const FEATURED = "mortgage";

/** The demos of one scale, in page order. */
export function demosOfScale(scale: DemoScale): readonly Demo[] {
  const order: readonly string[] = scale === "single" ? SINGLE_ORDER : JOURNEY_ORDER;
  return order.map((id) => demoById(id)).filter((demo): demo is Demo => demo?.scale === scale);
}

/** The demo with this id, if any. */
export function demoById(id: string): Demo | undefined {
  return DEMOS.find((demo) => demo.id === id);
}

/**
 * Minutes a visitor needs for a demo's guided tour: about 40 seconds a step (some 40 words on the
 * step card, one screen to look at, one button to press). An estimate, so the page says "about".
 */
export function tourMinutes(demo: Demo): number {
  return Math.round((demo.steps * 40) / 60);
}

/** How long the short version takes at the same pace: "10 steps, about 7 min". */
export function shortLength(demo: Demo): string | undefined {
  if (demo.shortSteps === undefined) return undefined;
  return `${demo.shortSteps} steps, about ${Math.round((demo.shortSteps * 40) / 60)} min`;
}

/** "10 steps, about 7 min". */
export function tourLength(demo: Demo): string {
  return `${demo.steps} steps, about ${tourMinutes(demo)} min`;
}
