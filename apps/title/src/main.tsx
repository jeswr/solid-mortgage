// AUTHORED-BY Claude Opus 5.5
import "@fontsource/libre-caslon-text/400.css";
import "@fontsource/libre-caslon-text/700.css";
import "@fontsource/source-sans-3/400.css";
import "@fontsource/source-sans-3/600.css";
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
