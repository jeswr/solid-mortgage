// AUTHORED-BY Claude Opus 5.5
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "./app.css";
import { stepRunner, trackTourContext } from "@mortgage/content/mortgage/browser";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import {
  isMovingHousePage,
  MOVING_HOUSE_HOLDER,
  movingHouseLens,
  movingHouseTour,
} from "@mortgage/content/moving-house/mount";
import { ORGS } from "@mortgage/content/orgs";
import {
  isSmallDollarPage,
  SMALL_DOLLAR_HOLDER,
  smallDollarLens,
  smallDollarTour,
} from "@mortgage/content/small-dollar-lending/mount";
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

/** What the step card needs to do missed steps for the visitor. */
const STEP_RUNTIME = { actingAs, note, podFetch, ready, setDay };

const APP = "payroll";
// A page under moving/ belongs to the moving-house demo (src/sections/moving-house/).
const movingHouse = isMovingHousePage(location.pathname, "payroll", location.search);
// A page under lending/ belongs to the small-dollar lending demo (src/sections/small-dollar-lending/).
const lending = isSmallDollarPage(location.pathname, "payroll", location.search);
const root = document.getElementById("root");
if (root === null) throw new Error("index.html is missing #root");
const view = createRoot(root);
view.render(
  <StrictMode>
    <App />
  </StrictMode>,
);

startPods(APP).then(
  (info) => {
    view.render(
      <StrictMode>
        <PodsProvider app={APP} info={info}>
          <App />
        </PodsProvider>
      </StrictMode>,
    );
    void mountDemo({
      app: APP,
      calendar: createDemoCalendar(info.dayOne),
      holder: lending ? SMALL_DOLLAR_HOLDER : movingHouse ? MOVING_HOUSE_HOLDER : MORTGAGE_HOLDER,
      lens: lending ? smallDollarLens() : movingHouse ? movingHouseLens() : mortgageLens(),
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
      tour: lending
        ? smallDollarTour(STEP_RUNTIME)
        : movingHouse
          ? movingHouseTour(STEP_RUNTIME)
          : mortgageTour(stepRunner({ actsAs: "payroll", note, podFetch, ready, setDay })),
    });
  },
  (error: unknown) => view.render(<StartFailed error={error} org={ORGS[APP]} />),
);
