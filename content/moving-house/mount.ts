// AUTHORED-BY Claude Opus 5.5
/**
 * What an app passes to `mountDemo()` on a moving-house page, mirroring `../mortgage/mount.ts`:
 * Alex's drawers, the names of the six permissions, the bookkeeping drawers, the caveat under a refusal after
 * the revoke, and the tour. `isMovingHousePage` tells an app which demo a page belongs to.
 *
 *   const moving = isMovingHousePage(location.pathname, "county");
 *   mountDemo({ app, registry: ORGS, holder: MOVING_HOUSE_HOLDER, runtime,
 *     ...(moving ? { tour: movingHouseTour(), lens: movingHouseLens() } : mortgage) });
 */

import type { TourStep } from "@mortgage/demo-kit/contracts";
import { HOLDERS, type HolderId } from "@mortgage/demo-kit/holders";
import { appUrl } from "@mortgage/demo-kit/urls";
import { type GrantName, grantPaths, type TourEnd, tourEnd } from "../lens-kit.js";
import { ORGS } from "../orgs.js";
import { type StepRuntime, type TourSteps, tourSteps } from "../steps.js";
import { movingHouseWorld } from "./browser.js";
import { DEMO } from "./facts.js";
import { HOLDER_CODES, HOLDER_GRANTS, PURPOSE_TEXT, UNTIL_LABEL } from "./grants.js";
import { MOVING_HOUSE_LABELS } from "./labels.js";
import { TOUR } from "./tour.js";

/** The steps `steps.ts` can do for the visitor: its table is loaded only when they ask. */
const DOABLE: readonly string[] = [
  "change",
  "who",
  "driver-services",
  "treasurer",
  "insurer",
  "revoke-bank",
  "correction",
];

/** The moving-house demo's holder, from the holder registry: Alex (the mortgage's borrower). */
export const MOVING_HOUSE_HOLDER: Readonly<{ id: HolderId; name: string }> = Object.freeze({
  id: HOLDERS.alex.id,
  name: HOLDERS.alex.short,
});

export const MOVING_HOUSE_DRAWERS: readonly { path: string; label: string }[] = Object.freeze([
  { label: "Profile", path: "/profile/" },
  { label: "Identity", path: "/identity/" },
  { label: "Mortgage", path: "/mortgage/" },
  { label: "Inbox", path: "/inbox/" },
  { label: "Sharing agreements", path: "/policies/" },
  { label: "Consent records", path: "/consents/" },
]);

/** The caveat under a refused read after a withdrawal (`{org}` and `{holder}` are filled in). */
export const MOVING_HOUSE_REVOKE_CAVEAT =
  "{org} keeps the records it is required to keep. What has ended is its access to {holder}'s address in the vault.";

export interface MovingHouseLensOptions {
  drawers: { path: string; label: string }[];
  labels: Record<string, string>;
  grants: Record<string, GrantName>;
  recordDrawers: string[];
  revokeCaveat: string;
  grantsHref: string;
  ledgerHref: string;
}

export function movingHouseLens(): MovingHouseLensOptions {
  const grants: MovingHouseLensOptions["grants"] = {};
  for (const code of HOLDER_CODES) {
    grants[`/policies/${code.toLowerCase()}`] = {
      label: `the permission given to ${ORGS[HOLDER_GRANTS[code].to].short}`,
      purpose: `${PURPOSE_TEXT}: ${HOLDER_GRANTS[code].use.toLowerCase()}`,
      paths: grantPaths(HOLDER_GRANTS[code].permissions, HOLDER_GRANTS[code].to),
      to: HOLDER_GRANTS[code].to,
      until: UNTIL_LABEL,
    };
  }
  return {
    drawers: MOVING_HOUSE_DRAWERS.map((drawer) => ({ ...drawer })),
    grants,
    labels: { ...MOVING_HOUSE_LABELS },
    grantsHref: appUrl("wallet", "moving/sharing"),
    ledgerHref: appUrl("wallet", "moving/ledger"),
    recordDrawers: ["/inbox/", "/policies/", "/consents/"],
    revokeCaveat: MOVING_HOUSE_REVOKE_CAVEAT,
  };
}

/** What the Lens says once the tour is over. */
const END: TourEnd = tourEnd(
  "moving-house",
  "wallet",
  "One change of address, and no forms to key in",
  "Each organization Alex chose read the same address from the vault. Alex withdrew Alder Bank's access. The bank can keep its copy, but the vault now refuses its requests for the address.",
);

/** The original save already matched the house. There is no second change for readers to fetch. */
function reviewAddress(step: TourStep): TourStep {
  const { action: _action, ...rest } = step;
  return {
    ...rest,
    title: "No correction needed",
    body: "Alex's address has been right since moving day, so the wallet has no update to send. Next, see who read it.",
    mode: "summary",
    done: {},
    expect: [],
    lens: {
      headline: "The address was already right on moving day",
      chips: [{ kind: "pod read", label: "Your address" }],
    },
  };
}

/**
 * The tour (`mountDemo({ tour })`), with the holder whose pod it centres on. Given the page's
 * runtime, the step card can do the steps a visitor missed (`steps.ts`).
 */
export function movingHouseTour(
  runtime?: StepRuntime,
  correctOnMovingDay = false,
): {
  demo: string;
  holder: HolderId;
  steps: TourStep[];
  waitFor: readonly string[];
  alreadySaved: (step: TourStep) => Promise<boolean>;
  end: TourEnd;
} & TourSteps {
  return {
    demo: DEMO,
    end: END,
    holder: MOVING_HOUSE_HOLDER.id,
    waitFor: ["treasurer", "insurer", "revoke-bank"],
    async alreadySaved({ app, id }) {
      if (!runtime) return false;
      const actor = runtime.actingAs();
      if (id === "revoke-bank" && actor === "alex") {
        const [{ STEPS }, { finishBankWithdrawal }] = await Promise.all([
          import("./steps.js"),
          import("./journey.js"),
        ]);
        const world = await movingHouseWorld(runtime, actor);
        if (await STEPS.steps[id]?.done?.(world)) return true;
        // The page closed after Alex withdrew the bank and before the address card followed. The
        // button is gone by then, so the withdrawal is finished here.
        return finishBankWithdrawal(world);
      }
      if ((app !== "county" && app !== "insurer") || app !== actor) return false;
      const [world, { fromVault, readCopy }] = await Promise.all([
        movingHouseWorld(runtime, app),
        import("./holders.js"),
      ]);
      // Every file starts with an address from a form. Only the saved copy has a source date.
      return fromVault(await readCopy(world, app));
    },
    steps: TOUR.map((step) =>
      correctOnMovingDay && step.id === "correction" ? reviewAddress(step) : step,
    ),
    ...tourSteps(DOABLE, () => import("./steps.js"), runtime),
  };
}

// Which pages belong to this demo lives in pages.ts, which an app can import without the tour.
export { isMovingHousePage, MOVING_HOUSE_PAGES } from "./pages.js";

/** The simulated day of a tour step (pages follow it in the guided tour). */
export function dayOfStep(stepId: string | undefined): number | undefined {
  return TOUR.find((step) => step.id === stepId)?.clock?.day;
}
