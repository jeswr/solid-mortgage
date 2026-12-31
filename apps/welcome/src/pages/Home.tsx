// AUTHORED-BY Claude Opus 5.5
/**
 * The front door (design.md §e). A visitor with a minute finds the demo about their work first; what
 * Solid is, the adoption story, the apps and the honesty table follow the demos.
 */

import { ORGS } from "@mortgage/content/orgs";
import { ORG_SLUGS } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { Link } from "wouter";
import { useSearch } from "wouter/use-browser-location";
import { QuestionsLink } from "../components/Answers.tsx";
import { DemoCard } from "../components/DemoCard.tsx";
import { DEMOS_TITLE_ID, HeroFinder, ListFinder, showCard } from "../components/Finder.tsx";
import {
  CheckIcon,
  ExternalIcon,
  HomeIcon,
  MaskIcon,
  MoveIcon,
  PillIcon,
  ShieldIcon,
} from "../components/icons.tsx";
import { Launcher } from "../components/Launcher.tsx";
import { PodDiagram } from "../components/PodDiagram.tsx";
import {
  ADOPTION_LEAD,
  EXPLAINER,
  HEADLINE,
  OPENING,
  PRIMER,
  REAL,
  SEPARATE_DEMOS,
  SIMULATED,
} from "../copy.ts";
import { DEMOS, type Demo, demoById, demosOfScale, FEATURED, tourLength } from "../demos.ts";
import {
  guidedDemo,
  shortTourUrl,
  startFromFrontDoor,
  startTourFresh,
  tourUrl,
} from "../demos-links.ts";
import { demosFor, type Role, roleFrom } from "../roles.ts";
import { applyMeta, CONVENER, LINKS, MEETING_HINT } from "../site.ts";

/**
 * The adoption path (design.md §e item 3, reworked after member feedback): build the pieces for
 * one high-value journey, then reuse them for single interactions and new sectors.
 */
const ADOPTION_PATH: ReadonlyArray<{
  label: string;
  sector: string;
  demo: string;
  icon: ReactNode;
  note: string;
}> = [
  {
    label: "Build it for the mortgage",
    sector: "Finance",
    demo: "mortgage",
    icon: <HomeIcon />,
    note: "Data vaults, grants, credentials and audit, in one journey",
  },
  {
    label: "Reuse it when the customer moves",
    sector: "Government",
    demo: "moving-house",
    icon: <MoveIcon />,
    note: "One address, changed once, read by everyone who needs it",
  },
  {
    label: "Reuse it for a claim",
    sector: "Insurance",
    demo: "motor-claim",
    icon: <ShieldIcon />,
    note: "Each party sees only its part of the claim",
  },
  {
    label: "Extend it to new sectors",
    sector: "Healthcare",
    demo: "medication-handover",
    icon: <PillIcon />,
    note: "Further out: one medication list, three writers",
  },
];

/** Two apps may belong to one organisation (the lender's portal and its loan desk). */
const ORGANISATIONS = new Set(ORG_SLUGS.map((slug) => ORGS[slug].organisation)).size;

/** The short version of the mortgage tour: nine of its steps, the rest run for the visitor. */
function FiveMinutes({ href }: { href: string }) {
  return (
    <a
      href={href}
      onClick={startTourFresh}
      onAuxClick={startTourFresh}
      className="button button--ghost-light"
    >
      Take the short version
    </a>
  );
}

export function Home() {
  useEffect(() => applyMeta(undefined, ""), []);
  const flagship = demoById(FEATURED);
  // The finder changes the query in place, so the page reads it as state.
  const search = useSearch();
  const guided = guidedDemo(search) !== undefined;
  const short = new URLSearchParams(search).get("route") === "short";
  const role = roleFrom(search);
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__inner">
          <div className="hero__copy">
            <p className="eyebrow eyebrow--on-dark">Convened by the {CONVENER}</p>
            <h1 id="hero-title" className="hero__title">
              {HEADLINE}
            </h1>
            {new URLSearchParams(search).has("restarted") ? (
              <p role="status">
                A new demo started in another tab. This one stopped to keep its records separate.
              </p>
            ) : null}
            <p className="hero__explainer">{OPENING}</p>
            <div className="hero__actions">
              {guided ? (
                // Step 1 of the guided tour: Start opens Alex's wallet, which reads Alex's pod.
                <>
                  <a
                    href={appUrl("wallet")}
                    data-tour="tour-start"
                    onClick={startFromFrontDoor}
                    onAuxClick={startFromFrontDoor}
                    className="button button--light"
                  >
                    Start
                  </a>
                  {short || flagship?.tour === undefined ? null : (
                    <FiveMinutes href={shortTourUrl(flagship.tour)} />
                  )}
                  <Link href="/story/mortgage" className="button button--ghost-light">
                    Read the story first
                  </Link>
                </>
              ) : (
                <>
                  {flagship?.tour === undefined ? null : (
                    <a
                      href={tourUrl(flagship.tour)}
                      onClick={startTourFresh}
                      onAuxClick={startTourFresh}
                      className="button button--light"
                    >
                      Try the mortgage demo
                    </a>
                  )}
                  {flagship?.tour === undefined ? null : (
                    <FiveMinutes href={shortTourUrl(flagship.tour)} />
                  )}
                </>
              )}
            </div>
            {guided || flagship === undefined ? null : (
              <p className="hero__note">
                Buying a home is the fullest demo: {tourLength(flagship)}.
              </p>
            )}
          </div>
          <div className="hero__figure">{guided ? <PodDiagram /> : <HeroFinder />}</div>
        </div>
      </section>

      <section className="section" id="demos" aria-labelledby="demos-title">
        <div className="section__inner">
          <header className="section__header">
            <h2 id={DEMOS_TITLE_ID} tabIndex={-1}>
              {role === undefined
                ? "Start with the mortgage, or a shorter one"
                : `Demos for ${role.plural}`}
            </h2>
            <p className="section__lead">
              Each tour tells you what to press, and you can stop at any step. {SEPARATE_DEMOS}
            </p>
          </header>
          <ListFinder current={role} />
          <p role="status" className="visually-hidden">
            {role === undefined
              ? `Showing all ${DEMOS.length} demos`
              : `Showing ${role.demos.length} of ${DEMOS.length} demos, for ${role.plural}`}
          </p>
          {role === undefined ? (
            <>
              {flagship === undefined ? null : <DemoCard demo={flagship} featured />}
              <DemoGroup
                id="single"
                title="Single interactions"
                lead="One person's records, one task, five to seven minutes each."
                demos={demosOfScale("single")}
              />
              <DemoGroup
                id="journeys"
                title="Whole journeys"
                lead="A loan or an account from first request to last, six to eight minutes each."
                demos={demosOfScale("journey")}
              />
            </>
          ) : (
            <RoleDemos role={role} />
          )}
        </div>
      </section>

      <section className="section section--tight" id="solid" aria-labelledby="solid-title">
        <div className="section__inner">
          <header className="section__header">
            <h2 id="solid-title">New to Solid? Four words to know</h2>
          </header>
          <dl className="primer">
            {PRIMER.map((item) => (
              <div key={item.term} className="primer__item">
                <dt>{item.term}</dt>
                <dd>{item.body}</dd>
              </div>
            ))}
          </dl>
          <details className="explainer">
            <summary>How this changes things for a data manager</summary>
            <p>{EXPLAINER}</p>
          </details>
        </div>
      </section>

      <section className="section section--band" id="adoption" aria-labelledby="adoption-title">
        <div className="section__inner">
          <header className="section__header">
            <p className="eyebrow">Adoption</p>
            <h2 id="adoption-title">Build it once for the mortgage, reuse it everywhere</h2>
            <p className="section__lead">{ADOPTION_LEAD}</p>
          </header>
          <ol className="sector-strip">
            {ADOPTION_PATH.map((item) => (
              <li key={item.label} className="sector-strip__item">
                <a href={`#demo-${item.demo}`} className="sector-strip__link" onClick={showCard}>
                  <span className="sector-strip__icon">{item.icon}</span>
                  <span className="sector-strip__label">{item.label}</span>
                  <span className="sector-strip__sector">{item.sector}</span>
                  <span className="sector-strip__note">{item.note}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" id="apps" aria-labelledby="apps-title">
        <div className="section__inner">
          <header className="section__header">
            <p className="eyebrow">Free play</p>
            <h2 id="apps-title">Explore the apps</h2>
            <p className="section__lead">
              {ORG_SLUGS.length} applications from {ORGANISATIONS} fictional organizations, each
              with its own design. Open any of them without the tour; the Solid Lens shows every
              request it makes.
            </p>
          </header>
          <Launcher guided={guided} />
        </div>
      </section>

      <section className="section section--band" id="real" aria-labelledby="real-title">
        <div className="section__inner">
          <header className="section__header">
            <p className="eyebrow">Honesty</p>
            <h2 id="real-title">What is real and what is simulated</h2>
          </header>
          <div className="real-grid">
            <div className="real-col real-col--real">
              <h3 className="real-col__title">
                <CheckIcon /> Real
              </h3>
              <ul>
                {REAL.map((line) => (
                  <li key={line.title}>
                    <strong>{line.title}.</strong> {line.body}
                  </li>
                ))}
              </ul>
            </div>
            <div className="real-col real-col--simulated">
              <h3 className="real-col__title">
                <MaskIcon /> Simulated
              </h3>
              <ul>
                {SIMULATED.map((line) => (
                  <li key={line.title}>
                    <strong>{line.title}.</strong> {line.body}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="section__more">
            <Link href="/honesty">The full account of what is real and what is simulated</Link>
          </p>
        </div>
      </section>

      <section className="section join" id="join" aria-labelledby="join-title">
        <div className="section__inner join__inner">
          <div>
            <p className="eyebrow eyebrow--on-dark">Join in</p>
            <h2 id="join-title">Help shape what comes next</h2>
            <p className="join__lead">
              The {CONVENER} meets every week to review these demos, choose the next process to
              model and agree the shared vocabularies they use. Bring a process you run.
            </p>
            <p id="meeting-date" className="join__lead">
              {MEETING_HINT}
            </p>
          </div>
          <div className="join__actions">
            <a
              href={LINKS.meeting}
              aria-describedby="meeting-date"
              className="button button--light"
              rel="noopener"
            >
              Register for the weekly meeting <ExternalIcon />
            </a>
            <a href={LINKS.forum} className="button button--ghost-light" rel="noopener">
              Join the forum <ExternalIcon />
            </a>
            <a
              href={appUrl("feedback", "", { from: "welcome" })}
              className="button button--ghost-light"
            >
              Give feedback on the demos
            </a>
            <a href={LINKS.source} className="join__source" rel="noopener">
              Read the source code on GitHub
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

/** The demos about one kind of visitor's work, best first, then what their boss will ask. */
function RoleDemos({ role }: { role: Role }) {
  return (
    <>
      <ul className="demo-list" aria-label={`Demos for ${role.plural}`}>
        {demosFor(role).map(({ demo, part }, index) => (
          <li key={demo.id}>
            <DemoCard demo={demo} part={part} first={index === 0} />
          </li>
        ))}
      </ul>
      <p className="section__more">
        <QuestionsLink />
      </p>
    </>
  );
}

function DemoGroup({
  id,
  title,
  lead,
  demos,
}: {
  id: string;
  title: string;
  lead: string;
  demos: readonly Demo[];
}) {
  return (
    <section className="demo-group" id={`demos-${id}`} aria-labelledby={`demos-${id}-title`}>
      <h3 id={`demos-${id}-title`} className="demo-group__title">
        {title}
      </h3>
      <p className="demo-group__lead">{lead}</p>
      <ul className="demo-list" aria-label={title}>
        {demos.map((demo) => (
          <li key={demo.id}>
            <DemoCard demo={demo} />
          </li>
        ))}
      </ul>
    </section>
  );
}
