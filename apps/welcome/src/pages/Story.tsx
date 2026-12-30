// AUTHORED-BY Claude Opus 5.5
/**
 * `/welcome/story/mortgage`: the mortgage demo summarised before it is shown. Six stages, then the
 * same journey from each party's side: what it did, what it saw, and what it never saw.
 */
import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowIcon } from "../components/icons.tsx";
import { demoById, tourLength } from "../demos.ts";
import { shortTourUrl, startTourFresh, tourUrl } from "../demos-links.ts";
import { applyMeta } from "../site.ts";
import { MORTGAGE_PERSPECTIVES, MORTGAGE_STAGES } from "../story-mortgage.ts";

export function Story() {
  useEffect(() => applyMeta("Buying a home: the story"), []);
  const demo = demoById("mortgage");
  return (
    <div className="page">
      <div className="page__inner">
        <p className="breadcrumb">
          <Link href="/">All demos</Link>
        </p>
        <header className="page__header">
          <p className="eyebrow">Before you start</p>
          <h1>Buying a home: the story</h1>
          <p className="page__lead">
            Alex Rivera buys 14 Larch Lane for $425,000 with a mortgage. Alex uses the Cairn wallet
            to manage a personal data vault, called a Solid pod. The full tour’s access log counts
            11 fictional organizations besides Cairn. Two of them, Copperfield and Marlow County,
            never open Alex’s vault.
          </p>
        </header>

        <section className="story-section" aria-labelledby="story-stages">
          <h2 id="story-stages">What happens, in six stages</h2>
          <ol className="story-stages">
            {MORTGAGE_STAGES.map((stage) => (
              <li key={stage.title} className="story-stage">
                <h3>{stage.title}</h3>
                <p>{stage.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="story-section" aria-labelledby="story-eyes">
          <h2 id="story-eyes">Through each party's eyes</h2>
          <p>
            Follow Alex and seven of the organizations through the loan. See which records each one
            uses and which stay private.
          </p>
          <ul className="perspectives">
            {MORTGAGE_PERSPECTIVES.map((party) => (
              <li key={party.name} className="perspective">
                <h3 className="perspective__name">{party.name}</h3>
                <p className="perspective__role">{party.role}</p>
                <dl>
                  <dt>Did</dt>
                  <dd>{party.did}</dd>
                  <dt>Saw</dt>
                  <dd>{party.saw}</dd>
                  <dt>Never saw</dt>
                  <dd>{party.neverSaw}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </section>

        <section className="story-section" aria-labelledby="story-takeaways">
          <h2 id="story-takeaways">What to look for</h2>
          <ul className="story-takeaways">
            <li>
              <strong>One source.</strong> Juniper and Castellan check the same signed records in
              the vault. Alex uploads no documents. Juniper keeps copies in the loan file.
            </li>
            <li>
              <strong>Limited access.</strong> Each grant says which records an organization can
              use, why and when access ends. Some permissions end as soon as the job is done.
            </li>
            <li>
              <strong>An audit trail.</strong> The Solid Lens shows who reads or writes a record and
              who gets turned away. The access log at the end sums up the journey.
            </li>
          </ul>
        </section>

        {demo?.tour === undefined ? null : (
          <>
            <p className="watch__try">
              <a
                href={tourUrl(demo.tour)}
                onClick={startTourFresh}
                onAuxClick={startTourFresh}
                className="button button--primary"
              >
                Start the guided tour <ArrowIcon />
              </a>{" "}
              <a
                href={shortTourUrl(demo.tour)}
                onClick={startTourFresh}
                onAuxClick={startTourFresh}
                className="button button--secondary"
              >
                Take the short version
              </a>
            </p>
            <p className="page__meta">
              The full tour is {tourLength(demo)}. You can also{" "}
              <Link href="/watch/mortgage">watch the video</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
