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
import { DOCUMENT_PATHS, isInForce, type LendingGrantCode, lendingGrantRecords } from "./grants.js";
import {
  acceptLoan,
  alderDecides,
  applyToFinchly,
  authorisePayout,
  decisionAccess,
  delivered,
  EXPIRY_DAYS,
  endWhatRanOut,
  finchlyDecides,
  finishProving,
  loanRepaid,
  makePayments,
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

/** An issuer's delivery: done once it is on file there. Its permission to add it runs out later. */
const delivery = (code: "S1" | "S2" | "S3" | "S4", run: (world: World) => Promise<unknown>) => ({
  day: DAY.apply,
  done: (world: World) => delivered(world, code),
  run,
});

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareSmallDollarLending,
  steps: {
    identity: delivery("S1", verifyIdentity),
    income: delivery("S2", shareIncome),
    "cash-flow": delivery("S3", shareCashFlow),
    "credit-summary": delivery("S4", shareCreditSummary),
    prove: {
      day: DAY.apply,
      // Alder's permission is the last thing given, and ends once it has decided.
      done: async (world) => {
        const given = await stateOf(world, "A1");
        return given !== undefined && (given !== "active" || (await isInForce(world, "A1")));
      },
      run: finishProving,
    },
    apply: {
      gives: ["L1"],
      day: DAY.apply,
      done: async (world) => {
        // An explicit retry can finish the same approval without a withdrawal
        // and a second request. The guide must ask Maya about a partial grant.
        const state = await stateOf(world, "L1");
        if (state === "active") return isInForce(world, "L1");
        return (
          state === "expired" || (state === "revoked" && (await decisionAccess(world)) === "ended")
        );
      },
      needsAnswer: async (world) => (await decisionAccess(world)) === "stopped",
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
        (await stateOf(world, "A1")) === "expired",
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
      done: loanRepaid,
      run: async (world) => {
        // Each permission that runs out in the year of payments ends on its own day.
        for (const day of EXPIRY_DAYS) await endWhatRanOut({ ...world, day });
        await makePayments(world);
      },
    },
  },
};
