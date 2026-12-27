// AUTHORED-BY Claude Opus 5.6
/**
 * One demo on the welcome page: the problem today, what the demo does differently, who the
 * visitor acts as and how long the tour takes, then one main action (try it) and one second
 * (watch). The video, its chapters and the background live on the watch page. A coming demo says
 * so and links nowhere.
 */
import { Link } from "wouter";
import { type Demo, type DemoTour, shortLength, tourLength } from "../demos.ts";
import { shortTourUrl, startTourFresh, tourUrl } from "../demos-links.ts";
import { formatDuration, isoDuration } from "../format.ts";
import { TodayHere } from "./Framing.tsx";
import { ArrowIcon } from "./icons.tsx";

export interface DemoCardProps {
  demo: Demo;
  /** The part the chosen kind of visitor plays in this demo. */
  part?: string;
  /** Marks the first of a role's demos. */
  first?: boolean;
  /** The demo the list opens with: across its whole width, with a time under each route. */
  featured?: boolean;
}

/** The two ways through a demo that has a short version, side by side. */
function Routes({ demo, tour }: { demo: Demo; tour: DemoTour }) {
  return (
    <ul className="routes" aria-label={`Two ways to take the ${demo.title} demo`}>
      <li>
        <a
          href={tourUrl(tour)}
          onClick={startTourFresh}
          onAuxClick={startTourFresh}
          className="route route--full"
        >
          <span className="route__name">
            Try it yourself<span className="visually-hidden">: {demo.title}</span>, in full{" "}
            <ArrowIcon />
          </span>
          <span className="route__length">{tourLength(demo)}</span>
        </a>
      </li>
      <li>
        <a
          href={shortTourUrl(tour)}
          onClick={startTourFresh}
          onAuxClick={startTourFresh}
          className="route"
        >
          <span className="route__name">
            Short version<span className="visually-hidden">: {demo.title}</span> <ArrowIcon />
          </span>
          <span className="route__length">{shortLength(demo)}, the rest done for you</span>
        </a>
      </li>
    </ul>
  );
}

export function DemoCard({ demo, part, first = false, featured = false }: DemoCardProps) {
  const headingId = `demo-${demo.id}-title`;
  const live = demo.status === "live";
  return (
    <article
      className={`demo-card demo-card--${demo.status}${featured ? " demo-card--featured" : ""}`}
      id={`demo-${demo.id}`}
      aria-labelledby={headingId}
    >
      <p className="demo-card__meta">
        {first ? <span className="badge badge--live">Start here</span> : null}
        {live ? null : <span className="badge badge--coming">Coming next</span>}
        {demo.framing?.onCard ? (
          <span className="badge badge--coming">{demo.framing.label}</span>
        ) : null}
        <span className="demo-card__sector">{demo.sectors.join(", ")}</span>
        {live && demo.shortSteps === undefined ? (
          <span className="demo-card__length">{tourLength(demo)}</span>
        ) : null}
      </p>
      <h3 id={headingId} className="demo-card__title">
        {demo.title}
      </h3>
      {part === undefined ? null : (
        <p className="demo-card__part">
          <strong>Your part:</strong> {part}
        </p>
      )}
      <TodayHere demo={demo} />
      {live && demo.tour !== undefined ? (
        <div className="demo-card__actions">
          {demo.shortSteps === undefined ? (
            <a
              href={tourUrl(demo.tour)}
              onClick={startTourFresh}
              onAuxClick={startTourFresh}
              className="button button--primary"
            >
              Try it yourself<span className="visually-hidden">: {demo.title}</span> <ArrowIcon />
            </a>
          ) : (
            <Routes demo={demo} tour={demo.tour} />
          )}
          <Link href={`/watch/${demo.id}`} className="button button--secondary">
            <span>
              Watch<span className="visually-hidden"> the {demo.title} video</span>
              <span className="demo-card__duration">
                {" "}
                <time dateTime={isoDuration(demo.durationSeconds)}>
                  {formatDuration(demo.durationSeconds)}
                </time>
              </span>
            </span>
          </Link>
          {demo.story === undefined ? null : (
            <Link href={demo.story} className="demo-card__story">
              Read the story first<span className="visually-hidden">: {demo.title}</span>
            </Link>
          )}
        </div>
      ) : null}
    </article>
  );
}
