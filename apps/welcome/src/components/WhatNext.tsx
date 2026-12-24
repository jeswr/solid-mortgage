// AUTHORED-BY Claude Opus 5.6
/**
 * The end of a watch page: the next demo about the same kind of work, or, where there is none,
 * passing this one on. The link is copied, never sent: the site sends nothing.
 */
import { useState } from "react";
import { Link } from "wouter";
import { type Demo, nextDemo, tourLength } from "../demos.ts";
import { homeSection } from "../site.ts";

type Copied = "no" | "yes" | "failed";

export function CopyLink({ demo }: { demo: Demo }) {
  const [copied, setCopied] = useState<Copied>("no");
  const url = new URL(`${import.meta.env.BASE_URL}watch/${demo.id}`, window.location.href).href;
  const copy = () => {
    // No clipboard on an insecure page or in some in-app browsers: show the link instead.
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(url))
      .then(
        () => setCopied("yes"),
        () => setCopied("failed"),
      );
  };
  return (
    <>
      <button type="button" className="button button--secondary" onClick={copy}>
        Copy the link for a colleague
      </button>
      <p role="status" className="what-next__status">
        {copied === "yes" ? "Link copied. Paste it into a message." : null}
        {copied === "failed" ? (
          <>
            Your browser would not copy it. The link is{" "}
            <span className="what-next__url">{url}</span>
          </>
        ) : null}
      </p>
    </>
  );
}

export function WhatNext({ demo }: { demo: Demo }) {
  const next = nextDemo(demo);
  return (
    <section className="what-next" aria-labelledby="what-next-title">
      <h2 id="what-next-title">
        {next === undefined ? "Know someone who should see this?" : "What next?"}
      </h2>
      {next === undefined ? (
        <p>
          This is the only demo about {demo.sectors.join(" and ").toLowerCase()} so far. Send it to
          a colleague, or join in and help choose the next one.
        </p>
      ) : (
        <p>
          Next demo: <Link href={`/watch/${next.id}`}>{next.title}</Link>, {tourLength(next)}. It is
          a separate story with its own fresh records.
        </p>
      )}
      <div className="what-next__actions">
        <CopyLink demo={demo} />
      </div>
      <p>
        <a href={homeSection("join")}>Join in: the weekly meeting and the forum</a>
      </p>
    </section>
  );
}
