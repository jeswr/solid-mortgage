// AUTHORED-BY Claude Opus 5.6
/**
 * `/welcome/questions`: what a visitor has to answer when they take a demo back to their boss.
 * Short answers first, the detail and its sources one click away.
 */
import { useEffect } from "react";
import { Link } from "wouter";
import { SeeStep, Sources } from "../components/Answers.tsx";
import { QUESTIONS_TITLE } from "../page-meta.ts";
import { BOSS_QUESTIONS, CHECKED_ON } from "../questions.ts";
import { applyMeta, homeSection } from "../site.ts";

export function Questions() {
  useEffect(() => applyMeta(QUESTIONS_TITLE, "questions"), []);
  return (
    <div className="page">
      <div className="page__inner page__inner--narrow">
        <p className="breadcrumb">
          <Link href="/">All demos</Link>
        </p>
        <header className="page__header">
          <p className="eyebrow">After the demo</p>
          <h1>{QUESTIONS_TITLE}</h1>
          <p className="page__lead">
            Short answers for someone at a bank, insurer, clinic or county office. Where the demos
            do not show something, or nobody knows yet, we say so.
          </p>
          <p className="page__meta">
            This is not legal advice. We checked the linked sources on {CHECKED_ON}.
          </p>
          <p className="page__meta">
            “See it in the demo” opens a guided tour at that step. If the step needs earlier ones,
            its card offers to do them for you.
          </p>
        </header>

        <nav className="question-index" aria-label="Questions on this page">
          <ul>
            {BOSS_QUESTIONS.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>{item.question}</a>
              </li>
            ))}
          </ul>
        </nav>

        {BOSS_QUESTIONS.map((item) => (
          <section
            key={item.id}
            id={item.id}
            className="answer"
            aria-labelledby={`${item.id}-title`}
          >
            <h2 id={`${item.id}-title`}>{item.question}</h2>
            <p className="answer__short">{item.answer}</p>
            {item.see === undefined ? null : <SeeStep see={item.see} />}
            <details className="explainer">
              <summary>
                More detail<span className="visually-hidden">: {item.question}</span>
              </summary>
              {item.detail.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {item.sources === undefined ? null : <Sources sources={item.sources} />}
            </details>
          </section>
        ))}

        <p className="question-more">
          Each demo's own page answers questions for the people who do that job:{" "}
          <a href={homeSection("demos")}>choose a demo</a>. For what is working software and what is
          made up, see <Link href="/honesty">What is real and what is simulated</Link>.
        </p>
      </div>
    </div>
  );
}
