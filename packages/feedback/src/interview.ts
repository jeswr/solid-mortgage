// AUTHORED-BY Claude Opus 5.6
/**
 * What makes the shared feedback interview this site's own: its questions, what it keeps about a
 * visit, how the written record reads, and which pages may use it. Browser-safe.
 */
import {
  type Answers,
  defineInterview,
  type Message,
  renderMarkdown as render,
  type Submission as SharedSubmission,
} from "@jeswr/feedback-loop/interview";
import { z } from "zod";
import { FEEDBACK_SOURCES } from "./demos.js";
import { type Pathway, QUESTIONS } from "./guide.js";

/** The site's production origin; preview deployments are served same-origin. */
export const PRODUCTION_ORIGIN = "https://solid-mortgage.vercel.app";

export const FEEDBACK = defineInterview({
  name: "solid-mortgage",
  title: "Demo feedback",
  questions: QUESTIONS,
  pathways: { guided: "Guided feedback", quick: "Quick note" },
  metadata: {
    /** `interview` when the interviewer ran, `questionnaire` for the plain form. */
    mode: { label: "Answered through", schema: z.enum(["interview", "questionnaire"]) },
    from: { label: "Came from app", schema: z.union([z.literal(""), z.enum(FEEDBACK_SOURCES)]) },
    version: { label: "Version", schema: z.string().max(100) },
    userAgent: { label: "User agent", schema: z.string().max(1000) },
  },
  turnMetadata: ["from"],
  receiptsFromToken: true,
  headline: [{ label: "Demos seen", id: "demos" }],
  sections: [
    { title: "About them", ids: ["context_role", "context_org", "context_solid", "demo_mode"] },
    {
      title: "Solid's role and critical incidents",
      ids: ["lens_unclear", "incident_best", "incident_stuck"],
    },
    { title: "For their organization", ids: ["org_fit", "org_needs", "org_blockers"] },
    { title: "Values and ladders", ids: (id) => id.startsWith("values_") },
    { title: "Demo recall", ids: (id) => /^(recall|seq_reason)_/.test(id) },
    {
      title: "One change, community and comments",
      ids: ["one_change", "community", "general", "comments"],
    },
  ],
  labels: ({ answers, metadata }) => [
    `mode:${metadata.mode}`,
    // Validation admits only registry demo ids and app slugs here, never free text.
    ...(Array.isArray(answers.demos) ? answers.demos.map((demo) => `demo:${demo}`) : []),
    ...(metadata.from ? [`from:${metadata.from}`] : []),
  ],
  origins: (env) => [
    PRODUCTION_ORIGIN,
    env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`,
  ],
  wrongOrigin: "Feedback can be sent from the demo site's own pages only.",
});

export interface Submission extends SharedSubmission {
  pathway: Pathway;
  metadata: {
    mode: "interview" | "questionnaire";
    from: string;
    version: string;
    userAgent: string;
  };
}
export type TranscriptEntry = Submission["transcript"][number];
export { MAX_ANSWER, MAX_RECORDINGS, MAX_TURN_MESSAGES } from "@jeswr/feedback-loop/interview";
export type { Message };

export const validateAnswers = (input: unknown): Answers => FEEDBACK.validateAnswers(input);
export const renderMarkdown = (submission: Submission, audio: string[] = []): string =>
  render(FEEDBACK, submission, audio);
