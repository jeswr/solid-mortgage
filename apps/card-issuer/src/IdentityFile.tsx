// AUTHORED-BY Claude Opus 5.6
/**
 * Pennant's identity file for the application, as its reviewer sees it: what it relied on Alder
 * Bank for and how old each check is, what Pennant does itself, what it must keep, and who answers
 * if the bank was wrong. Every value comes from the signed statement and the records in Pennant's
 * own data vault; the sanctions screening is a real comparison with a made-up list. The rule's
 * wording was checked against 31 CFR 1020.220 and its adopting notice (68 FR 25090).
 */
import type { StatementClaims } from "@mortgage/content/reusable-kyc/card";
import { RELIANCE, REVIEWER, SCHEME, type Screening } from "@mortgage/content/reusable-kyc/facts";
import type { ReactNode } from "react";

/** An ISO day as "Oct 22, 2026". */
export const dayText = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

export const timeText = (date: Date) =>
  date.toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

const CHECKED: Readonly<Record<string, string>> = {
  Documentary: "Photo ID",
  GovernmentList: "Government lists",
  NonDocumentary: "Address and tax number",
};

export interface IdentityFileProps {
  readonly claims: StatementClaims;
  readonly checkedAt: Date;
  readonly certifiedOn: string;
  readonly screening: Screening;
  /** When Pennant found the statement withdrawn, if it has. */
  readonly withdrawnAt?: Date;
  /** The "Ask again" control and its answer. */
  readonly children: ReactNode;
}

export function IdentityFile({
  claims,
  checkedAt,
  certifiedOn,
  screening,
  withdrawnAt,
  children,
}: IdentityFileProps) {
  const gates: readonly { key: string; label: string; ok: string; failed?: string }[] = [
    { key: "signature", label: "Signed by Alder Bank", ok: "Yes. Nobody has altered it" },
    {
      key: "status",
      label: "Still stands",
      ok: `Yes. Alder had not withdrawn it on ${timeText(checkedAt)}`,
      ...(withdrawnAt === undefined
        ? {}
        : { failed: `No. Withdrawn by Alder, found on ${timeText(withdrawnAt)}` }),
    },
    { key: "subject", label: "About this applicant", ok: `Yes: ${claims.name}` },
    {
      key: "listed",
      label: "Covered by an agreement",
      ok: `Yes: ${SCHEME.agreement}, ${SCHEME.name}`,
    },
  ];
  return (
    <section className="panel inside" aria-labelledby="record-heading" data-testid="card-record">
      <p className="inside-tag">Inside Pennant. An applicant would not see this part</p>
      <h2 id="record-heading">Identity file: {claims.name}</h2>
      <p className="muted small">
        Reviewer: {REVIEWER.name}, {REVIEWER.role} (fictional)
      </p>

      <ul className="gates" aria-label="What Pennant checked">
        {gates.map((gate) => (
          <li
            key={gate.key}
            className={gate.failed === undefined ? "pass" : "fail"}
            data-gate={gate.key}
          >
            <strong>{gate.label}</strong>
            <span>{gate.failed ?? gate.ok}</span>
          </li>
        ))}
      </ul>

      <h3>What Alder Bank checked, and when</h3>
      <ul className="facts">
        {claims.checks.map((check) => (
          <li key={`${check.method}-${check.date}`}>
            <strong>
              {CHECKED[check.method] ?? check.method}, {dayText(check.date)}
            </strong>
            <span>{check.description}</span>
          </li>
        ))}
      </ul>
      {claims.validUntil === undefined ? null : (
        <p className="small muted">
          Pennant accepts the statement until {dayText(claims.validUntil)}, unless Alder withdraws
          it first.
        </p>
      )}

      <h3>What Pennant still does itself</h3>
      <ul className="facts">
        <li>
          <strong>Asks for the tax number</strong>
          <span>Required from every applicant. Alder's statement leaves it out</span>
        </li>
        <li data-testid="card-screening">
          <strong>Screens for sanctions</strong>
          <span>
            {screening.matches.length === 0
              ? `No match. Compared with ${screening.compared} made-up names (simulated list)`
              : `Possible match: ${screening.matches.join(", ")} (simulated list)`}
          </span>
        </li>
        <li>
          <strong>Decides on credit, and watches the account</strong>
          <span>Neither can be left to Alder's identity check</span>
        </li>
      </ul>

      <h3>What Pennant keeps</h3>
      <ul className="facts">
        <li>
          <strong>The signed statement</strong>
          <span>
            Name, date of birth and address. Kept until {RELIANCE.keepYears} years after the account
            closes or goes dormant
          </span>
        </li>
        <li>
          <strong>The record of these checks</strong>
          <span>Kept for {RELIANCE.keepYears} years after it is made</span>
        </li>
        <li>
          <strong>No picture of the ID</strong>
          <span>Pennant never received one</span>
        </li>
      </ul>

      <section
        className="liability"
        data-testid="card-liability"
        aria-labelledby="liability-heading"
      >
        <h3 id="liability-heading">If Alder got it wrong, who answers?</h3>
        <p>
          <strong>
            Alder answers for its own checks, and Pennant is not held responsible, if relying on
            them was reasonable and their contract and yearly certificate are in place.
          </strong>
        </p>
        <details>
          <summary>The rule, the contract and the certificate</summary>
          <p>
            A bank may rely on another institution's identity checks if relying on them is
            reasonable, the other institution is federally regulated and runs an
            anti-money-laundering program, and a contract makes it certify every year that it does
            the checks. Then, the regulators said when they adopted the rule, the relying bank is
            not held responsible for the other's failure. If any of that is missing, Pennant answers
            for it alone.
          </p>
          <dl className="claims">
            <dt>Contract</dt>
            <dd>
              {SCHEME.agreement}, {SCHEME.name} (fictional)
            </dd>
            <dt>Alder's last certificate</dt>
            <dd>{dayText(certifiedOn)}, due every year (fictional)</dd>
            <dt>Rule</dt>
            <dd>
              <a href={RELIANCE.ruleUrl}>{RELIANCE.rule}</a>
            </dd>
          </dl>
          <p className="small muted">
            In this story Pennant and Alder are both federally regulated banks. This is a
            demonstration, not legal advice.
          </p>
        </details>
      </section>
      {children}
    </section>
  );
}
