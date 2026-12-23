// AUTHORED-BY Claude Opus 5.5
/**
 * Holder binding at Wrenfield's claims desk (L12 NEW-2, sm-f70c394e). The desk reads the driver
 * licence and the motor policy from Alex's pod and checks them at source. Here the licence in
 * Alex's pod is swapped, before the desk runs, for one the real issuer signed about someone else:
 * a valid signature, issuer, shape and status, the wrong subject. The desk must refuse it and keep
 * no pointer. Real pod runtime host and wasm, real vc-kit.
 */

import { verifyCredential } from "@mortgage/vc-kit";
import { afterAll, beforeAll, expect, test } from "vitest";
import { podUrl, put, readText, statusOf, webid } from "../../mortgage/world.js";
import { DAY, ORG_PATHS, PATHS } from "../../motor-claim/facts.js";
import {
  checkClaim,
  openNewClaim,
  reportClaim,
  startClaimFile,
} from "../../motor-claim/journey.js";
import { resignAbout } from "../rebind.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;

beforeAll(async () => {
  h = await createHarness();
}, 180_000);

afterAll(() => h?.stop());

test("the desk refuses a genuinely signed licence that is not Alex's", async () => {
  await openNewClaim(h.world());
  await startClaimFile(h.world());
  await reportClaim(h.world());
  await h.runner.idle();
  h.day = DAY.desk;
  const world = h.world();
  const url = podUrl(world, "alex", PATHS.licence);
  const alex = h.host.fetchAs("alex");
  const theirs = await resignAbout(
    world,
    "state",
    await readText(alex, url),
    url,
    "identity-credential",
    webid(world, "maya"),
  );
  const unbound = await verifyCredential(theirs.body, {
    expectShape: "identity-credential",
    now: h.calendar.clock(DAY.desk, "10:00"),
    statusFetch: alex,
    trustedIssuers: [webid(world, "state")],
    webIdFetch: alex,
  });
  expect(unbound.errors).toEqual([]); // every other gate passes
  await put(alex, url, theirs.body, "text/turtle");

  await expect(checkClaim(world)).rejects.toThrow(
    /Driver's licence failed its check: SUBJECT_MISMATCH/,
  );
  const insurer = h.host.fetchAs("insurer");
  expect(await statusOf(insurer, podUrl(world, "insurer", ORG_PATHS.insurerLicenceCheck))).toBe(
    404,
  );
}, 120_000);
