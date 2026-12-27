// AUTHORED-BY Claude Opus 5.6
/**
 * How each small business loan step is done without its page (`../steps.ts`). No entry: `ledger`
 * is looked at.
 */

import type { World } from "../mortgage/world.js";
import type { DemoSteps } from "../steps.js";
import { cashFlowVersions } from "./cash-flow.js";
import { DAY, DEMO } from "./facts.js";
import { type LoanGrantCode, loanGrant, loanGrantInForce } from "./grants.js";
import {
  approveApplication,
  approveMonitoring,
  assessment,
  decision,
  publishCashFlowStep,
  quarterStep,
  repaidStep,
  taxComplianceStep,
  withdrawnEarly,
} from "./journey.js";
import { readAssessment, readCovenantTest, readKeptCopies } from "./lender.js";
import { prepareSmallBusinessLoan } from "./prepare.js";
import { taxVersions } from "./tax.js";

const state = async (world: World, code: LoanGrantCode) => (await loanGrant(world, code))?.state;
const has = async (record: Promise<unknown>) => (await record) !== undefined;

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareSmallBusinessLoan,
  steps: {
    "publish-cash-flow": {
      day: DAY.cashFlow,
      done: async (world) =>
        (await loanGrantInForce(world, "S1")) && (await cashFlowVersions(world)).length > 0,
      run: publishCashFlowStep,
    },
    "tax-compliance": {
      day: DAY.tax,
      // The state's own record of the credential follows it.
      done: async (world) => (await taxVersions(world)).length > 0,
      run: taxComplianceStep,
    },
    apply: {
      gives: ["S2"],
      day: DAY.apply,
      // Ended after its 30 days: it was given, and used for the decision.
      done: async (world) =>
        (await loanGrantInForce(world, "S2")) || (await state(world, "S2")) === "expired",
      needsAnswer: async (world) => (await state(world, "S2")) === "revoked",
      run: approveApplication,
    },
    assessment: {
      day: DAY.apply,
      done: (world) => has(readAssessment(world)),
      run: assessment,
    },
    decision: {
      day: DAY.decision,
      done: async (world) => (await readKeptCopies(world)).notice !== undefined,
      run: decision,
    },
    monitoring: {
      gives: ["S3"],
      day: DAY.decision,
      // The final withdrawal completes the story. An earlier one needs Northwind's answer.
      done: async (world) => {
        const grant = await loanGrant(world, "S3");
        if (grant?.state === "active") return loanGrantInForce(world, "S3");
        return grant !== undefined && !withdrawnEarly(world, grant);
      },
      needsAnswer: async (world) => (await state(world, "S3")) === "revoked",
      run: approveMonitoring,
    },
    quarter: {
      day: DAY.quarter,
      done: (world) => has(readCovenantTest(world, 1)),
      run: quarterStep,
    },
    revoke: {
      day: DAY.repaid,
      done: async (world) => (await state(world, "S3")) === "revoked",
      run: repaidStep,
    },
  },
};
