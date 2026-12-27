// AUTHORED-BY GPT-6.3 Astra
/** Plumbline's working checklist belongs to this order on this device. Both the
 * field screen and a different app running earlier steps must see the same edits. */
export const INSPECTION_ITEMS = [
  "Exterior walk-around and photographs",
  "Interior rooms measured against the floor area on record",
  "Roof, heating and plumbing condition noted",
  "Site, easements and neighborhood observed",
] as const;

export const INSPECTION_HOLD = "Complete the inspection checklist before submitting the report.";

const KEY = "plumbline-field-checklist";
const listeners = new Set<(ticked: boolean[]) => void>();
let memory: boolean[] = INSPECTION_ITEMS.map(() => true);

export function readInspection(): boolean[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw === null ? null : JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === INSPECTION_ITEMS.length) {
      memory = parsed.map((value) => value === true);
    }
  } catch {
    // storage unavailable: keep the in-memory list
  }
  return memory;
}

export function saveInspection(next: boolean[]): void {
  memory = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: the list lasts as long as the page
  }
  for (const listener of listeners) listener(next);
}

/** A fresh order starts after the visit. Retrying an existing one keeps the edits. */
export function resetInspection(): void {
  saveInspection(INSPECTION_ITEMS.map(() => true));
}

export function watchInspection(listener: (ticked: boolean[]) => void): () => void {
  listeners.add(listener);
  const refresh = (event: StorageEvent) => {
    if (event.key === KEY) listener(readInspection());
  };
  window.addEventListener("storage", refresh);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", refresh);
  };
}
