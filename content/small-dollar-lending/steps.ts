// AUTHORED-BY Claude Opus 5.6
/**
 * How each step of this demo is done without its page (`../steps.ts`).
 *
 * No entry: `vault` shows what is there, and nothing relies on `revoke`. The proofs have one,
 * though they are quicker on their own page: Alder may only decide once Maya has answered it.
 */

import type { PodOwner } from "@mortgage/demo-kit/registry";
import { podUrl, statusOf, type World } from "../mortgage/world.js";
import type { DemoSteps } from "../steps.js";
import { DAY, DEMO, MAYA } from "./facts.js";
import {
  CREDENTIAL_PATHS,
  DOCUMENT_PATHS,
  type LendingGrantCode,
  lendingGrantRecords,
} from "./grants.js";
import {
  acceptLoan,
  alderDecides,
  applyToFinchly,
  authorisePayout,
  decisionAccess,
  EXPIRY_DAYS,
  endWhatRanOut,
  finchlyDecides,
  makePayments,
  proveToTwoLenders,
  shareCashFlow,
  shareCreditSummary,
  shareIncome,
  verifyIdentity,
} from "./journey.js";
import { prepareSmallDollarLending } from "./prepare.js";

const has = async (world: World, owner: PodOwner, path: string): Promise<boolean> =>
  (await statusOf(world.fetchAs(owner), podUrl(world, owner, path))) === 200;

const stateOf = async (world: World, code: LendingGrantCode) =>
  (await lendingGrantRecords(world)).find((record) => record.code === code)?.state;

/** An issuer's delivery: done once Maya holds the record. Its permission to add it runs out later. */
const delivery = (path: string, run: (world: World) => Promise<unknown>) => ({
  day: DAY.apply,
  done: (world: World) => has(world, MAYA, path),
  run,
});

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareSmallDollarLending,
  steps: {
    identity: delivery(CREDENTIAL_PATHS.identity, verifyIdentity),
    income: delivery(CREDENTIAL_PATHS.income, shareIncome),
    "cash-flow": delivery(CREDENTIAL_PATHS.cashFlow, shareCashFlow),
    "credit-summary": delivery(CREDENTIAL_PATHS.creditSummary, shareCreditSummary),
    prove: {
      day: DAY.apply,
      // Alder's permission is the last thing given, and ends once it has decided.
      done: async (world) => (await stateOf(world, "A1")) !== undefined,
      run: proveToTwoLenders,
    },
    apply: {
      day: DAY.apply,
      // Access that ran out, or that Maya ended, is not asked for again.
      done: async (world) => (await decisionAccess(world)) !== "none",
      run: applyToFinchly,
    },
    decision: {
      day: DAY.apply,
      done: (world) => has(world, MAYA, DOCUMENT_PATHS.disclosure),
      run: async (world) => {
        await finchlyDecides(world);
        await acceptLoan(world);
      },
    },
    "decline-notice": {
      day: DAY.apply,
      done: async (world) =>
        (await has(world, MAYA, DOCUMENT_PATHS.adverseAction)) &&
        (await stateOf(world, "A1")) !== "active",
      run: alderDecides,
    },
    payout: {
      day: DAY.apply,
      done: async (world) =>
        (await has(world, "payout", "payouts/fl-2048")) &&
        (await stateOf(world, "L2")) !== "active",
      run: authorisePayout,
    },
    repayments: {
      day: DAY.payoff,
      done: (world) => has(world, MAYA, CREDENTIAL_PATHS.repayment),
      run: async (world) => {
        // Each permission that runs out in the year of payments ends on its own day.
        for (const day of EXPIRY_DAYS) await endWhatRanOut({ ...world, day });
        await makePayments(world);
      },
    },
  },
};
