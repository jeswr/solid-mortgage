// AUTHORED-BY Claude Opus 5.5
// The signing library vc-kit pins uses the Buffer global; its stand-in must load first.
import "@mortgage/vc-kit/browser/buffer";
import "@fontsource/nunito-sans/400.css";
import "@fontsource/nunito-sans/600.css";
import "@fontsource/nunito-sans/800.css";
import "./app.css";
import { mortgageSeed, stepRunner, trackTourContext } from "@mortgage/content/mortgage/browser";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import { ORGS } from "@mortgage/content/orgs";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import {
  actingAs,
  configure,
  note,
  onEvent,
  podFetch,
  ready,
  resetDemo,
  setDay,
  setTourContext,
} from "@mortgage/pod-runtime";
import { mountDemo } from "@mortgage/tour/mount";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App, StartFailed } from "./App.tsx";
import { initialHolder } from "./holder.ts";
import { DEMO_HOLDERS, demoOfPage } from "./page-demo.ts";
import { setDayOne, setWalletDay, worldOn } from "./runtime.tsx";
import { linkTour } from "./tour-link.ts";

/** What the step card needs to do missed steps for the visitor. */
const STEP_RUNTIME = { actingAs, note, podFetch, ready, setDay };

/**
 * The guide, Lens and holder of the demo this page belongs to (src/page-demo.ts). Each demo loads
 * only on its own pages, so none adds to the first load of the mortgage's screens (acceptance
 * test 15).
 */
async function demoOptions() {
  const demo = demoOfPage(window.location.href);
  if (demo === "small-dollar-lending") {
    const l = await import("@mortgage/content/small-dollar-lending/mount");
    return {
      holder: l.SMALL_DOLLAR_HOLDER,
      lens: l.smallDollarLens(),
      tour: l.smallDollarTour(STEP_RUNTIME),
    };
  }
  if (demo === "medication-handover") {
    const m = await import("@mortgage/content/medication-handover/mount");
    return {
      holder: m.MEDICATION_HOLDER,
      lens: m.medicationLens(),
      tour: m.medicationTour(STEP_RUNTIME),
    };
  }
  if (demo === "small-business-loan") {
    const b = await import("@mortgage/content/small-business-loan/mount");
    return {
      holder: b.SMALL_BUSINESS_LOAN_HOLDER,
      ledger: { compliance: [...b.LOAN_COMPLIANCE] },
      lens: b.smallBusinessLoanLens(),
      tour: b.smallBusinessLoanTour(STEP_RUNTIME),
    };
  }
  if (demo === "business-kyb") {
    const k = await import("@mortgage/content/business-kyb/mount");
    return {
      holder: k.BUSINESS_KYB_HOLDER,
      ledger: { compliance: [...k.KYB_COMPLIANCE] },
      lens: k.businessKybLens(),
      tour: k.businessKybTour(STEP_RUNTIME),
    };
  }
  if (demo === "reusable-kyc") {
    const r = await import("@mortgage/content/reusable-kyc/mount");
    return {
      holder: r.REUSABLE_KYC_HOLDER,
      lens: r.reusableKycLens(),
      tour: r.reusableKycTour(STEP_RUNTIME),
    };
  }
  if (demo === "moving-house") {
    const h = await import("@mortgage/content/moving-house/mount");
    return {
      holder: h.MOVING_HOUSE_HOLDER,
      lens: h.movingHouseLens(),
      tour: h.movingHouseTour(STEP_RUNTIME),
    };
  }
  if (demo === "motor-claim") {
    const c = await import("@mortgage/content/motor-claim/mount");
    return {
      holder: c.MOTOR_CLAIM_HOLDER,
      lens: c.motorClaimLens(),
      tour: c.motorClaimTour(STEP_RUNTIME),
    };
  }
  return {
    holder: MORTGAGE_HOLDER,
    lens: mortgageLens(),
    tour: mortgageTour(stepRunner({ actsAs: "alex", note, podFetch, ready, setDay })),
  };
}

/**
 * Mount the page's demo and the wallet. A function, not a top-level await: the demo's chunk
 * imports the entry chunk, which would then wait for itself.
 */
async function start(): Promise<void> {
  const demo = await demoOptions();
  // The holder the wallet shows first (src/holder.ts).
  const holder = initialHolder(window.location.href, demo.tour.holder);

  configure({ app: "wallet", holder, registry: ORGS, seed: mortgageSeed() });

  const started = ready().then((info) => {
    setDayOne(info.dayOne);
    setWalletDay(info.day, false);
    return info;
  });

  // Resolve the optional correction from Alex's saved record before offering a tour action.
  if (
    demo.tour.demo === "moving-house" &&
    new URLSearchParams(location.search).get("step") === "correction"
  ) {
    const [{ day }, { openAddress }, { movingHouseTour }] = await Promise.all([
      started,
      import("@mortgage/content/moving-house/journey"),
      import("@mortgage/content/moving-house/mount"),
    ]);
    if ((await openAddress(worldOn(day))).record.correctOnMovingDay)
      demo.tour = movingHouseTour(STEP_RUNTIME, true);
  }

  const mounted = started.then(async (info) => {
    const { tour, endOnDecision } = await mountDemo({
      app: "wallet",
      calendar: createDemoCalendar(info.dayOne),
      ...demo,
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
    });
    if (tour === undefined) return;
    linkTour(tour, endOnDecision);
    // In the guided tour the wallet acts on the day of the step the visitor is on.
    const follow = () => {
      const day = tour.mode === "free" ? undefined : tour.current?.clock?.day;
      if (day === undefined) return;
      setWalletDay(day, true);
    };
    tour.addEventListener("change", follow);
    follow();
  });
  // If the guide cannot open, the day is the runtime's own.
  const settled = mounted.catch((error: unknown) => console.error("the guide did not open", error));

  const root = document.getElementById("root");
  if (root === null) throw new Error("index.html is missing #root");
  const view = createRoot(root);
  view.render(
    <StrictMode>
      <App started={started} settled={settled} holder={holder} demoHolder={demo.tour.holder} />
    </StrictMode>,
  );
  // A failed start cannot finish any of the screen's pending reads.
  void started.catch(() => view.render(<StartFailed holder={holder} />));
}

start().catch((error: unknown) => {
  console.error("wallet: the page did not open", error);
  const root = document.getElementById("root");
  if (root === null) return;
  const [holder] = DEMO_HOLDERS[demoOfPage(window.location.href)];
  createRoot(root).render(<StartFailed holder={holder} />);
});
