// AUTHORED-BY Claude Opus 5.5
/** What a demo is about, in the same words on its card and on its watch page. */
import type { Demo } from "../demos.ts";

/** Today's problem, what is different here, and whose side the visitor takes. */
export function TodayHere({ demo }: { demo: Demo }) {
  return (
    <dl className="today-here">
      <div>
        <dt>Today</dt>
        <dd>{demo.today}</dd>
      </div>
      <div className="today-here__here">
        <dt>Here</dt>
        <dd>{demo.here}</dd>
      </div>
      <div className="today-here__you">
        <dt>You act as</dt>
        <dd>{demo.youAre}</dd>
      </div>
    </dl>
  );
}

export function Framing({ demo }: { demo: Demo }) {
  if (demo.framing === undefined) return null;
  return (
    <aside className="framing" aria-label={`${demo.framing.label}: ${demo.title}`}>
      <p className="framing__label">{demo.framing.label}</p>
      <p className="framing__text">{demo.framing.text}</p>
    </aside>
  );
}

export function Parties({ demo }: { demo: Demo }) {
  return (
    <div className="parties">
      <span className="parties__label">Who takes part</span>
      <ul className="parties__list" aria-label={`Who takes part in ${demo.title}`}>
        {demo.parties.map((party) => (
          <li key={party} className="party">
            {party}
          </li>
        ))}
      </ul>
    </div>
  );
}
