// AUTHORED-BY Claude Opus 5.5
/**
 * Whose pod Cairn shows. One wallet holds every registered holder's pod (docs/rebuild/flows.md
 * §1); the page shows one at a time. On load it is, in order:
 *
 * 1. `?holder=<id>`, when it names a holder who takes part in the page's demo
 *    (src/page-demo.ts): a link, or a reload after switching;
 * 2. the holder whose inbox a `?request=<url>` names (an organisation's consent redirect), if that
 *    holder takes part too;
 * 3. the current demo's holder (its tour's `holder`);
 * 4. Alex.
 *
 * On Maya's pages `?holder=alex` used to show Maya's records as "signed in as Alex".
 *
 * So the mortgage demo, which names no holder anywhere, shows Alex exactly as before.
 */
import { DEFAULT_HOLDER, type HolderId, holderOfPodUrl } from "@mortgage/demo-kit/registry";
import { holdersOnPage } from "./page-demo.ts";

export const HOLDER_PARAM = "holder";

export function initialHolder(href: string, demoHolder: HolderId | undefined): HolderId {
  const params = new URL(href).searchParams;
  const here = holdersOnPage(href);
  const named = here.find((id) => id === params.get(HOLDER_PARAM));
  if (named !== undefined) return named;
  const request = params.get("request");
  const fromRequest = request === null ? undefined : holderOfPodUrl(request);
  if (fromRequest !== undefined && here.includes(fromRequest)) return fromRequest;
  return demoHolder ?? DEFAULT_HOLDER;
}

/**
 * Keep the shown holder in the address bar, so a reload shows the same pod. The demo's own
 * holder needs no parameter, so the mortgage demo's URLs stay as they were.
 */
export function recordHolder(holder: HolderId, demoHolder: HolderId): void {
  try {
    const url = new URL(globalThis.location.href);
    if (holder === demoHolder) url.searchParams.delete(HOLDER_PARAM);
    else url.searchParams.set(HOLDER_PARAM, holder);
    if (url.href !== globalThis.location.href) history.replaceState(history.state, "", url.href);
  } catch {
    // No location (tests): nothing to record.
  }
}
