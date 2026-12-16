// AUTHORED-BY Claude Opus 5.5
/**
 * Holder binding at Brackenridge's origination assessment (L12 NEW-2, sm-f70c394e). Brackenridge
 * reads three credentials from Northwind's pod under S2 and checks each at source. Here the tax
 * compliance credential is swapped, before the assessment, for one the real Department of Revenue
 * signed about another entity: valid signature, issuer, shape and status, the wrong subject. The
 * assessment must mark it unverified with SUBJECT_MISMATCH and not approve. Real host and wasm.
 */

import { verifyCredential } from "@mortgage/vc-kit";
import { beforeAll, expect, test } from "vitest";
import { podUrl, put, readText, webid } from "../../mortgage/world.js";
import { DAY, PATHS } from "../../small-business-loan/facts.js";
import {
  approveApplication,
  assessment,
  publishCashFlowStep,
  taxComplianceStep,
} from "../../small-business-loan/journey.js";
import { prepareSmallBusinessLoan } from "../../small-business-loan/prepare.js";
import { createHarness, type Harness } from "../business-kyb/harness.js";
import { resignAbout } from "../rebind.js";

let h: Harness;

beforeAll(async () => {
  h = await createHarness();
}, 180_000);

test("the assessment refuses a genuinely signed tax credential about another entity", async () => {
  await prepareSmallBusinessLoan(h.world(DAY.cashFlow));
  h.day = DAY.cashFlow;
  await publishCashFlowStep(h.world());
  h.day = DAY.tax;
  await taxComplianceStep(h.world());
  h.day = DAY.apply;
  await approveApplication(h.world());

  const world = h.world();
  const url = podUrl(world, "northwind", PATHS.tax);
  const holder = h.host.fetchAs("northwind");
  const theirs = await resignAbout(
    world,
    "state",
    await readText(holder, url),
    url,
    "tax-compliance-credential",
    webid(world, "maya"),
  );
  const unbound = await verifyCredential(theirs.body, {
    expectShape: "tax-compliance-credential",
    now: h.calendar.clock(DAY.apply, "11:00"),
    statusFetch: holder,
    trustedIssuers: [webid(world, "state")],
    webIdFetch: holder,
  });
  expect(unbound.errors).toEqual([]); // every other gate passes
  await put(holder, url, theirs.body, "text/turtle");

  const result = await assessment(world);
  const tax = result.checks.find((check) => check.path === PATHS.tax);
  expect(tax?.verified).toBe(false);
  expect(tax?.errors.map((error) => error.split(":")[0])).toEqual(["SUBJECT_MISMATCH"]);
  expect(result.checks.filter((check) => check.verified)).toHaveLength(2);
  expect(result.approve).toBe(false);
}, 180_000);
