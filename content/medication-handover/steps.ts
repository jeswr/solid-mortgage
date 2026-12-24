// AUTHORED-BY Claude Opus 5.6
/**
 * How each step of this demo is done without its page (`../steps.ts`).
 *
 * No entry: `health` and `not-shared` show what is there, and nothing relies on `ledger`. `carer`
 * has one because the last page counts who has read the list, and `pharmacy-refresh` because the
 * end card would say that steps were skipped.
 */

import { statusOf, type World } from "../mortgage/world.js";
import type { DemoSteps } from "../steps.js";
import { dispensingChecks } from "./checks.js";
import { DAY, DEMO, HOLDER } from "./facts.js";
import { type MedCode, medGrants, tellIfUntold, wasTold } from "./grants.js";
import {
  approveSharing,
  changePharmacy,
  dispense,
  encounterUrl,
  openConsultation,
  openDischarge,
  openQueue,
  openSharedWithMe,
  pharmacyRecordUrl,
  refreshQueue,
  signDischarge,
  stopDuplicate,
  summaryUrl,
} from "./journey.js";
import { prepareMedicationHandover } from "./prepare.js";

/** Has Rosa ended the access of one of `codes`? */
const withdrawn = async (world: World, codes: readonly MedCode[]) =>
  (await medGrants(world)).some(
    ({ code, state }) => state === "revoked" && (codes as readonly string[]).includes(code),
  );

export const STEPS: DemoSteps = {
  demo: DEMO,
  prepare: prepareMedicationHandover,
  steps: {
    discharge: {
      day: DAY.discharge,
      // The summary is the last thing the ward writes.
      done: async (world) => (await statusOf(world.fetchAs(HOLDER), summaryUrl(world))) === 200,
      run: async (world) => {
        await openDischarge(world);
        await signDischarge(world);
      },
    },
    grants: {
      gives: ["M2", "M3", "M4"],
      day: DAY.discharge,
      // Approving again gives nothing twice, and finishes access rules a reload cut off. It would
      // undo what Rosa has since withdrawn.
      done: (world) => withdrawn(world, ["M2", "M3", "M4"]),
      run: async (world) => {
        const { given } = await approveSharing(world);
        for (const code of ["M2", "M3", "M4"] as const)
          if (!given.includes(code)) await tellIfUntold(world, code, "14:30");
      },
    },
    dispense: {
      day: DAY.discharge,
      // The pharmacy's own record of the last item is the last thing it writes.
      done: async (world) =>
        (await statusOf(
          world.fetchAs("pharmacy"),
          pharmacyRecordUrl(world, "atorvastatin", DAY.discharge),
        )) === 200,
      run: async (world) => {
        const { hold } = dispensingChecks(await openQueue(world));
        await dispense(world, hold);
      },
    },
    consultation: {
      day: DAY.consultation,
      done: async (world) => (await statusOf(world.fetchAs("clinic"), encounterUrl(world))) === 200,
      run: async (world) => {
        await openConsultation(world);
        await stopDuplicate(world);
      },
    },
    "pharmacy-refresh": {
      day: DAY.consultation,
      // Once Rosa has left the pharmacy, a second look would only be refused.
      done: (world) => withdrawn(world, ["M2"]),
      run: (world) => refreshQueue(world),
    },
    carer: {
      day: DAY.consultation,
      run: (world) => openSharedWithMe(world),
    },
    revoke: {
      day: DAY.changePharmacy,
      done: async (world) =>
        (await withdrawn(world, ["M2"])) && (await wasTold(world, "M2", "withdrawn")),
      run: async (world) => {
        if (await withdrawn(world, ["M2"])) await tellIfUntold(world, "M2", "10:15");
        else await changePharmacy(world);
        // The pharmacy's back office reads the notice and is refused. Only the vault's log says so,
        // so there is nothing to ask for: leave it the moment that takes before the page changes.
        await new Promise((resolve) => setTimeout(resolve, 1_500));
      },
    },
  },
};
