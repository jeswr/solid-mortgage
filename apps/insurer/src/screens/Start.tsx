// AUTHORED-BY Claude Opus 5.5
import { Link } from "wouter";
import { Illustration, Shell } from "./Shell.tsx";

export function Start() {
  return (
    <Shell stage={0}>
      <Illustration />
      <p className="eyebrow">Homeowner's insurance</p>
      <h1>Cover your new home without filling in a form.</h1>
      <p className="lede">
        Review the quote first. Wrenfield gets access to your property record and appraisal only
        when you bind coverage.
      </p>
      <Link href="/property" className="cta">
        Use my data vault to skip the form
      </Link>
    </Shell>
  );
}
