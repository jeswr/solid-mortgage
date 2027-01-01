// AUTHORED-BY Claude Opus 5.5
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "./app.css";
import { stepRunner, trackTourContext } from "@mortgage/content/mortgage/browser";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import {
  isMotorClaimPage,
  MOTOR_CLAIM_HOLDER,
  motorClaimLens,
  motorClaimTour,
} from "@mortgage/content/motor-claim/mount";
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

// A page under moving/ belongs to the moving-house demo (src/sections/moving-house/), one under
// claims/ to the motor claim (src/sections/motor-claim/).
const movingHouse = isMovingHousePage(location.pathname, "insurer", location.search);
const motorClaim = !movingHouse && isMotorClaimPage(location.pathname, "insurer", location.search);
const root = document.getElementById("root");
if (root === null) throw new Error("index.html is missing #root");
const view = createRoot(root);

startPods()
  .then((info) =>
    mountDemo({
      app: APP,
      calendar: createDemoCalendar(info.dayOne),
      holder: movingHouse ? MOVING_HOUSE_HOLDER : motorClaim ? MOTOR_CLAIM_HOLDER : MORTGAGE_HOLDER,
      lens: movingHouse ? movingHouseLens() : motorClaim ? motorClaimLens() : mortgageLens(),
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
      tour: movingHouse
        ? movingHouseTour(STEP_RUNTIME)
        : motorClaim
          ? motorClaimTour(STEP_RUNTIME)
          : mortgageTour(stepRunner({ actsAs: "insurer", note, podFetch, ready, setDay })),
    }),
  )
  .catch((error: unknown) => view.render(<StartFailed error={error} org={ORGS[APP]} />));

view.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
