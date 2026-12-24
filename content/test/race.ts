// AUTHORED-BY Claude Opus 5.6
/**
 * A world in which something else happens just before the holder's inbox is next listed: how a
 * page's own reload meets an approval still under way (the wallet's request screens re-read the
 * pods after every change).
 */

import type { PodOwner } from "@mortgage/demo-kit/registry";
import type { World } from "../mortgage/world.js";

export function beforeInboxRead(
  world: World,
  holder: PodOwner,
  meanwhile: () => Promise<unknown>,
): World {
  let ran = false;
  return {
    ...world,
    fetchAs: (owner) => {
      const real = world.fetchAs(owner);
      return (async (input: RequestInfo | URL, init?: RequestInit) => {
        if (!ran && owner === holder && String(input).endsWith("/inbox/")) {
          ran = true;
          await meanwhile();
        }
        return real(input, init);
      }) as typeof fetch;
    },
  };
}
