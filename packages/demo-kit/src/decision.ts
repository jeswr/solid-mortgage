// AUTHORED-BY GPT-6.3 Astra
import { rememberDeclined, wasDeclined } from "./declined.js";

// A refusal can arrive while a different tab holds the lock. Signal it immediately.
// The stamp lets a waiting click see even a second "Keep access off" when the
// previous answer was also no. The stamp alone never grants or denies anything.
const key = (code: string) => `wallet:last-refusal:${code}`;
const local = new Map<string, string>();
function stamp(code: string) {
  try {
    return local.get(code) ?? localStorage.getItem(key(code));
  } catch {
    return local.get(code);
  }
}

export function declineSharing(codes: readonly string[], request?: string): void {
  for (const code of codes) {
    const id = JSON.stringify({ id: crypto.randomUUID(), request });
    try {
      localStorage.setItem(key(code), id);
      local.delete(code);
    } catch {
      local.set(code, id);
    }
    rememberDeclined(code, "shared");
  }
}

/** A reload may have interrupted removal from the inbox. Only the request
 * actually declined can be removed. A new question gets a different URL. */
export function declinedRequest(code: string): string | undefined {
  const value = stamp(code);
  if (!value || !wasDeclined(code)) return;
  try {
    const request: unknown = JSON.parse(value)?.request;
    return typeof request === "string" ? request : undefined;
  } catch {
    // Earlier stamps carried only the ID.
    return;
  }
}

/** Capture at the click, check after acquiring the lock and before each mutation.
 * Only an explicit reconsideration may replace a refusal it has already seen. */
export function checkDecision(codes: readonly string[], reconsider = false): () => void {
  const seen = codes.map(stamp);
  return () => {
    if (codes.some((code, i) => stamp(code) !== seen[i] || (!reconsider && wasDeclined(code)))) {
      throw new Error("You declined this request. Only you can change your answer.");
    }
  };
}
