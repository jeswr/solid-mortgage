// AUTHORED-BY Claude Opus 5.6
/**
 * One demo on the welcome page: the problem today, what the demo does differently, who the
 * visitor acts as and how long the tour takes, then one main action (try it) and one second
 * (watch). The video, its chapters and the background live on the watch page. A coming demo says
 * so and links nowhere.
 */
import { Link } from "wouter";
import { type Demo, tourLength } from "../demos.ts";
import { startTourFresh, tourUrl } from "../demos-links.ts";
import { formatDuration, isoDuration } from "../format.ts";
import { TodayHere } from "./Framing.tsx";
import { ArrowIcon } from "./icons.tsx";

export interface DemoCardProps {
  demo: Demo;
  /** The part the chosen kind of visitor plays in this demo. */
  part?: string;
  /** Marks the first of a role's demos. */
  first?: boolean;
}

export function DemoCard({ demo, part, first = false }: DemoCardProps) {
  const headingId = `demo-${demo.id}-title`;
  const live = demo.status === "live";
  return (
    <article
      className={`demo-card demo-card--${demo.status}`}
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
        {live ? <span className="demo-card__length">{tourLength(demo)}</span> : null}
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
          <a href={tourUrl(demo.tour)} onClick={startTourFresh} className="button button--primary">
            Try it yourself<span className="visually-hidden">: {demo.title}</span> <ArrowIcon />
          </a>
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
