// AUTHORED-BY Claude Opus 5.6
/**
 * The questions a visitor's boss, or a colleague in the same job, asks after a demo, with short
 * answers. Two lists: `BOSS_QUESTIONS` for `/welcome/questions`, `JOB_QUESTIONS` for each demo's
 * watch page. An answer says only what the demos really do, or that they do not show it. A `see`
 * link opens the tour step that shows it; a unit test checks each against that demo's tour.
 *
 * For the dated Section 1033 source check, see docs/research/small-dollar-lending-sources.md.
 */
import type { AppSlug } from "@mortgage/demo-kit/registry";

/** A tour step that shows the answer. */
export interface StepLink {
  demo: string;
  app: AppSlug;
  path: string;
  step: string;
  /** What the visitor will see there. */
  label: string;
}

export interface Source {
  label: string;
  href: string;
}

export interface Question {
  /** The anchor on its page. */
  id: string;
  question: string;
  /** One or two sentences. */
  answer: string;
  see?: StepLink;
  sources?: readonly Source[];
}

export interface BossQuestion extends Question {
  /** One click away: a paragraph each. */
  detail: readonly string[];
}

const SOLID_PROTOCOL: Source = {
  href: "https://solidproject.org/TR/protocol",
  label: "Solid Protocol, version 0.11.0 (draft community group report)",
};
const CIP_RULE: Source = {
  href: "https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1020/subpart-B/section-1020.220",
  label: "31 CFR 1020.220, customer identification programs for banks",
};
const OWNERSHIP_SOURCES: readonly Source[] = [
  {
    href: "https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1010/subpart-B/section-1010.230",
    label: "31 CFR 1010.230, identifying and verifying beneficial owners",
  },
  {
    href: "https://www.fincen.gov/resources/statutes-and-regulations/cdd-rule-faqs",
    label: "FinCEN guidance on first accounts, repeat checks and changes of ownership",
  },
];

export const BOSS_QUESTIONS: readonly BossQuestion[] = [
  {
    id: "who-runs-it",
    question: "Who runs the vault, and who supervises them?",
    answer:
      "In the demos a fictional company, Cairn, runs each customer's vault, and the customer decides who may read it. Who would supervise a real provider is an open question: we know of no US rule written for one.",
    detail: [
      "Solid leaves the choice of provider to the customer. It could be a specialist company, a bank or a public body, and each would bring its own supervision and security duties. A pilot has to settle this first.",
      "In health care, note that a patient may send records to an app that is not run by or for an organization covered by HIPAA. The US health department says HIPAA no longer protects them once they arrive there.",
      "The demos need no provider: the vaults run inside your browser.",
    ],
    sources: [
      {
        href: "https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/access-right-health-apps-apis/index.html",
        label: "US Department of Health and Human Services: right of access, health apps and APIs",
      },
    ],
  },
  {
    id: "liability",
    question: "If a record is wrong, who is liable?",
    answer:
      "Liability depends on the law, the facts and your contracts. The demos show who signed a record, who read it and when, and whether the signer has withdrawn it.",
    detail: [
      "A valid signature links a statement to a signing key. You still need to know whose key it is. Even a trusted signer can make a mistake.",
      "A US bank’s customer identification program can allow it to rely on another financial institution for specific checks. The customer must have or be opening an account there, or already have a similar formal relationship with that institution. Reliance must be reasonable. That institution must be subject to an anti-money laundering program rule and overseen by a federal functional regulator.",
      "A contract must require the institution to certify each year that it has put its anti-money laundering program in place and that it or its agent will perform the agreed checks. The reusable KYC demo uses a list of trusted banks as a stand-in. A list alone would not satisfy the rule.",
    ],
    sources: [CIP_RULE],
    see: {
      app: "bank",
      demo: "reusable-kyc",
      label: "a bank withdraws a statement another institution relied on",
      path: "kyc",
      step: "reissue",
    },
  },
  {
    id: "outage",
    question: "What if the customer loses access, or the provider is down or closes?",
    answer:
      "New reads would wait, and you would work from the records you already keep. The demos do not show an outage, a lost sign-in or a provider closing.",
    detail: [
      "For example, Juniper keeps copies of the records behind its loan decision. Those copies may be too old for a new check.",
      "Solid is designed to let a customer change provider, but moving a vault is not shown here. A provider's duty to hand the records over when it closes would have to be in its contract.",
      "Getting back in after losing a phone or password would be the provider's job. Sign-in is simulated in these demos.",
    ],
    sources: [SOLID_PROTOCOL],
    see: {
      app: "wallet",
      demo: "motor-claim",
      label: "an insurer carries on from its own copies after its access ends",
      path: "claim/sharing",
      step: "close",
    },
  },
  {
    id: "customer-control",
    question: "Can the customer hide, change or withdraw something halfway through?",
    answer:
      "A customer can end one permission while another permission still allows access to the same record. Changing a signed figure makes the signature check fail. A valid signature cannot tell you whether the customer left out another record.",
    detail: [
      "What you have already read and must keep, you keep. Withdrawing access does not delete your file.",
      "A record the customer writes, such as an address, can be changed by the customer. The organizations in the moving-house demo check it against something they trust: the deed or the parcel record.",
      "The demos do not show a customer deleting a record. If a missing record matters to you, ask a trusted signer to say what the complete set is.",
    ],
    see: {
      app: "lender-desk",
      demo: "mortgage",
      label: "a lender asks again after its access ends, and is refused",
      path: "/loans/JHL-1001/verifications",
      step: "denied-read",
    },
  },
  {
    id: "cost",
    question: "What does it cost?",
    answer:
      "We have no figures, and we claim no savings. The demos show fewer requests and less retyping in invented cases, which is not a business case.",
    detail: [
      "The costs to estimate are the vault service, connecting your own systems, signing records and checking signatures, the agreements between organizations, and helping customers who get stuck.",
      "Who pays for the customer's vault is also open: the customer, the organizations that read from it, or a public body.",
    ],
  },
  {
    id: "rules",
    question: "Which rules apply?",
    answer:
      "The ones that apply to you today: the demos assume no exemption. Each tour names the rules behind its steps, such as identity checks, credit notices and record keeping.",
    detail: [
      "The tours cover identity checks for new bank customers (31 CFR 1020.220) and a company’s beneficial owners (31 CFR 1010.230). They also cover notice of a credit decision (12 CFR 1002.9) and when a lender may obtain a credit report (Fair Credit Reporting Act, section 604).",
      "Naming a rule beside a step is not a legal opinion that the step meets it. Your own counsel would have to review a real process.",
    ],
    sources: [CIP_RULE],
    see: {
      app: "bank",
      demo: "business-kyb",
      label: "each due diligence duty beside the log entries that support it, and one still open",
      path: "kyb/examiner",
      step: "examiner",
    },
  },
  {
    id: "our-systems",
    question: "How does it connect to our systems?",
    answer:
      "That is not shown here: the demos connect to no real claims, core banking, pharmacy or tax system. A read is an ordinary web request, so you would need software to make it, a sign-in for your organization, and a mapping from each record to your own fields.",
    detail: [
      "Shared terms for medications and financial data can help two organizations interpret a record the same way. You still need to check the mapping when a record format or your own system changes.",
      "In some demos, a change to a record triggers another read. A small program in your browser stands in for the organization’s back office.",
    ],
    sources: [SOLID_PROTOCOL],
    see: {
      app: "business-lender",
      demo: "business-kyb",
      label: "a bank's own file, updated by reading the vault again",
      path: "deal",
      step: "both-banks",
    },
  },
  {
    id: "open-banking",
    question: "How is it different from open banking, or a digital wallet?",
    answer:
      "A participating bank chooses to share account data with your permission. A digital wallet can show a signed record. A vault can hold records from several sources and let someone check them again while your permission lasts.",
    detail: [
      "Our fictional banks agree to share. In the US, the open banking rule under Section 1033 of the Dodd-Frank Act is still on the books. A federal court in Kentucky has barred the CFPB from enforcing it while the agency reconsiders the rule. The proposed rewrite is still unpublished.",
      "A bank could use an existing data sharing agreement to send a signed record to your vault. The demos use W3C Verifiable Credentials, which digital wallets can also carry.",
    ],
    sources: [
      {
        href: "https://www.consumerfinance.gov/compliance/compliance-resources/other-applicable-requirements/personal-financial-data-rights/",
        label:
          "Consumer Financial Protection Bureau: personal financial data rights, current status",
      },
      {
        href: "https://storage.courtlistener.com/recap/gov.uscourts.kyed.106299/gov.uscourts.kyed.106299.90.0.pdf#page=18",
        label: "Federal court order on enforcement (PDF, page 18)",
      },
      {
        href: "https://www.reginfo.gov/public/do/eoDetails?rrid=1495765",
        label: "Federal review of the proposed rule",
      },
      {
        href: "https://openid.net/specs/openid-4-verifiable-presentations-1_0.html",
        label: "OpenID for Verifiable Presentations 1.0, how a wallet shows a credential",
      },
    ],
    see: {
      app: "wallet",
      demo: "moving-house",
      label: "five organizations read a correction a week later",
      path: "moving/address",
      step: "correction",
    },
  },
  {
    id: "maturity",
    question: "Who else is using it, and how mature is it?",
    answer:
      "It is early. Solid is a published draft, W3C is writing a standard that starts from it, and we know of no US bank, insurer, hospital or county that runs a process like these on it.",
    detail: [
      "The Solid Protocol says it is not a W3C Standard. The W3C Linked Web Storage working group publishes drafts that build on it.",
      "A regional government in Belgium chose Solid for its citizens' data vaults, and its supplier says citizens can use them. We have not checked that ourselves.",
      "The server, the access checks and the signatures in these demos are working software. The organizations are invented, and none has endorsed this.",
    ],
    sources: [
      SOLID_PROTOCOL,
      {
        href: "https://www.w3.org/2024/09/linked-web-storage-wg-charter",
        label: "W3C Linked Web Storage Working Group charter",
      },
      {
        href: "https://www.w3.org/standards/history/lws10-core/",
        label: "Linked Web Storage Protocol 1.0, publication history",
      },
      {
        href: "https://www.inrupt.com/case-study/flanders-strengthens-trusted-data-economy",
        label: "The supplier's account of the Belgian vaults",
      },
    ],
  },
  {
    id: "first-pilot",
    question: "What would a first pilot look like?",
    answer:
      "Small: one record, one organization that signs it, one or two that read it, and volunteers, run beside today's process. That is our suggestion; no such pilot has been agreed.",
    detail: [
      "Two candidates from the demos are a change of address, and an identity statement between two banks that already have a reliance contract.",
      "Settle first who runs the vault, who is liable for a wrong record, and what staff do when the vault is down. Then measure the time taken, the errors, how many people withdraw access and how many call for help.",
      "Bring a process you run to the weekly meeting and we will work through it with you.",
    ],
    see: {
      app: "wallet",
      demo: "moving-house",
      label: "the smallest example, one address record",
      path: "moving",
      step: "address",
    },
  },
];

/** Three or four per demo, for the people whose job it is about. */
export const JOB_QUESTIONS: Readonly<Record<string, readonly Question[]>> = {
  mortgage: [
    {
      id: "loan-file",
      question: "Do we still keep our loan file?",
      answer:
        "Yes. Juniper keeps its loan file after Alex ends its access. It can no longer read fresh records from Alex’s vault.",
      see: {
        app: "lender-desk",
        demo: "mortgage",
        label: "the refused read",
        path: "/loans/JHL-1001/verifications",
        step: "denied-read",
      },
    },
    {
      id: "borrower-score",
      question: "Can we lend on the borrower's own copy of a credit score?",
      answer:
        "Juniper requires its own three-bureau report for underwriting. Alex uses the credit summary to prove a minimum score while shopping. Ask your investor which reports it accepts.",
      see: {
        app: "lender-desk",
        demo: "mortgage",
        label: "the lender's own report",
        path: "/loans/JHL-1001/credit",
        step: "desk-credit-aus",
      },
    },
    {
      id: "withdraws-before-closing",
      question: "What if the borrower withdraws access before closing?",
      answer:
        "Not shown. The checks that read the vault would stop, so you would ask again or go back to your usual documents.",
    },
    {
      id: "investor",
      question: "Would an investor accept records from a vault?",
      answer:
        "Castellan, our fictional investor, checks the signed pay and bank records itself. A real investor would need to confirm which sources and formats it accepts.",
      see: {
        app: "aus",
        demo: "mortgage",
        label: "the investor's checks",
        path: "/casefiles/JHL-1001/source-checks",
        step: "aus-source-checks",
      },
    },
  ],
  "moving-house": [
    {
      id: "vault-to-parcel",
      question: "How do we know the vault belongs to the parcel's owner?",
      answer:
        "Not shown: the county's page opens with Alex already linked to the parcel. A real county would need an identity check of its own before it trusted that link.",
    },
    {
      id: "nightly-run",
      question: "Is it one page per owner, or can it run overnight?",
      answer:
        "The tour shows one owner's page, which reads the address when it opens. The correction a week later is read with nobody opening a page; a nightly run over every owner is not shown.",
      see: {
        app: "wallet",
        demo: "moving-house",
        label: "the correction reaching five organizations",
        path: "moving/address",
        step: "correction",
      },
    },
    {
      id: "wrong-address",
      question: "Do we have to accept whatever the owner types?",
      answer:
        "No. The county checks the address against its parcel record, leaves the wrong apartment number off the tax bill and flags it.",
      see: {
        app: "county",
        demo: "moving-house",
        label: "the treasurer's check",
        path: "moving/treasurer",
        step: "treasurer",
      },
    },
    {
      id: "public-roll",
      question: "Does this make the owner's mailing address private?",
      answer:
        "No. If your tax roll is public, the address you copy onto it is public too, and withdrawing your access to the vault does not take it back.",
    },
  ],
  "medication-handover": [
    {
      id: "hide-a-medicine",
      question: "Can a patient hide or delete a medicine?",
      answer:
        "Yes, it is Rosa's vault, and nothing in it proves that the list is complete; the demo does not show her doing it. You would still ask the patient and check your own records.",
    },
    {
      id: "cannot-approve",
      question: "What if she is too ill to approve anything?",
      answer:
        "Not shown. Rosa gives every permission herself and her son can only read the list, so a real service would need an emergency route and someone with legal authority to act for her.",
      see: {
        app: "wallet",
        demo: "medication-handover",
        label: "Rosa's approvals",
        path: "health/requests",
        step: "grants",
      },
    },
    {
      id: "hospital-mistake",
      question: "How does the hospital correct its own mistake after discharge?",
      answer:
        "It cannot change the list here: its access ends on the day Rosa goes home. The pharmacist phones the hospital doctor and the family doctor later stops the old statin; a way for the hospital to correct its own entry is not shown.",
      see: {
        app: "pharmacy",
        demo: "medication-handover",
        label: "the pharmacist's check",
        path: "queue",
        step: "dispense",
      },
    },
    {
      id: "fhir",
      question: "Does it fit the systems we already have?",
      answer:
        "Partly. The records are HL7 FHIR, but release 5, while US hospital systems offer release 4, and prescriptions reach pharmacies by another standard, NCPDP SCRIPT. No connection to a real system is shown.",
      sources: [
        {
          href: "https://healthit.gov/test-method/standardized-api-patient-and-population-services",
          label: "FHIR in certified US health record systems",
        },
        {
          href: "https://www.ecfr.gov/current/title-42/chapter-IV/subchapter-B/part-423/subpart-D/section-423.160",
          label: "42 CFR 423.160, electronic prescribing for Medicare Part D",
        },
      ],
    },
  ],
  "motor-claim": [
    {
      id: "mid-claim",
      question: "What if the customer ends our access in the middle of a claim?",
      answer:
        "The wallet lets Alex do that, and your next read would be refused. The tour shows it only once the repair is paid; earlier, you would ask again and rely on the policy's duty to cooperate.",
      see: {
        app: "wallet",
        demo: "motor-claim",
        label: "Alex ending the insurer's access",
        path: "claim/sharing",
        step: "close",
      },
    },
    {
      id: "evidence",
      question: "What do we keep as evidence?",
      answer:
        "Wrenfield files the report, photos and other driver's details when it reads them, the estimate when it approves it, and the damage report and invoice when it settles. If the customer changes the report later, the claims desk says so and keeps the version it read.",
    },
    {
      id: "claims-system",
      question: "How would it connect to our claims system?",
      answer:
        "Not shown: the claims desk here was built for the demo. Your system would have to fetch the records by web request and map them to its own claim fields.",
    },
    {
      id: "genuine-photos",
      question: "How do we know the photos are genuine?",
      answer:
        "The vault does not tell you: Alex adds them, and nobody signs them. Only the license and the policy carry a signature that Wrenfield checks.",
      see: {
        app: "insurer",
        demo: "motor-claim",
        label: "what the claims desk checks",
        path: "claims/desk",
        step: "claims-desk",
      },
    },
  ],
  "business-kyb": [
    {
      id: "own-due-diligence",
      question: "Does this replace our own due diligence?",
      answer:
        "No. Alder Bank reads the signed records, then screens the names, rates the risk and keeps its own file.",
      see: {
        app: "bank",
        demo: "business-kyb",
        label: "the due diligence",
        path: "kyb/due-diligence",
        step: "due-diligence",
      },
    },
    {
      id: "registers-sign",
      question: "Do registers really sign who owns a company?",
      answer:
        "That's an assumption in this demo. The person opening Northwind's first account at each bank certifies the ownership details. The same bank can skip repeat checks unless new facts cast doubt on its records or its risk review calls for one.",
      sources: OWNERSHIP_SOURCES,
      see: {
        app: "registry",
        demo: "business-kyb",
        label: "the ownership record",
        path: "ownership",
        step: "ownership",
      },
    },
    {
      id: "hear-of-change",
      question: "How do we hear that an owner has changed?",
      answer:
        "While Northwind allows access, both banks can read the register's update. Dana now owns 30%, so Northwind still needs to certify her details and each bank must verify her identity.",
      see: {
        app: "business-lender",
        demo: "business-kyb",
        label: "the updated file",
        path: "deal",
        step: "both-banks",
      },
    },
    {
      id: "company-leaves",
      question: "What do we still have when the company ends our access?",
      answer:
        "The records you relied on, which you must keep. When Northwind drops the credit line, Brackenridge's next read is refused, so it sees nothing new.",
      see: {
        app: "wallet",
        demo: "business-kyb",
        label: "withdrawing from the credit line",
        path: "kyb/sharing",
        step: "revoke",
      },
    },
  ],
  "small-dollar-lending": [
    {
      id: "keep-reading",
      question: "Can we keep reading her bank record while the loan is open?",
      answer:
        "No. Finchly may read her identity, income and bank records for 30 days, to decide. After that it can open only its own loan papers.",
      see: {
        app: "fintech-lender",
        demo: "small-dollar-lending",
        label: "what Finchly asks for",
        path: "apply",
        step: "apply",
      },
    },
    {
      id: "cash-flow-score",
      question: "Is the cash-flow score a real one?",
      answer:
        "No. The score and the lender's rules are invented, with their parts shown. A real model would need your own validation and fair lending review.",
    },
    {
      id: "explain-decision",
      question: "Could a compliance team follow the decision?",
      answer:
        "Here, yes: each rule on the decision screen shows the figure it used and where it came from. The lender that declines sends a notice with its reasons.",
      see: {
        app: "fintech-lender",
        demo: "small-dollar-lending",
        label: "the two decisions side by side",
        path: "decision",
        step: "decision",
      },
    },
  ],
  "small-business-loan": [
    {
      id: "ownership-certification",
      question: "Does the register's signature cover beneficial ownership checks?",
      answer:
        "No. The person opening Northwind's first account at this bank must certify the ownership details to the best of their knowledge, and the bank must verify the owners' identities. The demo leaves both steps out.",
      sources: OWNERSHIP_SOURCES,
    },
    {
      id: "ends-early",
      question: "What if the borrower ends our access before the loan is repaid?",
      answer:
        "Under this loan agreement, Northwind can send a signed report on the two financial conditions each quarter instead. Withdrawing the quarterly permission leaves any remaining 30-day application access in place. A real loan's reporting requirements depend on its terms.",
    },
    {
      id: "from-the-bank",
      question: "How do we know the cash flow came from the bank?",
      answer:
        "Alder Bank signs it. Brackenridge checks the signature, that Alder has not withdrawn that version, and that deposits fit the state's signed turnover band.",
      see: {
        app: "business-lender",
        demo: "small-business-loan",
        label: "the assessment",
        path: "loan",
        step: "assessment",
      },
    },
    {
      id: "every-quarter",
      question: "Does the demo show every quarter's test?",
      answer:
        "It shows one, three months in, and then the loan being repaid two years later. The tests in between are left out.",
      see: {
        app: "business-lender",
        demo: "small-business-loan",
        label: "the quarterly test",
        path: "loan/covenants",
        step: "quarter",
      },
    },
  ],
  "reusable-kyc": [
    {
      id: "rely-on-another-bank",
      question: "Are we allowed to rely on another bank's checks?",
      answer:
        "US rules allow it when reliance is reasonable and a contract requires a yearly certification (31 CFR 1020.220(a)(6)). In the demo, a scheme's list of trusted banks stands in for that contract.",
      see: {
        app: "card-issuer",
        demo: "reusable-kyc",
        label: "the card issuer's checks",
        path: "apply",
        step: "card-verify",
      },
    },
    {
      id: "still-ours",
      question: "What do we still have to do ourselves?",
      answer:
        "Pennant still asks for the tax number, screens for sanctions, makes its own credit decision and keeps a record of what it relied on.",
      see: {
        app: "card-issuer",
        demo: "reusable-kyc",
        label: "Pennant's identity file",
        path: "apply",
        step: "not-shared",
      },
    },
    {
      id: "statement-withdrawn",
      question: "What happens if the other bank withdraws its statement?",
      answer:
        "Pennant is told, checks its file again and holds the application until it has a valid statement.",
      see: {
        app: "bank",
        demo: "reusable-kyc",
        label: "the statement withdrawn and replaced",
        path: "kyc",
        step: "reissue",
      },
    },
    {
      id: "what-is-in-it",
      question: "What does the bank that did the checks get out of it?",
      answer:
        "The demo does not say. Fees, liability and terms would be in the scheme's rules, and the scheme here is invented.",
    },
  ],
};
