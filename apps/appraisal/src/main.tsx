// AUTHORED-BY Claude Opus 5.5
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./app.css";
import { StartFailed } from "@mortgage/demo-kit/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { org } from "./org.ts";
import { startDemo } from "./runtime.ts";

const root = document.getElementById("root");
if (root === null) throw new Error("index.html is missing #root");
const view = createRoot(root);
startDemo().catch((error: unknown) => view.render(<StartFailed error={error} org={org} />));
view.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
