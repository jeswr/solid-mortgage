// AUTHORED-BY Claude Opus 5.6
/**
 * What every demo's `mount.ts` and `labels.ts` share: plain names for the records any
 * organisation keeps in its own store, which records a grant covers, and the links the Lens shows
 * once a tour is over.
 */
import type { AppSlug } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";

/**
 * Lens labels for what organisations keep in their own stores (`LensConfig.labels`): `*:` is any
 * vault but the holder's, and a trailing `*` anything that starts so. A demo's own `labels.ts`
 * names its records; these are what is left.
 */
export const STORE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  "*:/handled/*": "Message, dealt with",
  "*:/inbox/": "Inbox",
  "*:/inbox/*": "Message",
  "*:/issued/": "Records issued",
  "*:/profile/card": "Public profile",
  "*:/status/": "Lists of withdrawn records",
  "*:/status/list": "List of withdrawn records",
});

interface PermissionLike {
  readonly paths: readonly string[];
  /** Set when the permission passes on to someone else. */
  readonly to?: string;
}

/** The pod-relative paths a grant gives its own recipient, as the Lens matches them. */
export function grantPaths(permissions: readonly PermissionLike[], to: string): string[] {
  const own = permissions.filter((p) => p.to === undefined || p.to === to);
  return [...new Set(own.flatMap((p) => p.paths.map((path) => `/${path}`)))];
}

/** What the Lens knows about one grant (`LensConfig.grants`). */
export interface GrantName {
  /** Reads after "allowed by". */
  label: string;
  to: string;
  paths: string[];
  purpose?: string;
  until?: string;
}

/**
 * Each demo, and the one to suggest after it. The car claim leads an insurer to the change of
 * address, where it is one of the readers. The two about Northwind are never next to each other:
 * they are separate stories, with different histories at Alder Bank.
 */
const NEXT = {
  "business-kyb": "reusable-kyc",
  "medication-handover": "small-dollar-lending",
  mortgage: "moving-house",
  "motor-claim": "moving-house",
  "moving-house": "reusable-kyc",
  "reusable-kyc": "medication-handover",
  "small-business-loan": "mortgage",
  "small-dollar-lending": "small-business-loan",
} as const;

export type DemoId = keyof typeof NEXT;

const NAMES: Readonly<Record<DemoId, string>> = {
  "business-kyb": "opening a business account",
  "medication-handover": "leaving hospital",
  mortgage: "buying a home",
  "motor-claim": "a car claim",
  "moving-house": "moving house",
  "reusable-kyc": "applying for a card",
  "small-business-loan": "a business loan",
  "small-dollar-lending": "a small loan",
};

/** What the Lens shows after the last step (`mountDemo({ tour: { end } })`). */
export interface TourEnd {
  title: string;
  /** What this demo changed for the organisation, in at most 35 words. */
  body: string;
  links: { label: string; href: string }[];
}

/**
 * `from` is the app the tour ends in. The next demo opens on its own page, whose Start button
 * puts the data vaults back to their starting state: its log then holds nothing of this demo.
 */
export function tourEnd(demo: DemoId, from: AppSlug, title: string, body: string): TourEnd {
  return {
    body,
    links: [
      { href: appUrl("welcome", `watch/${NEXT[demo]}`), label: `Next: ${NAMES[NEXT[demo]]}` },
      { href: appUrl("welcome", `watch/${demo}`), label: "Watch the video" },
      { href: appUrl("welcome"), label: "All demos" },
      { href: appUrl("feedback", "", { demo, from }), label: "Give feedback" },
    ],
    title,
  };
}
