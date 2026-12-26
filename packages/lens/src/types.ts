// AUTHORED-BY Claude Opus 5.5
/**
 * Configuration the Lens accepts. The Lens draws only from `LensEntry` values (pushed from the
 * runtime's `onEvent()`) and the organisation registry. Everything here is either layout (drawer
 * order, labels) or copy the host supplies; none of it creates an entry.
 */

import type { AppNote, Chip, LensEntry, PodEvent } from "@mortgage/demo-kit/contracts";
import type { AppSlug, OrgRegistry } from "@mortgage/demo-kit/registry";

/** A top-level container of the holder's pod, drawn as one drawer of the cabinet. */
export interface DrawerSpec {
  /** Pod-relative container path, e.g. `/documents/`. */
  path: string;
  /** Plain-word label, e.g. "Documents". */
  label: string;
}

/** What the host knows about an access policy (from its own content or the pod). */
export interface GrantInfo {
  /** What to call it, in words that read after "allowed by": "the grant to Fernhollow". */
  label: string;
  /** Who it was given to: a pod owner slug. The pod's own rules name no agreement; this does. */
  to?: string;
  /** Pod-relative paths it covers (a container covers what is below it). Absent: not known. */
  paths?: readonly string[];
  /** Why access was given, in plain words. */
  purpose?: string;
  /** When it ends, in plain words ("until the trip ends"). */
  until?: string;
}

/** The demo calendar functions the Lens uses to show simulated dates. */
export interface LensCalendar {
  /** The simulated calendar date, when the host provides it. */
  date?(day: number): string;
  /** "Day 12 · Fri". */
  label(day: number): string;
  /** Day number of a `YYYY-MM-DD` date. */
  dayOf(date: string): number;
}

export interface LensConfig {
  registry: OrgRegistry;
  /**
   * The holder whose pod sits in the middle: a registered holder id (`@mortgage/demo-kit/holders`,
   * default `alex`) and the name to call it by (default the holder's short name).
   */
  holder?: { id?: string; name?: string };
  /** The app hosting this Lens; its organisation is drawn larger on the map. */
  app?: AppSlug;
  /**
   * Plain-word names of resources: the holder's by pod-relative path (`/profile/card`), anyone's
   * by `<pod>:<path>` (`county:/permits/`), and `*:<path>` for every pod but the holder's. A key
   * ending in `*` names everything that starts with it; the longest such key wins.
   */
  labels?: Record<string, string>;
  /** Cabinet layout: drawers in display order. Drawers seen in events are added after these. */
  drawers?: DrawerSpec[];
  /**
   * Policy handles, keyed by policy IRI or by a suffix of it (`/policies/g2`). Used to say
   * "allowed by G2 · purpose · until" when an event names the policy that allowed it.
   */
  grants?: Record<string, GrantInfo>;
  /**
   * The caveat shown under a refused request after a withdrawal. `{org}` and `{holder}` are
   * replaced. Defaults to a domain-neutral sentence.
   */
  revokeCaveat?: string;
  /** Another caveat for one party, by the key the Lens knows it by (`clinic`, a holder's id). */
  revokeCaveats?: Record<string, string>;
  /**
   * Drawer paths whose writes are bookkeeping rather than documents (access requests, policy
   * and consent records). They are left out of "documents delivered" and "uploads". Default
   * `["/inbox/"]`.
   */
  recordDrawers?: string[];
  /** Keep the whole explanation beside the action when consent details span several sentences. */
  fullPhoneStory?: boolean;
  calendar?: LensCalendar;
  /** Where the Grants tab links to (the holder's sharing screen). */
  grantsHref?: string;
  /** Where "Access log" goes. Without it, the log opens inside the Lens. */
  ledgerHref?: string;
  /**
   * Loads a resource as Turtle for the Raw tab. Optional: the host must supply a read that is
   * not itself logged as an organisation's request (an inspector read), or leave it out.
   */
  loadTurtle?: (pod: string, path: string) => Promise<string>;
}

/**
 * The step id that requests carry (`PodEvent.tour.step`) while a page brings the pods to where a
 * demo starts. They belong to no step: they complete none, light no chip and are not a step's
 * news. No tour step may have this id.
 */
export const PREPARATION_STEP = "preparation";

/** The current tour step as the Lens shows it. */
export interface LensStep {
  id: string;
  chapter: string;
  title: string;
  body?: string;
  /** 1-based position and total, for "Step 3 of 8". */
  index: number;
  total: number;
  done: boolean;
  /** Label for "Do it for me"; absent when the step has no action. */
  actionLabel?: string;
  /** Put review first. After a decline only the visitor can change their answer. */
  request?: "review" | "declined";
  /** Simulated day of the step. */
  day?: number;
  /** How this stage works in practice, with the rule and its source. */
  realWorld?: { stage: string; rule?: string; source?: { label: string; href: string } };
  /** The step's done signal arrived and what follows from it is still arriving. */
  settling?: boolean;
  /** While it settles: what the step expects that has not arrived yet, as entry patterns. */
  awaiting?: readonly (Partial<PodEvent> | Partial<AppNote>)[];
  /** "Do it for me" was asked for, and the step is not done yet. */
  acting?: boolean;
  /** "Do it for me" did not do the step, and why. */
  stuck?: "no-button" | "refused" | "no-answer";
  /** The title of a step being run for the visitor on the way to the next one. */
  running?: string;
  /**
   * Earlier steps this one may rely on that have not happened and can be run for the visitor: how
   * many are left, and the id of the one being run now, once they have asked.
   */
  earlier?: { left: number; running?: string };
  /** How many earlier steps were just run for the visitor at this step. */
  ranEarlier?: number;
  /** The step cannot be skipped: later ones on this route depend on it. */
  mustDo?: boolean;
  /** The step was to be run for the visitor and could not be. */
  couldNotRun?: boolean;
  /** Titles of the steps run for the visitor just before this one. */
  doneForYou?: string[];
  /** A step to look at: its chips describe what earlier steps already showed. */
  summary?: boolean;
  headline: string;
  chips: Chip[];
  /**
   * Is this entry one the step is waiting for? A chip lights for such an entry only: pages read
   * and write a good deal as they open, and none of that is what the step is about. Absent: any
   * entry of the chip's kind counts.
   */
  expects?: (entry: LensEntry) => boolean;
  /** Does the step wait for an entry of this chip's kind? If not, the chip waits for the step. */
  expectsKind?: (kind: Chip["kind"]) => boolean;
  /** Organisations whose request the next step sees refused ("Next: see what … gets now"). */
  refusedNext?: readonly string[];
  canGoBack: boolean;
}

/** What the Lens shows in the step's place once the tour is over. */
export interface LensEnd {
  title: string;
  body: string;
  /** Where to go from here, the main one first. */
  links: { label: string; href: string }[];
}

/** A tour step's outline, for the ledger's timeline. */
export interface TimelineStep {
  id: string;
  chapter: string;
  title: string;
  day?: number;
}

/** Inspector tabs, the journey ledger, or the ledger's examiner view. */
export type LensView = "step" | "grants" | "not-shared" | "raw" | "ledger" | "examiner";
export type LensMode = "guided" | "free" | "present";
export type LensLayout = "dock" | "sheet" | "window";
