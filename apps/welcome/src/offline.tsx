// AUTHORED-BY GPT-6.3 Astra
/** Build a standalone navigation fallback. It can't depend on JS, fonts or styles downloading. */
import { DemoTrust, TrustBanner } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { renderToStaticMarkup } from "react-dom/server";
import { SITE_RECORD, THEME_COLOR } from "./site.ts";

export function offlinePage(): string {
  const banner = renderToStaticMarkup(
    <DemoTrust org={SITE_RECORD}>
      <TrustBanner />
    </DemoTrust>,
  );
  // The empty href retries the requested page with the same query, without interpolating user input.
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="${THEME_COLOR}">
<title>Reconnect to continue · Solid demos</title>
<link rel="icon" href="${appUrl("welcome", "favicon.svg")}">
<style>
  @media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }
  body { margin: 0; font: 1.125rem/1.5 system-ui,sans-serif; color: ${THEME_COLOR}; background: #fff }
  main { max-width: 34rem; margin: 8vh auto; padding: 0 1.25rem }
  h1 { font-size: clamp(1.65rem,5vw,2.5rem); line-height: 1.15 }
  main a { display: inline-block; color: white; background: #15466e; padding: .7rem 1.1rem; border-radius: .25rem; font-weight: 650 }
  a:focus-visible { outline: .2rem solid #ae4900; outline-offset: .2rem }
</style>
</head>
<body data-tour-connection-help>
${banner}
<main>
<h1>Reconnect to continue</h1>
<p>The next page couldn’t load. Your demo records are in this browser. Keep this tab open and reconnect to the network.</p>
<p><a href="">Try again</a></p>
<p>When the page opens, check the step before repeating an action. Restarting the demo clears the records.</p>
</main>
</body>
</html>\n`;
}
