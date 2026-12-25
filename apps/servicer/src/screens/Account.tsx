// AUTHORED-BY Claude Opus 5.5
import { AUTOPAY, LOAN } from "@mortgage/content/mortgage/facts";
import { ContactDetails, PaymentMandate } from "@mortgage/data-model";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { appUrl } from "@mortgage/demo-kit/urls";
import { ready, session } from "@mortgage/pod-runtime";
import type { DatasetCore } from "@rdfjs/types";
import { DataFactory } from "n3";
import { useEffect, useState } from "react";
import { hasWritten, usePodLog } from "../log.ts";
import { podUrl } from "../pods.ts";
import { usePodResource } from "../read.ts";
import {
  CONTACT_PATH,
  canRead,
  connection,
  longDate,
  MANDATE_PATH,
  mandateNamesUs,
  nextDebit,
  usd,
} from "../view.ts";
import { Outcome } from "./Outcome.tsx";
import { NotConnected, Shell } from "./Shell.tsx";

const asContact = (url: string, dataset: DatasetCore) =>
  new ContactDetails(url, dataset, DataFactory);
const asMandate = (url: string, dataset: DatasetCore) =>
  new PaymentMandate(url, dataset, DataFactory);

/** Today in the demo calendar, from the runtime. */
function useDemoToday(): string | undefined {
  const [today, setToday] = useState<string>();
  useEffect(() => {
    let live = true;
    ready().then(
      (info) => live && setToday(createDemoCalendar(info.dayOne).date(info.day)),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, []);
  return today;
}

function PaymentCard({ mandate, today }: { mandate?: PaymentMandate; today: string | undefined }) {
  const day = mandate?.debitDayOfMonth ?? AUTOPAY.debitDayOfMonth;
  return (
    <section className="panel payment" aria-labelledby="payment-heading">
      <h2 id="payment-heading">Next payment</h2>
      <p className="big">{usd(mandate?.amountUsd ?? LOAN.estimatedTotalMonthlyPaymentUsd)}</p>
      <p>{today ? `Due ${longDate(nextDebit(today, day))}` : `Due on day ${day} of each month`}</p>
      {mandate === undefined ? (
        <p>
          <strong>Autopay is off</strong>. Make each payment yourself or turn on autopay in your
          wallet.
        </p>
      ) : (
        <dl className="pairs">
          <div>
            <dt>Autopay from</dt>
            <dd>
              {mandate.bankName} •••• {mandate.accountLast4}
            </dd>
          </div>
          <div>
            <dt>Instruction set up</dt>
            <dd>{longDate(mandate.issued)}</dd>
          </div>
          <div>
            <dt>Pays</dt>
            <dd>
              {mandateNamesUs(mandate, session().webid)
                ? "Marigold Loan Servicing"
                : "Another servicer"}
            </dd>
          </div>
        </dl>
      )}
      <a href={appUrl("wallet", "sharing")}>Manage autopay in Cairn</a>
    </section>
  );
}

function ContactCard({ contact }: { contact: ContactDetails }) {
  const address = contact.address;
  return (
    <section className="panel" aria-labelledby="contact-heading">
      <h2 id="contact-heading">Where we reach you</h2>
      <dl className="pairs">
        <div>
          <dt>Mailing address</dt>
          <dd>
            {address.streetAddress}, {address.addressLocality}, {address.addressRegion}{" "}
            {address.postalCode}
          </dd>
        </div>
        {contact.telephone === undefined ? null : (
          <div>
            <dt>Phone</dt>
            <dd>{contact.telephone}</dd>
          </div>
        )}
        {[...contact.emails].map((email) => (
          <div key={email}>
            <dt>Email</dt>
            <dd>{email}</dd>
          </div>
        ))}
      </dl>
      <p className="source">
        Read from your data vault · profile/contact. When you update it there after the move, this
        page shows the new address. There is no form to send us.
      </p>
    </section>
  );
}

export function Account() {
  const log = usePodLog();
  const allowed = canRead(connection(log));
  const today = useDemoToday();
  const hasMandate = hasWritten(log, "alex", `/${MANDATE_PATH}`);
  const mandate = usePodResource(podUrl("alex", MANDATE_PATH), allowed && hasMandate, asMandate);
  const contact = usePodResource(podUrl("alex", CONTACT_PATH), allowed, asContact);
  return (
    <Shell page="Account">
      <section className="hero">
        <h1>Your account</h1>
        <p>
          Marigold has your loan terms. You control contact details and autopay in your data vault.
        </p>
      </section>
      {allowed ? (
        <div className="grid">
          {hasMandate ? (
            <Outcome read={mandate} what="your autopay instruction">
              {(value) => <PaymentCard mandate={value} today={today} />}
            </Outcome>
          ) : (
            <PaymentCard today={today} />
          )}
          <Outcome read={contact} what="your contact details">
            {(value) => <ContactCard contact={value} />}
          </Outcome>
        </div>
      ) : (
        <NotConnected />
      )}
    </Shell>
  );
}
