// AUTHORED-BY Claude Opus 5.6
/**
 * The demo a wallet page belongs to: a page under lending/, health/, loan/, kyb/ (or prove/kyb),
 * kyc/, moving/ or claim/ belongs to the demo of that name in src/sections/, every other page to
 * the mortgage. The guide, the Lens and the holder are set up once, when a page loads (main.tsx),
 * so a link to a page of another demo is a full page load: moving there within the page left the
 * first demo's guide and Lens beside the second demo's screens.
 */
import { isBusinessKybPage } from "@mortgage/content/business-kyb/pages";
import { isMedicationPage } from "@mortgage/content/medication-handover/pages";
import { isMotorClaimPage } from "@mortgage/content/motor-claim/pages";
import { isMovingHousePage } from "@mortgage/content/moving-house/pages";
import { isReusableKycPage } from "@mortgage/content/reusable-kyc/pages";
import { isSmallBusinessLoanPage } from "@mortgage/content/small-business-loan/pages";
import { isSmallDollarPage } from "@mortgage/content/small-dollar-lending/pages";
import { HOLDER_IDS, type HolderId } from "@mortgage/demo-kit/registry";
import type { BaseLocationHook } from "wouter";
import { useBrowserLocation } from "wouter/use-browser-location";

/** Who takes part in each demo, its main holder first: Alex is Rosa's carer in the handover. */
export const DEMO_HOLDERS = {
  "business-kyb": ["northwind"],
  "medication-handover": ["rosa", "alex"],
  mortgage: ["alex"],
  "motor-claim": ["alex"],
  "moving-house": ["alex"],
  "reusable-kyc": ["alex"],
  "small-business-loan": ["northwind"],
  "small-dollar-lending": ["maya"],
} as const satisfies Record<string, readonly [HolderId, ...HolderId[]]>;

export type WalletDemo = keyof typeof DEMO_HOLDERS;

/** The small business loan is asked before business KYB, as its pages module asks. */
const PAGES: readonly (readonly [WalletDemo, typeof isBusinessKybPage])[] = [
  ["small-dollar-lending", isSmallDollarPage],
  ["medication-handover", isMedicationPage],
  ["small-business-loan", isSmallBusinessLoanPage],
  ["business-kyb", isBusinessKybPage],
  ["reusable-kyc", isReusableKycPage],
  ["moving-house", isMovingHousePage],
  ["motor-claim", isMotorClaimPage],
];

export function demoOfPage(href: string): WalletDemo {
  const { pathname, search } = new URL(href);
  return PAGES.find(([, isPage]) => isPage(pathname, "wallet", search))?.[0] ?? "mortgage";
}

/**
 * The holders whose vault a page can show: those who take part in its demo. The wallet's own
 * front pages, outside any tour, are for looking round every vault this wallet holds.
 */
export function holdersOnPage(href: string): readonly HolderId[] {
  const demo = demoOfPage(href);
  const touring = (new URL(href).searchParams.get("tour") ?? "off") !== "off";
  return demo === "mortgage" && !touring ? HOLDER_IDS : DEMO_HOLDERS[demo];
}

/** The page as it was loaded: its guide and Lens stay this demo's until the next page load. */
const loadedFor = demoOfPage(window.location.href);

/** Does following a link to `to` leave the demo this page was loaded for? */
export function leavesDemo(to: string, from: WalletDemo = loadedFor): boolean {
  return demoOfPage(new URL(to, window.location.href).href) !== from;
}

/** The browser location, with a full page load when a link leads to another demo's page. */
export const useDemoLocation: BaseLocationHook = (options) => {
  const [path, navigate] = useBrowserLocation(options);
  return [path, follow(navigate)];
};

type Navigate = ReturnType<typeof useBrowserLocation>[1];
let followed: { navigate: Navigate; follow: Navigate } | undefined;

/** One function for each `navigate`, so an effect that depends on it does not run every render. */
function follow(navigate: Navigate): Navigate {
  if (followed?.navigate !== navigate)
    followed = {
      follow: (to, options) => {
        if (leavesDemo(String(to))) window.location.assign(String(to));
        else navigate(to, options);
      },
      navigate,
    };
  return followed.follow;
}
