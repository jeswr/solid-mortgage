// AUTHORED-BY Claude Opus 5.6
/**
 * The answer to an organisation's request on Northwind's request pages (business KYB and the
 * equipment loan): Decline beside Approve, and what a no means. A declined request leaves the
 * inbox. It does not come straight back; the visitor can let the organisation ask again.
 */
import { appUrl } from "@mortgage/demo-kit/urls";
import { useEffect, useRef, useState } from "react";
import { endOnDecision, useTourStep } from "../../tour-link.ts";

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
  demo,
  inboxReady,
  name,
  onAskAgain,
  step,
}: {
  busy: boolean;
  /** What the organisation does without the access. */
  children: string;
  demo: "business-kyb" | "small-business-loan";
  /** The tab knows the refusal right away. Asking again needs the current inbox. */
  inboxReady: boolean;
  name: string;
  onAskAgain: () => void;
  step: string;
}) {
  const current = useTourStep();
  const resume = useRef<(() => Promise<void>) | undefined>(undefined);
  useEffect(() => {
    if (busy || current !== step) return;
    resume.current = endOnDecision({
      title: `Northwind declined ${name}'s request`,
      body: children,
      links: [
        { href: appUrl("welcome"), label: "All demos" },
        { href: appUrl("welcome", `watch/${demo}`), label: "Watch the full demo" },
      ],
    });
  }, [busy, current, step, children, demo, name]);
  const reconsider = () => {
    void resume.current?.();
    onAskAgain();
  };
  return (
    <div className="notice success" role="status" data-testid="wallet-declined">
      <strong>Declined</strong>
      <p>
        Nothing was shared with {name} through this request. {children}
      </p>
      <button
        type="button"
        className="button ghost"
        disabled={busy || !inboxReady}
        onClick={reconsider}
      >
        Let it ask again
      </button>
    </div>
  );
}
