// AUTHORED-BY Claude Opus 5.5
/**
 * Holder binding at Alder Bank's due diligence (L12 NEW-2, sm-f70c394e). Alder reads the
 * register's three credentials from Northwind's pod and checks each at source. Here the
 * organisational identity is swapped, before the check, for one the real register signed about
 * another entity: valid signature, issuer, shape and status, the wrong subject. Due diligence
 * must mark it unverified with SUBJECT_MISMATCH and decline. Real pod runtime host and wasm.
 */

import { verifyCredential } from "@mortgage/vc-kit";
import { beforeAll, expect, test } from "vitest";
import { DAY } from "../../business-kyb/facts.js";
import {
  approveOnboarding,
  dueDiligence,
  ensureRequest,
  issueIdentity,
  issueOfficers,
  issueOwnership,
  openVault,
} from "../../business-kyb/journey.js";
import { credentialUrl } from "../../business-kyb/register.js";
import { put, readText, webid } from "../../mortgage/world.js";
import { resignAbout } from "../rebind.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;

beforeAll(async () => {
  h = await createHarness();
}, 180_000);

test("due diligence declines a genuinely signed identity about another entity", async () => {
  await openVault(h.world());
  await issueIdentity(h.world());
  await issueOfficers(h.world());
  await issueOwnership(h.world());
  h.day = DAY.onboarding;
  await ensureRequest(h.world(), "K1");
  await approveOnboarding(h.world());

  const world = h.world();
  const url = credentialUrl(world, "org-identity");
  const holder = h.host.fetchAs("northwind");
  const theirs = await resignAbout(
    world,
    "registry",
    await readText(holder, url),
    url,
    "organisational-identity-credential",
    webid(world, "maya"),
  );
  const unbound = await verifyCredential(theirs.body, {
    expectShape: "organisational-identity-credential",
    now: h.calendar.clock(DAY.onboarding, "10:30"),
    statusFetch: holder,
    trustedIssuers: [webid(world, "registry")],
    webIdFetch: holder,
  });
  expect(unbound.errors).toEqual([]); // every other gate passes
  await put(holder, url, theirs.body, "text/turtle");

  const result = await dueDiligence(world);
  const identity = result.checks.find((check) => check.name === "org-identity");
  expect(identity?.verified).toBe(false);
  expect(identity?.errors.map((error) => error.split(":")[0])).toEqual(["SUBJECT_MISMATCH"]);
  expect(result.decision).toBe("declined");
}, 180_000);
