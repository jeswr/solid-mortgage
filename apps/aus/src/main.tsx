// AUTHORED-BY Claude Opus 5.5
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./app.css";
import { stepRunner } from "@mortgage/content/mortgage/browser";
import { MORTGAGE_HOLDER, mortgageLens, mortgageTour } from "@mortgage/content/mortgage/mount";
import { ORGS } from "@mortgage/content/orgs";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { note, onEvent, podFetch, ready, resetDemo, setDay } from "@mortgage/pod-runtime";
import { mountDemo } from "@mortgage/tour/mount";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { APP, startRuntime, tourContext } from "./demo.ts";
import { StartFailed } from "./start-failed.tsx";

const root = document.getElementById("root");
if (root === null) throw new Error("index.html is missing #root");
const reactRoot = createRoot(root);

startRuntime()
  .then((info) => {
    reactRoot.render(
      <StrictMode>
        <App day={info.day} />
      </StrictMode>,
    );
    return mountDemo({
      app: APP,
      calendar: createDemoCalendar(info.dayOne),
      holder: MORTGAGE_HOLDER,
      lens: mortgageLens(),
      registry: ORGS,
      runtime: { onEvent, resetDemo, setTourContext: tourContext },
      tour: mortgageTour(stepRunner({ actsAs: "aus", note, podFetch, ready, setDay })),
    });
  })
  .catch((error: unknown) => {
    console.error("aus: the pod runtime did not start", error);
    reactRoot.render(<StartFailed error={error} />);
  });
