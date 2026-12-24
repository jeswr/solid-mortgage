// AUTHORED-BY Claude Opus 5.6
/**
 * What a lender asks after watching the mortgage demo, answered plainly, including what the demo
 * does not settle. Shown where the mortgage ends, on the access log page.
 */
import { appUrl } from "@mortgage/demo-kit/urls";
import type { ReactNode } from "react";

const QUESTIONS: readonly { question: string; answer: ReactNode }[] = [
  {
    answer: (
      <>
        The signature shows who made the record and that nobody has changed it since. Edit one
        figure and the check fails:{" "}
        <a href={appUrl("aus", "casefiles/JHL-1001/source-checks")}>
          try it on the underwriting service's own screen
        </a>
        , once the demo has run to that point.
      </>
    ),
    question: "Can a borrower forge or edit a record?",
  },
  {
    answer:
      "Not on the strength of this demo. Investors decide which verification reports they rely on, so a pilot would need their agreement, or would run beside the present process.",
    question: "Would an investor accept these records?",
  },
  {
    answer:
      "Juniper files each signed record at the moment it checks it, so what it relied on stays in its loan file. Only a new check would have to wait, or go the way it goes today, by asking the employer or the bank.",
    question: "What if the vault cannot be reached?",
  },
  {
    answer:
      "Then the lender cannot finish its checks. It would treat this as it treats any applicant who stops sending documents, and it keeps the file it already has.",
    question: "What if the borrower ends access before closing?",
  },
  {
    answer:
      "The lender sends its notice and reasons as the law requires, and keeps its file. The borrower can end the lender's access that day, and take the same signed records to another lender.",
    question: "What if the loan is declined?",
  },
];

export function LenderQuestions() {
  return (
    <section className="lender-questions" aria-labelledby="lender-questions">
      <h2 id="lender-questions">Questions a lender asks</h2>
      {QUESTIONS.map(({ question, answer }) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  );
}
