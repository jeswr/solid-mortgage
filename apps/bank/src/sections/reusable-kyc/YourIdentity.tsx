// AUTHORED-BY Claude Opus 5.6
/**
 * Your identity (reusable-KYC demo, flows.md section 8, steps 1 and 6): what Alder Bank checked
 * about Alex, as a signed statement for Alex's data vault. Before anything is signed, the page
 * shows what the statement will say and one button. Once it is signed, the page shows the
 * statement in force, every earlier one with its state, and a way to report the ID lost, which
 * checks a replacement, signs the next statement and withdraws the last. Everything on the page
 * comes from the bank's own records and the claims it signs.
 */
import "./reusable-kyc.css";
import { refusalOf } from "@mortgage/content/mortgage/reads";
import type { World } from "@mortgage/content/mortgage/world";
import { ORGS } from "@mortgage/content/orgs";
import { reusableKycWorld } from "@mortgage/content/reusable-kyc/browser";
import { ACCOUNT_OPENED, ATTESTATION_VALID_DAYS, DAY } from "@mortgage/content/reusable-kyc/facts";
import { dayOfStep } from "@mortgage/content/reusable-kyc/mount";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { appUrl } from "@mortgage/demo-kit/urls";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { useEffect } from "react";
import { useTourStep } from "../../tour-step.ts";

const BANK = "bank" as const;
const org = ORGS[BANK];

const { useAction, usePodState } = createPodHooks({ events: { onEvent, onReset }, refusalOf });

/** The tour step's day, when the tour opened this page; otherwise the clock is left alone. */
const stepDay = () =>
  dayOfStep(new URLSearchParams(window.location.search).get("step") ?? undefined);

function bankWorld(day?: number): Promise<World> {
  return reusableKycWorld({ note, podFetch, ready, setDay }, BANK, day);
}

/** The journey functions, with the signing library's Buffer stand-in loaded first. */
async function journey() {
  await import("@mortgage/vc-kit/browser/buffer");
  return import("@mortgage/content/reusable-kyc/journey");
}

/** What a statement says: the claims Alder signs, as the page shows them. */
interface Contents {
  name: string;
  birthDate: string;
  address: string;
  checks: { method: string; date: string; description: string }[];
}

interface Issued extends Contents {
  version: number;
  signed: Date;
  until: Date;
}

interface View {
  /** What the first statement will say, before there is one. */
  draft: Contents;
  /** Newest first: only the first is in force. */
  issued: Issued[];
  /** Replaced, but not withdrawn: the page was closed between the two. */
  standing: number[];
}

const WHAT: Readonly<Record<string, string>> = {
  documentary: "Photo ID",
  "government-list": "Government lists",
  "non-documentary": "Address and tax number",
};

async function load(): Promise<View> {
  const world = await bankWorld(stepDay());
  const { attestationClaims, issuedVersions, readIssuance, stillStanding } = await import(
    "@mortgage/content/reusable-kyc/attestation"
  );
  const contents = (day: number, version: number): Contents => {
    const claims = attestationClaims({ ...world, day }, version);
    return {
      address: `${claims.address.streetAddress}, ${claims.address.addressLocality}, ${claims.address.addressRegion} ${claims.address.postalCode}`,
      birthDate: claims.birthDate,
      checks: [...claims.checks],
      name: claims.name,
    };
  };
  const issued: Issued[] = [];
  for (const version of await issuedVersions(world)) {
    const signed = (await readIssuance(world, version)).asOf;
    issued.unshift({
      ...contents(world.calendar.dayOf(signed), version),
      signed,
      until: new Date(signed.getTime() + ATTESTATION_VALID_DAYS * 24 * 60 * 60 * 1000),
      version,
    });
  }
  return {
    draft: contents(DAY.apply, 1),
    issued,
    // Asked on the day the ID is lost at the earliest: before it, the list of withdrawn records that
    // was signed that day is not valid yet, and this page would show an error instead.
    standing: await stillStanding({ ...world, day: Math.max(world.day, DAY.lost) }, "09:30"),
  };
}

const when = (date: Date) =>
  date.toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

const dateOf = (iso: string | Date) =>
  new Date(typeof iso === "string" ? `${iso}T00:00:00Z` : iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

function WhatItSays({ contents }: { contents: Contents }) {
  return (
    <>
      <dl className="kyc-says">
        <dt>Name</dt>
        <dd>{contents.name}</dd>
        <dt>Date of birth</dt>
        <dd>{dateOf(contents.birthDate)}</dd>
        <dt>Address</dt>
        <dd>{contents.address}</dd>
      </dl>
      <h3>What we checked</h3>
      <ul className="kyc-checks" aria-label="Checks this statement records">
        {contents.checks.map((check) => (
          <li key={check.method}>
            <strong>{WHAT[check.method] ?? check.method}</strong>
            <span>{dateOf(check.date)}</span>
            <span>{check.description}</span>
          </li>
        ))}
      </ul>
      <p className="kyc-not">
        <strong>Not in it:</strong> your tax number, a picture of your ID, or anything about your
        accounts.
      </p>
    </>
  );
}

function Failed({ state }: { state: { state: string; message?: string } }) {
  if (state.state !== "refused" && state.state !== "error") return null;
  return (
    <p role="alert" className="error">
      {state.state === "refused"
        ? "A data vault refused this request, so nothing was changed."
        : state.message}
    </p>
  );
}

export function YourIdentity() {
  useEffect(() => applyDocumentMeta(org, "Your identity"), []);
  const { outcome, reload } = usePodState(load, [BANK]);
  // On the tour the ID is lost the day after the application: reported sooner, the later steps would
  // work on the replacement. Someone looking around by themselves may report it at any time.
  const today = dayOfStep(useTourStep());
  const mayBeLost = today === undefined || today >= DAY.lost;
  const get = useAction();
  const lost = useAction();
  const view = outcome.state === "ok" ? outcome.value : undefined;
  const latest = view?.issued[0];
  const earlier = view?.issued.slice(1) ?? [];
  const unfinished = view !== undefined && view.standing.length > 0;
  const busy = get.outcome.state === "running" || lost.outcome.state === "running";
  const reportLost = () =>
    void lost.run(async () => {
      const { reportDocumentLost } = await journey();
      await reportDocumentLost(await bankWorld(DAY.lost));
      reload();
    });
  return (
    <div className="kyc">
      <h1>Your identity</h1>
      <p className="lede">
        We checked who you are when you opened your account on {dateOf(ACCOUNT_OPENED)}. Take a
        signed statement of our checks to another bank, instead of starting again.
      </p>
      {outcome.state === "loading" ? <p role="status">Reading our records…</p> : null}
      {outcome.state === "refused" || outcome.state === "error" ? <Failed state={outcome} /> : null}

      {latest !== undefined && earlier.length > 0 && !unfinished ? (
        <div role="status" className="kyc-ok">
          <strong>New statement signed. The old one is withdrawn.</strong>
          <p>
            We checked your replacement ID. Any organisation that relied on the old statement can
            see that it no longer stands.{" "}
            <a href={appUrl("card-issuer", "apply")}>See what Pennant does about it</a>
          </p>
        </div>
      ) : latest !== undefined ? (
        <div role="status" className="kyc-ok">
          <strong>Signed, and stored in your data vault.</strong>
          <p>Nobody else can read it until you say so.</p>
        </div>
      ) : null}

      {latest === undefined ? (
        <>
          <button
            type="button"
            className="primary kyc-main"
            data-tour="bank-kyc-get-attestation"
            disabled={busy || view === undefined}
            onClick={() =>
              void get.run(async () => {
                const { getAttestation } = await journey();
                await getAttestation(await bankWorld(DAY.apply));
                reload();
              })
            }
          >
            {get.outcome.state === "running" ? "Signing…" : "Get signed statement"}
          </button>
          <Failed state={get.outcome} />
          {view === undefined ? null : (
            <section className="kyc-statement draft" aria-labelledby="kyc-draft-heading">
              <h2 id="kyc-draft-heading">What it will say</h2>
              <WhatItSays contents={view.draft} />
            </section>
          )}
        </>
      ) : (
        <>
          {unfinished && !busy ? (
            <section className="kyc-lost" data-testid="bank-kyc-unfinished">
              <div>
                <h2>The old statement still stands</h2>
                <p>Your new statement is signed. Withdrawing the old one was interrupted.</p>
              </div>
              <button
                type="button"
                className="quiet"
                data-tour="bank-kyc-report-lost"
                onClick={reportLost}
              >
                Withdraw the old one
              </button>
            </section>
          ) : earlier.length > 0 || !mayBeLost ? null : (
            <section className="kyc-lost" aria-labelledby="kyc-lost-heading">
              <div>
                <h2 id="kyc-lost-heading">Lost your ID?</h2>
                <p>
                  We check your replacement, sign a new statement and withdraw the one below, so
                  nobody relies on an ID that someone else may have.
                </p>
              </div>
              <button
                type="button"
                className="quiet"
                data-tour="bank-kyc-report-lost"
                disabled={busy}
                onClick={reportLost}
              >
                {lost.outcome.state === "running" ? "Checking the replacement…" : "Report ID lost"}
              </button>
            </section>
          )}
          <Failed state={lost.outcome} />
          <section className="kyc-statement" aria-labelledby="kyc-statement-heading">
            <h2 id="kyc-statement-heading">Your identity statement</h2>
            <p className="kyc-state in-force" data-testid="bank-kyc-statement">
              <strong>In force.</strong> Signed {when(latest.signed)}. Good until{" "}
              {dateOf(latest.until)}, unless we withdraw it first.
            </p>
            <WhatItSays contents={latest} />
          </section>
          {earlier.map((statement) => (
            <section
              key={statement.version}
              className="kyc-statement withdrawn"
              data-testid="bank-kyc-withdrawn"
              aria-label={`Statement signed ${when(statement.signed)}`}
            >
              <p className="kyc-state">
                <strong>
                  {view?.standing.includes(statement.version) ? "Not withdrawn yet." : "Withdrawn."}
                </strong>{" "}
                Signed {when(statement.signed)}, on the photo ID you have reported lost.
              </p>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
