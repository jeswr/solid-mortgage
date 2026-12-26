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
    videoTitle: "A mortgage where nobody asks twice",
    today:
      "Lenders often have to collect statements, check income again before closing and pass records to other companies. Borrowers may be asked for the same details twice.",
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
    durationSeconds: 265,
    status: "live",
    media: mediaFor("mortgage"),
    // Step 1 of content/mortgage/tour.ts: the Start button on this page (`tour-start`).
    tour: { demo: "mortgage", app: "welcome", path: "", step: "welcome" },
    chapters: [
      {
        id: "call",
        title: "The call before closing",
        transcript: [
          "It's a week before closing, and someone at the lender is calling the borrower's employer. They checked the job weeks ago. Now they have to check it again.",
          "If you work in mortgages, you know that call. And it isn't only jobs. The lender collects the records, the investor checks them again, the servicer asks for some of them once more, and everyone ends up holding copies they have to protect.",
          "Now suppose each record was signed once, by the company that knows it's true, and the borrower kept it.",
        ],
      },
      {
        id: "signed",
        title: "Signed by whoever knows",
        transcript: [
          "Alex is buying a house, and has a data vault: a private store online that opens only to the companies Alex says yes to. It's built on Solid, an open web standard.",
          "The panel on the right shows the vault. When a company reads something, or gets turned away, you'll see it there.",
          "Alex asks Ledgerly, the payroll company, to confirm the job and the salary.",
          "Ledgerly signs that record and puts it in the vault. Any lender Alex lets in can check that signature on the spot, like holding a twenty up to the light. No need to call Ledgerly.",
          "Alex's bank does the same for savings.",
          "And the credit bureau signs a summary of Alex's credit.",
        ],
      },
      {
        id: "shop",
        title: "A yes without the number",
        transcript: [
          "Alex asks two lenders for a quote. Both want to know two things. Does Alex earn at least seven thousand dollars a month? And is the credit score six twenty or better?",
          "Imagine proving you're over twenty-one without showing your birthday. Alex can do that with a salary.",
          "Each lender gets a yes it can rely on, because it rests on what Ledgerly and the credit bureau signed.",
          "Here's everything one of those lenders, Copperfield, ends up with. Two yeses, and who stands behind them. It never sees the salary or the score, so it doesn't have to protect them.",
        ],
      },
      {
        id: "apply",
        title: "Applying",
        transcript: [
          "Alex picks the other lender, Juniper. Now Juniper needs the real figures, and it has to say which records, what for, until when, and who else will read them.",
          "Alex approves it.",
          "Most of the application fills itself in, with income and savings already signed for. Juniper still pulls its own credit report.",
          "If you buy loans, watch this part. Castellan is the investor, and it doesn't have to take Juniper's word for Alex's income.",
          "It reads the same signed records itself, and checks the signatures. If anyone had changed a number on the way, the check would fail.",
        ],
      },
      {
        id: "week",
        title: "The week before closing",
        transcript: [
          "Then come a few weeks of ordinary work: the appraisal, the title search, the insurance.",
          "Each company reads the one or two records its job needs. None of the three ever sees what Alex earns.",
          "Now it's a week before closing, and Juniper has to make sure Alex still has the job. This is where that call normally happens.",
          "Instead, Juniper sends one request. Ledgerly signs a new record from today's payroll, and the old one is cancelled. No phone call. The underwriter clears the loan.",
        ],
      },
      {
        id: "after",
        title: "When it's over",
        transcript: [
          "Alex signs, and gets the keys.",
          "A week later, Juniper sells the loan to Castellan.",
          "A new company, Marigold, starts collecting the payments. It reads Alex's contact details, proof of insurance and payment instruction, and that's all.",
          "But what about Juniper? It sold the loan, and it can still open Alex's bank record. Alex can see that, and end it.",
          "One button.",
          "So what happens if Juniper looks again?",
          "It's refused.",
          "Juniper still keeps its loan file, as the law requires. What it loses is the way back into Alex's vault.",
        ],
      },
      {
        id: "end",
        title: "What changed",
        transcript: [
          "The vault kept a log of the whole mortgage: who read what, and when.",
          "Nine organisations were given access. Alex uploaded no documents.",
          "Remember that call, a week before closing? Here, it was one request. The lender and the investor worked from the same signed facts. And Alex decided who could look, and when to stop.",
          "The companies here are invented, but the signatures and the refusal are real, and it all runs in your browser. Try it yourself, and come and help shape it at the EDMA Solid Community of Practice.",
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
    durationSeconds: 119,
    status: "live",
    media: mediaFor("moving-house"),
    // Step 1 of content/moving-house/tour.ts: the address record in Alex's wallet.
    tour: { demo: "moving-house", app: "wallet", path: "moving", step: "address" },
    chapters: [
      {
        id: "intro",
        title: "One address",
        transcript: [
          "Alex moved house yesterday. Six organisations still have the old address.",
          "Each one has its own form to key in, and mail keeps going to the old place.",
          "Alex keeps the address in a data vault: a private store online that opens only to those Alex says yes to. It's built on Solid, an open web standard. This time, all six will read it from there.",
        ],
      },
      {
        id: "change",
        title: "Change it once",
        transcript: [
          "So Alex types in the new address, and makes a slip. Apartment three was the old place.",
          "It saves anyway, because the street matches the deed.",
          "Now Alex picks who should know.",
          "Each organisation may read that one record until Alex says stop. The bank, payroll and mortgage company do it straight away.",
        ],
      },
      {
        id: "read",
        title: "Everyone reads the same record",
        transcript: [
          "The state checks the address against the deed, and queries the apartment number.",
          "It still signs a new driver's licence, and withdraws the old one.",
          "The county's records show a single house, so the tax bill leaves the apartment off.",
          "At the car insurer the zip code hasn't changed, so neither has the price.",
        ],
      },
      {
        id: "revoke",
        title: "Taking one away",
        transcript: [
          "Alex is closing the old bank account.",
          "So the bank loses its access, and the other five keep theirs.",
          "A week later, Alex gets round to that apartment number.",
          "It's fixed once, with nobody to call. Five organisations read the correction and update their files.",
          "The bank asks as well, and the vault turns it down. Its file is still wrong, but at least it's marked out of date.",
        ],
      },
      {
        id: "ledger",
        title: "One record, six organisations",
        transcript: [
          "That's eleven reads of the address and one refusal, all counted from the log.",
          "If you run one of those teams, the change reached you with nothing to key in. And if your access ends, you know not to trust your copy. Alex typed one address and fixed one mistake.",
          "Come and build the next one with us, in the EDMA Solid Community of Practice.",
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
      text: "No single organisation could run this today: it needs hospitals, pharmacies and practices to agree to read and write one record the patient holds, and the rules to allow it. It shows where Solid could lead, not a near-term project. The list itself is made of HL7 FHIR release 5 records (MedicationStatement, AllergyIntolerance and MedicationDispense). US hospital systems mostly exchange release 4, so a real one would need a mapping.",
    },
    durationSeconds: 117,
    status: "live",
    media: mediaFor("medication-handover"),
    // Step 1 of content/medication-handover/tour.ts: Rosa's Health screen in her wallet.
    tour: { demo: "medication-handover", app: "wallet", path: "health", step: "health" },
    chapters: [
      {
        id: "intro",
        title: "Going home",
        transcript: [
          "Rosa's going home from hospital today. One of her medicines has been stopped, one's gone up, and one is new.",
          "Usually that goes out in a letter, and her pharmacy and her doctor each type it in again.",
          "Here, Rosa keeps the list herself, in a data vault that belongs to her. It's built on Solid, an open web standard, and she decides who gets to use it.",
        ],
      },
      {
        id: "discharge",
        title: "The ward",
        transcript: [
          "Before she leaves, the ward pharmacist signs off the changes.",
          "Have a look at the last line, though. Rosa's on a new statin and nobody has stopped the old one.",
          "It gets signed anyway, and the changes go straight into Rosa's vault.",
        ],
      },
      {
        id: "grants",
        title: "Who gets the list",
        transcript: [
          "Rosa shares the list with her pharmacy, her doctor's practice and her son, Alex. The hospital's access stops, because her stay is over.",
        ],
      },
      {
        id: "pharmacy",
        title: "The pharmacy",
        transcript: [
          "Grace, the pharmacist, spots the two statins before she hands anything over. So she calls the hospital doctor.",
          "He says the new one replaces the old. She holds the old refill, tells Rosa which one to take, and puts a note with the list.",
        ],
      },
      {
        id: "practice",
        title: "The practice",
        transcript: [
          "A week later, Rosa's own doctor opens the same list and finds the pharmacist's note.",
          "She takes the old statin off and says why.",
          "Next time Grace looks, it's marked as stopped, with the doctor's name on it. The practice never had to send her anything.",
          "Alex can look up what his mother should be taking, too.",
        ],
      },
      {
        id: "revoke",
        title: "A new pharmacy",
        transcript: [
          "When Rosa changes pharmacy, she ends the old one's access. It tries the list again and gets refused, but it keeps its own dispensing records.",
        ],
      },
      {
        id: "ledger",
        title: "One list",
        transcript: [
          "Grace still had to pick up the phone, but she knew exactly what to ask. And Rosa has one list that's right, whoever she sees next.",
          "If medicines are your job, come and help us work this out, in the EDMA Solid Community of Practice.",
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
    durationSeconds: 117,
    status: "live",
    media: mediaFor("motor-claim"),
    // Step 1 of content/motor-claim/tour.ts: the claim file in Alex's wallet.
    tour: { demo: "motor-claim", app: "wallet", path: "claim", step: "new-claim" },
    chapters: [
      {
        id: "intro",
        title: "A bump in a parking lot",
        transcript: [
          "Somebody's backed into Alex's parked car. It's a small claim, but the photos and the paperwork usually still get emailed around between Alex, the insurer and the body shop.",
          "This time the claim file stays with Alex, in a personal data vault built on Solid, an open web standard. The photos go in once.",
        ],
      },
      {
        id: "insurer",
        title: "The insurer",
        transcript: [
          "The insurer asks to see that file, the driver's licence and the policy. Alex says yes, and the claim's open.",
          "Nadia picks it up the next morning.",
          "She can tell the licence is genuine without calling anyone, because the state signed it. The car's covered, so her damage report goes into Alex's file.",
        ],
      },
      {
        id: "repairer",
        title: "The body shop",
        transcript: [
          "She's referred the car to Anvil, a body shop. Alex lets Anvil see the damage report and the photos until the job's done.",
          "That's enough for Sam to price the repair, and the estimate goes into the same file.",
          "Anvil hasn't seen Alex's licence, or the other driver's phone number. It doesn't need them to fix a bumper.",
        ],
      },
      {
        id: "estimate",
        title: "The estimate",
        transcript: [
          "Nadia doesn't have to key the estimate in. It's been read from the file, and the sums and hourly rates are already checked.",
          "It's a bit over seventeen hundred dollars. She approves it, and Anvil's told straight away.",
        ],
      },
      {
        id: "revoke",
        title: "When the job's done",
        transcript: [
          "Five days later, the car's ready. Anvil files its invoice, and that's the end of its access.",
          "If anyone there goes back for the photos, they're refused.",
          "Alex ends the insurer's access as well. The insurer still wants its money back from the other driver's insurer, so it carries on with its own copies.",
        ],
      },
      {
        id: "ledger",
        title: "What changed",
        transcript: [
          "Nadia got the repair paid for without chasing anybody for a document. And Alex can look back and see who opened what.",
          "If you handle claims, tell us what we've missed. You'll find us in the EDMA Solid Community of Practice.",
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
    durationSeconds: 121,
    status: "live",
    media: mediaFor("business-kyb"),
    // Step 1 of content/business-kyb/tour.ts: Northwind's credentials drawer in the wallet.
    tour: { demo: "business-kyb", app: "wallet", path: "kyb", step: "vault" },
    chapters: [
      {
        id: "intro",
        title: "Who really owns it",
        transcript: [
          "Before you open an account for a company, you need to know who really owns it. So you send a form, and you chase the paperwork.",
          "The next bank does it all again. If an owner sells up, you might not hear until the next review.",
          "Northwind, a small freight company, keeps its records in a data vault. That's a private store online, built on Solid, an open web standard.",
        ],
      },
      {
        id: "issue",
        title: "Signed by the register",
        transcript: [
          "The business register signs a record of who the company is, and another of who can sign for it.",
          "It signs the ownership too, which registers don't usually do, so that's our assumption. Two of these four people hold more than a quarter.",
        ],
      },
      {
        id: "onboard",
        title: "Opening the account",
        transcript: [
          "Alder Bank asks to read the records, and Jordan, who runs Northwind, agrees.",
          "At the bank, Ruth checks each record with the register. The account opens once she's verified the people too. Nobody at Northwind has uploaded a thing.",
        ],
      },
      {
        id: "prove",
        title: "One question from a lender",
        transcript: [
          "Next, Northwind wants a credit line from a second bank, Brackenridge. Its first question is whether there's a big owner nobody's mentioned.",
          "Northwind answers with a mathematical proof. The bank learns that Jordan and Priya each hold at least a quarter, and nobody else does. It isn't told the percentages.",
        ],
      },
      {
        id: "fresh",
        title: "An owner sells up",
        transcript: [
          "Brackenridge gets to read the records as well. Then one of the owners sells his share to Dana, and the register signs a new record.",
          "Now look at Brackenridge's file. Dana's gone from twelve per cent to thirty, so the bank has to identify her. Alder Bank has the change too, and neither bank had to ask Northwind for it.",
        ],
      },
      {
        id: "control",
        title: "Ending the access",
        transcript: [
          "When Northwind drops the credit line, Brackenridge's next read is refused. It keeps the records it relied on, and sees nothing new.",
          "Northwind looks after one set of records. Your team hears about a change of ownership when it happens, and can show an examiner how it knew.",
          "If your organisation issues this sort of record, or relies on it, come and join the Community of Practice.",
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
    here: "The lender she picks may read her signed identity, income and bank records for 30 days, to decide, and approves her. After that it can open only its own loan papers, until she ends that too.",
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
    durationSeconds: 122,
    status: "live",
    media: mediaFor("small-dollar-lending"),
    // Step 1 of content/small-dollar-lending/tour.ts: Maya's empty pod, in her wallet.
    tour: { demo: "small-dollar-lending", app: "wallet", path: "lending", step: "vault" },
    chapters: [
      {
        id: "intro",
        title: "Two thousand dollars, this week",
        transcript: [
          "Maya needs two thousand dollars this week to get her car fixed. She's got a steady job and she's never missed a payment, but her credit history is only fourteen months old, and a lender that goes by the score turns her down.",
          "This is her data vault. It's built on Solid, an open web standard. It belongs to her, and lenders only see what she lets them.",
        ],
      },
      {
        id: "fill",
        title: "Filling it",
        transcript: [
          "The evidence comes signed, from the people who already hold it. Payroll confirms what she earns.",
          "Her bank covers what a score never sees. Every payday arrived, and no payment was returned in ninety days.",
        ],
      },
      {
        id: "shop",
        title: "Two lenders ask, nothing handed over",
        transcript: [
          "Two lenders ask whether she earns enough to qualify.",
          "Her wallet says yes, with payroll vouching for it, and keeps the figure to itself. Finchly sends back a price.",
        ],
      },
      {
        id: "decide",
        title: "One decision, two models",
        transcript: [
          "To lend, Finchly needs the detail. It gets three records for thirty days, and her consent is on file before it opens any.",
          "Its credit desk runs the application twice. On the score alone, it's a decline. With her pay and her bank record, it's a yes. Every rule shows where its figure came from, so a compliance team can follow it.",
          "She accepts the offer.",
          "Her own bank only looked at the score, and said no. It has to tell her why, and that letter is in her vault.",
        ],
      },
      {
        id: "repay",
        title: "Repaying, and leaving",
        transcript: [
          "The money goes to her card that afternoon.",
          "A year later, she's paid it all back on time. Finchly tells the credit bureau, and gives Maya a signed record of her own.",
          "So she ends the last of its access.",
          "Finchly asks again and is refused, though it keeps its own loan file, as it must. On the score alone, it would have turned her away. Now it has a good customer, and Maya can prove how she pays.",
          "Try the demo yourself, or join us at the EDMA Solid Community of Practice.",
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
      text: "Northwind Logistics also appears in the business KYB demo, but this one starts from its own fresh records: the business register's signed identity and ownership records are already in the company's data vault (a Solid pod acting as a vault). The vault belongs to the company, not to an employee: its signatory manages it through a data vault provider, and could hand that role to a finance team, an accountant or the company's own server. Its bank keeps twelve months of cash flow up to date there. A lender may read it for 30 days to decide on a loan, then each quarter until the loan is repaid.",
    },
    durationSeconds: 109,
    status: "live",
    media: mediaFor("small-business-loan"),
    // Step 1 of content/small-business-loan/tour.ts: Alder Bank's business banking page.
    tour: { demo: "small-business-loan", app: "bank", path: "business", step: "publish-cash-flow" },
    chapters: [
      {
        id: "intro",
        title: "A year of statements",
        transcript: [
          "To get a loan, a small business exports a year of bank statements, and somebody at the bank types them into a spreadsheet.",
          "Northwind Logistics wants a hundred and fifty thousand dollars for two trucks. It keeps its records in a data vault built on Solid, an open web standard, and the business register's signed record of who owns it is already there.",
        ],
      },
      {
        id: "source",
        title: "Figures from the bank",
        transcript: [
          "Now its bank adds the cash flow, and will keep it up to date every month. The bank can write that one record. When it tries to read it back, the vault says no.",
          "The state adds a tax clearance, with a turnover band you can check the deposits against.",
        ],
      },
      {
        id: "apply",
        title: "Asking for access",
        transcript: [
          "Brackenridge Bank asks for four records. Jordan, who runs Northwind, says yes, for this decision and for thirty days.",
        ],
      },
      {
        id: "decide",
        title: "The credit decision",
        transcript: [
          "Tomas, the credit officer, hasn't typed in a single figure. The system has checked the signatures and done the sum. Cash covers the payments about one and three-quarter times, and the loan needs one and a quarter.",
          "So he approves it, and the decision goes back into Northwind's vault with the reasons.",
        ],
      },
      {
        id: "monitor",
        title: "Every quarter after that",
        transcript: [
          "Then there's the bit nobody enjoys. The loan has two conditions, and normally the borrower puts together a certificate every quarter to show it's meeting them.",
          "Instead, Jordan lets the bank read the cash flow for as long as the loan is open.",
          "Three months later, the new figures are already there. The bank runs its test, and both conditions are met.",
        ],
      },
      {
        id: "revoke",
        title: "Paid off",
        transcript: [
          "Two years on, the loan's paid off early and Jordan ends the access. The bank tries once more and it's refused.",
          "You get figures straight from the borrower's bank. Northwind has no certificate to prepare, and it can see the one lender that read its records.",
          "If you'd like to work on this with us, come and join the Community of Practice.",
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
    durationSeconds: 118,
    status: "live",
    media: mediaFor("reusable-kyc"),
    // Step 1 of content/reusable-kyc/tour.ts: Alder Bank's "Your identity" page.
    tour: { demo: "reusable-kyc", app: "bank", path: "kyc", step: "attestation" },
    chapters: [
      {
        id: "intro",
        title: "The same checks, again",
        transcript: [
          "Alex wants a new credit card. Alex's bank has already checked the ID, the address and the tax number, but none of that helps the card issuer.",
          "So it starts from scratch, and ends up looking after one more copy of somebody's passport.",
        ],
      },
      {
        id: "attest",
        title: "What the bank can say",
        transcript: [
          "Here, the bank puts its checks in writing. It signs a statement of what it looked at and when, and leaves out any picture of the ID. That goes into Alex's data vault, which is built on Solid, an open web standard. Alex controls it, and nobody else can read it yet.",
        ],
      },
      {
        id: "apply",
        title: "One read",
        transcript: [
          "Alex could still send the card issuer photos. It's quicker to use what the bank already knows.",
          "Alex approves that in a wallet. The issuer may read the one statement, once, within the hour.",
          "The form fills itself in. Before that, the issuer checked that the bank really signed the statement and hasn't withdrawn it, and that it's about Alex.",
          "It also checked for a reliance agreement, because US rules expect a contract before one bank leans on another's checks. The issuer still asks for the tax number, screens for sanctions and makes its own credit decision.",
        ],
      },
      {
        id: "revoke",
        title: "Used once",
        transcript: [
          "If it tries to look again, the vault says no. Alex only agreed to one read.",
          "The next day, Alex loses the ID.",
          "The bank checks the replacement, signs a new statement and withdraws the old one.",
          "The issuer finds out straight away, and holds the application until it has a valid one.",
        ],
      },
      {
        id: "ledger",
        title: "Two kinds of withdrawal",
        transcript: [
          "So an issuer can identify a customer without asking for a single photo of an ID, and it hears when something changes. For Alex, there's one less copy of that ID out in the world.",
          "If you'd like to work on this with other EDMA members, come along to the Solid Community of Practice.",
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

/**
 * The demo a watch page suggests next: one about the same kind of work where there is one. The one
 * healthcare demo has none, so its page asks the visitor to pass it on. Business KYB does not lead
 * to the small business loan: the two share a company, not a story, and read as one if chained.
 */
const NEXT_DEMO: Readonly<Record<string, string>> = {
  "business-kyb": "mortgage",
  mortgage: "moving-house",
  "motor-claim": "moving-house",
  "moving-house": "motor-claim",
  "reusable-kyc": "small-dollar-lending",
  "small-business-loan": "mortgage",
  "small-dollar-lending": "business-kyb",
};

export function nextDemo(demo: Demo): Demo | undefined {
  const id = NEXT_DEMO[demo.id];
  return id === undefined ? undefined : demoById(id);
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
