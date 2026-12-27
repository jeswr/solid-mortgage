// AUTHORED-BY Claude Opus 5.6
/** Questions and short answers, as the questions page and every watch page show them. */
import { appUrl } from "@mortgage/demo-kit/urls";
import { Link } from "wouter";
import type { Demo } from "../demos.ts";
import { seeTourStep } from "../demos-links.ts";
import { QUESTIONS_TITLE } from "../page-meta.ts";
import { JOB_QUESTIONS, type Source, type StepLink } from "../questions.ts";
import { ArrowIcon } from "./icons.tsx";

/** "See it in the demo": the tour step that shows the answer. */
export function SeeStep({ see }: { see: StepLink }) {
  return (
    <p className="answer__see">
      <a
        href={appUrl(see.app, see.path, { tour: see.demo, step: see.step })}
        onClick={seeTourStep}
        onAuxClick={seeTourStep}
      >
        See it in the demo: {see.label} <ArrowIcon />
      </a>
    </p>
  );
}

export function Sources({ sources }: { sources: readonly Source[] }) {
  return (
    <ul className="answer__sources" aria-label="Sources">
      {sources.map((source) => (
        <li key={source.href}>
          <a href={source.href} rel="noopener">
            {source.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The link to the questions page, wherever a visitor may need it. */
export function QuestionsLink() {
  return <Link href="/questions">{QUESTIONS_TITLE}: cost, liability, rules, maturity</Link>;
}

/** What people who do this job ask about one demo. */
export function JobQuestions({ demo }: { demo: Demo }) {
  const questions = JOB_QUESTIONS[demo.id] ?? [];
  if (questions.length === 0) return null;
  return (
    <section className="job-questions" aria-labelledby="job-questions-title">
      <h2 id="job-questions-title">Questions people in your job ask</h2>
      <dl className="job-questions__list">
        {questions.map((item) => (
          <div key={item.id} id={`question-${item.id}`} className="job-questions__item">
            <dt>{item.question}</dt>
            <dd>
              <p>{item.answer}</p>
              {item.see === undefined ? null : <SeeStep see={item.see} />}
              {item.sources === undefined ? null : <Sources sources={item.sources} />}
            </dd>
          </div>
        ))}
      </dl>
      <p className="job-questions__more">
        <QuestionsLink />
      </p>
    </section>
  );
}
