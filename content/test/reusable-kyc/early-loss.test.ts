// AUTHORED-BY Claude Opus 5.6
/**
 * The ID reported lost before Pennant has looked. The new statement is signed on the next day of
 * the story, and Pennant used to check it on the day before: "credential not valid before …".
 */

import { afterEach, expect, test } from "vitest";
import { readIdentityFile } from "../../reusable-kyc/card.js";
import { DAY } from "../../reusable-kyc/facts.js";
import { getAttestation, reportDocumentLost } from "../../reusable-kyc/journey.js";
import { reusableKycTotals } from "../../reusable-kyc/ledger.js";
import { STEPS } from "../../reusable-kyc/steps.js";
import { playStep } from "../../steps.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness | undefined;
afterEach(() => h?.stop());

test("a statement replaced before Pennant's check passes it, on the day it was signed", async () => {
  h = await createHarness();
  await getAttestation(h.world(DAY.apply));
  await reportDocumentLost(h.world(DAY.lost));
  for (const id of ["card-consent", "card-verify"]) await playStep(STEPS, id, h.world(DAY.apply));
  const { claims, check } = await readIdentityFile(h.world(DAY.apply));
  expect(claims?.checks.some(({ description }) => description.includes("Replacement"))).toBe(true);
  expect(check && h.calendar.dayOf(check.asOf)).toBe(DAY.lost);
  expect(reusableKycTotals(h.log)).toMatchObject({ checks: 2, institutions: 2 });
}, 120_000);
