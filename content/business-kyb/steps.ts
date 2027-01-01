// AUTHORED-BY Claude Opus 5.6
/**
 * How each business KYB step is done without its page (`../steps.ts`).
 *
 * No entry: `vault` and `examiner` are looked at. `proof` needs a cross-origin isolated page, and
 * nothing later relies on it: Brackenridge asks for the records whether or not it had its answer.
 */

import type { World } from "../mortgage/world.js";
import type { DemoSteps } from "../steps.js";
import { dealIsFiled, readDealFile, readEnded, readRating, readReview } from "./banks.js";
import { DAY, DEMO } from "./facts.js";
import { type KybGrantCode, kybGrantInForce, kybGrantRecords } from "./grants.js";
import {
  approveCredit,
  approveOnboarding,
  dealPage,
  dueDiligence,
  endAccess,
  issueIdentity,
  issueOfficers,
  issueOwnership,
  prepareBusinessKyb,
  recordSale,
} from "./journey.js";

const state = async (world: World, code: KybGrantCode) =>
  (await kybGrantRecords(world)).find((record) => record.code === code)?.state;

// Repair an interrupted approval, but never turn an ended permission into a new yes.
const ended = (code: KybGrantCode) => async (world: World) => {
  const current = await state(world, code);
  return current === "revoked" || current === "expired";
};

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareBusinessKyb,
  steps: {
    // The register's four issues are made once each, whoever asks.
    "org-identity": { day: DAY.register, run: issueIdentity },
    officer: { day: DAY.register, run: issueOfficers },
    ownership: { day: DAY.register, run: issueOwnership },
    "onboarding-consent": {
      gives: ["K1"],
      day: DAY.onboarding,
      done: (world) => kybGrantInForce(world, "K1"),
      needsAnswer: ended("K1"),
      run: approveOnboarding,
    },
    "due-diligence": {
      day: DAY.onboarding,
      // The rating follows the due diligence record.
      done: async (world) => (await readRating(world)) !== undefined,
      run: dueDiligence,
    },
    "disclosed-grant": {
      gives: ["K2"],
      day: DAY.credit,
      // Withdrawn after the sale is step 11: the access was given and used.
      done: async (world) => {
        // Review an interrupted approval even when the bank has not filed its deal yet.
        // Otherwise catch-up can miss the withdrawal when it checks for a new answer.
        const active = await kybGrantInForce(world, "K2");
        return (await dealIsFiled(world)) && (active || (await readReview(world)) !== undefined);
      },
      needsAnswer: ended("K2"),
      run: approveCredit,
    },
    "ownership-change": { day: DAY.sale, run: recordSale },
    "both-banks": {
      day: DAY.sale,
      // The record before is put aside first, then the new one is filed and the deal sheet follows.
      done: async (world) => {
        const { before, held } = await readDealFile(world);
        if (before === undefined || held?.signed?.getTime() === before.signed?.getTime())
          return false;
        return dealIsFiled(world);
      },
      run: dealPage,
    },
    revoke: {
      day: DAY.sale,
      // Brackenridge notes the date once it is refused.
      done: async (world) =>
        (await state(world, "K2")) === "revoked" && (await readEnded(world)) !== undefined,
      run: (world) => endAccess(world, "K2"),
    },
  },
};
