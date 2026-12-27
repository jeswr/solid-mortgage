// AUTHORED-BY Claude Opus 5.5
import { Link } from "wouter";
import { Screen } from "../App.tsx";
import { Icon } from "../components/Icon.tsx";
import { Empty, Field, Loading, OrgBadge, Problem } from "../components/ui.tsx";
import { labelOfPath, longDate, nameOfWebid } from "../explain.ts";
import { type CredentialCard, readCredentials, readMortgagePapers } from "../pod-data.ts";
import { usePodData } from "../runtime.tsx";

/** Loan and closing papers first, then the records that can be checked with their issuers. */
export function Documents() {
  const credentials = usePodData(readCredentials);
  const papers = usePodData(readMortgagePapers);
  return (
    <Screen title="Documents">
      {papers.error !== undefined ? <Problem error={papers.error} /> : null}
      {papers.data?.length ? (
        <section className="card" aria-labelledby="mortgage-papers">
          <h2 id="mortgage-papers">Mortgage papers</h2>
          <ul className="stack papers">
            {papers.data.map((path) => (
              <li key={path}>
                <Link href={`/papers/${path}?from=documents`}>
                  {labelOfPath(path)}
                  <Icon name="chevron-right" />
                </Link>
              </li>
            ))}
          </ul>
          <p>
            See <Link href="/inbox">Inbox</Link> for all deliveries and notices.
          </p>
        </section>
      ) : null}
      <h2>Signed records</h2>
      <p className="lede">
        Anyone you share a record with can check its signature with the issuer.
      </p>
      {credentials.error !== undefined ? <Problem error={credentials.error} /> : null}
      {credentials.data === undefined && credentials.error === undefined ? (
        <Loading what="your documents" />
      ) : null}
      {credentials.data?.length === 0 ? (
        <Empty>No signed documents yet. Organizations add them when you approve a request.</Empty>
      ) : null}
      <ul className="stack">
        {credentials.data?.map((card) => (
          <li key={card.name}>
            <Link href={`/documents/${card.name}`} className="credential">
              <OrgBadge webid={card.issuer} />
              <span className="credential-text">
                <span className="credential-title">{card.label}</span>
                <span className="muted">
                  {nameOfWebid(card.issuer)} ·{" "}
                  {card.coverage
                    ? `Coverage starts ${longDate(card.coverage.start)}`
                    : `from ${longDate(card.validFrom)}`}
                </span>
              </span>
              <Icon name="chevron-right" />
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

/** One credential: issuer, the signature check at source, dates and status. */
export function DocumentDetail({ name }: { name: string }) {
  const back = { href: "/documents", label: "Documents" };
  const credentials = usePodData(readCredentials, [name]);
  const card = credentials.data?.find((candidate) => candidate.name === name);
  return (
    <Screen title={card?.label ?? "Document"} back={back}>
      {credentials.error !== undefined ? <Problem error={credentials.error} /> : null}
      {credentials.data === undefined && credentials.error === undefined ? (
        <Loading what="the document" />
      ) : null}
      {credentials.data !== undefined && card === undefined ? (
        <Empty>This document is not in your data vault.</Empty>
      ) : null}
      {card !== undefined ? <CredentialFacts card={card} /> : null}
    </Screen>
  );
}

function CredentialFacts({ card }: { card: CredentialCard }) {
  const check = usePodData(
    async (world) => {
      // Loaded at the point of use: verification brings the signing library.
      const { checkAtSource } = await import("@mortgage/content/mortgage/issuers");
      return checkAtSource(world, world.holder, card.url, card.kind, [card.expectedIssuer]);
    },
    [card.url],
  );
  const result = check.data?.result;
  return (
    <>
      <section className="card">
        <div className="card-head">
          <OrgBadge webid={card.issuer} />
          <div>
            <h2>{nameOfWebid(card.issuer)}</h2>
            <p className="muted">Issuer</p>
          </div>
        </div>
        {card.summary === "" ? null : <p className="claim">{card.summary}</p>}
        <dl className="fields">
          {card.coverage ? (
            <>
              <Field label="Coverage starts">{longDate(card.coverage.start)}</Field>
              <Field label="Coverage ends">{longDate(card.coverage.end)}</Field>
            </>
          ) : null}
          <Field label={card.coverage ? "Proof issued" : "Valid from"}>
            {longDate(card.validFrom)}
          </Field>
          <Field label={card.coverage ? "Proof valid until" : "Valid until"}>
            {card.validUntil === undefined ? "No end date" : longDate(card.validUntil)}
          </Field>
          <Field label="Where it lives">
            <code>/{card.path}</code>
          </Field>
        </dl>
      </section>
      <section className="card" aria-labelledby="check-heading" aria-live="polite">
        <h2 id="check-heading">
          <Icon name="seal" /> Checked with the issuer
        </h2>
        {check.error !== undefined ? <Problem error={check.error} /> : null}
        {check.data === undefined && check.error === undefined ? (
          <p className="loading" role="status">
            Checking the signature against the issuer's published key and status list…
          </p>
        ) : null}
        {result !== undefined ? (
          <ul className="checks">
            <li className={result.verified ? "ok" : "bad"}>
              <Icon name={result.verified ? "check" : "cross"} />
              {result.verified
                ? "Signature, issuer key, validity and status all check out."
                : "This document does not check out."}
            </li>
            {result.errors.map((error) => (
              <li key={`${error.code}-${error.message}`} className="bad">
                <Icon name="cross" /> {error.message}
              </li>
            ))}
            {card.statusList === undefined ? null : (
              <li className="muted">Status list: {new URL(card.statusList).pathname}</li>
            )}
          </ul>
        ) : null}
      </section>
    </>
  );
}
