// AUTHORED-BY Claude Opus 5.5
/**
 * Holder binding at Pennant's identity check (L12 NEW-2, sm-f70c394e). Pennant reads Alex's KYC
 * attestation once and verifies it against the scheme's trusted-issuer list. Here the attestation
 * is swapped, before Pennant reads it, for one the real bank signed about someone else: valid
 * signature, issuer, listing and status, the wrong subject. Pennant must not accept it, show no
 * claims and note no successful check. Real pod runtime host and wasm, real vc-kit.
 */

import { afterAll, beforeAll, expect, test } from "vitest";
import { put, readText, webid } from "../../mortgage/world.js";
import { attestationUrl } from "../../reusable-kyc/attestation.js";
import { readIdentityFile } from "../../reusable-kyc/card.js";
import {
  applyWithVerifiedIdentity,
  approveOneTimeRead,
  checkVerifiedIdentity,
  getAttestation,
} from "../../reusable-kyc/journey.js";
import { resignAbout } from "../rebind.js";
import { createHarness, type Harness } from "./harness.js";

let h: Harness;

beforeAll(async () => {
  h = await createHarness();
}, 180_000);

afterAll(() => h?.stop());

test("Pennant refuses a genuinely signed attestation that is not about Alex", async () => {
  await getAttestation(h.world());
  const requestUrl = await applyWithVerifiedIdentity(h.world());
  await h.runner.idle();
  await approveOneTimeRead(h.world(), requestUrl, h.grantOneTime);
  expect(h.errors).toEqual([]);

  const world = h.world();
  const url = attestationUrl(world);
  const alex = h.host.fetchAs("alex");
  const theirs = await resignAbout(
    world,
    "bank",
    await readText(alex, url),
    url,
    "kyc-attestation-credential",
    webid(world, "maya"),
  );
  await put(alex, url, theirs.body, "text/turtle");
  const before = h.log.length;

  const verified = await checkVerifiedIdentity(world);
  expect(verified.result.verified).toBe(false);
  expect(verified.result.errors.map((error) => error.code)).toEqual(["SUBJECT_MISMATCH"]);
  // Every other gate passed: only the binding failed.
  expect(verified.result.gates).toEqual({
    content: false,
    list: true,
    listed: true,
    signature: true,
    status: true,
  });
  expect(verified.claims).toBeUndefined();
  // Nothing is filed, so the application stays at the identity step.
  expect((await readIdentityFile(world)).claims).toBeUndefined();
  expect(
    h.log.slice(before).filter((entry) => entry.source === "app" && entry.kind === "verified"),
  ).toEqual([]);
}, 180_000);
