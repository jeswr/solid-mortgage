// AUTHORED-BY Claude Opus 5.5
/**
 * Fixed copy from design.md §e and §d.3. Tests assert these strings, so they live in one place.
 */
import { demoPack } from "@mortgage/demo-kit/trust";

export const HEADLINE = "See what changes when the customer holds the data.";

/** The opening: who it is for and what a demo is. The rest is under "New to Solid?". */
export const OPENING =
  "Eight guided demos, five to sixteen minutes each. The customer keeps the records in a data vault, organizations ask for what they need, and you see every read and every refusal.";

/** design.md §e item 1, with the data-vault wording agreed on 9 Dec 2026 (docs/glossary.md). */
export const EXPLAINER =
  "The Solid Protocol is a published draft. The World Wide Web Consortium (W3C) is building on that work. In these demos a customer uses a Solid pod as a data vault. An organization can ask to read or write a particular record. The vault checks each request and logs the result. Several readers can use the same signed record. Each still has to match the fields to its own systems, decide which sources to trust and keep the copies it needs.";

/** The primer for visitors new to Solid: four ideas the demos rely on, one sentence each. */
export const PRIMER = [
  {
    term: "Data vault",
    body: "A store on the web that belongs to the person or business the data is about. Solid's own documents call it a pod.",
  },
  {
    term: "Grant",
    body: "Permission to read or write specific records for a stated purpose and period. The owner can withdraw it.",
  },
  {
    term: "Credential",
    body: "A signed statement, such as an employer’s report of income. A reader can check the signature. The employer could still make a mistake.",
  },
  {
    term: "Audit trail",
    body: "The Solid Lens shows who read or wrote a record and which requests the vault refused.",
  },
] as const;

/** The adoption narrative: build the infrastructure for one journey, reuse it for the rest. */
export const ADOPTION_LEAD =
  "The mortgage demo uses data vaults, grants, credentials and an audit trail. The same tools could help a customer report a move, file a car claim or open an account. Each organization would still need to connect its systems. The demos show one process each, and nothing passes from one demo to another.";

/** Where the demos are listed: they name the same people, and are still separate. */
export const SEPARATE_DEMOS =
  "Each demo stands alone and starts from its own fresh copy of the records.";

/** design.md §d.3: the honesty statement, in these words. */
export const HONESTY_STATEMENT =
  "Sign-in is simulated; access control is real (the Solid server checks each request against the access rules for that organization); everything runs in your browser and the demos send nothing to a server; only the feedback page does, if you use it.";

export const FOOTER_LINE = demoPack.footerLegalLine({ organization: "", variant: "own" });

/** design.md §e item 5: four lines, real on one side, simulated on the other. */
export const REAL = [
  {
    title: "Real Solid server",
    body: "An open-source Solid server, compiled to WebAssembly, answers every request in your browser.",
  },
  {
    title: "Real access control",
    body: "Each request is checked against the access rules for the organization making it. A refused read really is refused by the server.",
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
    title: "Simulated organizations and people",
    body: "Every organization and person is fictional, and so are their data.",
  },
  {
    title: "Nothing leaves your browser",
    body: "The site is static files. Data vaults, keys and records stay in this browser until you clear them. The feedback page is separate: it sends what you write there, and only when you use it.",
  },
] as const;
