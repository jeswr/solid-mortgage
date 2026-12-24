// AUTHORED-BY Claude Opus 5.6
/** What Wrenfield's claims page and claims desk share: its world, its claim record, small views. */
import { refusalOf } from "@mortgage/content/mortgage/reads";
import { motorClaimWorld } from "@mortgage/content/motor-claim/browser";
import { PHOTOS } from "@mortgage/content/motor-claim/facts";
import type { ClaimCase } from "@mortgage/data-model";
import { createPodHooks } from "@mortgage/demo-kit/react";
import { note, onEvent, onReset, podFetch, ready, setDay } from "@mortgage/pod-runtime";
import { type ReactNode, useEffect, useRef } from "react";

export const ME = "insurer" as const;

export const { useAction, usePodState } = createPodHooks({
  events: { onEvent, onReset },
  refusalOf,
});

export const journey = () => import("@mortgage/content/motor-claim/journey");

/** A world acting as Wrenfield; with a day, the demo clock moves there first. */
export const insurerWorld = (day?: number) =>
  motorClaimWorld({ note, podFetch, ready, setDay }, ME, day);

/** Wrenfield's own claim record, from its own pod. */
export async function loadCase(): Promise<ClaimCase | undefined> {
  return (await journey()).readInsurerCase(await insurerWorld());
}

export type ActionState = ReturnType<typeof useAction>["outcome"];

export function ActionProblem({ outcome, what }: { outcome: ActionState; what: string }) {
  if (outcome.state === "refused") {
    return (
      <div className="refusal" role="status">
        <strong>Refused by Alex's data vault</strong>
        <p>{what}</p>
      </div>
    );
  }
  if (outcome.state === "error") {
    return (
      <p role="alert" className="error">
        {outcome.message}
      </p>
    );
  }
  return null;
}

/** An action's result. It scrolls into view when it appears, so the visitor sees what happened. */
export function Result({ title, children }: { title: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // In braces: some browsers return a promise here, which React would take for a clean-up.
  useEffect(() => {
    box.current?.scrollIntoView?.({ block: "center" });
  }, []);
  return (
    <div className="success" role="status" ref={box}>
      <strong>{title}</strong>
      <p>{children}</p>
    </div>
  );
}

export const day = (date: Date) =>
  date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

export const dayAndTime = (date: Date) =>
  date.toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    timeZone: "UTC",
  });

const photoSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export function Photos({ photos }: { photos: readonly { url: string; svg: string }[] }) {
  return (
    <ul className="mc-photos" aria-label="Photos read from Alex's vault">
      {photos.map((photo) => {
        const caption = PHOTOS.find((known) => photo.url.endsWith(known.file))?.caption ?? "Photo";
        return (
          <li key={photo.url}>
            <img src={photoSrc(photo.svg)} alt={caption} />
            <span>{caption}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** A list of answered checks, each with a tick or a cross and the word. */
export function Checks({
  checks,
  label,
}: {
  checks: readonly { readonly label: string; readonly ok: boolean }[];
  label: string;
}) {
  return (
    <ul className="mc-ticks" aria-label={label}>
      {checks.map((check) => (
        <li key={check.label} className={check.ok ? "ok" : "bad"}>
          <span aria-hidden="true">{check.ok ? "✓" : "✕"}</span>
          {check.label}
          <span className="mc-sr">{check.ok ? ": yes" : ": no"}</span>
        </li>
      ))}
    </ul>
  );
}
