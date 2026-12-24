// AUTHORED-BY Claude Opus 5.6
/**
 * How each business KYB step is done without its page (`../steps.ts`).
 *
 * No entry: `vault` and `examiner` are looked at. `proof` needs a cross-origin isolated page, and
 * nothing later relies on it: Brackenridge asks for the records whether or not it had its answer.
 */

import type { World } from "../mortgage/world.js";
import type { DemoSteps } from "../steps.js";
import { readCddRecord, readDealFile, readReview } from "./banks.js";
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
  recordSale,
} from "./journey.js";
import { prepareBusinessKyb } from "./register.js";

const state = async (world: World, code: KybGrantCode) =>
  (await kybGrantRecords(world)).find((record) => record.code === code)?.state;

/** Brackenridge has read the records and filed the ownership record it relies on. */
const lenderFiled = async (world: World) => (await readDealFile(world)).held !== undefined;

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareBusinessKyb,
  steps: {
    // The register's four issues are made once each, whoever asks.
    "org-identity": { day: DAY.register, run: issueIdentity },
    officer: { day: DAY.register, run: issueOfficers },
    ownership: { day: DAY.register, run: issueOwnership },
    "onboarding-consent": {
      day: DAY.onboarding,
      done: (world) => kybGrantInForce(world, "K1"),
      run: approveOnboarding,
    },
    "due-diligence": {
      day: DAY.onboarding,
      done: async (world) => (await readCddRecord(world)) !== undefined,
      run: dueDiligence,
    },
    "disclosed-grant": {
      day: DAY.credit,
      // Withdrawn after the sale is step 11: the access was given and used.
      done: async (world) =>
        (await lenderFiled(world)) &&
        ((await kybGrantInForce(world, "K2")) || (await readReview(world)) !== undefined),
      run: approveCredit,
    },
    "ownership-change": { day: DAY.sale, run: recordSale },
    "both-banks": {
      day: DAY.sale,
      done: async (world) => (await readDealFile(world)).before !== undefined,
      run: dealPage,
    },
    revoke: {
      day: DAY.sale,
      done: async (world) => (await state(world, "K2")) === "revoked",
      run: (world) => endAccess(world, "K2"),
    },
  },
};
