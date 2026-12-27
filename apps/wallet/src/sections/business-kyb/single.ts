// AUTHORED-BY Claude Opus 5.6
const running = new Map<string, { about: string; result: Promise<unknown> }>();

/**
 * One run of a kind at a time from this page, so that a request or a challenge is made once. A
 * second call shares a run about the same thing. One about something else, such as an inbox read
 * after the visitor changed their answer, waits for that run and then does its own.
 */
export function single<T>(key: string, run: () => Promise<T>, about = ""): Promise<T> {
  const before = running.get(key);
  if (before?.about === about) return before.result as Promise<T>;
  const result = before === undefined ? run() : before.result.then(run, run);
  const mine = { about, result };
  running.set(key, mine);
  const done = () => {
    if (running.get(key) === mine) running.delete(key);
  };
  result.then(done, done);
  return result;
}
