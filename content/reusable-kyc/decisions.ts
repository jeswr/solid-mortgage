// AUTHORED-BY GPT-6.3 Astra
/** Alex's answer is distinct from what access the wallet has actually put in place.
 * A click must survive closing the tab even while another tab holds the grant lock.
 * Only that short queue lives in the browser. The wallet hands Pennant a dated receipt
 * for the request under the lock, then finishes the approval or refusal. */
import { buildDeliveredDocument, DeliveredDocument } from "@mortgage/data-model";
import {
  QUEUED_ONE_TIME_ANSWER as KEY,
  takeBackDeclined,
  wasDeclined,
} from "@mortgage/demo-kit/declined";
import { DataFactory } from "n3";
import { membersOf } from "../mortgage/grants.js";
import {
  at,
  PodRequestError,
  podUrl,
  putResource,
  readDataset,
  type World,
  webid,
} from "../mortgage/world.js";
import { GRANT_CODE } from "./facts.js";

export const ONE_TIME_READ = "one-time-identity";
export type Answer = "approve" | "decline";
interface Choice {
  readonly request: string;
  readonly answer: Answer;
}

const changed = new EventTarget();

export function onAnswer(listener: () => void) {
  const storage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener("storage", storage);
  changed.addEventListener("answer", listener);
  return () => {
    window.removeEventListener("storage", storage);
    changed.removeEventListener("answer", listener);
  };
}

/** An opaque ticket for one click. Never acknowledge or clear another tab's later click. */
export function queuedAnswer(): string | null {
  try {
    return typeof window === "undefined" ? null : localStorage.getItem(KEY);
  } catch {
    // An unreadable queue must not look like permission.
    return "";
  }
}

export function queueAnswer(request: string, answer: Answer): string {
  const ticket = JSON.stringify({ request, answer, id: crypto.randomUUID() });
  localStorage.setItem(KEY, ticket);
  changed.dispatchEvent(new Event("answer"));
  return ticket;
}

export function assertCurrent(ticket: string | null) {
  if (queuedAnswer() !== ticket) throw new Error("Your answer changed. Check your wallet.");
}

/** Under the grant lock, once a receipt accounts for this click. */
export function acknowledge(ticket: string | null) {
  assertCurrent(ticket);
  if (ticket !== null) {
    localStorage.removeItem(KEY);
    changed.dispatchEvent(new Event("answer"));
  }
}

export function queuedChoice(ticket: string): Choice {
  const choice = JSON.parse(ticket);
  if (typeof choice?.request !== "string" || !["decline", "approve"].includes(choice.answer))
    throw new Error("Cannot confirm the wallet's answer.");
  return choice;
}

// Earlier versions of the two wallet screens used different names for the same refusal.
const legacy = [ONE_TIME_READ, GRANT_CODE];
export const declinedBefore = () => legacy.some(wasDeclined);

export function checkForNewAnswer() {
  if (declinedBefore() || queuedAnswer() !== null)
    throw new Error("The visitor declined or has an unfinished answer in the wallet.");
}

export interface Receipt extends Choice {
  readonly issued: number;
  /** The grant already on file when Alex answered. Back can revisit the same request. */
  readonly previous: number;
}

const prefix = "applications/alex-answer-";
const names = { approve: "Approve once", decline: "Decline" };

/** Never use the contents of a stored answer as a fetch or DELETE destination. */
export function requestId(world: World, request: string): string {
  const inbox = podUrl(world, "alex", "inbox/");
  const id = request.slice(inbox.length);
  if (!request.startsWith(inbox) || !/^request-[a-zA-Z0-9_-]+$/.test(id))
    throw new Error("That is not a request in your inbox.");
  return id;
}

/** A failed lookup says nothing about whether a request, receipt or access rule exists. */
export async function ifPresent<T>(read: Promise<T>): Promise<T | undefined> {
  try {
    return await read;
  } catch (error) {
    if (error instanceof PodRequestError && error.status === 404) return undefined;
    throw error;
  }
}

export async function receipts(world: World): Promise<Receipt[]> {
  const card = world.fetchAs("card-issuer");
  const root = podUrl(world, "card-issuer", prefix);
  const files =
    (await ifPresent(membersOf(card, podUrl(world, "card-issuer", "applications/")))) ?? [];
  const answers: Receipt[] = [];
  for (const url of files.filter((file) => file.startsWith(root))) {
    const receipt = new DeliveredDocument(url, await readDataset(card, url), DataFactory);
    const request = receipt.aboutIri;
    const answer = receipt.name === names.approve ? "approve" : "decline";
    const previous = Number(receipt.identifier);
    const issued = receipt.issued.getTime();
    if (
      !request ||
      url !== root + requestId(world, request) ||
      !Number.isFinite(previous) ||
      !Number.isFinite(issued) ||
      receipt.name !== names[answer]
    )
      throw new Error("Cannot confirm the wallet's receipt.");
    answers.push({ request, answer, previous, issued });
  }
  return answers.sort((a, b) => b.issued - a.issued);
}

/** Record the choice once, before changing the grant. A retry continues that same answer. */
export async function recordAnswer(
  world: World,
  choice: Choice,
  previous: number,
  time: string,
  ticket: string | null,
  latest?: Receipt,
) {
  const { request, answer } = choice;
  assertCurrent(ticket);
  if (
    latest?.request !== request ||
    latest.answer !== answer ||
    (answer === "approve" && previous !== latest.previous)
  ) {
    // The demo clock can repeat the same minute for several different requests.
    const issued = new Date(Math.max(at(world, time).getTime(), (latest?.issued ?? 0) + 1));
    await putResource(
      world.fetchAs("card-issuer"),
      buildDeliveredDocument({
        about: request,
        creator: webid(world, "alex"),
        description: "Alex's answer to Pennant Card's request to read one identity statement.",
        identifier: String(previous),
        iri: podUrl(world, "card-issuer", prefix + requestId(world, request)),
        issued,
        name: names[answer],
      }),
    );
  }
  assertCurrent(ticket);
  takeBackDeclined(legacy);
  acknowledge(ticket);
}
