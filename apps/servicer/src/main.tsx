// AUTHORED-BY Claude Opus 5.5
import "@fontsource/public-sans/latin-400.css";
import "@fontsource/public-sans/latin-600.css";
import "@fontsource/public-sans/latin-700.css";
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
import { APP, startPods } from "./pods.ts";

/** What the step card needs to do missed steps for the visitor. */
const STEP_RUNTIME = { actingAs, note, podFetch, ready, setDay };

// A page under moving/ belongs to the moving-house demo (src/sections/moving-house/).
const movingHouse = isMovingHousePage(location.pathname, "servicer", location.search);
const root = document.getElementById("root");
if (root === null) throw new Error("index.html is missing #root");
const view = createRoot(root);

startPods()
  .then((info) =>
    mountDemo({
      app: APP,
      calendar: createDemoCalendar(info.dayOne),
      holder: movingHouse ? MOVING_HOUSE_HOLDER : MORTGAGE_HOLDER,
      lens: movingHouse ? movingHouseLens() : mortgageLens(),
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
      tour: movingHouse
        ? movingHouseTour(STEP_RUNTIME)
        : mortgageTour(stepRunner({ actsAs: "servicer", note, podFetch, ready, setDay })),
    }),
  )
  .catch((error: unknown) => view.render(<StartFailed error={error} org={ORGS[APP]} />));

view.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
