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
      "Juniper loses access to the vault. That does not withdraw the application. Keep the loan file, ask whether Alex wants to continue and offer another way to verify the records. If the application is incomplete and Alex can supply what’s missing, within 30 days of receiving the application either notify Alex of the decision or send a written notice of incompleteness. In that notice, list the missing items, give a reasonable deadline and say Juniper will stop considering the application if the items don’t arrive in time.",
    question: "What if the borrower ends access before closing?",
  },
  {
    answer:
      "Send Alex a written adverse action notice within 30 days of receiving a complete application. State the decision, give the names and addresses of the lender and federal enforcement agency, and include the equal credit opportunity notice. Give the specific main reasons or explain Alex’s right to request them within 60 days. In that case, give the contact’s name, address and phone number and respond within 30 days of a request. If a consumer report contributed, give the bureau’s name, address and phone number, including a toll-free number for a nationwide bureau. Explain that the bureau did not decide and cannot give Juniper’s reasons. Explain how to dispute errors and get a free report within 60 days. If Juniper used a score, give the score, date, source, range and key factors. Keep application and decision records for at least 25 months after notice.",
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
