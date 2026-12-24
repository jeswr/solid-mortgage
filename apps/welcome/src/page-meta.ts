// AUTHORED-BY Claude Opus 5.6
/**
 * What a forwarded link says about each page: title, description and picture. The build writes
 * them into a static HTML file per page (`static-pages.ts`), because the services that unfurl a
 * link do not run the page's script. `applyMeta` uses the same titles in the browser.
 *
 * Plain data and no React: the Vite config and tools/site-routes.mjs load this file in Node.
 */
import { DEMOS } from "./demos.ts";

export const SITE_NAME = "Solid demos for EDMA members";

/** docs/deploy.md: the production origin. Pictures in a link preview need an absolute URL. */
export const SITE_ORIGIN = "https://solid-mortgage.vercel.app";

/** Pages say who the demos are for on every route, so the name is spelled out there. */
export const EDMA_IN_FULL = "EDMA, the EDM Association";

export const QUESTIONS_TITLE = "Questions your boss will ask";

export interface PageMeta {
  /** The route inside the app, without slashes at either end; `""` is the home page. */
  path: string;
  title: string;
  description: string;
  /** Path of the picture on this site. */
  image: string;
  imageAlt: string;
}

/** The document title for a page: "Watch · Solid demos for EDMA members". */
export function pageTitle(page?: string): string {
  return page === undefined ? SITE_NAME : `${page} · ${SITE_NAME}`;
}

const poster = (id: string) => `/video/${id}/poster.jpg`;
const HOME_IMAGE = {
  image: poster("mortgage"),
  imageAlt: "Title frame of the mortgage demo's video",
};

/** Every page with a preview of its own. Any other route falls back to the home page's. */
export const PAGE_META: readonly PageMeta[] = [
  {
    ...HOME_IMAGE,
    description: `See what changes when the customer holds the data: ${DEMOS.length} guided demos for banks, insurers, clinics and government, from ${EDMA_IN_FULL}. All data simulated.`,
    path: "",
    title: pageTitle(),
  },
  {
    ...HOME_IMAGE,
    description:
      "Who runs the vault, who is liable, what it costs, which rules apply and how mature it is: short answers, including what these demos do not show. Not legal advice.",
    path: "questions",
    title: pageTitle(QUESTIONS_TITLE),
  },
  ...DEMOS.map((demo) => ({
    description: `${demo.here} Concept demonstration, all data simulated.`,
    image: demo.media.poster,
    imageAlt: `Title frame of the video: ${demo.videoTitle}`,
    path: `watch/${demo.id}`,
    title: pageTitle(`Watch: ${demo.title}`),
  })),
];

export function metaFor(path: string): PageMeta | undefined {
  return PAGE_META.find((page) => page.path === path);
}
