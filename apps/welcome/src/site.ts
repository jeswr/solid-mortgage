// AUTHORED-BY Claude Opus 5.5
/**
 * The welcome app's identity: the convener's own branding, not a fictional organisation's
 * (design.md §e). The trust wiring in demo-kit is keyed to an organisation record, so the front
 * door passes a stand-in whose `organisation` reads as a sentence subject in the banner's
 * fictional line ("Every organization in these demos is a fictional organization.") and which
 * shows nobody as signed in.
 */
import type { OrgRecord } from "@mortgage/demo-kit/registry";
import { demoPack } from "@mortgage/demo-kit/trust";
import { metaFor, pageTitle, SITE_NAME } from "./page-meta.ts";

export { pageTitle, SITE_NAME };
export const CONVENER = demoPack.convener;
export const THEME_COLOR = "#13212E";

/**
 * Stand-in record for `<DemoTrust>`. Only `organisation` and `persona` reach the page; the slug
 * is required by the type and never used to build a link or reach a pod.
 */
export const SITE_RECORD: OrgRecord = Object.freeze({
  actsAs: "alex",
  organisation: "Every organization in these demos",
  persona: null,
  role: "Front door of the demo site",
  short: "Solid demos",
  slug: "wallet",
  themeColor: THEME_COLOR,
  title: SITE_NAME,
});

export const DESCRIPTION = `See what changes when the customer holds the data. ${demoPack.demoDescription(
  { appName: SITE_NAME, organization: SITE_NAME, variant: "own" },
)}`;

/** A section of the home page, reachable from any route. */
export const homeSection = (id: string) => `${import.meta.env.BASE_URL}#${id}`;

/** Join-in destinations (design.md §e item 6). */
export const LINKS = Object.freeze({
  meeting: "https://hub.edmcouncil.org/NC__Event?id=a0lVQ0000061alxYAA",
  forum: "https://edmconnect.edmcouncil.org/solidforum/home",
  source: "https://github.com/jeswr/solid-mortgage",
});

export const MEETING_HINT =
  "Check the date and time zone before registering. If the date has passed, ask the forum about the next meeting.";

/**
 * Title, robots, theme colour and description on the live document. Browser only. `path` is the
 * page's route when page-meta.ts describes it, so the live page says what its link preview says.
 */
export function applyMeta(page?: string, path?: string): void {
  document.title = pageTitle(page);
  const description = (path === undefined ? undefined : metaFor(path)?.description) ?? DESCRIPTION;
  for (const [name, content] of [
    ["theme-color", THEME_COLOR],
    ["robots", "noindex, nofollow"],
    ["description", description],
  ] as const) {
    let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (element === null) {
      element = document.createElement("meta");
      element.name = name;
      document.head.append(element);
    }
    element.content = content;
  }
}
