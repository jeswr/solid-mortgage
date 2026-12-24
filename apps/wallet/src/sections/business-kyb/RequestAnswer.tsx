// AUTHORED-BY Claude Opus 5.6
/**
 * The answer to an organisation's request on Northwind's request pages (business KYB and the
 * equipment loan): Decline beside Approve, and what a no means. A declined request leaves the
 * inbox. It does not come straight back; the visitor can let the organisation ask again.
 */
import { useState } from "react";

export function AnswerButtons({
  busy,
  onApprove,
  onDecline,
  target,
}: {
  busy: boolean;
  onApprove: () => void;
  onDecline: () => void;
  /** The Approve button's `data-tour` name. */
  target: string;
}) {
  const [pressed, setPressed] = useState<"approve" | "decline">();
  const on = (kind: "approve" | "decline", act: () => void) => () => {
    setPressed(kind);
    act();
  };
  return (
    <div className="actions answer">
      <button
        type="button"
        className="button ghost"
        disabled={busy}
        onClick={on("decline", onDecline)}
      >
        {busy && pressed === "decline" ? "Declining…" : "Decline"}
      </button>
      <button
        type="button"
        className="button primary"
        data-tour={target}
        disabled={busy}
        onClick={on("approve", onApprove)}
      >
        {busy && pressed === "approve" ? "Approving…" : "Approve"}
      </button>
    </div>
  );
}

export function Declined({
  busy,
  children,
  name,
  onAskAgain,
}: {
  busy: boolean;
  /** What the organisation does without the access. */
  children: string;
  name: string;
  onAskAgain: () => void;
}) {
  return (
    <div className="notice success" role="status" data-testid="wallet-declined">
      <strong>Declined</strong>
      <p>
        Nothing was shared with {name}. {children}
      </p>
      <button type="button" className="button ghost" disabled={busy} onClick={onAskAgain}>
        Let it ask again
      </button>
    </div>
  );
}
