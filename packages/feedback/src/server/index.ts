// AUTHORED-BY Claude Opus 5.6
/**
 * The /api/feedback/* handlers (server only; never import this from a page). The checks, limits,
 * receipts and private GitHub storage are `@jeswr/feedback-loop`'s; this adds the demos' interview.
 */
import { createFeedbackHandlers } from "@jeswr/feedback-loop/collect";
import { FEEDBACK } from "../interview.js";
import { INTERVIEWER } from "./prompt.js";

type Options = Parameters<typeof createFeedbackHandlers>[0];

export const feedbackHandlers = (options: Omit<Options, "interview" | "interviewer">) =>
  createFeedbackHandlers({ ...options, interview: FEEDBACK, interviewer: INTERVIEWER });
