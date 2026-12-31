// AUTHORED-BY Claude Opus 5.5
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/800.css";
import "./app.css";
import { stepRunner, trackTourContext } from "@mortgage/content/mortgage/browser";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import { ORGS } from "@mortgage/content/orgs";
import { StartFailed } from "@mortgage/demo-kit/react";
import {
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
import { APP, start } from "./runtime.ts";

const root = document.getElementById("root");
if (root === null) throw new Error("index.html is missing #root");
const view = createRoot(root);
view.render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// The pods start once per page; the screens wait for them through podFetch. The Lens and the
// tour mount once the demo calendar is known.
start().then(
  (calendar) =>
    mountDemo({
      app: APP,
      calendar: { dayOf: (date) => calendar.dayOf(date), label: (day) => calendar.label(day) },
      holder: MORTGAGE_HOLDER,
      lens: mortgageLens(),
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: trackTourContext(setTourContext) },
      tour: mortgageTour(stepRunner({ actsAs: "lender", note, podFetch, ready, setDay })),
    }),
  (error: unknown) => view.render(<StartFailed error={error} org={ORGS[APP]} />),
);
