// AUTHORED-BY Claude Opus 5.5
import { LoanTransferNotice } from "@mortgage/data-model";
import type { DatasetCore } from "@rdfjs/types";
import { DataFactory } from "n3";
import { Link } from "wouter";
import { usePodLog } from "../log.ts";
import { podUrl } from "../pods.ts";
import { usePodResource } from "../read.ts";
import { connection, longDate, TRANSFER_NOTICE_PATH } from "../view.ts";
import { Outcome } from "./Outcome.tsx";
import { Shell } from "./Shell.tsx";

const asNotice = (url: string, dataset: DatasetCore) =>
  new LoanTransferNotice(url, dataset, DataFactory);

function NoticeCard({ notice }: { notice: LoanTransferNotice }) {
  return (
    <article className="panel notice" aria-labelledby="notice-heading">
      <p className="kicker">Delivered to your data vault · {longDate(notice.issued)}</p>
      <h2 id="notice-heading">{notice.name}</h2>
      {notice.description === undefined ? null : <p>{notice.description}</p>}
      <dl className="pairs">
        <div>
          <dt>Effective</dt>
          <dd>{longDate(notice.transferEffectiveDate)}</dd>
        </div>
        <div>
          <dt>From</dt>
          <dd>{notice.transferorName}</dd>
        </div>
        <div>
          <dt>To</dt>
          <dd>{notice.transfereeName}</dd>
        </div>
        {notice.paymentProtectionEnds === undefined ? null : (
          <div>
            <dt>Late-fee protection until</dt>
            <dd>{longDate(notice.paymentProtectionEnds)} (inclusive)</dd>
          </div>
        )}
        {notice.telephone === undefined ? null : (
          <div>
            <dt>Call us</dt>
            <dd>{notice.telephone}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}

export function Welcome() {
  const log = usePodLog();
  const state = connection(log);
  const notice = usePodResource(
    podUrl("alex", TRANSFER_NOTICE_PATH),
    state === "connected",
    asNotice,
  );
  return (
    <Shell>
      <section className="hero">
        <h1>Welcome to Marigold, Alex</h1>
        <p>
          {state === "awaiting-notice"
            ? "Juniper has not announced a servicing transfer. Follow the payment instructions from your current servicer."
            : state === "ready"
              ? "Juniper has announced the transfer. Follow its notice for the date to start paying Marigold. Your loan terms stay the same."
              : "Marigold services your mortgage. The transfer changes where you send payments. Your loan terms stay the same."}
        </p>
      </section>
      {state === "connected" ? (
        <Outcome read={notice} what="your transfer notice">
          {(value) => <NoticeCard notice={value} />}
        </Outcome>
      ) : state === "ended" ? (
        <section className="panel">
          <h2>Vault access ended</h2>
          <p>
            You still have your notices in the vault. Your loan and payment obligations continue.
          </p>
        </section>
      ) : (
        <section className="panel">
          <h2>Your welcome notice</h2>
          <p>
            Connecting your vault is optional. It lets you keep both transfer notices together. The
            change of servicer and the notices do not depend on your permission to share data.
          </p>
          <Link href="/connect" className="button">
            {state === "awaiting-notice" ? "See how to start" : "Connect your data vault"}
          </Link>
        </section>
      )}
    </Shell>
  );
}
