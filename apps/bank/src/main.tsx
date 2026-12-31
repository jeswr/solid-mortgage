// AUTHORED-BY Claude Opus 5.5
import "@fontsource/source-serif-4/latin-400.css";
import "@fontsource/source-serif-4/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "./app.css";
import { isBusinessKybPage } from "@mortgage/content/business-kyb/pages";
import { stepRunner, trackTourContext } from "@mortgage/content/mortgage/browser";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import { isMovingHousePage } from "@mortgage/content/moving-house/pages";
import { ORGS } from "@mortgage/content/orgs";
import { isReusableKycPage } from "@mortgage/content/reusable-kyc/pages";
import { isSmallBusinessLoanPage } from "@mortgage/content/small-business-loan/pages";
import { isSmallDollarPage } from "@mortgage/content/small-dollar-lending/pages";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { StartFailed } from "@mortgage/demo-kit/react";
import {
  actingAs,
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
import { PodsProvider, startPods } from "./pods.tsx";
import { linkTour } from "./tour-step.ts";

/** What the step card needs to do missed steps for the visitor. */
const STEP_RUNTIME = { actingAs, note, podFetch, ready, setDay };

const APP = "bank";
// A page under moving/ belongs to the moving-house demo (src/sections/moving-house/).
const movingHouse = isMovingHousePage(location.pathname, "bank", location.search);
// A page under lending/ belongs to the small-dollar lending demo (src/sections/small-dollar-lending/).
const lending = isSmallDollarPage(location.pathname, "bank", location.search);
// A page under kyb/ belongs to the business KYB demo (src/sections/business-kyb/).
const kyb = isBusinessKybPage(location.pathname, "bank", location.search);
// A page under business/ belongs to the small business loan (src/sections/small-business-loan/).
const loan = isSmallBusinessLoanPage(location.pathname, "bank", location.search);
// A page under kyc/ belongs to the reusable-KYC demo (src/sections/reusable-kyc/).
const reusableKyc = isReusableKycPage(location.pathname, "bank", location.search);
const root = document.getElementById("root");
if (root === null) throw new Error("index.html is missing #root");
const view = createRoot(root);
view.render(
  <StrictMode>
    <App />
  </StrictMode>,
);

/**
 * The demo this page belongs to. The moving-house, small business loan, business KYB,
 * reusable-KYC and small-dollar lending demos load only on their own pages, so none adds to the
 * first load of the bank's mortgage screens (acceptance test 15). The small business loan is
 * checked before business KYB, as its pages module asks.
 */
async function demoOptions() {
  if (loan) {
    const b = await import("@mortgage/content/small-business-loan/mount");
    return {
      holder: b.SMALL_BUSINESS_LOAN_HOLDER,
      ledger: { compliance: [...b.LOAN_COMPLIANCE] },
      lens: b.smallBusinessLoanLens(),
      tour: b.smallBusinessLoanTour(STEP_RUNTIME),
    };
  }
  if (kyb) {
    const k = await import("@mortgage/content/business-kyb/mount");
    return {
      holder: k.BUSINESS_KYB_HOLDER,
      ledger: { compliance: [...k.KYB_COMPLIANCE] },
      lens: k.businessKybLens(),
      tour: k.businessKybTour(STEP_RUNTIME),
    };
  }
  if (reusableKyc) {
    const r = await import("@mortgage/content/reusable-kyc/mount");
    return {
      holder: r.REUSABLE_KYC_HOLDER,
      lens: r.reusableKycLens(),
      tour: r.reusableKycTour(STEP_RUNTIME),
    };
  }
  if (lending) {
    const l = await import("@mortgage/content/small-dollar-lending/mount");
    return {
      holder: l.SMALL_DOLLAR_HOLDER,
      lens: l.smallDollarLens(),
      tour: l.smallDollarTour(STEP_RUNTIME),
    };
  }
  if (movingHouse) {
    const moving = await import("@mortgage/content/moving-house/mount");
    return {
      holder: moving.MOVING_HOUSE_HOLDER,
      lens: moving.movingHouseLens(),
      tour: moving.movingHouseTour(STEP_RUNTIME),
    };
  }
  return {
    holder: MORTGAGE_HOLDER,
    lens: mortgageLens(),
    tour: mortgageTour(stepRunner({ actsAs: "bank", note, podFetch, ready, setDay })),
  };
}

startPods(APP).then(
  async (info) => {
    view.render(
      <StrictMode>
        <PodsProvider app={APP} info={info}>
          <App />
        </PodsProvider>
      </StrictMode>,
    );
    const { tour } = await mountDemo({
      app: APP,
      calendar: createDemoCalendar(info.dayOne),
      ...(await demoOptions()),
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
    });
    if (tour !== undefined) linkTour(tour);
  },
  (error: unknown) => view.render(<StartFailed error={error} org={ORGS[APP]} />),
);
