// AUTHORED-BY Claude Opus 5.6

import type { World } from "@mortgage/content/mortgage/world";
import type { Holder } from "@mortgage/content/moving-house/grants";
import { COPY_PATHS, READ_ON_GRANT } from "@mortgage/content/moving-house/holders";
import { approveWhoShouldKnow } from "@mortgage/content/moving-house/journey";
import { onEvent } from "@mortgage/pod-runtime";

/**
 * Approve `holders`, and wait for those that read the address at once to save it in their own
 * files. Their back offices run in the open page, so leaving it between the read and the save
 * would leave the old address on file. The wait has a limit: the permission stands whether or
 * not an organisation answers.
 */
export async function approveAndSettle(
  world: World,
  holders: readonly Holder[],
  ms = 10_000,
): Promise<void> {
  const waiting = new Set(holders.filter((holder) => READ_ON_GRANT.includes(holder)));
  let saved: () => void = () => undefined;
  const all = new Promise<void>((resolve) => {
    saved = resolve;
  });
  const stop = onEvent((entry) => {
    if (entry.source !== "pod" || entry.kind !== "write" || entry.status >= 300) return;
    for (const holder of waiting)
      if (entry.pod === holder && entry.path === `/${COPY_PATHS[holder]}`) waiting.delete(holder);
    if (waiting.size === 0) saved();
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await approveWhoShouldKnow(world, holders, () => {
      if (waiting.size === 0) return Promise.resolve();
      const late = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });
      return Promise.race([all, late]);
    });
  } finally {
    clearTimeout(timer);
    stop();
  }
}
