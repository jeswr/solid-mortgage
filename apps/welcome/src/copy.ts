// AUTHORED-BY Claude Opus 5.5
/**
 * Fixed copy from design.md §e and §d.3. Tests assert these strings, so they live in one place.
 */
import { demoPack } from "@mortgage/demo-kit/trust";

export const HEADLINE = "See what changes when the customer holds the data.";

/** The opening: who it is for and what a demo is. The rest is under "New to Solid?". */
export const OPENING =
  "Eight guided demos, five to sixteen minutes each. The customer keeps the records in a data vault, organisations ask for what they need, and you see every read and every refusal.";

/** design.md §e item 1, with the data-vault wording agreed on 9 Dec 2026 (docs/glossary.md). */
export const EXPLAINER =
  "Solid is an open standard, now being standardised at the W3C, for keeping data in a pod: a web-addressable store that belongs to the person or business the data is about. In these demos a Solid pod acts as a data vault, and we call it that. Applications read at the source instead of collecting uploads. They ask for access to named resources, and the owner grants it for a stated purpose and period, and can withdraw it. What the law requires a lender to keep, it keeps. For a data manager that turns the usual model around: one authoritative copy at the source, access policy attached to the data instead of rebuilt in every system, shared vocabularies such as FIBO so a field means the same to every reader, and a record of who read what. These demos show that model inside processes you already run.";

/** The primer for visitors new to Solid: four ideas the demos rely on, one sentence each. */
export const PRIMER = [
  {
    term: "Data vault",
    body: "A store on the web that belongs to the person or business the data is about. Solid's own documents call it a pod.",
  },
  {
    term: "Grant",
    body: "Permission to read named records, for a purpose and a period. The owner gives it, and can withdraw it.",
  },
  {
    term: "Credential",
    body: "A fact, such as income, signed by the organisation that knows it, so any reader can check it.",
  },
  {
    term: "Audit trail",
    body: "The Solid Lens, a panel beside every demo, lists each read, write and refusal as it happens.",
  },
] as const;

/** The adoption narrative: build the infrastructure for one journey, reuse it for the rest. */
export const ADOPTION_LEAD =
  "A mortgage needs every piece: data vaults, grants, credentials and an audit trail. Once customers hold data vaults and lenders, insurers and agencies read from them, the next process reuses the same pieces. The vault that closed a loan could then handle the move, the car claim and the next account opening, with no new point-to-point integration. The demos show one process each, and nothing passes from one demo to another.";

/** Where the demos are listed: they name the same people, and are still separate. */
export const SEPARATE_DEMOS =
  "Each demo stands alone and starts from its own fresh copy of the records.";

/** design.md §d.3: the honesty statement, in these words. */
export const HONESTY_STATEMENT =
  "Sign-in is simulated; access control is real (the Solid server checks each request against the access rules for that organisation); everything runs in your browser and the demos send nothing to a server; only the feedback page does, if you use it.";

export const FOOTER_LINE = demoPack.footerLegalLine({ organization: "", variant: "own" });

/** design.md §e item 5: four lines, real on one side, simulated on the other. */
export const REAL = [
  {
    title: "Real Solid server",
    body: "An open-source Solid server, compiled to WebAssembly, answers every request in your browser.",
  },
  {
    title: "Real access control",
    body: "Each request is checked against the access rules for the organisation making it. A refused read really is refused by the server.",
  },
  {
    title: "Real signatures and proofs",
    body: "Credentials are W3C Verifiable Credentials, signed and verified in your browser; threshold proofs are checked, not mocked.",
  },
] as const;

export const SIMULATED = [
  {
    title: "Simulated sign-in",
    body: "There is no identity provider. Each app says who it acts as, and the banner marks it as simulated.",
  },
  {
    title: "Simulated organisations and people",
    body: "Every organisation and person is fictional, and so are their data.",
  },
  {
    title: "Nothing leaves your browser",
    body: "The site is static files. Data vaults, keys and records stay in this browser until you clear them. The feedback page is separate: it sends what you write there, and only when you use it.",
  },
] as const;
