// AUTHORED-BY GPT-6.3 Astra
import { AUTOPAY, LOAN } from "@mortgage/content/mortgage/facts";
import { appUrl } from "@mortgage/demo-kit/urls";
import { useState } from "react";
import { Link } from "wouter";
import { ordinal, usd } from "../explain.ts";
import { readAutopay } from "../pod-data.ts";
import { usePodData, useWallet } from "../runtime.tsx";
import { Loading, Problem } from "./ui.tsx";

/** Never a tour target. Only Alex can give or cancel this payment instruction. */
export function Autopay({ sharing }: { sharing: boolean }) {
  const { run } = useWallet();
  const { data: mandate, error, loading } = usePodData(readAutopay);
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<unknown>();

  async function change(enable: boolean) {
    setBusy(true);
    setFailure(undefined);
    try {
      const { turnOnAutopay, cancelAutopay } = await import("@mortgage/content/mortgage/journey");
      await run(enable ? turnOnAutopay : cancelAutopay);
      setManual(!enable);
    } catch (caught) {
      setFailure(caught);
    } finally {
      setBusy(false);
    }
  }

  if (error !== undefined) return <Problem error={error} />;
  if (mandate === undefined) return <Loading what="your payment choice" />;
  if (!sharing && !mandate) return null;
  return (
    <section className="card" aria-labelledby="autopay-heading">
      <h2 id="autopay-heading">Autopay with Marigold</h2>
      <p role="status">
        <strong>{mandate ? "Autopay is on" : "Autopay is off"}</strong>
        {!mandate && manual ? ". Make each payment yourself." : null}
      </p>
      {mandate ? (
        <>
          <p>
            {usd(mandate.amountUsd ?? LOAN.estimatedTotalMonthlyPaymentUsd)} from {mandate.bankName}{" "}
            ··{mandate.accountLast4} on the {ordinal(mandate.debitDayOfMonth)} of each month.{" "}
            <Link href={`/papers/${AUTOPAY.path}?from=sharing`}>View instruction</Link>
          </p>
          <p>Cancel here to stop future debits. Your payments will still be due.</p>
          <button
            type="button"
            className="button ghost wide"
            disabled={busy || loading}
            onClick={() => change(false)}
          >
            {busy ? "Canceling…" : "Cancel autopay"}
          </button>
        </>
      ) : (
        <>
          <p>
            Allow Marigold to collect {usd(LOAN.estimatedTotalMonthlyPaymentUsd)} on the{" "}
            {ordinal(AUTOPAY.debitDayOfMonth)} of each month from {AUTOPAY.account.providerName} ··
            {AUTOPAY.account.accountLast4}? You can cancel here at any time.
          </p>
          <button
            type="button"
            className="button primary wide"
            disabled={busy || loading}
            onClick={() => change(true)}
          >
            {busy ? "Turning on…" : "Yes, turn on autopay"}
          </button>
          <button
            type="button"
            className="button ghost wide"
            disabled={busy}
            onClick={() => setManual(true)}
          >
            Pay manually
          </button>
        </>
      )}
      {failure !== undefined ? <Problem error={failure} /> : null}
      {sharing ? (
        <p>
          <a href={appUrl("servicer", "account")}>View Marigold account</a>
        </p>
      ) : null}
    </section>
  );
}
