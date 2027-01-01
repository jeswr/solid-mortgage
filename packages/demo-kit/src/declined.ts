// AUTHORED-BY Claude Opus 5.6
/**
 * Requests the visitor declined. A no stops the tour both on the request page and when running
 * earlier steps (content/steps.ts). Keep just the grant codes, until a manual yes or restart.
 * Decisions follow the shared vaults. Keep reading tab-local answers from older pages too.
 */
const KEY = "wallet:declined";
/** A one-time answer that hasn't reached the vault yet also belongs to this run. */
export const QUEUED_ONE_TIME_ANSWER = "wallet:queued:one-time-identity";
type Scope = "tab" | "shared";
const storage = (scope: Scope) => (scope === "shared" ? localStorage : sessionStorage);
const memory: Partial<Record<Scope, string[]>> = {};
const listeners = new Set<() => void>();

/** A decline changes the guide even when no permission was written. */
export function onDeclineChange(listener: () => void): () => void {
  const changed = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", changed);
  return () => {
    window.removeEventListener("storage", changed);
    listeners.delete(listener);
  };
}

function read(scope: Scope): string[] {
  if (memory[scope]) return memory[scope];
  try {
    const stored: unknown = JSON.parse(storage(scope).getItem(KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((code) => typeof code === "string") : [];
  } catch {
    return [];
  }
}

// React subscribers need the same snapshot until the set of answers actually changes.
let snapshot: ReadonlySet<string> = new Set();
export function declinedCodes(): ReadonlySet<string> {
  const codes = new Set([...read("tab"), ...read("shared")]);
  if (codes.size !== snapshot.size || [...codes].some((code) => !snapshot.has(code)))
    snapshot = codes;
  return snapshot;
}

export const wasDeclined = (code: string): boolean => declinedCodes().has(code);

function store(scope: Scope, codes: string[]): void {
  try {
    if (codes.length) storage(scope).setItem(KEY, JSON.stringify(codes));
    else storage(scope).removeItem(KEY);
    delete memory[scope];
  } catch {
    // Privacy settings can deny storage. Still respect the answer on this page.
    memory[scope] = codes;
  }
  for (const listener of listeners) listener();
}

export function rememberDeclined(code: string, scope: Scope = "shared"): void {
  store(scope, [...new Set([...read(scope), code])]);
}

/** Approved after all: a later request is a new question. */
export function takeBackDeclined(codes: readonly string[]): void {
  for (const scope of ["tab", "shared"] as const) {
    const current = read(scope);
    const left = current.filter((code) => !codes.includes(code));
    if (left.length !== current.length) store(scope, left);
  }
}

export function forgetDeclined(): void {
  try {
    localStorage.removeItem(QUEUED_ONE_TIME_ANSWER);
  } catch {
    // Storage may be disabled.
  }
  store("tab", []);
  store("shared", []);
}
