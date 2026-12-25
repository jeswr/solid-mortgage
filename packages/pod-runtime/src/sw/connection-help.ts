// AUTHORED-BY GPT-6.3 Astra
/** Path-mode guided pages only. Never cache application responses, pod data or user requests. */
import { appSlugOfPath, appUrl } from "@mortgage/demo-kit/urls";

const PAGE = appUrl("welcome", "offline.html");
const CACHE = "solid-demo-connection-help";

async function keepHelp(): Promise<void> {
  const response = await fetch(PAGE, { cache: "reload", credentials: "omit", redirect: "error" });
  if (!response.ok) return;
  const html = await response.text();
  // The development server can rewrite missing files to an app's index.
  if (!html.includes("data-tour-connection-help")) return;
  const cache = await caches.open(CACHE);
  await cache.put(
    PAGE,
    new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    }),
  );
}

async function navigate(request: Request): Promise<Response> {
  try {
    return await fetch(request);
  } catch (error) {
    const help = await caches.match(PAGE, { cacheName: CACHE });
    if (help) return help;
    throw error;
  }
}

export function installConnectionHelp(worker: ServiceWorkerGlobalScope): void {
  worker.addEventListener("install", (event) => {
    // Optional on purpose. Cache refusal or a missing file must not prevent pod startup.
    event.waitUntil(keepHelp().catch(() => undefined));
  });
  worker.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.mode !== "navigate" || request.method !== "GET") return;
    const url = new URL(request.url);
    if (url.origin !== worker.location.origin || !appSlugOfPath(url.pathname)) return;
    const tour = url.searchParams.get("tour");
    if ((!tour || tour === "off") && url.searchParams.get("guided") !== "1") return;
    event.respondWith(navigate(request));
  });
}
