// AUTHORED-BY Claude Opus 5.6
/**
 * Requests this visitor declined during the tour, by grant code. The wallet has the organisation
 * ask as the visitor arrives at a consent step; after a no it must not ask again by itself, and no
 * step is done for the visitor that would say yes instead (content/steps.ts).
 * Kept for the tab, and forgotten when the tour starts over.
 */
const KEY = "wallet:declined";

const read = (): string[] => {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((code) => typeof code === "string") : [];
  } catch {
    return [];
  }
};

export const wasDeclined = (code: string): boolean => read().includes(code);

export function rememberDeclined(code: string): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify([...new Set([...read(), code])]));
  } catch {
    // No storage (private mode): the answer is remembered on this page only.
  }
}

/** Approved after all: a later request is a new question. */
export function takeBackDeclined(codes: readonly string[]): void {
  const left = read().filter((code) => !codes.includes(code));
  forgetDeclined();
  for (const code of left) rememberDeclined(code);
}

export function forgetDeclined(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}
