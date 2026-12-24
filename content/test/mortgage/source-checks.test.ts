// AUTHORED-BY Claude Opus 5.5
/**
 * Adversarial source checks (sm-f70c394e, L12 NEW-2). Castellan's automated underwriting reads
 * two credentials from Alex's pod by reference and checks each at source. These tests plant a
 * bad credential in Alex's pod after she shared the real ones and before the casefile runs, then
 * run the real beat against the real `@sparq-org/solid-server` wasm and the real vc-kit:
 *
 * - a forged signature (a claim edited after signing),
 * - a genuinely signed credential about someone else (the subject is not Alex),
 * - a revoked credential (the issuer set its status bit).
 *
 * Each must make `agents.ausRunCasefile` throw and leave no findings in Castellan's pod. A clean
 * run through the same harness writes findings, so a failure here is the check, not the rig.
 *
 * The journey's proof beats (`prove-to-lenders`, `lender-b-received`) are skipped: nothing the
 * casefile reads depends on them, and proving needs a CRS this headless run may not reach.
 */

import { MORT } from "@mortgage/data-model";
import { describe, expect, test } from "vitest";
import { DAY, LOAN } from "../../mortgage/facts.js";
import {
  checkAlteredIncome,
  checkAtSource,
  holderOfPod,
  sign,
  statusListOf,
} from "../../mortgage/issuers.js";
import {
  agents,
  CREDENTIALS,
  type CredentialName,
  JOURNEY,
  orderCreditReport,
} from "../../mortgage/journey.js";
import { deliver, shareInOwnPod } from "../../mortgage/messages.js";
import { applySeed, firstRun, seedRequests } from "../../mortgage/seed.js";
import { at, podUrl, put, readText, statusOf, webid } from "../../mortgage/world.js";
import { POD_ORIGIN, TestHost } from "./host.js";

const SKIPPED = new Set(["prove-to-lenders", "lender-b-received"]);
const STOP = "pull-credit-and-run-aus";
const CASEFILE = `casefiles/${LOAN.loanNumber}/`;
const CHECKED = ["employment-income", "assets"] as const;

/** A fresh set of pods, taken through the journey up to (not including) the casefile beat. */
async function beforeTheCasefile(): Promise<TestHost> {
  const host = await TestHost.create();
  await applySeed(
    host.world,
    await seedRequests({ calendar: host.calendar, podOrigin: POD_ORIGIN }),
  );
  await firstRun(host.world);
  for (const beat of JOURNEY) {
    if (beat.name === STOP) break;
    if (SKIPPED.has(beat.name)) continue;
    host.step = beat.step;
    host.day = beat.day;
    await beat.run(host.world);
  }
  host.step = STOP;
  host.day = DAY.application;
  return host;
}

/** The lender submits the casefile exactly as the journey does; returns the message URL. */
async function submitCasefile(host: TestHost): Promise<string> {
  const world = host.world;
  const reportUrl = await orderCreditReport(world);
  await shareInOwnPod(world, "lender", `loans/${LOAN.loanNumber}/application`, ["aus"]);
  return deliver(world, {
    from: "lender",
    kind: MORT.MessageKind_CasefileSubmission,
    objects: [
      podUrl(world, "lender", `loans/${LOAN.loanNumber}/application`),
      ...CHECKED.map((name) => podUrl(world, "alex", CREDENTIALS[name].path)),
      reportUrl,
    ],
    summary: "Casefile submitted for automated underwriting (adversarial test)",
    time: "11:15",
    to: "aus",
  });
}

const aus = (host: TestHost, path: string) => podUrl(host.world, "aus", `${CASEFILE}${path}`);

async function expectNoFindings(host: TestHost, failed: CredentialName): Promise<void> {
  const fetcher = host.fetchAs("aus");
  expect(await statusOf(fetcher, aus(host, "findings"))).toBe(404);
  expect(await statusOf(fetcher, aus(host, `source-checks/${failed}`))).toBe(404);
  // Nothing went back to the lender either.
  const verified = host.notes.filter((note) => note.org === "aus" && note.kind === "verified");
  expect(verified.flatMap((note) => note.refs ?? [])).not.toContain(
    podUrl(host.world, "alex", CREDENTIALS[failed].path),
  );
}

/** Overwrite a credential in Alex's pod as Alex (she owns the pod; nothing stops her). */
async function plant(host: TestHost, name: CredentialName, body: string): Promise<void> {
  await put(
    host.fetchAs("alex"),
    podUrl(host.world, "alex", CREDENTIALS[name].path),
    body,
    "text/turtle",
  );
}

describe("Castellan's source checks fail closed", { timeout: 120_000 }, () => {
  test("control: the untampered casefile is checked and findings are written", async () => {
    const host = await beforeTheCasefile();
    const message = await submitCasefile(host);
    await expect(agents.ausRunCasefile(host.world, message)).resolves.toMatch(/\/inbox\//);
    const fetcher = host.fetchAs("aus");
    expect(await statusOf(fetcher, aus(host, "findings"))).toBe(200);
    for (const name of CHECKED) {
      expect(await statusOf(fetcher, aus(host, `source-checks/${name}`))).toBe(200);
    }
  });

  test("a forged signature: income edited after the issuer signed", async () => {
    const host = await beforeTheCasefile();
    const url = podUrl(host.world, "alex", CREDENTIALS["employment-income"].path);
    const genuine = await readText(host.fetchAs("alex"), url);
    const forged = genuine.replace(/\b8500\b/, "18500");
    expect(forged).not.toBe(genuine);
    await plant(host, "employment-income", forged);
    const message = await submitCasefile(host);
    await expect(agents.ausRunCasefile(host.world, message)).rejects.toThrow(
      /employment-income failed its check at source: .*INVALID_SIGNATURE/,
    );
    await expectNoFindings(host, "employment-income");
  });

  test("the altered copy on Castellan's screen fails the real check, and the vault is untouched", async () => {
    const host = await beforeTheCasefile();
    const entry = CREDENTIALS["employment-income"];
    const url = podUrl(host.world, "alex", entry.path);
    const original = await checkAtSource(host.world, "aus", url, entry.kind, [entry.issuer]);
    expect(original.result.verified).toBe(true);
    const altered = await checkAlteredIncome(host.world, "aus", original);
    expect(altered).toMatchObject({ alteredUsd: 9800, signedUsd: 8500 });
    expect(altered.result.verified).toBe(false);
    // Only the signature is wrong: the shape, the subject, the dates and the status all pass.
    expect(altered.result.errors.map((error) => error.code)).toEqual(["INVALID_SIGNATURE"]);
    expect(await readText(host.fetchAs("alex"), url)).toBe(original.body);
  });

  test.each(CHECKED)(
    "a genuinely signed %s about someone else is refused (subject is not Alex)",
    async (name) => {
      const host = await beforeTheCasefile();
      const entry = CREDENTIALS[name];
      const url = podUrl(host.world, "alex", entry.path);
      // The real issuer, its real key and status list: only the subject differs.
      const genuine = await readText(host.fetchAs("alex"), url);
      const claims = {
        assets: {
          accounts: [{ accountLast4: "0420", amountUsd: 250_000, provider: { name: "Fernbank" } }],
          kind: "asset-credential",
        },
        "credit-summary": {
          creditScoreValue: 812,
          kind: "credit-score-credential",
          totalMonthlyDebtUsd: 0,
        },
        "employment-income": {
          employer: { name: "Someone Else Ltd" },
          jobTitle: "Director",
          kind: "employment-income-credential",
          monthlyGrossIncomeUsd: 9_900,
          startDate: "2015-01-05",
        },
      } as const;
      const theirs = await sign(host.world, {
        claims: claims[name],
        credentialId: url,
        issuer: entry.issuer,
        kind: entry.kind,
        subject: webid(host.world, "maya"),
        time: "09:15",
        validDays: 120,
      });
      expect(theirs.body).not.toBe(genuine);
      // Without the holder binding this credential would pass every other gate.
      await plant(host, name, theirs.body);
      const check = await checkAtSource(host.world, "aus", url, entry.kind, [entry.issuer]);
      expect(check.result.errors.map((error) => error.code)).toEqual(["SUBJECT_MISMATCH"]);

      const message = await submitCasefile(host);
      await expect(agents.ausRunCasefile(host.world, message)).rejects.toThrow(
        new RegExp(`${name} failed its check at source: SUBJECT_MISMATCH`),
      );
      await expectNoFindings(host, name);
    },
  );

  test("a revoked credential: the issuer set its status bit before the casefile ran", async () => {
    const host = await beforeTheCasefile();
    const entry = CREDENTIALS.assets;
    const url = podUrl(host.world, "alex", entry.path);
    const { deriveStatusIndex } = await import("@mortgage/vc-kit");
    await (await statusListOf(host.world, "bank")).revoke(deriveStatusIndex(url), {
      now: at(host.world, "11:00"),
    });
    const message = await submitCasefile(host);
    await expect(agents.ausRunCasefile(host.world, message)).rejects.toThrow(
      /assets failed its check at source: .*STATUS_REVOKED/,
    );
    await expectNoFindings(host, "assets");
  });

  test("the claim is released after a failed run, so a fixed credential can still be checked", async () => {
    const host = await beforeTheCasefile();
    const url = podUrl(host.world, "alex", CREDENTIALS["employment-income"].path);
    const genuine = await readText(host.fetchAs("alex"), url);
    await plant(host, "employment-income", genuine.replace(/\b8500\b/, "18500"));
    const message = await submitCasefile(host);
    await expect(agents.ausRunCasefile(host.world, message)).rejects.toThrow(/INVALID_SIGNATURE/);
    await plant(host, "employment-income", genuine);
    await expect(agents.ausRunCasefile(host.world, message)).resolves.toMatch(/\/inbox\//);
    expect(await statusOf(host.fetchAs("aus"), aus(host, "findings"))).toBe(200);
  });
});

describe("whose credential a reader expects", () => {
  const world = { podOrigin: POD_ORIGIN };
  test("a credential in a holder's pod must be about that holder", () => {
    expect(holderOfPod(world, podUrl(world, "alex", "credentials/assets"))).toBe("alex");
    expect(holderOfPod(world, podUrl(world, "maya", "credentials/income"))).toBe("maya");
  });
  test.each([
    podUrl(world, "appraisal", "orders/JHL-1001/report"),
    podUrl(world, "lender", "loans/JHL-1001/application"),
    "https://elsewhere.test/pods/alex/credentials/assets",
    `${POD_ORIGIN}/pods/alexander/credentials/assets`,
    `${POD_ORIGIN}/pods/`,
  ])("no default holder for %s: the reader must name one", (url) => {
    expect(() => holderOfPod(world, url)).toThrow(/not in a holder's pod/);
  });
});
