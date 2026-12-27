// AUTHORED-BY Claude Opus 5.6
/**
 * How each mortgage step is done without its page, for `stepRunner` in browser.ts: the step's
 * journey beats, each one unless it has happened (`DONE`). The visitor may have done it outside the
 * tour, or a reload may have cut the runner off. A beat cut off part-way is run again from its start:
 * its writes replace themselves, a message already sent is not sent twice ({@link sentOnce}), and one
 * that a back office took in hand and never answered is given back ({@link giveBackUnanswered}).
 *
 * No entry in `DONE`: the beats that only read, and the two proof beats, which the runner leaves out.
 */

import {
  AccessRequest,
  ClosingDisclosure,
  CredentialPointer,
  InboxMessage,
  LoanEstimate,
  SCHEMA,
  ServiceOrder,
} from "@mortgage/data-model";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { type DemoSteps, leaveDeclined, stillWaiting } from "../steps.js";
import { ACL } from "./acl.js";
import { SKIPPED_IN_CATCH_UP } from "./catch-up.js";
import { DAY, LOAN } from "./facts.js";
import { GRANTS, type GrantCode, grantRecords, membersOf, readAcl } from "./grants.js";
import {
  agents,
  type Beat,
  CREDIT_AUTHORISATION,
  checkBoundPolicy,
  deliverAppraisal,
  deliverCommitment,
  JOURNEY,
  titleCommitmentPath,
} from "./journey.js";
import { findReply, handledUrl, readMessage, releaseClaim } from "./messages.js";
import { DEMO, permissionsFor } from "./tour.js";
import { at, podUrl, readDataset, statusOf, type World, webid } from "./world.js";

const has = async (world: World, owner: PodOwner, path: string): Promise<boolean> =>
  (await statusOf(world.fetchAs(owner), podUrl(world, owner, path))) === 200;

const load = async <T>(
  world: World,
  owner: PodOwner,
  path: string,
  Wrapped: new (iri: string, dataset: never, factory: typeof DataFactory) => T,
): Promise<T | undefined> => {
  if (!(await has(world, owner, path))) return undefined;
  const url = podUrl(world, owner, path);
  return new Wrapped(url, (await readDataset(world.fetchAs(owner), url)) as never, DataFactory);
};

const loanPath = (path: string) => `loans/${LOAN.loanNumber}/${path}`;

const orderDelivered = async (world: World, service: string): Promise<boolean> =>
  (await load(world, "lender", loanPath(`orders/${service}`), ServiceOrder))?.orderStatus ===
  SCHEMA.OrderDelivered;

/** The messages in `owner`'s inbox whose name starts with `slug`. */
const messages = async (world: World, owner: PodOwner, slug: string): Promise<string[]> =>
  (await membersOf(world.fetchAs(owner), podUrl(world, owner, "inbox/"))).filter((url) =>
    new URL(url).pathname.split("/").at(-1)?.startsWith(`${slug}-`),
  );

const stateOf = async (world: World, code: GrantCode) =>
  (await grantRecords(world)).find((record) => record.code === code)?.state;

/** A permission that ran its course is complete. A partial approval, even if
 * since withdrawn, needs all its rules when the visitor explicitly tries again. */
async function approved(world: World, code: "G5" | "G6"): Promise<boolean> {
  const state = await stateOf(world, code);
  if (state !== "active") return state === "expired";
  const alex = world.fetchAs("alex");
  for (const permission of GRANTS[code].permissions) {
    const agent = webid(world, permission.to ?? GRANTS[code].to);
    for (const path of permission.paths) {
      const target = podUrl(world, "alex", path);
      const url = `${target}.acl`;
      if ((await statusOf(alex, url)) !== 200) return false;
      const rules = await readAcl(alex, url);
      if (
        !rules.some(
          (rule) =>
            rule.agent.has(agent) &&
            (path.endsWith("/") ? rule.default === target : rule.accessTo === target) &&
            permission.modes.every((mode) => rule.mode.has(`${ACL}${mode}`)),
        )
      )
        return false;
    }
  }
  return true;
}

const ended = async (world: World, code: GrantCode): Promise<boolean> => {
  const state = await stateOf(world, code);
  return state !== undefined && state !== "active";
};

/** Has a beat happened, to its last write? By the beat's name. */
const DONE: Readonly<Record<string, (world: World) => Promise<boolean>>> = {
  "share-employment": (world) => has(world, "payroll", "issued/employment-income-anchor"),
  "share-assets": (world) => has(world, "bank", "issued/assets"),
  "share-credit-summary": (world) => has(world, "bureau", "issued/credit-summary-anchor"),
  "approve-application-access": (world) => has(world, "alex", CREDIT_AUTHORISATION),
  "submit-application": (world) => has(world, "alex", "mortgage/juniper/application"),
  "pull-credit-and-run-aus": (world) =>
    has(world, "lender", loanPath("records/underwriting-findings")),
  "deliver-loan-estimate": (world) => has(world, "alex", "mortgage/juniper/loan-estimate"),
  "intend-to-proceed": async (world) =>
    (await load(world, "alex", "mortgage/juniper/loan-estimate", LoanEstimate))
      ?.intentToProceedDate !== undefined,
  "order-services": async (world) => (await approved(world, "G5")) && approved(world, "G6"),
  "submit-appraisal": async (world) =>
    (await orderDelivered(world, "appraisal")) && ended(world, "G5"),
  "issue-title-commitment": (world) => orderDelivered(world, "title"),
  "bind-insurance": (world) => has(world, "lender", loanPath("pointers/evidence-of-insurance")),
  "refresh-employment-and-clear": (world) => has(world, "lender", loanPath("decision")),
  "deliver-closing-disclosure": (world) =>
    has(world, "alex", "mortgage/juniper/closing-disclosure"),
  "acknowledge-closing-disclosure": async (world) =>
    (await load(world, "alex", "mortgage/juniper/closing-disclosure", ClosingDisclosure))
      ?.receivedDate !== undefined,
  "sign-at-closing": async (world) =>
    (await has(world, "alex", "mortgage/juniper/initial-escrow-statement")) && ended(world, "G1"),
  "record-with-county": async (world) =>
    (await messages(world, "lender", "recordingconfirmation")).length > 0,
  "deliver-loan": async (world) =>
    (await has(world, "alex", "mortgage/closing/owners-policy")) && ended(world, "G6"),
  // The policy is signed again for the new owner, over the record of the first signing.
  "announce-servicing-transfer": async (world) => {
    const signed = await load(world, "insurer", "issued/evidence-of-insurance", CredentialPointer);
    return signed !== undefined && signed.asOf > at({ ...world, day: DAY.insurance }, "23:59");
  },
  "connect-servicer": (world) => has(world, "alex", "mortgage/servicing/escrow-statement"),
  "revoke-juniper": (world) => ended(world, "G4"),
};

/**
 * How a beat that was cut off is finished, where running it again cannot: its last act takes away the
 * access that its first ones need. `undefined` when it had not got that far.
 */
const FINISH: Readonly<Record<string, (world: World) => Promise<true | undefined>>> = {
  "submit-appraisal": async (world) => {
    if (!(await has(world, "alex", "mortgage/juniper/appraisal"))) {
      if (!(await has(world, "appraisal", "issued/appraisal"))) return undefined;
      await deliverAppraisal(sentOnce(world));
      return true;
    }
    for (const delivery of await messages(world, "lender", "appraisaldelivery"))
      await agents.lenderReceiveAppraisal(world, delivery);
    await agents.walletApplyExpiries(world);
    return true;
  },
  "issue-title-commitment": async (world) => {
    if (!(await has(world, "title", titleCommitmentPath))) return undefined;
    await deliverCommitment(sentOnce(world));
    return true;
  },
  "bind-insurance": async (world) => {
    if (!(await has(world, "insurer", "issued/evidence-of-insurance"))) return undefined;
    await checkBoundPolicy(world);
    return true;
  },
  "deliver-loan": async (world) => {
    if (!(await has(world, "alex", "mortgage/closing/owners-policy"))) return undefined;
    await agents.walletApplyExpiries(world);
    return true;
  },
};

/** The messages a beat has another organisation's back office answer. */
interface Answered {
  readonly by: Exclude<PodOwner, "alex">;
  readonly slug: string;
  answered(world: World, message: string): Promise<boolean>;
}
const reply =
  (to: PodOwner): Answered["answered"] =>
  async (world, message) =>
    (await findReply(world, to, message)) !== undefined;
const asked =
  (code: GrantCode): Answered["answered"] =>
  async (world) =>
    (await messages(world, "alex", `request-${code.toLowerCase()}`)).length > 0;

const ANSWERS: Readonly<Record<string, readonly Answered[]>> = {
  "pull-credit-and-run-aus": [
    { answered: reply("lender"), by: "bureau", slug: "creditreportorder" },
    { answered: reply("lender"), by: "aus", slug: "casefilesubmission" },
  ],
  "order-services": [
    { answered: asked("G5"), by: "appraisal", slug: "serviceorder" },
    { answered: asked("G6"), by: "title", slug: "serviceorder" },
  ],
  "submit-appraisal": [
    {
      answered: (world) => orderDelivered(world, "appraisal"),
      by: "lender",
      slug: "appraisaldelivery",
    },
  ],
  "refresh-employment-and-clear": [
    { answered: reply("lender"), by: "payroll", slug: "refreshrequest" },
  ],
  "record-with-county": [{ answered: reply("title"), by: "county", slug: "recordingsubmission" }],
  "deliver-loan": [{ answered: reply("lender"), by: "aus", slug: "loandelivery" }],
};

/**
 * A back office stops with the page it works in, so a reload can leave a message taken in hand for
 * good. Once it has had time to answer, its claim is given back, and the beat has it answered.
 */
async function giveBackUnanswered(world: World, beat: string): Promise<void> {
  for (const { answered, by, slug } of ANSWERS[beat] ?? []) {
    const claimed: string[] = [];
    for (const message of await messages(world, by, slug))
      if ((await statusOf(world.fetchAs(by), handledUrl(world, by, message))) === 200)
        claimed.push(message);
    for (const message of await stillWaiting(claimed, (each) => answered(world, each)))
      await releaseClaim(world, by, message);
  }
}

/** The one already in the inbox that says what `body` would, if any. */
async function alreadySent(
  world: World,
  to: PodOwner,
  slug: string,
  body: string,
): Promise<string | undefined> {
  const sent = await messages(world, to, slug);
  if (sent.length === 0) return undefined;
  const inbox = podUrl(world, to, "inbox/");
  const draft = `${inbox}${slug}`;
  const response = new Response(body, { headers: { "content-type": "text/turtle" } });
  const dataset = await readDataset(async () => response, draft);
  for (const url of sent) {
    if (to === "alex") {
      const wanted = new AccessRequest(draft, dataset, DataFactory).grantCode;
      const found = new AccessRequest(url, await readDataset(world.fetchAs(to), url), DataFactory)
        .grantCode;
      if (found === wanted) return url;
      continue;
    }
    const wanted = new InboxMessage(draft, dataset, DataFactory);
    const found = await readMessage(world, to, url);
    if (
      found.actorIri === wanted.actorIri &&
      found.messageKind === wanted.messageKind &&
      found.summary === wanted.summary &&
      found.inReplyToIri === wanted.inReplyToIri
    )
      return url;
  }
  return undefined;
}

/** `world`, in which posting to an inbox what is there already gives the one that is there. */
function sentOnce(world: World): World {
  const inboxes = `${world.podOrigin}/pods/`;
  const post =
    (fetcher: typeof fetch): typeof fetch =>
    async (input, init) => {
      const url = String(input);
      const slug = new Headers(init?.headers).get("slug");
      const [to, ...path] = url.startsWith(inboxes) ? url.slice(inboxes.length).split("/") : [];
      if (init?.method !== "POST" || slug === null || path.join("/") !== "inbox/")
        return fetcher(input, init);
      const sent = await alreadySent(world, to as PodOwner, slug, String(init.body));
      if (sent === undefined) return fetcher(input, init);
      return new Response(null, { headers: { location: sent }, status: 201 });
    };
  return { ...world, fetchAs: (owner) => post(world.fetchAs(owner)) };
}

/** Throws when the visitor declined what step `id` would give. */
export function leaveToVisitor(id: string): void {
  leaveDeclined(permissionsFor(id));
}

/** The beats of step `id`, in order. */
export const beatsOf = (id: string): readonly Beat[] => JOURNEY.filter((beat) => beat.step === id);

/** Do `beat` in `world`, unless it has happened. */
export async function playBeat(beat: Beat, world: World): Promise<void> {
  if (await DONE[beat.name]?.(world)) return;
  await giveBackUnanswered(world, beat.name);
  if ((await FINISH[beat.name]?.(world)) === true) return;
  await beat.run(sentOnce(world));
}

/** The same as a table, which the tests play as they do the other demos' (`../steps.ts`). */
export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: async () => undefined,
  steps: Object.fromEntries(
    JOURNEY.filter((beat) => !SKIPPED_IN_CATCH_UP.has(beat.step)).map(({ day, step }) => [
      step,
      {
        day,
        gives: permissionsFor(step),
        run: async (world: World) => {
          for (const beat of beatsOf(step)) await playBeat(beat, { ...world, day: beat.day });
        },
      },
    ]),
  ),
};
