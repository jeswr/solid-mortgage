// AUTHORED-BY Claude Opus 5.6
/**
 * The running log an organisation keeps on its own case record: one dated line per event, in the
 * record's description (`ClaimCase.description`), so a claims desk or a job card can show its
 * history from its own store after a reload. Each line has a code, the screens' handle on it.
 */

export interface LogEntry {
  readonly at: Date;
  readonly code: string;
  readonly text: string;
}

/** The entries of a case record's description, oldest first. */
export function parseCaseLog(description: string | undefined): LogEntry[] {
  return (description ?? "").split("\n").flatMap((line) => {
    const match = /^(\S+) \[([a-z-]+)\] (.+)$/.exec(line);
    const at = new Date(match?.[1] ?? "");
    if (match === null || Number.isNaN(at.getTime())) return [];
    return [{ at, code: match[2] as string, text: match[3] as string }];
  });
}

/** Lines that can happen more than once: each set takes turns, and a repeat of the last is dropped. */
const REPEATING: readonly (readonly string[])[] = [
  ["access-ended", "access-restored"],
  ["report-changed"],
];

const plain = (text: string) => text.replace(/\s+/g, " ");

/** Does the log already say this? Of a repeating line, does its last one? */
function alreadySaid(log: readonly LogEntry[], entry: LogEntry): boolean {
  const turns = REPEATING.find((codes) => codes.includes(entry.code));
  if (turns === undefined) return entryOf(log, entry.code) !== undefined;
  const last = lastOf(log, turns);
  return last?.code === entry.code && (turns.length > 1 || last.text === plain(entry.text));
}

/** The description with `entries` added. What the log already says is not written twice. */
export function addToCaseLog(
  description: string | undefined,
  entries: readonly LogEntry[],
): string {
  const log = parseCaseLog(description);
  for (const entry of entries) {
    if (!alreadySaid(log, entry)) log.push(entry);
  }
  return log
    .map((entry) => `${entry.at.toISOString()} [${entry.code}] ${plain(entry.text)}`)
    .join("\n");
}

/** A log line as a screen shows it: a document's fingerprint cut to its first eight characters. */
export const lineText = (entry: LogEntry): string =>
  entry.text.replace(/\b([0-9a-f]{8})[0-9a-f]{56}\b/g, "$1");

/** The entry with this code, if the event has happened. */
export function entryOf(log: readonly LogEntry[], code: string): LogEntry | undefined {
  return log.find((entry) => entry.code === code);
}

/** The last entry with any of these codes. */
export function lastOf(log: readonly LogEntry[], codes: readonly string[]): LogEntry | undefined {
  return log.filter((entry) => codes.includes(entry.code)).at(-1);
}
