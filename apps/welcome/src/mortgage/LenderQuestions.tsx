// AUTHORED-BY Claude Opus 5.6
/**
 * What a lender asks after watching the mortgage demo, answered plainly, including what the demo
 * does not settle. Shown where the mortgage ends, on the access log page.
 */
import { QuestionsLink } from "../components/Answers.tsx";

const QUESTIONS: readonly { question: string; answer: string }[] = [
  {
    answer:
      "Changing a signed figure breaks the signature. Try the edited income at step 10. Check the issuer, the borrower’s identity, the date and revocation status. Even a valid signature can cover an inaccurate figure. Investigate discrepancies with the issuer.",
    question: "Can a borrower forge or edit a record?",
  },
  {
    answer:
      "Ask the investor which vendors and report formats it accepts and what evidence to retain. Run a sample alongside the approved process. Compare results, exceptions and rechecks before relying on it. Only the investor can confirm acceptance and any relief from representations and warranties.",
    question: "Would an investor accept these records?",
  },
  {
    answer:
      "Use Juniper’s filed copy only if it still meets the investor’s requirements. If a fresh check is needed, hold clearance. Retry or accept an approved alternative such as recent statements. Track notice deadlines throughout. Alder’s participation is voluntary. Alex’s permission alone cannot make a bank provide a record.",
    question: "What if the vault cannot be reached?",
  },
  {
    answer:
      "New reads stop. Keep the existing file and ask whether Alex wants to continue. Ending access does not withdraw the application. Offer another verification route. If the application is incomplete and Alex can supply the missing items, take action or send a written notice within 30 days of application. List what’s needed, a reasonable deadline and what happens if Alex does not reply.",
    question: "What if the borrower ends access before closing?",
  },
  {
    answer:
      "Send a written adverse action notice within 30 days of receiving a complete application. Include lender contacts, the equal credit opportunity notice and the enforcement agency. Give specific principal reasons or explain how to request them within 60 days. Reply within 30 days of a request. If a consumer report contributed, give the bureau’s name, address and phone number. Explain that the bureau did not decide and cannot give Juniper’s reasons. Explain dispute rights and how to get a free report within 60 days. For a score used, give the score, date, source, range and key factors. Keep application and decision records for at least 25 months after notice.",
    question: "What if the loan is declined?",
  },
];

export function LenderQuestions() {
  return (
    <section className="lender-questions" aria-labelledby="lender-questions">
      <h2 id="lender-questions" tabIndex={-1}>
        Questions a lender asks
      </h2>
      {QUESTIONS.map(({ question, answer }) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
      <p className="lender-questions__more">
        <QuestionsLink />
      </p>
    </section>
  );
}
