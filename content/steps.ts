// AUTHORED-BY Claude Opus 5.6
/**
 * Doing a demo's steps for the visitor. Someone who opens a link into the middle of a tour, or
 * skips a step, is offered the earlier steps they missed (`TourEngine.earlier` in
 * `@mortgage/tour`). Each demo says how its steps are done in one table, `<demo>/steps.ts`. Its
 * `mount.ts` names them to {@link tourSteps}, which loads the table only when one is asked for;
 * the demo's journey test plays the same table.
 *
 * How to write a table is in `docs/rebuild/design.md` §d.6, "Earlier steps that have not happened".
 */

import type { AppNote, TourStep } from "@mortgage/demo-kit/contracts";
import { wasDeclined } from "@mortgage/demo-kit/declined";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { createBrowserWorld, PATH_MODE_HEADERS } from "./mortgage/browser.js";
import type { World } from "./mortgage/world.js";

/** Records use the world's date. The pod host also has its own clock for the activity log. */
export type StepWorld = World & { setDay?: StepRuntime["setDay"] };

/** When a step skips over a deadline, finish that day's work before resuming the current day. */
export async function atDeadline<T>(
  world: StepWorld,
  until: Date,
  action: (due: World, time: string) => Promise<T>,
): Promise<T> {
  const day = world.calendar.dayOf(until);
  const time = until.toISOString().slice(11, 16);
  if (day === world.day) return action(world, time);
  await world.setDay?.(day);
  try {
    return await action({ ...world, day }, time);
  } finally {
    await world.setDay?.(world.day);
  }
}

/** How one tour step is done without its page. */
export interface DemoStep {
  /** The simulated day it happens on: the tour step's own. */
  readonly day: number;
  /**
   * Do it, with the journey functions the step's page calls. The world acts for any owner. Resolve
   * once what later steps rely on is in place, the back offices' answers included ({@link stillWaiting}).
   */
  run(world: StepWorld): Promise<unknown>;
  /**
   * Has it already happened? Asked first; `run` is not called when it has. Needed wherever a
   * second `run` would throw, write a second time or undo a later step: the visitor may have done
   * the step out of the tour, or reloaded the page while it was being run.
   */
  done?(world: World): Promise<boolean>;
  /**
   * The codes of the permissions it gives. One the visitor declined is theirs to change: the step
   * is then left to them.
   */
  readonly gives?: readonly string[];
  /** An earlier answer was used or ended. Only an explicit replay may give it again. */
  needsAnswer?(world: World): Promise<boolean>;
}

/** A demo's steps. Leave out a step to look at, and one that nothing later relies on. */
export interface DemoSteps {
  readonly demo: string;
  /** Bring the pods to where the story starts. Does nothing when they are there already. */
  prepare(world: World): Promise<unknown>;
  readonly steps: Readonly<Record<string, DemoStep>>;
}

/**
 * The page may still be setting up its records when someone starts catch-up. Let the first
 * call finish before the next checks the pods. Keep no result across a reset or a failed run.
 */
export function queuePreparation(prepare: (world: World) => Promise<boolean>) {
  let previous = Promise.resolve();
  return (world: World) => {
    const result = previous.then(() => prepare(world));
    previous = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };
}

/** What {@link tourSteps} needs of `@mortgage/pod-runtime`: pass its functions as they are. */
export interface StepRuntime {
  /** The pod owner this page's `podFetch` acts as. */
  actingAs(): PodOwner;
  note(note: AppNote): void;
  podFetch: typeof fetch;
  ready(): Promise<{ dayOne: string }>;
  setDay(day: number): Promise<unknown>;
}

/** The `mountDemo({ tour })` options that let the step card do earlier steps for the visitor. */
export interface TourSteps {
  offerEarlier?: true;
  runStep?: (step: TourStep) => (() => Promise<void>) | undefined;
}

/**
 * `ids` are the keys of the table that `load` imports: known at once, so that the table and all it
 * uses stay out of every page's first load. Without a runtime (a tour that is only read, in a test
 * or a tool) nothing can be run.
 */
export function tourSteps(
  ids: readonly string[],
  load: () => Promise<{ STEPS: DemoSteps }>,
  runtime: StepRuntime | undefined,
): TourSteps {
  if (runtime === undefined) return {};
  return {
    offerEarlier: true,
    runStep: ({ id }) =>
      ids.includes(id) ? async () => runInBrowser((await load()).STEPS, id, runtime) : undefined,
  };
}

/** The same press on a page of its own: another owner's request is that owner's, not an agent's. */
const pressed: typeof fetch = (input, init) => {
  const request = new Request(input, init);
  const headers = new Headers(request.headers);
  headers.delete(PATH_MODE_HEADERS.viaAgent);
  return globalThis.fetch(new Request(request, { headers }));
};

async function runInBrowser(table: DemoSteps, id: string, runtime: StepRuntime): Promise<void> {
  const step = table.steps[id];
  if (step === undefined) throw new Error(`${table.demo} has no way to do step ${id}`);
  const { dayOne } = await runtime.ready();
  await runtime.setDay(step.day);
  const { note, podFetch } = runtime;
  const options = {
    actsAs: runtime.actingAs(),
    day: step.day,
    dayOne,
    note,
    podFetch,
    tour: () => ({ demo: table.demo, step: id }),
  };
  // Getting the story ready belongs to no step, so its requests do not carry this one's name.
  const world = createBrowserWorld(options);
  await table.prepare(world.preparing?.(table.demo) ?? world);
  const page = createBrowserWorld({ ...options, fetch: pressed });
  await playStep(table, id, { ...page, setDay: runtime.setDay }, "guide");
}

/** Throws when the visitor said no to one of `codes`: nobody says yes for them. */
export function leaveDeclined(codes: readonly string[] = []): void {
  const declined = codes.filter(wasDeclined);
  if (declined.length > 0) throw new Error(`the visitor declined ${declined.join(", ")}`);
}

/** Do step `id` in `world`, unless it has happened. What a journey test calls for each step. */
export async function playStep(
  table: DemoSteps,
  id: string,
  world: StepWorld,
  by: "visitor" | "guide" = "visitor",
): Promise<void> {
  const step = table.steps[id];
  if (step === undefined) throw new Error(`${table.demo} has no way to do step ${id}`);
  if (await step.done?.(world)) return;
  leaveDeclined(step.gives);
  if (by === "guide" && (await step.needsAnswer?.(world)))
    throw new Error("the visitor needs to approve another request");
  await step.run(world);
}

/**
 * Wait for each of `items` to pass `check`: the back offices answering, one after another. Returns
 * those that have not after `ms`: an agent stops with the page it runs in, so a reload can cut one
 * off for good, and `run` then does that organisation's part itself. What `check` reads shows in
 * the Lens's log and in the demo's totals: let each organisation read its own records.
 */
export async function stillWaiting<T>(
  items: readonly T[],
  check: (item: T) => Promise<boolean>,
  ms = 15_000,
): Promise<T[]> {
  const end = Date.now() + ms;
  const left: T[] = [];
  for (const item of items) {
    while (!(await check(item))) {
      if (Date.now() > end) {
        left.push(item);
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  return left;
}

// --- The runtime's services, for whichever owner a step acts for ---------------------------------
// The page's own `watch` and `oneTimeGrant` act for the page's organisation only.

const service = (world: Pick<World, "podOrigin">, name: string) =>
  new URL(`/pods/.runtime/${name}`, world.podOrigin).href;

async function ask(world: World, owner: PodOwner, name: string, body: object): Promise<void> {
  const url = service(world, name);
  const response = await world.fetchAs(owner)(url, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
    method: "POST",
  });
  if (!response.ok) throw new Error(`POST ${url} answered ${response.status}`);
}

/** `oneTimeGrant` as `owner`, the holder whose record it is. */
export const oneTimeGrantAs =
  (world: World, owner: PodOwner) =>
  (input: { resource: string; agent: string }): Promise<void> =>
    ask(world, owner, "one-time-grants", input);

/** `watch` as the organisation `org`, whose agent is then told of each change. */
export const watchAs =
  (world: World, org: PodOwner) =>
  (topic: string): Promise<void> =>
    ask(world, org, "subscriptions", { app: org, topic });

/** Does `org` watch `topic`? */
export async function isWatching(world: World, org: PodOwner, topic: string): Promise<boolean> {
  const response = await world.fetchAs(org)(service(world, "subscriptions"));
  if (!response.ok) return false;
  const { subscriptions } = (await response.json()) as { subscriptions: { topic: string }[] };
  return subscriptions.some((subscription) => subscription.topic === topic);
}
