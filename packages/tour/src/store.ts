// AUTHORED-BY Claude Opus 5.5
/** Tour state persistence: IndexedDB (design.md §d.6), with an in-memory fallback. */
import { type IDBPDatabase, openDB } from "idb";

export type TourMode = "guided" | "free" | "present";

export interface TourState {
  demo: string;
  stepId: string;
  done: string[];
  mode: TourMode;
  /** Only an explicit Leave tour offers a way back. Finish and free browsing do not. */
  paused?: true;
  /** The visitor took the short version: only the steps of {@link TourOptions.short}. */
  route?: "short";
  /** A step that could not be run for the visitor, handed to them. */
  failed?: string;
  /** Steps run for the visitor because a later one relied on them, and that later step. */
  ranAt?: Record<string, string>;
}

export interface TourStore {
  /** A failed store can keep a page alive but cannot carry progress to the next one. */
  readonly persistenceFailed?: boolean;
  load(demo: string): Promise<TourState | undefined>;
  save(state: TourState): Promise<void>;
  /** Forget one demo's progress, or every demo's. */
  clear(demo?: string): Promise<void>;
}

export function memoryStore(): TourStore {
  const map = new Map<string, TourState>();
  return {
    load: async (demo) => {
      const s = map.get(demo);
      return s ? structuredClone(s) : undefined;
    },
    save: async (state) => void map.set(state.demo, structuredClone(state)),
    clear: async (demo) => (demo === undefined ? map.clear() : void map.delete(demo)),
  };
}

const DB = "solid-demo-tour";
const STORE = "state";

function browserDatabase(): IDBFactory | undefined {
  try {
    return globalThis.indexedDB;
  } catch {
    return undefined;
  }
}

/** IndexedDB-backed store; falls back to memory where IndexedDB is unavailable or refuses. */
export function idbStore(factory: IDBFactory | undefined = browserDatabase()): TourStore {
  if (!factory) return { ...memoryStore(), persistenceFailed: true };
  let db: Promise<IDBPDatabase> | undefined;
  const fallback = memoryStore();
  let broken = false;
  const open = () => {
    db ??= openDB(DB, 1, {
      upgrade(d) {
        d.createObjectStore(STORE, { keyPath: "demo" });
      },
    });
    return db;
  };
  const guard = async <T>(
    fn: (d: IDBPDatabase) => Promise<T>,
    alt: () => Promise<T>,
  ): Promise<T> => {
    if (broken) return alt();
    try {
      return await fn(await open());
    } catch {
      broken = true;
      return alt();
    }
  };
  return {
    get persistenceFailed() {
      return broken;
    },
    load: (demo) =>
      guard(
        (d) => d.get(STORE, demo) as Promise<TourState | undefined>,
        () => fallback.load(demo),
      ),
    save: (state) =>
      guard(
        async (d) => void (await d.put(STORE, state)),
        () => fallback.save(state),
      ),
    clear: (demo) =>
      guard(
        (d) => (demo === undefined ? d.clear(STORE) : d.delete(STORE, demo)),
        () => fallback.clear(demo),
      ),
  };
}
