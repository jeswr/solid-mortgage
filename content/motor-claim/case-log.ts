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

/** The description with `entries` added. A code already there is not written twice. */
export function addToCaseLog(
  description: string | undefined,
  entries: readonly LogEntry[],
): string {
  const log = parseCaseLog(description);
  for (const entry of entries) {
    if (!log.some((existing) => existing.code === entry.code)) log.push(entry);
  }
  return log
    .map((entry) => `${entry.at.toISOString()} [${entry.code}] ${entry.text.replace(/\s+/g, " ")}`)
    .join("\n");
}

/** A log line as a screen shows it: a document's fingerprint cut to its first eight characters. */
export const lineText = (entry: LogEntry): string =>
  entry.text.replace(/\b([0-9a-f]{8})[0-9a-f]{56}\b/g, "$1");

/** The entry with this code, if the event has happened. */
export function entryOf(log: readonly LogEntry[], code: string): LogEntry | undefined {
  return log.find((entry) => entry.code === code);
}
