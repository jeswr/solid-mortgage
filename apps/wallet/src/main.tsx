// AUTHORED-BY Claude Opus 5.5
// The signing library vc-kit pins uses the Buffer global; its stand-in must load first.
import "@mortgage/vc-kit/browser/buffer";
import "@fontsource/nunito-sans/400.css";
import "@fontsource/nunito-sans/600.css";
import "@fontsource/nunito-sans/800.css";
import "./app.css";
import { isBusinessKybPage } from "@mortgage/content/business-kyb/pages";
import { isMedicationPage } from "@mortgage/content/medication-handover/pages";
import { mortgageSeed, stepRunner, trackTourContext } from "@mortgage/content/mortgage/browser";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import { isMotorClaimPage } from "@mortgage/content/motor-claim/pages";
import { isMovingHousePage } from "@mortgage/content/moving-house/pages";
import { ORGS } from "@mortgage/content/orgs";
import { isReusableKycPage } from "@mortgage/content/reusable-kyc/pages";
import { isSmallBusinessLoanPage } from "@mortgage/content/small-business-loan/pages";
import { isSmallDollarPage } from "@mortgage/content/small-dollar-lending/pages";
import {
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
import { App } from "./App.tsx";
import { initialHolder } from "./holder.ts";
import { setDayOne, setWalletDay } from "./runtime.tsx";
import { linkTour } from "./tour-link.ts";

/**
 * The demo this page belongs to: a page under lending/, health/, loan/, kyb/ (or prove/kyb),
 * kyc/, moving/ or claim/ belongs to the demo of that name in src/sections/, every other page to
 * the mortgage. Each demo loads only on its own pages, so none adds to the first load of the
 * mortgage's screens (acceptance test 15). The small business loan is checked before business
 * KYB, as its pages module asks.
 */
async function demoOptions() {
  const on = (isPage: typeof isBusinessKybPage) =>
    isPage(location.pathname, "wallet", location.search);
  if (on(isSmallDollarPage)) {
    const l = await import("@mortgage/content/small-dollar-lending/mount");
    return { holder: l.SMALL_DOLLAR_HOLDER, lens: l.smallDollarLens(), tour: l.smallDollarTour() };
  }
  if (on(isMedicationPage)) {
    const m = await import("@mortgage/content/medication-handover/mount");
    return { holder: m.MEDICATION_HOLDER, lens: m.medicationLens(), tour: m.medicationTour() };
  }
  if (on(isSmallBusinessLoanPage)) {
    const b = await import("@mortgage/content/small-business-loan/mount");
    return {
      holder: b.SMALL_BUSINESS_LOAN_HOLDER,
      ledger: { compliance: [...b.LOAN_COMPLIANCE] },
      lens: b.smallBusinessLoanLens(),
      tour: b.smallBusinessLoanTour(),
    };
  }
  if (on(isBusinessKybPage)) {
    const k = await import("@mortgage/content/business-kyb/mount");
    return {
      holder: k.BUSINESS_KYB_HOLDER,
      ledger: { compliance: [...k.KYB_COMPLIANCE] },
      lens: k.businessKybLens(),
      tour: k.businessKybTour(),
    };
  }
  if (on(isReusableKycPage)) {
    const r = await import("@mortgage/content/reusable-kyc/mount");
    return { holder: r.REUSABLE_KYC_HOLDER, lens: r.reusableKycLens(), tour: r.reusableKycTour() };
  }
  if (on(isMovingHousePage)) {
    const h = await import("@mortgage/content/moving-house/mount");
    return { holder: h.MOVING_HOUSE_HOLDER, lens: h.movingHouseLens(), tour: h.movingHouseTour() };
  }
  if (on(isMotorClaimPage)) {
    const c = await import("@mortgage/content/motor-claim/mount");
    return { holder: c.MOTOR_CLAIM_HOLDER, lens: c.motorClaimLens(), tour: c.motorClaimTour() };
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

  const mounted = mountDemo({
    app: "wallet",
    ...demo,
    registry: ORGS,
    runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
  }).then(async ({ tour }) => {
    if (tour === undefined) return;
    linkTour(tour);
    // In the guided tour the wallet acts on the day of the step the visitor is on.
    const follow = async () => {
      const day = tour.mode === "free" ? undefined : tour.current?.clock?.day;
      if (day === undefined) return;
      await started;
      setWalletDay(day, true);
    };
    tour.addEventListener("change", () => void follow().catch(() => undefined));
    await follow();
  });
  // If the guide cannot open, the day is the runtime's own.
  const settled = mounted.catch((error: unknown) => console.error("the guide did not open", error));

  const root = document.getElementById("root");
  if (root === null) throw new Error("index.html is missing #root");
  createRoot(root).render(
    <StrictMode>
      <App started={started} settled={settled} holder={holder} demoHolder={demo.tour.holder} />
    </StrictMode>,
  );
}

start().catch((error: unknown) => console.error("wallet: the page did not open", error));
