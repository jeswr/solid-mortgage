// AUTHORED-BY Claude Opus 5.6
/**
 * The mortgage over the REAL pod runtime host (`createNodePodHost`), with the back offices of its
 * organisations and Alex's wallet running through the runtime's own agent runner, as they do in a
 * page. `agents` below does what each app's `src/agent.ts` does with a mortgage message.
 */

import { MORT } from "@mortgage/data-model";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { type PodOwner, podOwners } from "@mortgage/demo-kit/registry";
import {
  type AgentContext,
  type AgentRunner,
  runAgentsOnHost,
} from "../../../packages/pod-runtime/dist/agents/index.js";
import { createNodePodHost } from "../../../packages/pod-runtime/dist/node.js";
import {
  agentWorld,
  keyRing,
  memoryKeyStore,
  mortgageSeed,
  PATH_MODE_HEADERS,
} from "../../mortgage/browser.js";
import { agents } from "../../mortgage/journey.js";
import { readMessage } from "../../mortgage/messages.js";
import type { World } from "../../mortgage/world.js";
import { ORGS } from "../../orgs.js";
import type { CutOffHarness, Resume } from "../cut-off.js";

export const ORIGIN = "https://pods.demo.test";
/** A fixed Monday, so the run does not depend on today's date. */
const DAY_ONE = "2026-07-06";

/** What each back office does with a message of a kind it answers. */
const ANSWERS: Readonly<
  Record<string, readonly [owner: PodOwner, answer: (world: World, url: string) => unknown]>
> = {
  [MORT.MessageKind_CreditReportOrder]: ["bureau", agents.bureauFulfilCreditOrder],
  [MORT.MessageKind_CasefileSubmission]: ["aus", agents.ausRunCasefile],
  [MORT.MessageKind_AppraisalDelivery]: ["lender", agents.lenderReceiveAppraisal],
  [MORT.MessageKind_LoanDelivery]: ["aus", agents.ausPurchaseLoan],
  [MORT.MessageKind_RefreshRequest]: ["payroll", agents.payrollRefresh],
  [MORT.MessageKind_RecordingSubmission]: ["county", agents.countyRecord],
};

export interface Harness extends CutOffHarness {
  readonly errors: unknown[];
  readonly runner: AgentRunner;
}

/** New pods, or those of `resume`: what a page finds after a reload. */
export async function createHarness(resume?: Resume): Promise<Harness> {
  const calendar = createDemoCalendar(DAY_ONE);
  const keys = resume?.keys ?? memoryKeyStore();
  const identities: Record<string, PodOwner> = {};
  for (const record of Object.values(ORGS)) identities[record.slug] = record.actsAs;
  const state = { day: 1 };
  const made = createNodePodHost({
    clock: () => calendar.time(state.day, "12:00"),
    identities,
    origin: ORIGIN,
    owners: podOwners(ORGS),
    seed: mortgageSeed({ dayOne: DAY_ONE, keys }),
    ...(resume === undefined ? {} : { storage: resume.storage }),
  });
  const host = resume?.wrap(made) ?? made;
  await host.ready;

  /** What the service worker does with the path-mode identity header. */
  const transport: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const headers = Object.fromEntries(
      [...request.headers].filter(([name]) => !name.startsWith("x-demo-")),
    );
    const read = request.method === "GET" || request.method === "HEAD";
    return host.fetchAs(request.headers.get(PATH_MODE_HEADERS.agent), { viaAgent: true })(
      request.url,
      { headers, method: request.method, ...(read ? {} : { body: await request.text() }) },
    );
  };
  const worldFor = (ctx: AgentContext): World =>
    agentWorld(ctx, { dayOne: DAY_ONE, fetch: transport, keys });

  const backOffice = {
    inbox: async (message: { url: string }, ctx: AgentContext) => {
      const world = worldFor(ctx);
      const { messageKind } = await readMessage(world, ctx.owner, message.url);
      const [owner, answer] = ANSWERS[messageKind] ?? [];
      if (owner === ctx.owner) await answer?.(world, message.url);
    },
  };
  const orders = {
    inbox: async (message: { url: string }, ctx: AgentContext) => {
      const world = worldFor(ctx);
      const { messageKind } = await readMessage(world, ctx.owner, message.url);
      if (messageKind === MORT.MessageKind_ServiceOrder)
        await agents.requestFromOrder(world, ctx.owner as "appraisal" | "title", message.url);
    },
  };
  const errors: unknown[] = [];
  const runner = runAgentsOnHost({
    agents: {
      appraisal: orders,
      aus: backOffice,
      bureau: backOffice,
      county: backOffice,
      "lender-desk": backOffice,
      payroll: backOffice,
      title: orders,
      wallet: {
        inbox: async (_message: unknown, ctx: AgentContext) => {
          await agents.walletApplyExpiries(worldFor(ctx));
        },
      },
    },
    host,
    identities,
    onError: (error) => errors.push(error),
  });

  const keyFor = keyRing(ORIGIN, keys);
  return {
    get day() {
      return state.day;
    },
    set day(value: number) {
      state.day = value;
    },
    errors,
    host,
    runner,
    world: (day = state.day) => ({
      calendar,
      day,
      fetchAs: (owner) => host.fetchAs(owner),
      keyFor,
      note: (note) => {
        void host.note(note);
      },
      podOrigin: ORIGIN,
    }),
  };
}
