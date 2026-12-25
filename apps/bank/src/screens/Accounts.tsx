// AUTHORED-BY Claude Opus 5.5
import { ACCOUNTS, BORROWER, CLOSING_ACCOUNT } from "@mortgage/content/mortgage/facts";
import { applyDocumentMeta } from "@mortgage/demo-kit/trust";
import { useEffect } from "react";
import { Link } from "wouter";
import { AccountCard, Balance, FigureTag } from "../components.tsx";
import { org } from "../org.ts";
import { useClosingWire } from "../pods.tsx";
import { bankDate, money, namedAccounts } from "../view.ts";

export const ACCOUNT_LIST = namedAccounts(ACCOUNTS);

/** Online banking home: Alex's two accounts. */
export function Accounts() {
  useEffect(() => applyDocumentMeta(org, "Accounts"), []);
  const wire = useClosingWire();
  const accounts = ACCOUNT_LIST.map((account) =>
    wire && account.last4 === CLOSING_ACCOUNT.accountLast4
      ? { ...account, balanceUsd: wire.balanceUsd }
      : account,
  );
  const total = accounts.reduce((sum, account) => sum + account.balanceUsd, 0);
  return (
    <div className="page">
      <header className="greeting">
        <p className="eyebrow">Welcome back</p>
        <h1>{BORROWER.name.split(" ")[0]}'s accounts</h1>
      </header>
      <section className="accounts" aria-label="Your accounts">
        {accounts.map((account) => (
          <AccountCard key={account.last4} account={account} />
        ))}
      </section>
      <section className="total" aria-labelledby="total-heading">
        <h2 id="total-heading">Total across your accounts</h2>
        <Balance amount={total} label="Total" />
        <FigureTag />
      </section>
      {wire ? (
        <aside className="offer" aria-labelledby="wire-heading">
          <h2 id="wire-heading">Your closing payment</h2>
          <p>
            On {bankDate(wire.date)}, you sent {money(-wire.amountUsd)} from Reserve Savings to
            Sextant Title &amp; Escrow.
          </p>
          <Link href={`/accounts/${CLOSING_ACCOUNT.accountLast4}`}>View the wire</Link>
        </aside>
      ) : (
        <aside className="offer" aria-labelledby="proof-heading">
          <h2 id="proof-heading">Buying a home?</h2>
          <p>
            Lenders ask for proof of funds. Instead of downloading statements, send a verified
            account summary to your data vault. It shows balances, not transactions.
          </p>
          <Link href="/share" className="button">
            Share a verified account summary
          </Link>
        </aside>
      )}
    </div>
  );
}
