// AUTHORED-BY Claude Opus 5.5
/**
 * The welcome page's link to the pods, loaded after the first render (it carries the pod runtime,
 * the seed, the tour and the Lens, which the front door's first load does not): the tour and the
 * Solid Lens mounted like every organisation app, "Try it yourself" restarting the demo from its
 * seed before the tour opens, the journey ledger fed from the pods' request log, and the grants
 * on record in Alex's pod.
 */
import {
  createBrowserWorld,
  crossOwnerFetch,
  mortgageSeed,
  stepRunner,
  trackTourContext,
} from "@mortgage/content/mortgage/browser";
import { GRANTS, type GrantCode, grantRecords } from "@mortgage/content/mortgage/grants";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import { mortgageLedger } from "@mortgage/content/mortgage/outcomes";
import { TOUR } from "@mortgage/content/mortgage/tour";
import { ORGS } from "@mortgage/content/orgs";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import {
  configure,
  note,
  onEvent,
  onReset,
  ready,
  resetDemo,
  setDay,
  setTourContext,
} from "@mortgage/pod-runtime";
import { idbStore } from "@mortgage/tour";
import { mountDemo, resetTourSession, stopOtherDemos } from "@mortgage/tour/mount";
import { demoById } from "./demos.ts";
import { guidedDemo } from "./demos-links.ts";

const APP = "welcome" as const;

let configured = false;

/** Configure the pod runtime as the welcome page and wait for the pods. Resolves with day 1. */
async function startPods(): Promise<string> {
  if (!configured) {
    configure({ app: APP, registry: ORGS, seed: mortgageSeed() });
    configured = true;
  }
  // ready() shares an in-flight start and allows another attempt after a failure.
  return (await ready()).dayOne;
}

/** The demo calendar from day 1, as the Lens and the ledger show dates. */
async function calendar() {
  return createDemoCalendar(await startPods());
}

let mounting: ReturnType<typeof mount> | undefined;

/** A quick press of Start and the page's initial render must wait on the same progress store. */
export function mountGuidedTour() {
  mounting ??= mount().catch((error: unknown) => {
    // A temporary worker or seed failure can be retried by pressing Start.
    mounting = undefined;
    throw error;
  });
  return mounting;
}

/** Mount the tour's step card and the Solid Lens on this page. */
async function mount() {
  const guided = guidedDemo(window.location.search) !== undefined;
  const store = idbStore();
  const { lens, tour } = await mountDemo({
    app: APP,
    store,
    // Until someone is on the tour the page is about choosing a demo, and nothing has happened yet.
    folded: !guided,
    calendar: await calendar(),
    holder: MORTGAGE_HOLDER,
    lens: mortgageLens(),
    registry: ORGS,
    runtime: { onEvent, resetDemo: restartPods, setTourContext: trackTourContext(setTourContext) },
    tour: mortgageTour(
      // This page is nobody's: its own requests carry no name, so Alex's say whose they are.
      stepRunner({ actsAs: "alex", note, podFetch: crossOwnerFetch("alex"), ready, setDay }),
    ),
  });
  if (tour === undefined) return;
  if (guided) {
    // Finish puts the tour in free mode. Retire the deep link that would undo that
    // on reload, keeping the current ledger view and the reader's place in it.
    tour.addEventListener("finish", () => {
      const url = new URL(window.location.href);
      url.searchParams.set("tour", "off");
      for (const name of ["step", "act", "present", "route", "guided"])
        url.searchParams.delete(name);
      window.history.replaceState(window.history.state, "", url.href);
    });
    if (tour.mode === "free") await tour.setMode("guided");
    // The first step opens from Welcome, outside the tour's Next/Back navigation.
    // Leave the reader where they are if they used an anchor or already moved on.
    if (
      tour.current === tour.steps[0] &&
      !location.hash &&
      document.activeElement === document.body
    ) {
      lens.focusStep();
    }
  } else if (tour.current?.id === tour.steps[0]?.id && !tour.isDone(tour.steps[0]?.id ?? "")) {
    // Nobody has asked for the tour yet, and this page has its Start button only once they do:
    // the Lens describes the data vault instead of a step whose button is not on the page.
    lens.setMode("free");
    lens.setStep(null);
  } else if (tour.mode !== "free" && lens.getAttribute("layout") === "dock") {
    // Back here part-way through the tour: its step is what they want to see.
    lens.collapsed = false;
  }
  return { store, tour };
}

/** Start must keep the selected route and never hand off an in-memory-only tour. */
export async function openWallet(href: string, target: Window): Promise<void> {
  const mounted = await mountGuidedTour();
  if (target.closed) return;
  if (!mounted || mounted.store.persistenceFailed) throw new Error("Could not save tour progress");
  if (mounted.tour.current?.id === "welcome") {
    // Opening an Apps tile in another tab can have saved free mode in the shared store.
    await mounted.tour.setMode(mounted.tour.mode === "present" ? "present" : "guided");
    if (mounted.store.persistenceFailed) throw new Error("Could not save tour progress");
    if (!target.closed) target.location.assign(href);
    return;
  }
  // Restart clears the saved route along with the old loan.
  const wallet = new URL(href);
  if (new URLSearchParams(window.location.search).get("route") === "short")
    wallet.searchParams.set("route", "short");
  await startFresh(wallet.href, target);
}

// On an immediate restart, finish any ledger reads against the old pods. Otherwise an old
// request can ask the new seed for a record that no longer exists.
let pendingGrants: Promise<GrantOnRecord[]> | undefined;

async function restartPods(): Promise<void> {
  await pendingGrants?.catch(() => undefined);
  await resetDemo();
}

/** A failed read must never look like permission to replace an existing loan. */
async function readProgress(demo: string) {
  const store = idbStore();
  const saved = await store.load(demo);
  if (store.persistenceFailed) throw new Error("Could not read tour progress");
  return { store, saved };
}

/** A step link within the same example must keep the visitor's answers, including a refusal. */
export async function openStep(href: string, target: Window = window): Promise<void> {
  const demo = guidedDemo(new URL(href).search);
  if (demo) {
    const { saved } = await readProgress(demo);
    // An unguided visit can include decisions without a single completed tour step.
    // The exception is the mortgage's empty first step, mounted on Welcome itself.
    const first = demoById(demo)?.tour;
    const frontDoor = first?.app === APP && saved?.stepId === first.step && !saved.done.length;
    if (saved && !frontDoor) {
      target.location.assign(href);
      return;
    }
  }
  await startFresh(href, target);
}

/** Restart the demo from its seed (fresh data), then open the tour at `href`. */
export async function startFresh(href: string, target: Window = window): Promise<void> {
  await startPods();
  const demo = guidedDemo(new URL(href).search) ?? "mortgage";
  const { store } = await readProgress(demo);
  if (target.closed) return;
  stopOtherDemos(demo);
  await restartPods();
  // Each tour keeps its own record of finished steps; left behind when the data goes back to its
  // seed, every step would open as already done.
  await store.clear();
  if (store.persistenceFailed) throw new Error("Could not clear tour progress");
  resetTourSession();
  target.location.assign(href);
}

/**
 * Render the journey ledger (`<journey-ledger>` from `@mortgage/lens`) into `mount`, fed with
 * every entry of the pods' request log, now and as it grows; a restart of the demo empties it.
 * `onChange` hears whether the log has any entry. Returns the unsubscribe.
 */
export async function mountJourneyLedger(
  mount: HTMLElement,
  onChange: (hasEntries: boolean) => void,
  refreshPermissions: () => void,
): Promise<() => void> {
  defineJourneyLedger();
  const ledger = document.createElement("journey-ledger") as JourneyLedger;
  const config = {
    ...mortgageLens(),
    app: APP,
    calendar: await calendar(),
    holder: MORTGAGE_HOLDER,
    registry: ORGS,
  };
  const options = {
    ...mortgageLedger(),
    headingLevel: 2 as const,
    steps: TOUR.map((step) => ({
      chapter: step.chapter,
      id: step.id,
      title: step.title,
      ...(step.clock ? { day: step.clock.day } : {}),
    })),
  };
  ledger.configure(config, options);
  mount.append(ledger);
  let entries = 0;
  const stopEvents = onEvent(
    (entry) => {
      ledger.push(entry, { replayed: true });
      if (entries++ === 0) onChange(true);
    },
    { replay: true },
  );
  // A second tab may still be finishing the tour. Only new consent writes change the
  // table. The replay above and our own GETs must not start a new round of reads.
  const stopPermissions = onEvent((entry) => {
    if (
      entry.source !== "pod" ||
      entry.pod !== "alex" ||
      entry.kind !== "write" ||
      !entry.path.startsWith("/consents/")
    )
      return;
    if (pendingGrants) void pendingGrants.then(refreshPermissions, refreshPermissions);
    else refreshPermissions();
  });
  const stopReset = onReset(() => {
    entries = 0;
    ledger.configure(config, options);
    onChange(false);
  });
  return () => {
    stopEvents();
    stopPermissions();
    stopReset();
    ledger.remove();
  };
}

/** One grant as Alex's pod records it: its agreement in `policies/`, its state in `consents/`. */
export interface GrantOnRecord {
  readonly code: string;
  readonly name: string;
  /** The organisation the grant was given to, by name. */
  readonly to: string;
  readonly state: "active" | "expired" | "revoked";
  /** When the latest consent record was written, as the demo calendar labels its day. */
  readonly when: string;
}

/**
 * The grants on record in Alex's pod, read as Alex (tour step 24 expects these reads of
 * `/policies/` and `/consents/`): every access agreement and the state its latest consent record
 * gives it. Only Alex may read these containers; the request is marked as Alex's back office, like
 * the wallet's own bookkeeping.
 */
export function readGrantsOnRecord(): Promise<GrantOnRecord[]> {
  pendingGrants ??= loadGrants().finally(() => {
    pendingGrants = undefined;
  });
  return pendingGrants;
}

async function loadGrants(): Promise<GrantOnRecord[]> {
  const dayOne = await startPods();
  const world = createBrowserWorld({ actsAs: "alex", dayOne, podFetch: crossOwnerFetch("alex") });
  const days = createDemoCalendar(dayOne);
  return (await grantRecords(world)).map((record) => {
    const spec = Object.hasOwn(GRANTS, record.code) ? GRANTS[record.code as GrantCode] : undefined;
    return {
      code: record.code,
      name: spec?.name ?? record.code,
      state: record.state,
      to:
        (ORGS as Readonly<Record<string, { organisation: string } | undefined>>)[spec?.to ?? ""]
          ?.organisation ?? "",
      when: days.date(days.dayOf(record.since)),
    };
  });
}
